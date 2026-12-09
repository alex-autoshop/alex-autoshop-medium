import { useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Loader2 } from "lucide-react";
import {
  HAENDLER_MARKEN,
  KATALOG_DANKE,
  katalogAnfragePruefen,
} from "../../shared/grosskunden.js";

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
  umfang: "" as "" | "komplett" | "marken",
  kanal: "" as "" | "email" | "whatsapp",
  gewerbe: false,
};

export function HaendlerkatalogAnfrage({ vorbelegt }: { vorbelegt?: string }) {
  const [werte, setWerte] = useState({ ...LEER, email: vorbelegt || "" });
  const [marken, setMarken] = useState<string[]>([]);
  const [fehler, setFehler] = useState("");
  const [laeuft, setLaeuft] = useState(false);
  const [fertig, setFertig] = useState(false);

  const setz = (feld: keyof typeof LEER, wert: string | boolean) => {
    setWerte((alt) => ({ ...alt, [feld]: wert }));
  };

  const markeUmschalten = (name: string) => {
    setMarken((alt) => (alt.includes(name) ? alt.filter((eintrag) => eintrag !== name) : [...alt, name]));
  };

  const senden = async (e: FormEvent) => {
    e.preventDefault();
    setFehler("");
    const pruefung = katalogAnfragePruefen({
      ...werte,
      marken: werte.umfang === "marken" ? marken : [],
      gewerbe: werte.gewerbe,
    });
    if (!pruefung.ok) {
      setFehler(pruefung.fehler[0]);
      return;
    }
    setLaeuft(true);
    try {
      const antwort = await fetch("/api/grosskunden", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          aktion: "katalog",
          firma: werte.firma,
          ansprechpartner: werte.ansprechpartner,
          email: werte.email,
          telefon: werte.telefon,
          ust: werte.ust,
          umfang: werte.umfang,
          marken: werte.umfang === "marken" ? marken : [],
          kanal: werte.kanal,
          gewerbe: werte.gewerbe,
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
      <div id="haendlerkatalog" className="card-tilt hover:translate-y-0 p-6 sm:p-8 scroll-mt-28">
        <h2 className="text-2xl mb-2">Händlerkatalog anfragen</h2>
        <p className="text-muted-foreground leading-relaxed">{KATALOG_DANKE}</p>
      </div>
    );
  }

  return (
    <form id="haendlerkatalog" onSubmit={senden} className="card-tilt hover:translate-y-0 p-6 sm:p-8 scroll-mt-28">
      <h2 className="text-2xl mb-1.5">Händlerkatalog anfragen</h2>
      <p className="text-sm text-muted-foreground mb-6 leading-relaxed">
        Für Firmen. Wir prüfen die Anfrage und schicken den Händlerkatalog mit Händlerpreisen.
      </p>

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
          <input
            className="input-base"
            type="tel"
            required={werte.kanal === "whatsapp"}
            maxLength={40}
            value={werte.telefon}
            onChange={(e) => setz("telefon", e.target.value)}
            autoComplete="tel"
          />
        </Feld>
        <Feld label="USt-IdNr. (optional)">
          <input className="input-base" maxLength={20} value={werte.ust} onChange={(e) => setz("ust", e.target.value)} placeholder="DE123456789" autoComplete="off" />
        </Feld>
      </div>

      <fieldset className="mt-6">
        <legend className="block text-sm font-semibold mb-3">Sortiment</legend>
        <div className="space-y-3">
          <label className="flex items-start gap-3 rounded-xl border border-border bg-secondary/50 p-4 cursor-pointer">
            <input
              type="radio"
              name="katalog-umfang"
              className="mt-0.5 w-5 h-5 accent-primary shrink-0"
              checked={werte.umfang === "komplett"}
              onChange={() => setz("umfang", "komplett")}
            />
            <span className="text-sm leading-relaxed">Komplettes Sortiment</span>
          </label>
          <label className="flex items-start gap-3 rounded-xl border border-border bg-secondary/50 p-4 cursor-pointer">
            <input
              type="radio"
              name="katalog-umfang"
              className="mt-0.5 w-5 h-5 accent-primary shrink-0"
              checked={werte.umfang === "marken"}
              onChange={() => setz("umfang", "marken")}
            />
            <span className="text-sm leading-relaxed">Nur bestimmte Marken</span>
          </label>
        </div>
        {werte.umfang === "marken" && (
          <div className="mt-3 max-h-64 overflow-y-auto rounded-xl border border-border p-3 grid grid-cols-1 sm:grid-cols-2 gap-1">
            <p className="sm:col-span-2 text-xs text-muted-foreground mb-1">Mindestens eine Marke.</p>
            {HAENDLER_MARKEN.map((marke) => (
              <label key={marke} className="flex items-center gap-2 min-h-11 px-1 cursor-pointer text-sm">
                <input
                  type="checkbox"
                  className="w-5 h-5 accent-primary shrink-0"
                  checked={marken.includes(marke)}
                  onChange={() => markeUmschalten(marke)}
                />
                {marke}
              </label>
            ))}
          </div>
        )}
      </fieldset>

      <fieldset className="mt-6">
        <legend className="block text-sm font-semibold mb-3">Zustellung</legend>
        <div className="space-y-3">
          <label className="flex items-start gap-3 rounded-xl border border-border bg-secondary/50 p-4 cursor-pointer">
            <input
              type="radio"
              name="katalog-kanal"
              className="mt-0.5 w-5 h-5 accent-primary shrink-0"
              checked={werte.kanal === "email"}
              onChange={() => setz("kanal", "email")}
            />
            <span className="text-sm leading-relaxed">per E-Mail</span>
          </label>
          <label className="flex items-start gap-3 rounded-xl border border-border bg-secondary/50 p-4 cursor-pointer">
            <input
              type="radio"
              name="katalog-kanal"
              className="mt-0.5 w-5 h-5 accent-primary shrink-0"
              checked={werte.kanal === "whatsapp"}
              onChange={() => setz("kanal", "whatsapp")}
            />
            <span className="text-sm leading-relaxed">per WhatsApp</span>
          </label>
        </div>
        {werte.kanal === "whatsapp" && (
          <p className="text-xs text-muted-foreground mt-2">Für WhatsApp ist die Telefonnummer nötig.</p>
        )}
      </fieldset>

      <label className="flex items-start gap-3 rounded-xl border border-border bg-secondary/50 p-4 cursor-pointer mt-6">
        <input
          type="checkbox"
          className="mt-0.5 w-5 h-5 accent-primary shrink-0"
          checked={werte.gewerbe}
          onChange={(e) => setz("gewerbe", e.target.checked)}
        />
        <span className="text-sm leading-relaxed">
          Ich kaufe als Gewerbetreibender und möchte den Händlerkatalog. Hinweise stehen in der{" "}
          <Link to="/datenschutz" className="text-primary underline underline-offset-2">Datenschutzerklärung</Link>.
        </span>
      </label>

      {fehler && <p className="text-sm text-destructive mt-4" role="alert">{fehler}</p>}

      <button type="submit" disabled={laeuft || !werte.gewerbe} className="btn-primary w-full mt-6 disabled:opacity-50">
        {laeuft ? <><Loader2 className="w-5 h-5 animate-spin" /> Wird gesendet …</> : "Katalog anfragen"}
      </button>
    </form>
  );
}
