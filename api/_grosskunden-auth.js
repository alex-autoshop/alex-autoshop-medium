// Sitzung für Großkunden-Endpunkte. Kein PIN: die Freigabe entspricht der
// Mitgliedschafts-Funktion, die nur die Admin-Rolle verlangt.
// Datei beginnt mit "_" — daraus wird kein eigener Endpunkt.

const SUPABASE_URL = () => (
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "https://zasbdvtsxgimcezotlsi.supabase.co"
).replace(/\/+$/, "");

export const ADMIN_EMAILS = (process.env.ADMIN_EMAILS || "alexanderharitopoulos@gmail.com,info@alex-autoshop.de")
  .split(",")
  .map((s) => s.trim().toLowerCase())
  .filter(Boolean);

function kopf(req, name) {
  const h = req?.headers;
  if (!h) return "";
  if (typeof h.get === "function") return String(h.get(name) || "");
  const v = h[name.toLowerCase()] ?? h[name];
  return String(Array.isArray(v) ? v[0] : v || "");
}

export function bearer(req) {
  const auth = kopf(req, "authorization");
  return auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
}

export async function nutzerAusToken(token, fetchImpl = fetch) {
  if (!token) return null;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || "";
  if (!key) return null;
  try {
    const res = await fetchImpl(`${SUPABASE_URL()}/auth/v1/user`, {
      headers: { apikey: key, Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function adminAusRequest(req, fetchImpl = fetch) {
  const user = await nutzerAusToken(bearer(req), fetchImpl);
  const mail = String(user?.email || "").trim().toLowerCase();
  if (!user?.id || !user?.email_confirmed_at || !ADMIN_EMAILS.includes(mail)) return null;
  if (user?.app_metadata?.rolle !== "admin") return null;
  return user;
}
