/**
 * Großkunden-Registrierung.
 * Prüft die Felder, die USt-IdNr. über VIES und legt die Anfrage ab.
 * Setzt kein b2b und ruft die Admin-API nicht auf.
 *
 * Dateiname mit "_" — kein eigener Endpunkt. Aufgerufen von api/grosskunden.js,
 * weil der Tarif höchstens 12 Serverless-Funktionen zulässt.
 */

import { anfragePruefen, dateiPruefen } from "../shared/grosskunden.js";
import { viesPruefen } from "./_vies.js";
import { bearer, nutzerAusToken } from "./_grosskunden-auth.js";

const zuletzt = new Map();

function send(res, status, obj) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.status(status).end(JSON.stringify(obj));
}

function supabaseUrl() {
  return (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "https://zasbdvtsxgimcezotlsi.supabase.co").replace(/\/+$/, "");
}

function lesen(req) {
  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body || "{}"); } catch { body = {}; }
  }
  return body || {};
}

function zuOft(email) {
  const jetzt = Date.now();
  const alt = zuletzt.get(email) || 0;
  if (jetzt - alt < 60_000) return true;
  zuletzt.set(email, jetzt);
  if (zuletzt.size > 500) {
    for (const [key, zeit] of zuletzt) if (jetzt - zeit > 60_000) zuletzt.delete(key);
  }
  return false;
}

async function schonDa(email, fetchImpl) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return false;
  const seit = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const url = `${supabaseUrl()}/rest/v1/grosskunden_anfragen?select=id&email=eq.${encodeURIComponent(email)}&created_at=gte.${encodeURIComponent(seit)}&limit=1`;
  try {
    const res = await fetchImpl(url, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
    if (!res.ok) return false;
    const rows = await res.json();
    return Array.isArray(rows) && rows.length > 0;
  } catch {
    return false;
  }
}

async function speichern(zeile, datei, fetchImpl) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return { ok: false };
  const id = zeile.id;
  let pfad = "";
  if (datei?.bytes) {
    const sicher = `${id}-${datei.name}`.replace(/[^\w.\-]+/g, "_");
    pfad = `anfragen/${sicher}`;
    try {
      const up = await fetchImpl(`${supabaseUrl()}/storage/v1/object/gewerbenachweis/${pfad}`, {
        method: "POST",
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
          "Content-Type": datei.typ,
          "x-upsert": "false",
        },
        body: datei.bytes,
      });
      if (!up.ok) pfad = "";
    } catch {
      pfad = "";
    }
  }
  const res = await fetchImpl(`${supabaseUrl()}/rest/v1/grosskunden_anfragen`, {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      Prefer: "return=minimal",
    },
    body: JSON.stringify({ ...zeile, nachweis_name: datei?.name || null, nachweis_pfad: pfad || null }),
  });
  return { ok: res.ok };
}

async function mail(wert, datei, viesName, fetchImpl) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  const text = [
    "Neue Großkunden-Anfrage",
    `Firma: ${wert.firma}`,
    `Ansprechpartner: ${wert.ansprechpartner}`,
    `E-Mail: ${wert.email}`,
    `Telefon: ${wert.telefon}`,
    wert.ust ? `USt-IdNr.: ${wert.ust.anzeige}` : "USt-IdNr.: nicht angegeben",
    ...(wert.ust ? [viesName ? `VIES-Name: ${viesName}` : "VIES: gültig, ohne Namenszeile"] : []),
    `Lieferadresse: ${wert.strasse}, ${wert.plz} ${wert.ort}, Deutschland`,
    "Freigabe setzt b2b. Das Kunden-Tag bleibt aus, solange der Schalter nicht an ist.",
  ].join("\n");
  const payload = {
    from: "Alex Autoshop <mitgliedschaft@alex-autoshop.de>",
    to: ["info@alex-autoshop.de"],
    reply_to: wert.email,
    subject: `Großkunden-Anfrage: ${wert.firma}`.slice(0, 140),
    text,
  };
  if (datei?.basis64) payload.attachments = [{ filename: datei.name, content: datei.basis64 }];
  const res = await fetchImpl("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return res.ok;
}

export default async function handler(req, res) {
  if (req.method !== "POST") return send(res, 405, { error: "Methode nicht erlaubt." });
  const body = lesen(req);
  const pruefung = anfragePruefen(body);
  if (!pruefung.ok) return send(res, 400, { error: pruefung.fehler[0] });
  const datei = dateiPruefen(body.datei || body.nachweis);
  if (!datei.ok) {
    const text = datei.grund === "groesse"
      ? "Die Datei ist zu groß. Höchstens 2,5 MB."
      : datei.grund === "typ"
        ? "Bitte den Gewerbenachweis als PDF, JPEG oder PNG schicken."
        : "Bitte den Gewerbenachweis anhängen.";
    return send(res, 400, { error: text });
  }
  const wert = pruefung.wert;
  if (zuOft(wert.email)) return send(res, 429, { error: "Bitte eine Minute warten und es noch einmal versuchen." });

  const fetchImpl = globalThis.fetch;
  if (await schonDa(wert.email, fetchImpl)) {
    return send(res, 200, { ok: true, doppelt: true });
  }

  let viesName = "";
  if (wert.ust) {
    const vies = await viesPruefen(wert.ust, { fetchImpl });
    if (!vies.ok && vies.grund === "ungueltig") {
      return send(res, 400, { error: "Die USt-IdNr. ist beim europäischen Prüfverfahren nicht als gültig gemeldet." });
    }
    if (!vies.ok) {
      return send(res, 503, { error: "Die Prüfung der USt-IdNr. ist gerade nicht erreichbar. Bitte später noch einmal versuchen oder anrufen." });
    }
    viesName = vies.name || "";
  }

  let userId = null;
  const token = bearer(req);
  if (token) {
    const user = await nutzerAusToken(token, fetchImpl);
    if (user?.id && String(user.email || "").toLowerCase() === wert.email) userId = user.id;
  }

  const id = crypto.randomUUID();
  // Produktion (20261209): ust_idnr und ust_land sind NOT NULL, branche ist
  // NOT NULL mit Check. Null und das Weglassen von branche lehnt Postgres ab,
  // bis supabase/migrations/20261210_grosskunden_ust_branche.sql gelaufen ist.
  const zeile = {
    id,
    user_id: userId,
    email: wert.email,
    firma: wert.firma,
    ansprechpartner: wert.ansprechpartner,
    telefon: wert.telefon,
    ust_idnr: wert.ust ? wert.ust.anzeige : null,
    ust_land: wert.ust ? wert.ust.land : null,
    vies_name: wert.ust ? (viesName || null) : null,
    liefer_strasse: wert.strasse,
    liefer_plz: wert.plz,
    liefer_ort: wert.ort,
    liefer_land: "DE",
  };

  let gespeichert = false;
  try {
    gespeichert = (await speichern(zeile, datei, fetchImpl)).ok;
  } catch {
    gespeichert = false;
  }
  let gesendet = false;
  try {
    gesendet = await mail(wert, datei, viesName, fetchImpl);
  } catch {
    gesendet = false;
  }
  if (!gespeichert && !gesendet) {
    return send(res, 503, { error: "Die Anfrage konnte gerade nicht gespeichert werden. Bitte anrufen: 0202 82690." });
  }
  return send(res, 200, { ok: true, gespeichert, gesendet });
}
