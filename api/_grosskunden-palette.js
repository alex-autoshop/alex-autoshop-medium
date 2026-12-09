/**
 * Palettenanfrage eines freigegebenen Großkunden.
 *
 * Der Bestellentwurf entsteht nur, wenn GROSSKUNDEN_PALETTE=1.
 * Sonst werden die Positionen gespeichert und der Inhaber bekommt die Mail.
 * Preise und Rabatte rechnet der Server. Angaben aus dem Browser zählen nicht.
 *
 * Dateiname mit "_" — kein eigener Endpunkt. Aufgerufen von api/grosskunden.js.
 */

import {
  PALETTE_HINWEIS,
  einordnen,
  euro,
  istB2B,
  kundenArtikelnummer,
  nettoAusBrutto,
  plzDeutschland,
  positionenPruefen,
  preisNachStaffel,
  staffelProzent,
} from "../shared/grosskunden.js";
import { bearer, nutzerAusToken } from "./_grosskunden-auth.js";
import { entwurfAnlegen, entwurfEingabe, paletteSchalter } from "./_grosskunden-shopify.js";

const VARIANTEN_QUERY = `query GrosskundenVarianten($ids: [ID!]!) {
  nodes(ids: $ids) {
    id
    ... on ProductVariant {
      id
      sku
      barcode
      price { amount }
      product {
        handle
        title
        productType
        tags
        collections(first: 20) { edges { node { handle } } }
      }
    }
  }
}`;

function send(res, status, obj) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.status(status).end(JSON.stringify(obj));
}

function lesen(req) {
  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body || "{}"); } catch { body = {}; }
  }
  return body || {};
}

function supabaseUrl() {
  return (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "https://zasbdvtsxgimcezotlsi.supabase.co").replace(/\/+$/, "");
}

async function variantenLesen(ids, fetchImpl) {
  const domain = process.env.VITE_SHOPIFY_DOMAIN || "j1a6sr-q2.myshopify.com";
  const token = process.env.VITE_SHOPIFY_STOREFRONT_TOKEN || "2dc3a08f112a4904d68387a4801dd23c";
  const res = await fetchImpl(`https://${domain}/api/2025-07/graphql.json`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Storefront-Access-Token": token,
    },
    body: JSON.stringify({ query: VARIANTEN_QUERY, variables: { ids } }),
  });
  if (!res.ok) return null;
  const json = await res.json().catch(() => null);
  if (json?.errors) return null;
  return json?.data?.nodes || null;
}

function zeilenBauen(positionen, knoten) {
  const nachId = new Map();
  for (const node of knoten || []) {
    if (node?.id && node.product) nachId.set(node.id, node);
  }
  const zeilen = [];
  for (const position of positionen) {
    const node = nachId.get(position.variantId);
    if (!node?.product || !node.price?.amount) return { ok: false };
    const ein = einordnen(node.product);
    if (!ein.profil) return { ok: false, grund: "keine-staffel" };
    const palette = position.palette === true && ein.profil === "verbrauch";
    const prozent = staffelProzent(ein.profil, position.menge, palette);
    const netto = nettoAusBrutto(node.price.amount);
    if (netto == null) return { ok: false };
    zeilen.push({
      variantId: position.variantId,
      menge: position.menge,
      palette,
      profil: ein.profil,
      gruppe: ein.label,
      titel: String(node.product.title || "").slice(0, 160),
      nummer: kundenArtikelnummer(node.sku, node.barcode),
      prozent,
      netto,
      summe: preisNachStaffel(netto, prozent) * position.menge,
    });
  }
  return { ok: true, zeilen };
}

