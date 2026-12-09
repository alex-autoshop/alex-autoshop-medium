import { useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Loader2, ShieldCheck } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { anfragePruefen, BRANCHEN, dateiPruefen } from "../../shared/grosskunden.js";

function Feld({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="block text-sm font-semibold mb-1.5">{label}</span>
      {children}
    </label>
  );
}

const LEER = {
  firma: "",
  ansprechpartner: "",
  email: "",
  telefon: "",
  ust: "",
  branche: "Lackierer",
  strasse: "",
  plz: "",
  ort: "",
  gewerbe: false,
};

export function GrosskundenFormular({ vorbelegt }: { vorbelegt?: string }) {
  const { session } = useAuth();
  const [werte, setWerte] = useState({ ...LEER, email: vorbelegt || "" });
  const [datei, setDatei] = useState<File | null>(null);
  const [fehler, setFehler] = useState("");
  const [laeuft, setLaeuft] = useState(false);
  const [fertig, setFertig] = useState(false);

  const setz = (feld: keyof typeof LEER, wert: string | boolean) => {
    setWerte((alt) => ({ ...alt, [feld]: wert }));
  };

  const senden = async (e: FormEvent) => {
    e.preventDefault();
    setFehler("");
    const pruefung = anfragePruefen({ ...werte, gewerbe: werte.gewerbe });
    if (!pruefung.ok) {
      setFehler(pruefung.fehler[0]);
      return;
    }
    if (!datei) {
      setFehler("Bitte den Gewerbenachweis anhängen.");
      return;
    }
    if (datei.size > 2_500_000) {
      setFehler("Die Datei ist zu groß. Höchstens 2,5 MB.");
      return;
    }
    setLaeuft(true);
    try {
      const inhalt = await datei.arrayBuffer();
      let bin = "";
      const bytes = new Uint8Array(inhalt);
      for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i]);
      const dateiCheck = dateiPruefen({ name: datei.name, inhalt: btoa(bin) });
      if (!dateiCheck.ok) {
        setFehler(dateiCheck.grund === "typ"
          ? "Bitte den Gewerbenachweis als PDF, JPEG oder PNG schicken."
          : "Die Datei ließ sich nicht lesen.");
        return;
      }
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (session?.access_token) headers.Authorization = `Bearer ${session.access_token}`;
      const antwort = await fetch("/api/grosskunden", {
        method: "POST",
        headers,
        body: JSON.stringify({
          aktion: "anfrage",
          ...werte,
          datei: { name: datei.name, inhalt: dateiCheck.basis64 },
        }),
      });
      const daten = await antwort.json().catch(() => ({}));
      if (!antwort.ok) {
        setFehler(typeof daten.error === "string" ? daten.error : "Die Anfrage konnte nicht gesendet werden.");
        return;
      }
      setFertig(true);
    } catch {
      setFehler("Die Anfrage konnte nicht gesendet werden. Bitte anrufen: 0202 82690.");
    } finally {
      setLaeuft(false);
    }
  };

  if (fertig) {
    return (
      <div id="anmelden" className="card-tilt hover:translate-y-0 p-6 sm:p-8">
        <h2 className="text-2xl mb-2">Anfrage ist da</h2>
        <p className="text-muted-foreground leading-relaxed">
          Wir prüfen Gewerbenachweis und USt-IdNr. und melden uns. Nach der Freigabe
          siehst du unter Großkunden die Nettopreise und Staffeln. Dafür einmal ab- und wieder anmelden.
        </p>
      </div>
    );
  }

  return (
    <form id="anmelden" onSubmit={senden} className="card-tilt hover:translate-y-0 p-6 sm:p-8 scroll-mt-28">
      <h2 className="text-2xl mb-1.5">Gewerbekonto beantragen</h2>
      <p className="text-sm text-muted-foreground mb-6 leading-relaxed">Preise netto, zuzüglich gesetzlicher MwSt.</p>

      <div className="grid sm:grid-cols-2 gap-4">
        <Feld label="Firma">
          <input className="input-base" required maxLength={120} value={werte.firma} onChange={(e) => setz("firma", e.target.value)} autoComplete="organization" />
        </Feld>
        <Feld label="Ansprechpartner">
          <input className="input-base" required maxLength={120} value={werte.ansprechpartner} onChange={(e) => setz("ansprechpartner", e.target.value)} autoComplete="name" />
        </Feld>
        <Feld label="E-Mail">
          <input className="input-base" type="email" required maxLength={190} value={werte.email} onChange={(e) => setz("email", e.target.value)} autoComplete="email" />
        </Feld>
        <Feld label="Telefon">
          <input className="input-base" type="tel" required maxLength={40} value={werte.telefon} onChange={(e) => setz("telefon", e.target.value)} autoComplete="tel" />
        </Feld>
        <Feld label="USt-IdNr.">
          <input className="input-base" required maxLength={20} value={werte.ust} onChange={(e) => setz("ust", e.target.value)} placeholder="DE123456789" autoComplete="off" />
        </Feld>
        <Feld label="Branche">
          <select className="input-base" value={werte.branche} onChange={(e) => setz("branche", e.target.value)}>
            {BRANCHEN.map((branche) => <option key={branche} value={branche}>{branche}</option>)}
          </select>
        </Feld>
        <Feld label="Lieferstraße">
          <input className="input-base" required maxLength={160} value={werte.strasse} onChange={(e) => setz("strasse", e.target.value)} autoComplete="street-address" />
        </Feld>
        <div className="grid grid-cols-[1fr_2fr] gap-4">
          <Feld label="PLZ">
            <input className="input-base" required inputMode="numeric" maxLength={5} value={werte.plz} onChange={(e) => setz("plz", e.target.value)} autoComplete="postal-code" />
          </Feld>
          <Feld label="Ort">
            <input className="input-base" required maxLength={80} value={werte.ort} onChange={(e) => setz("ort", e.target.value)} autoComplete="address-level2" />
          </Feld>
        </div>
      </div>
      <p className="text-xs text-muted-foreground mt-2">Lieferung nur innerhalb Deutschlands.</p>

      <div className="mt-4">
        <Feld label="Gewerbenachweis (PDF, JPEG oder PNG, höchstens 2,5 MB)">
          <input
            className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-primary file:px-3 file:py-2 file:text-sm file:font-semibold file:text-primary-foreground"
            type="file"
            required
            accept="application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png"
            onChange={(e) => setDatei(e.target.files?.[0] || null)}
          />
        </Feld>
      </div>

      <label className="flex items-start gap-3 rounded-xl border border-border bg-secondary/50 p-4 cursor-pointer mt-6">
        <input
          type="checkbox"
          className="mt-0.5 w-5 h-5 accent-primary shrink-0"
          checked={werte.gewerbe}
          onChange={(e) => setz("gewerbe", e.target.checked)}
        />
        <span className="text-sm leading-relaxed">
          Ich kaufe als Gewerbetreibender. Preise netto, zuzüglich gesetzlicher MwSt. Hinweise stehen in der{" "}
          <Link to="/datenschutz" className="text-primary underline underline-offset-2">Datenschutzerklärung</Link>.
        </span>
      </label>

      {fehler && <p className="text-sm text-destructive mt-4" role="alert">{fehler}</p>}

      <button type="submit" disabled={laeuft || !werte.gewerbe} className="btn-primary w-full mt-6 disabled:opacity-50">
        {laeuft ? <><Loader2 className="w-5 h-5 animate-spin" /> Wird gesendet …</> : "Anfrage absenden"}
      </button>
      <p className="flex items-start gap-2 text-xs text-muted-foreground mt-4 leading-relaxed">
        <ShieldCheck className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
        Die USt-IdNr. wird serverseitig beim europäischen Prüfverfahren geprüft. Der Nachweis bleibt bei uns.
      </p>
    </form>
  );
}
