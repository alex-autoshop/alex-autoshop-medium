import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { teileboerseCookieSetzen } from "@/lib/teileboerseSichtbar";
import type { Session, User, SupabaseClient } from "@supabase/supabase-js";

function getSb(): Promise<SupabaseClient | null> {
  return import("@/lib/supabase").then((m) => m.supabase);
}
import { empfehlungLesen, empfehlungVergessen } from "@/lib/empfehlung";
import { empfehlungOffen } from "../../shared/empfehlung.js";

// Projekt-Fahrzeug des Kunden — wird in Supabase user_metadata gespeichert.
export interface Vehicle {
  id: string;
  label: string; // z.B. "BMW 320i G20, 2021"
  color_code?: string; // z.B. "LC9Z" — spart im Planner die Farbcode-Suche
  color_name?: string; // z.B. "Deep Black Perleffekt"
  vin?: string; // Fahrgestellnummer — für kostenlose Farbcode-Ermittlung
}

export interface CompanyProfile {
  company_name?: string;
  contact_name?: string;
  phone?: string;
  address?: string;
  // Mitgliedschaftsstufe: 0 = kein Mitglied, 1/2/3 = Level. Wird von Alex in Supabase gesetzt.
  membership_level?: number;
  membership_modules?: string[]; // aktive Module: Autoteile, Lackfarben, Lackmaterial
  vehicles?: Vehicle[];
  // Trial (1h kostenlos testen, einmalig pro Konto)
  trial_level?: number;        // Welches Level getestet wird
  trial_expires_at?: string;   // ISO-Timestamp wann Trial abläuft
  trial_used?: boolean;        // Ob Trial jemals gestartet wurde (einmalig)
  // Affiliate
  referral_code?: string;      // Eindeutiger Referral-Code des Users
  affiliate_credit?: number;   // Guthaben in € (Anteil vom Umsatz der Empfohlenen, Satz: shared/empfehlung.js)
  referred_by?: string;        // Referral-Code des Users, der diesen User empfohlen hat
  // Zahlung / Express-Kauf
  iban?: string;               // IBAN für SEPA-Lastschrift / Express-Kauf
  bic?: string;                // BIC (optional)
  account_holder?: string;     // Kontoinhaber
  sepa_mandate_accepted?: boolean; // SEPA-Mandat erteilt
  delivery_plz?: string;       // PLZ für Lieferung auf Rechnung (nur 42xxx = Wuppertal)
  // Großkunden-Freigabe, nur vom Server in app_metadata gesetzt.
  b2b?: boolean;
}

