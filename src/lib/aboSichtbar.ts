import { useAuth } from "@/context/AuthContext";

/**
 * Lackierfarben-Abo und Werkstatt-Abo nur für angemeldete Kunden.
 * Solange die Sitzung unklar ist, bleibt das Abo aus dem HTML.
 */
export function useAboSichtbar() {
  const { user, loading } = useAuth();
  return !loading && !!user;
}
