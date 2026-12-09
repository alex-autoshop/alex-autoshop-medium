// Entwurf und Kunden-Tag für Großkunden.
//
// BEIDE Schalter sind standardmäßig AUS. Ohne den jeweiligen Env-Wert
// geht kein Aufruf an die Admin-API — auch dann nicht, wenn ein Token da ist.
//   GROSSKUNDEN_PALETTE=1      Bestellentwurf (draftOrderCreate)
//   GROSSKUNDEN_SHOPIFY_TAG=1  Kunden-Tag gewerbe-freigegeben
//
// Diese Datei legt von sich aus nichts an. Aufrufer müssen den Schalter
// ausdrücklich setzen. Tests dürfen fetch nur als Mock übergeben.

import { staffelProzent } from "../shared/grosskunden.js";

export const GEWERBE_TAG = "gewerbe-freigegeben";
export const ANFRAGE_TAG = "grosskunden-anfrage";
export const API_VERSION = "2026-01";

export const ENTWURF_MUTATION = `mutation draftOrderCreate($input: DraftOrderInput!) {
  draftOrderCreate(input: $input) {
    draftOrder { id name }
    userErrors { field message }
  }
}`;

export const TAGS_ADD = `mutation TagsAdd($id: ID!, $tags: [String!]!) {
  tagsAdd(id: $id, tags: $tags) {
    node { id }
    userErrors { message }
  }
}`;

export const CUSTOMER_CREATE = `mutation CustomerCreate($input: CustomerInput!) {
  customerCreate(input: $input) {
    customer { id }
    userErrors { field message }
  }
}`;

export const CUSTOMERS_BY_EMAIL = `query CustomersByEmail($query: String!) {
  customers(first: 5, query: $query) {
    edges { node { id defaultEmailAddress { emailAddress } tags } }
  }
}`;

export function paletteSchalter(env = process.env) {
  return String(env?.GROSSKUNDEN_PALETTE || "").trim() === "1";
}

export function tagSchalter(env = process.env) {
  return String(env?.GROSSKUNDEN_SHOPIFY_TAG || "").trim() === "1";
}

export function speditionZeile() {
  return {
    title: "Spedition",
    priceWithCurrency: { amount: "0.00", currencyCode: "EUR" },
  };
}

export function anfrageNotiz({ plz, firma }) {
  const teile = [
    "Großkunden-Anfrage.",
    firma ? `Firma: ${String(firma).slice(0, 120)}` : "",
    `Lieferung PLZ ${plz}.`,
    "Spedition ist ein Platzhalter, der Preis wird vor dem Versand der Rechnung eingetragen.",
    "Erste Bestellung: Vorkasse oder SEPA. Danach Rechnung mit 14 Tagen Zahlungsziel für Stammkunden.",
    "Staffel als Rabatt auf die Position.",
  ];
  return teile.filter(Boolean).join(" ");
}

export function positionsRabatt(prozent, menge, palette) {
  const wert = Math.round(Number(prozent));
  if (![5, 10, 15, 20].includes(wert)) return null;
  return {
    title: "Staffelpreis",
    description: palette ? "Palette 20 %" : `Staffel ${wert} % bei ${menge} Stück`,
    value: wert,
    valueType: "PERCENTAGE",
  };
}

/**
 * Baut die Eingabe für draftOrderCreate. Der Rabatt kommt aus der Staffel,
 * nicht aus einer Zahl, die der Browser schickt.
 */
export function entwurfEingabe({ email, firma, plz, positionen }) {
  const lineItems = (positionen || []).map((p) => {
    const prozent = staffelProzent(p.profil, p.menge, p.palette === true && p.profil === "verbrauch");
    const rabatt = positionsRabatt(prozent, p.menge, p.palette === true && p.profil === "verbrauch");
    const zeile = { variantId: p.variantId, quantity: p.menge };
    if (rabatt) zeile.appliedDiscount = rabatt;
    return zeile;
  });
  return {
    email,
    tags: [ANFRAGE_TAG],
    note: anfrageNotiz({ plz, firma }),
    lineItems,
    shippingLine: speditionZeile(),
  };
}