async function merken(user, plz, zeilen, entwurf, fetchImpl) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return false;
  const res = await fetchImpl(`${supabaseUrl()}/rest/v1/grosskunden_paletten`, {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      Prefer: "return=minimal",
    },
    body: JSON.stringify({
      user_id: user.id,
      email: String(user.email || "").toLowerCase(),
      plz,
      entwurf: entwurf === true,
      positionen: zeilen.map((z) => ({
        variantId: z.variantId,
        menge: z.menge,
        palette: z.palette,
        prozent: z.prozent,
        netto: z.netto,
        titel: z.titel,
        nummer: z.nummer,
      })),
    }),
  });
  return res.ok;
}

async function mail(user, plz, zeilen, entwurf, fetchImpl) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  const firma = String(user.user_metadata?.company_name || "").slice(0, 120);
  const text = [
    "Palettenanfrage",
    `E-Mail: ${user.email}`,
    firma ? `Firma: ${firma}` : "",
    `PLZ: ${plz}`,
    entwurf ? "Bestellentwurf wurde angelegt." : "Kein Bestellentwurf (Schalter aus). Bitte von Hand anbieten.",
    "",
    ...zeilen.map((z) => `${z.menge}× ${z.titel}${z.nummer ? ` (${z.nummer})` : ""} · ${z.prozent} % · netto ${euro(z.netto)} · ${z.palette ? "Palette" : z.gruppe}`),
  ].filter(Boolean).join("\n");
  const res = await fetchImpl("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: "Alex Autoshop <mitgliedschaft@alex-autoshop.de>",
      to: ["info@alex-autoshop.de"],
      reply_to: user.email,
      subject: `Palettenanfrage ${plz}`.slice(0, 140),
      text,
    }),
  });
  return res.ok;
}

export default async function handler(req, res) {
  if (req.method !== "POST") return send(res, 405, { error: "Methode nicht erlaubt." });
  const body = lesen(req);
  if (!plzDeutschland(body.plz)) return send(res, 400, { error: "Bitte eine deutsche Postleitzahl angeben." });
  const pos = positionenPruefen(body.positionen);
  if (!pos.ok) return send(res, 400, { error: "Bitte Artikel und Mengen prüfen." });

  const user = await nutzerAusToken(bearer(req));
  if (!user?.id) return send(res, 401, { error: "Bitte einloggen." });
  if (!istB2B(user)) return send(res, 403, { error: "Der Katalog ist nach der Freigabe da." });

  const knoten = await variantenLesen(pos.positionen.map((p) => p.variantId), fetch);
  if (!knoten) return send(res, 502, { error: "Die Artikel konnten gerade nicht geprüft werden." });
  const gebaut = zeilenBauen(pos.positionen, knoten);
  if (!gebaut.ok) {
    return send(res, 400, { error: "Mindestens ein Artikel hat keine Staffel und gehört nicht in die Palettenanfrage." });
  }

  const schalter = paletteSchalter();
  let entwurf = false;
  if (schalter) {
    try {
      const firma = String(user.user_metadata?.company_name || "");
      const eingabe = entwurfEingabe({
        email: String(user.email || "").toLowerCase(),
        firma,
        plz: String(body.plz),
        positionen: gebaut.zeilen,
      });
      const angelegt = await entwurfAnlegen(eingabe, { ausfuehren: true });
      entwurf = angelegt.ok === true;
    } catch {
      entwurf = false;
    }
  }

  let gespeichert = false;
  let gesendet = false;
  try { gespeichert = await merken(user, String(body.plz), gebaut.zeilen, entwurf, fetch); } catch { gespeichert = false; }
  try { gesendet = await mail(user, String(body.plz), gebaut.zeilen, entwurf, fetch); } catch { gesendet = false; }
  if (!gespeichert && !gesendet && !entwurf) {
    return send(res, 503, { error: "Die Anfrage konnte gerade nicht gespeichert werden. Bitte anrufen: 0202 82690." });
  }
  return send(res, 200, {
    ok: true,
    entwurf,
    hinweis: entwurf
      ? "Anfrage ist da. Wir prüfen sie und schicken dir die Rechnung bzw. den Zahlungslink."
      : PALETTE_HINWEIS,
  });
}
