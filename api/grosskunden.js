/**
 * Ein Endpunkt für alle Großkunden-Aktionen.
 *
 * Edge, nicht Serverless: der Tarif lässt höchstens 12 Serverless-Funktionen
 * zu, und die sind schon belegt. Drei weitere Dateien würden die Vorschau
 * stoppen. Die eigentliche Arbeit liegt in den Dateien mit Unterstrich.
 *
 * POST { aktion: "anfrage" | "palette" | "freigabe" | "katalog", ... }
 */

export const config = { runtime: "edge" };

import anfrage from "./_grosskunden-anfrage.js";
import palette from "./_grosskunden-palette.js";
import freigabe from "./_grosskunden-freigabe.js";
import katalog from "./_grosskunden-katalog.js";

const ZIELE = { anfrage, palette, freigabe, katalog };

function antwort(obj, status) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

export default async function handler(request) {
  if (request.method !== "POST") return antwort({ error: "Methode nicht erlaubt." }, 405);
  let body = {};
  try { body = await request.json(); } catch { body = {}; }
  const ziel = ZIELE[body?.aktion];
  if (!ziel) return antwort({ error: "Unbekannte Aktion." }, 400);

  const headers = {};
  request.headers.forEach((wert, name) => { headers[name.toLowerCase()] = wert; });
  const req = { method: "POST", body, headers };
  let status = 200;
  let payload = "";
  const res = {
    setHeader() {},
    status(code) { status = code; return this; },
    end(text) { payload = String(text || ""); },
  };
  await ziel(req, res);
  return new Response(payload || "{}", {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}