interface AuthState {
  user: User | null;
  session: Session | null;
  profile: CompanyProfile;
  loading: boolean;
  configured: boolean;
  signUp: (email: string, password: string, profile: CompanyProfile, redirectTo?: string) => Promise<{ error?: string; needsConfirmation?: boolean }>;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
  updateProfile: (profile: CompanyProfile) => Promise<{ error?: string }>;
  /** Passwort vergessen: schickt den Link zum Zurücksetzen per E-Mail. */
  resetPassword: (email: string) => Promise<{ error?: string }>;
  /** Neues Passwort setzen — nach dem Klick auf den Link aus der E-Mail. */
  updatePassword: (password: string) => Promise<{ error?: string }>;
  /** true, solange der Besucher über einen Passwort-Link hereingekommen ist. */
  recovery: boolean;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

function readProfile(user: User | null): CompanyProfile {
  const m = (user?.user_metadata ?? {}) as CompanyProfile;
  // Stufe und Teststunde NUR aus app_metadata: die kann kein Nutzer selbst
  // ändern. user_metadata schon — dort hätte sich jeder Level 3 eintragen
  // können (siehe supabase/migrations/20260921_…).
  const a = (user?.app_metadata ?? {}) as Record<string, unknown>;
  const stufe = Number(a.membership_level);
  return {
    company_name: m.company_name ?? "",
    contact_name: m.contact_name ?? "",
    phone: m.phone ?? "",
    address: m.address ?? "",
    membership_level: stufe >= 1 && stufe <= 3 ? stufe : 0,
    membership_modules: Array.isArray(m.membership_modules) ? m.membership_modules : ["Autoteile", "Lackfarben", "Lackmaterial"],
    vehicles: Array.isArray(m.vehicles) ? m.vehicles : [],
    // Trial
    trial_level: typeof a.trial_level === "number" ? a.trial_level : undefined,
    trial_expires_at: typeof a.trial_expires_at === "string" ? a.trial_expires_at : undefined,
    trial_used: a.trial_used === true,
    // Affiliate
    // Empfehlungen ebenfalls nur aus app_metadata: Guthaben und "geworben von"
    // darf kein Nutzer selbst eintragen.
    referral_code: typeof a.referral_code === "string" ? a.referral_code : undefined,
    affiliate_credit: Number(a.affiliate_credit) > 0 ? Number(a.affiliate_credit) : 0,
    referred_by: typeof a.referred_by === "string" ? a.referred_by : undefined,
    // Zahlung / Express-Kauf
    iban: m.iban,
    bic: m.bic,
    account_holder: m.account_holder,
    sepa_mandate_accepted: m.sepa_mandate_accepted ?? false,
    delivery_plz: m.delivery_plz,
    b2b: a.b2b === true,
  };
}

/** Login-Client nur laden, wenn wirklich eine Sitzung daliegt oder ein Link aus der Mail kommt. */
function sitzungMoeglich() {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const schluessel = localStorage.key(i) || "";
      if (!schluessel.startsWith("sb-") || !schluessel.endsWith("-auth-token")) continue;
      const roh = localStorage.getItem(schluessel) || "";
      if (roh.includes("access_token")) return true;
    }
  } catch {
    /* privater Modus */
  }
  return /type=recovery|access_token|neues-passwort/.test(`${window.location.hash}${window.location.search}`);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  // Klick auf "Passwort vergessen"-Link: Supabase meldet PASSWORD_RECOVERY.
  // Zusätzlich steht es in der Adresse (#type=recovery) — falls die Meldung
  // kommt, bevor irgendwer zuhört.
  const [recovery, setRecovery] = useState(() => {
    if (typeof window === "undefined") return false;
    return /type=recovery/.test(window.location.hash) || /neues-passwort/.test(window.location.search);
  });

  const unsubRef = useRef(() => {});
  const verbunden = useRef(false);
  const verbinde = async () => {
    const supabase = await getSb();
    if (supabase && !verbunden.current) {
      verbunden.current = true;
      const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
        setSession(s);
        setUser(s?.user ?? null);
        setLoading(false);
        if (event === "PASSWORD_RECOVERY") setRecovery(true);
      });
      unsubRef.current = () => {
        sub.subscription.unsubscribe();
        verbunden.current = false;
      };
    }
    return supabase;
  };

  useEffect(() => {
    let stop = false;
    if (!sitzungMoeglich()) {
      setLoading(false);
      return () => { stop = true; };
    }
    verbinde().then((supabase) => {
      if (stop || !supabase) {
        setLoading(false);
        return;
      }
      supabase.auth.getSession().then(({ data }) => {
        if (stop) return;
        setSession(data.session);
        setUser(data.session?.user ?? null);
        setLoading(false);
        if (data.session) {
          supabase.auth.getUser().then(({ data: frisch }) => { if (!stop && frisch.user) setUser(frisch.user); }).catch(() => {});
        }
      });
    });
    return () => { stop = true; unsubRef.current(); };
    // verbinde liest nur Refs und Setter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    teileboerseCookieSetzen(session?.access_token, user?.email);
  }, [session?.access_token, user?.email]);

  // Kam das Konto über einen Empfehlungslink? Dann den Werber eintragen
  // lassen — das macht der Server (app_metadata), nicht der Browser.
  useEffect(() => {
    if (!user || !empfehlungOffen()) return;
    const code = empfehlungLesen();
    if (!code) return;
    const a = (user.app_metadata ?? {}) as Record<string, unknown>;
    if (a.referred_by || a.referred_by_id) { empfehlungVergessen(); return; }
    let lebt = true;
    (async () => {
      const supabase = await verbinde();
      if (!supabase) return;
      const token = (await supabase.auth.getSession()).data.session?.access_token;
      if (!token) return;
      const r = await fetch("/api/empfehlung", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ code }),
      }).catch(() => null);
      if (!r || r.status >= 500) return; // später nochmal versuchen
      const d = await r.json().catch(() => null);
      empfehlungVergessen();
      if (lebt && d?.ergebnis === "ok") {
        const { data } = await supabase.auth.refreshSession();
        if (lebt && data.user) setUser(data.user);
      }
    })();
    return () => { lebt = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const signUp: AuthState["signUp"] = async (email, password, profile, redirectTo) => {
    const supabase = await verbinde();
    if (!supabase) return { error: "Login ist noch nicht konfiguriert." };
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { ...profile, membership_level: 0 },
        ...(redirectTo ? { emailRedirectTo: redirectTo } : {}),
      },
    });
    if (error) return { error: error.message };
    // Wenn keine Session zurückkommt, muss die E-Mail erst bestätigt werden.
    return { needsConfirmation: !data.session };
  };

  const signIn: AuthState["signIn"] = async (email, password) => {
    const supabase = await verbinde();
    if (!supabase) return { error: "Login ist noch nicht konfiguriert." };
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return error ? { error: error.message } : {};
  };

  const signOut = async () => {
    const supabase = await verbinde();
    await supabase?.auth.signOut();
  };

  /**
   * Passwort vergessen. Supabase schickt die E-Mail; der Link führt zurück auf
   * /konto, wo das neue Passwort gesetzt wird. Wichtig: Es wird NIE verraten,
   * ob es zu der Adresse ein Konto gibt — sonst könnte man Kundenadressen
   * abklopfen. Supabase antwortet deshalb auch bei Unbekannten mit "ok".
   */
  const resetPassword: AuthState["resetPassword"] = async (email) => {
    const supabase = await verbinde();
    if (!supabase) return { error: "Login ist noch nicht konfiguriert." };
    const ziel = `${window.location.origin}/konto?neues-passwort=1`;
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: ziel });
    return error ? { error: error.message } : {};
  };

  /** Neues Passwort setzen — geht nur mit gültigem Link aus der E-Mail. */
  const updatePassword: AuthState["updatePassword"] = async (password) => {
    const supabase = await verbinde();
    if (!supabase) return { error: "Login ist noch nicht konfiguriert." };
    const { data, error } = await supabase.auth.updateUser({ password });
    if (error) return { error: error.message };
    if (data.user) setUser(data.user);
    setRecovery(false);
    return {};
  };

  const updateProfile: AuthState["updateProfile"] = async (profile) => {
    const supabase = await verbinde();
    if (!supabase) return { error: "Login ist noch nicht konfiguriert." };
    const { data, error } = await supabase.auth.updateUser({ data: profile });
    if (error) return { error: error.message };
    setUser(data.user);
    return {};
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile: readProfile(user),
        loading,
        configured: true,
        signUp,
        signIn,
        signOut,
        updateProfile,
        resetPassword,
        updatePassword,
        recovery,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