function adminUrl(domain) {
  const host = String(domain || process.env.SHOPIFY_STORE_DOMAIN || "shop.alex-autoshop.de").replace(/^https?:\/\//, "");
  return `https://${host}/admin/api/${API_VERSION}/graphql.json`;
}

async function graphql(fetchImpl, token, domain, query, variables) {
  const res = await fetchImpl(adminUrl(domain), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Access-Token": token,
    },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || json?.errors) {
    throw new Error(`Admin-API ${res.status}`);
  }
  return json?.data || {};
}

/**
 * Legt einen Bestellentwurf an. Ohne ausfuehren: true passiert nichts,
 * auch kein Netzaufruf.
 */
export async function entwurfAnlegen(eingabe, opt = {}) {
  if (opt.ausfuehren !== true) return { ok: false, aktion: "aus", ausgefuehrt: false };
  const token = opt.token || process.env.SHOPIFY_ADMIN_TOKEN || "";
  if (!token) return { ok: false, aktion: "token", ausgefuehrt: false };
  const fetchImpl = opt.fetchImpl || fetch;
  const data = await graphql(fetchImpl, token, opt.domain, ENTWURF_MUTATION, { input: eingabe });
  const fehler = data?.draftOrderCreate?.userErrors || [];
  if (fehler.length) return { ok: false, aktion: "abgelehnt", ausgefuehrt: true };
  const entwurf = data?.draftOrderCreate?.draftOrder;
  if (!entwurf?.id) return { ok: false, aktion: "leer", ausgefuehrt: true };
  return { ok: true, aktion: "angelegt", ausgefuehrt: true, id: entwurf.id, name: entwurf.name || "" };
}

/**
 * Setzt das Kunden-Tag gewerbe-freigegeben. Ohne ausfuehren: true kein Netzaufruf.
 * Legt keinen Kunden an, wenn der Schalter aus ist.
 */
export async function gewerbeTagSetzen(email, opt = {}) {
  if (opt.ausfuehren !== true) return { ok: true, aktion: "aus", ausgefuehrt: false };
  const mail = String(email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) return { ok: false, aktion: "email", ausgefuehrt: false };
  const token = opt.token || process.env.SHOPIFY_ADMIN_TOKEN || "";
  if (!token) return { ok: false, aktion: "token", ausgefuehrt: false };
  const fetchImpl = opt.fetchImpl || fetch;
  const suche = `email:${JSON.stringify(mail)}`;
  const data = await graphql(fetchImpl, token, opt.domain, CUSTOMERS_BY_EMAIL, { query: suche });
  let knoten = (data?.customers?.edges || [])
    .map((e) => e?.node)
    .filter((n) => n?.id && String(n.defaultEmailAddress?.emailAddress || "").trim().toLowerCase() === mail);

  if (!knoten.length) {
    const angelegt = await graphql(fetchImpl, token, opt.domain, CUSTOMER_CREATE, { input: { email: mail } });
    const id = angelegt?.customerCreate?.customer?.id;
    if (!id) return { ok: false, aktion: "anlegen", ausgefuehrt: true };
    knoten = [{ id, email: mail, tags: [] }];
  }

  let gesetzt = 0;
  for (const node of knoten) {
    const tags = Array.isArray(node.tags) ? node.tags : [];
    if (tags.some((t) => String(t).toLowerCase() === GEWERBE_TAG)) continue;
    const mut = await graphql(fetchImpl, token, opt.domain, TAGS_ADD, { id: node.id, tags: [GEWERBE_TAG] });
    if ((mut?.tagsAdd?.userErrors || []).length) return { ok: false, aktion: "tag", ausgefuehrt: true };
    gesetzt += 1;
  }
  return { ok: true, aktion: gesetzt ? "gesetzt" : "unverändert", ausgefuehrt: true };
}
