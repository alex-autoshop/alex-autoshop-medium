// USt-IdNr. gegen die EU-VIES-Schnittstelle prüfen. Der Browser ruft das nicht auf.

const VIES_URL = "https://ec.europa.eu/taxation_customs/vies/rest-api/check-vat-number";

export async function viesPruefen(ust, opt = {}) {
  if (!ust?.land || !ust?.nummer) return { ok: false, grund: "format" };
  const fetchImpl = opt.fetchImpl || fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opt.timeoutMs || 10000);
  try {
    const res = await fetchImpl(VIES_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ countryCode: ust.land, vatNumber: ust.nummer }),
      signal: controller.signal,
    });
    const json = await res.json().catch(() => null);
    if (!res.ok || !json) return { ok: false, grund: "dienst" };
    if (json.valid !== true) return { ok: false, grund: "ungueltig", name: "" };
    const name = String(json.name || "").replace(/\s+/g, " ").trim().slice(0, 180);
    return { ok: true, name: name === "---" ? "" : name };
  } catch {
    return { ok: false, grund: "dienst" };
  } finally {
    clearTimeout(timer);
  }
}

export { VIES_URL };
