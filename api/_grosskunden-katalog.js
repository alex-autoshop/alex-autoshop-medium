/**
 * Händlerkatalog-Anfrage.
 * Prüft die Felder und schickt sie als Mail an den Inhaber.
 * Der Katalog und die Preise gehen nicht automatisch raus.
 *
 * Dateiname mit "_" — kein eigener Endpunkt. Aufgerufen von api/grosskunden.js,
 * weil der Tarif höchstens 12 Serverless-Funktionen zulässt.
 */

import { katalogAnfragePruefen } from "../shared/grosskunden.js";

const zuletzt = new Map();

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

function umfangText(wert) {
  if (wert.umfang === "marken") {
    return `Umfang: Nur bestimmte Marken\nMarken: ${wert.marken.join(", ")}`;
  }
  return "Umfang: Komplettes Sortiment";
}

async function mail(wert, fetchImpl) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  const text = [
    "Neue Händlerkatalog-Anfrage",
    `Firma: ${wert.firma}`,
    `Ansprechpartner: ${wert.ansprechpartner}`,
    `E-Mail: ${wert.email}`,
    `Telefon: ${wert.telefon || "nicht angegeben"}`,
    `USt-IdNr.: ${wert.ust ? wert.ust.anzeige : "nicht angegeben"}`,
    umfangText(wert),
    `Zustellung: ${wert.kanal === "whatsapp" ? "per WhatsApp" : "per E-Mail"}`,
    "Gewerbe bestätigt: ja",
    "Bitte den Händlerkatalog manuell schicken. Es wird nichts automatisch versendet.",
  ].join("\n");
  const res = await fetchImpl("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: "Alex Autoshop <mitgliedschaft@alex-autoshop.de>",
      to: ["info@alex-autoshop.de"],
      reply_to: wert.email,
      subject: `Händlerkatalog-Anfrage: ${wert.firma}`.slice(0, 140),
      text,
    }),
  });
  return res.ok;
}

export default async function handler(req, res) {
  if (req.method !== "POST") return send(res, 405, { error: "Methode nicht erlaubt." });
  const pruefung = katalogAnfragePruefen(lesen(req));
  if (!pruefung.ok) return send(res, 400, { error: pruefung.fehler[0] });
  const wert = pruefung.wert;
  if (zuOft(wert.email)) return send(res, 429, { error: "Bitte eine Minute warten und es noch einmal versuchen." });

  let gesendet = false;
  try {
    gesendet = await mail(wert, globalThis.fetch);
  } catch {
    gesendet = false;
  }
  if (!gesendet) {
    return send(res, 503, { error: "Die Anfrage konnte gerade nicht gesendet werden. Bitte anrufen: 0202 82690." });
  }
  return send(res, 200, { ok: true, gesendet: true });
}
