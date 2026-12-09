/**
 * Nach der Freigabe in der Datenbank: Kunden-Tag nur, wenn
 * GROSSKUNDEN_SHOPIFY_TAG=1. Sonst antwortet der Endpunkt sofort
 * und ruft die Admin-API nicht auf.
 *
 * b2b setzt die SQL-Funktion approve_grosskunden_anfrage, nicht dieser Endpunkt.
 * Dateiname mit "_" — kein eigener Endpunkt. Aufgerufen von api/grosskunden.js.
 */

import { adminAusRequest } from "./_grosskunden-auth.js";
import { gewerbeTagSetzen, tagSchalter } from "./_grosskunden-shopify.js";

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

export default async function handler(req, res) {
  if (req.method !== "POST") return send(res, 405, { error: "Methode nicht erlaubt." });
  const admin = await adminAusRequest(req);
  if (!admin) return send(res, 401, { error: "Kein Admin-Zugang." });
  if (!tagSchalter()) return send(res, 200, { tag: "aus", ausgefuehrt: false });

  const id = String(lesen(req).anfrageId || "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return send(res, 400, { error: "Ungültige Anfrage." });
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return send(res, 200, { tag: "aus", ausgefuehrt: false });

  const gelesen = await fetch(
    `${supabaseUrl()}/rest/v1/grosskunden_anfragen?id=eq.${id}&select=email&limit=1`,
    { headers: { apikey: key, Authorization: `Bearer ${key}` } },
  );
  if (!gelesen.ok) return send(res, 200, { tag: "aus", ausgefuehrt: false });
  const rows = await gelesen.json().catch(() => []);
  const email = rows?.[0]?.email;
  if (!email) return send(res, 404, { error: "Anfrage nicht gefunden." });

  const ergebnis = await gewerbeTagSetzen(email, { ausfuehren: true });
  return send(res, 200, { tag: ergebnis.aktion, ausgefuehrt: ergebnis.ausgefuehrt === true });
}
