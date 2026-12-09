import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import {
  Search, Plus, X, Loader2, CheckCircle, ShoppingBasket, Package,
} from "lucide-react";
import { toast } from "sonner";
import { useVollerKatalog } from "@/hooks/useVollerKatalog";
import { formatPrice, type ShopifyProduct } from "@/lib/shopify";
import { useAuth } from "@/context/AuthContext";
import {
  ABO_RABATTE, PRODUKT_ABO_PREISE, MAX_PRODUKTE,
  mengenPosition, aboListeGesamt, beitragSatz, rabattGueltig,
  istWunschfarbeMenge, mengeZahl, wunschfarbeAboTitel, wunschfarbeDetail,
} from "../../shared/produktabo.js";
import { WunschfarbenLeiste, type MengenEintrag } from "@/components/WunschfarbenLeiste";
import { istAboKonfigurator } from "../../shared/abo-kategorien.js";
import { cn } from "@/lib/utils";
import { useListenRueckkehr, useListenZusatz } from "@/lib/listenRueckkehr";
import { ABO_EREIGNIS, ABO_SPEICHER, aboListeLesen } from "@/lib/aboListe";
import { AboAnmeldung } from "@/components/AboAnmeldung";
import { AboProduktKatalog } from "@/components/AboProduktKatalog";
import { AboVorschau } from "@/components/AboVorschau";
import { aboBildStil } from "../../shared/abo-bildrahmen.js";
import { gefahrstoffVonKnoten, kaufGesperrt } from "../../shared/gefahrstoff.js";
import { bildAdresse } from "../../shared/katalog-regeln.js";
import { BaldVerfuegbar, GefahrstoffKompakt } from "@/components/GefahrstoffHinweis";
import { AboLeisteMobil } from "@/components/AboLeisteMobil";
import { LAUFZEIT_KURZ_DU } from "../../shared/abo-laufzeit.js";
import { aboStufeGewaehlt, sucheAusgefuehrt, zumAboGelegt } from "@/lib/besuch";

/** Ein Produkt in der Abo-Liste — nur das Nötigste, damit es in den
 *  localStorage passt und auch ohne erneute Shop-Abfrage anzeigbar bleibt. */
export interface AboProdukt {
  art?: "einzel";
  id: string;
  handle: string;
  titel: string;
  preis: number;
  waehrung: string;
  bild?: string;
  rabatt: number;
  /** true, wenn die Varianten verschiedene Preise haben — dann „ab …“. */
  ab?: boolean;
}

/** Eine Zeile der Abo-Liste: entweder ein einzelnes Produkt oder eine
 *  Monatsmenge (Wunschfarbe, Spraydose, Lackstift). */
export type AboZeile = AboProdukt | MengenEintrag;

const istMenge = (z: AboZeile): z is MengenEintrag => (z as MengenEintrag).art === "menge";

/** Titel der Wunschfarbe folgt Stufe und Litern, auch wenn die Zeile schon in der Liste liegt. */
function anzeigeTitel(p: AboZeile): string {
  if (istMenge(p) && istWunschfarbeMenge(p)) {
    return wunschfarbeAboTitel(p.rabatt, p.menge) || p.titel;
  }
  return p.titel;
}

function mengenDetail(p: MengenEintrag): string {
  if (istWunschfarbeMenge(p)) {
    return `${wunschfarbeDetail(p.variante, p.menge)} · ${mengeZahl(p.menge)}× / Monat`;
  }
  return `${p.variante} · ${p.menge}× / Monat`;
}

const STUFEN_TEXT: Record<number, string> = {
  15: "Einstieg",
  28: "Für laufende Betriebe",
  40: "Höchstrabatt",
};

function liste_laden(): { standard: number; produkte: AboZeile[] } {
  const n = aboListeLesen();
  return { standard: n.standard, produkte: n.produkte as unknown as AboZeile[] };
}

function StufenWahl({ wert, onChange, label, knapp = false }: {
  wert: number; onChange: (n: number) => void; label: string; knapp?: boolean;
}) {
  return (
    <div role="group" aria-label={label} className="flex w-full rounded-lg border border-border overflow-hidden">
      {ABO_RABATTE.map((r) => (
        <button
          key={r}
          type="button"
          aria-pressed={wert === r}
          onClick={() => onChange(r)}
          className={cn(
            "flex-1 basis-0 min-w-0 cursor-pointer px-1 text-[11px] font-semibold text-center",
            knapp ? "min-h-10 py-1" : "min-h-[32px] py-1",
            wert === r ? "bg-primary text-primary-foreground" : "bg-card text-foreground hover:bg-primary/10"
          )}
        >
          {r}%
        </button>
      ))}
    </div>
  );
}

/** Kleinster Variantenpreis über 0, wie auf der Produktkarte. „ab“, wenn sie auseinanderliegen. */
function preisLage(p: ShopifyProduct): { preis: number; ab: boolean } {
  const betraege = (p.node.variants?.edges ?? [])
    .map((e) => parseFloat(e.node.price?.amount ?? ""))
    .filter((n) => Number.isFinite(n) && n > 0);
  if (betraege.length) {
    const min = Math.min(...betraege);
    const max = Math.max(...betraege);
    return { preis: min, ab: max - min > 0.009 };
  }
  const min = parseFloat(p.node.priceRange?.minVariantPrice?.amount ?? "");
  return { preis: Number.isFinite(min) && min > 0 ? min : 0, ab: false };
}

function alsAboProdukt(p: ShopifyProduct): AboProdukt {
  const n = p.node;
  const lage = preisLage(p);
  return {
    id: n.id,
    handle: n.handle,
    titel: n.title,
    preis: lage.preis,
    ab: lage.ab,
    waehrung: n.priceRange?.minVariantPrice?.currencyCode ?? "EUR",
    bild: n.images?.edges?.[0]?.node?.url,
    rabatt: 15,
  };
}

/** Dieselbe Rechnung wie „als Mitglied“ auf der Karte: Normalpreis × (1 − Stufe). */
function AboPreis({ normal, mitglied, ab, rabatt, beitrag, satz }: {
  normal: number; mitglied: number; ab?: boolean; rabatt: number; beitrag: number; satz?: string;
}) {
  const vor = ab ? "ab " : "";
  return (
    <div className="mt-0.5">
      <p className="text-xs leading-snug">
        <span className="text-muted-foreground line-through">{vor}{euro(normal)}</span>
        {" "}
        <span className="font-semibold text-primary">Dein Preis {vor}{euro(mitglied)} ({rabatt} %)</span>
      </p>
      <p className="text-[11px] text-muted-foreground">Abo: {euro(beitrag)} / Monat</p>
      {satz ? <p className="text-[11px] text-muted-foreground leading-snug">{satz}</p> : null}
    </div>
  );
}

const AboKarte = memo(function AboKarte({
  product,
  stufe,
  schon,
  onStufe,
  onHinzu,
  onVorschau,
}: {
  product: ShopifyProduct;
  stufe: number;
  schon: boolean;
  onStufe: (id: string, rabatt: number) => void;
  onHinzu: (product: ShopifyProduct, stufe: number) => void;
  onVorschau: (product: ShopifyProduct) => void;
}) {
  const a = alsAboProdukt(product);
  const gefahr = gefahrstoffVonKnoten(product.node);
  const gesperrt = kaufGesperrt(gefahr);
  const bild = a.bild ? bildAdresse(a.bild, 400, "webp") : "";
  return (
    <div className="h-full w-full flex flex-col rounded-lg border border-border p-1.5 lg:p-2 bg-card" data-produkt={a.handle}>
      <button
        type="button"
        className="aspect-[4/3] rounded-md bg-white overflow-hidden mb-1.5 cursor-pointer active:scale-[0.98] transition-transform"
        onClick={() => onVorschau(product)}
        aria-haspopup="dialog"
        aria-label={`Vorschau: ${a.titel}`}
      >
        {bild && (
          <img
            src={bild}
            alt=""
            className="w-full h-full object-contain object-center"
            style={aboBildStil(a.handle)}
            loading="lazy"
            decoding="async"
          />
        )}
      </button>
      <button
        type="button"
        lang="de"
        className="produkt-titel text-left cursor-pointer hover:text-primary"
        onClick={() => onVorschau(product)}
      >
        {a.titel}
      </button>
      {gefahr.ist && !gesperrt && <div className="mt-1"><GefahrstoffKompakt g={gefahr} /></div>}
      <div className="mt-auto pt-1.5 flex flex-col gap-1.5">
        {a.preis > 0 && (
          <div>
            <p className="text-[11px] text-muted-foreground line-through leading-tight">
              {formatPrice(String(a.preis), a.waehrung)}
            </p>
            <p className="text-[11px] lg:text-xs text-primary font-semibold leading-tight">
              als Mitglied {euro(a.preis * (1 - stufe / 100))}
            </p>
          </div>
        )}
        <StufenWahl
          knapp
          wert={stufe}
          label={`Rabatt für ${a.titel}`}
          onChange={(r) => onStufe(a.id, r)}
        />
        {gesperrt ? <BaldVerfuegbar /> : <button
          type="button"
          onClick={() => { if (!schon) onHinzu(product, stufe); }}
          disabled={schon}
          aria-label={schon ? `${a.titel} ist schon in der Liste` : `${a.titel} hinzufügen`}
          className={cn(
            "inline-flex items-center justify-center gap-1 rounded-lg px-2 text-[11px] lg:text-xs font-semibold transition-colors min-h-10 whitespace-nowrap",
            schon
              ? "bg-secondary text-muted-foreground cursor-default"
              : "bg-primary text-primary-foreground hover:brightness-95 cursor-pointer"
          )}
        >
          {schon ? <><CheckCircle className="w-3.5 h-3.5" /> drin</> : <><Plus className="w-3.5 h-3.5" /> Hinzufügen</>}
        </button>}
      </div>
    </div>
  );
});

function katalogHinweis(anzahl: number, suche: boolean, laedt: boolean) {
  const kern = suche
    ? (anzahl === 1 ? "1 Treffer" : `${anzahl} Treffer`)
    : (anzahl === 1 ? "1 Produkt im Shop" : `${anzahl} Produkte im Shop`);
  return laedt ? `${kern}, weitere werden geladen` : `${kern}.`;
}

const euro = (n: number) =>
  new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(n);

export function ProduktAbo({ bereich }: { bereich: "lack" | "werkstatt" }) {
  const { user, loading: kontoLaedt } = useAuth();
  const lack = bereich === "lack";
  const listenTitel = lack ? "Dein Lackierfarben-Abo" : "Dein Werkstatt-Abo";
  const rueck = useListenRueckkehr();
  const zusatz = rueck?.zusatz;
  const start = useMemo(liste_laden, []);
  const [standard, setStandard] = useState<number>(start.standard);
  const [wahl, setWahl] = useState<Record<string, number>>({});
  const [produkte, setProdukte] = useState<AboZeile[]>(start.produkte);
  const [suche, setSuche] = useState(zusatz?.q || "");
  const [suchbegriff, setSuchbegriff] = useState(zusatz?.q || "");
  const [zahlweg, setZahlweg] = useState<"gocardless" | "stripe">("gocardless");
  const [laeuft, setLaeuft] = useState(false);
  const [anmeldung, setAnmeldung] = useState(false);
  const [kategorie, setKategorie] = useState(zusatz?.kat || "alle");
  const [marke, setMarke] = useState(zusatz?.marke || "");
  const reihenAnfang = useRef(zusatz?.reihen ? { ...zusatz.reihen } : {});
  const reihenRef = useRef<Record<string, { bis: number; x: number }>>(
    zusatz?.reihen ? { ...zusatz.reihen } : {},
  );
  const reihenMarkeRef = useRef<Record<string, string>>(zusatz?.reihenMarke ? { ...zusatz.reihenMarke } : {});
  const [vorschau, setVorschau] = useState<ShopifyProduct | null>(null);
  const [blatt, setBlatt] = useState(false);
  const listeRef = useRef<HTMLDivElement>(null);
  const katalogRef = useRef<HTMLDivElement>(null);
  const [listeSichtbar, setListeSichtbar] = useState(false);
  const [katalogNah, setKatalogNah] = useState(() => Boolean(rueck));
  const produkteRef = useRef(produkte);
  produkteRef.current = produkte;
  useListenZusatz(() => ({
    kat: kategorie,
    q: suche,
    marke,
    reihen: reihenRef.current,
    reihenMarke: reihenMarkeRef.current,
  }));

  // Auswahl überlebt einen Seitenwechsel — sonst ist die Arbeit weg
  useEffect(() => {
    try {
      localStorage.setItem(ABO_SPEICHER, JSON.stringify({ standard, produkte }));
    } catch { /* privater Modus: dann eben nicht */ }
  }, [standard, produkte]);

  useEffect(() => {
    const neu = () => {
      const geladen = liste_laden();
      setStandard(geladen.standard);
      setProdukte(geladen.produkte);
    };
    window.addEventListener(ABO_EREIGNIS, neu);
    return () => window.removeEventListener(ABO_EREIGNIS, neu);
  }, []);

  // Suche erst abschicken, wenn der Kunde kurz aufhört zu tippen
  useEffect(() => {
    const t = setTimeout(() => setSuchbegriff(suche.trim()), 350);
    return () => clearTimeout(t);
  }, [suche]);

  const sucheStart = useRef(true);
  useEffect(() => {
    if (sucheStart.current) {
      sucheStart.current = false;
      return;
    }
    setKategorie("alle");
  }, [suchbegriff]);

  const sucheGemeldet = useRef<string | null>(null);
  useEffect(() => {
    if (!suchbegriff) {
      sucheGemeldet.current = "";
      return;
    }
    if (sucheGemeldet.current === suchbegriff) return;
    sucheGemeldet.current = suchbegriff;
    sucheAusgefuehrt(suchbegriff.length, "abo");
  }, [suchbegriff]);

  useEffect(() => {
    const el = listeRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([eintrag]) => setListeSichtbar(eintrag.isIntersecting),
      { threshold: 0, rootMargin: "0px 0px -72px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (produkte.length === 0) setBlatt(false);
  }, [produkte.length]);

  useEffect(() => {
    if (!blatt) return;
    const zu = (e: KeyboardEvent) => { if (e.key === "Escape") setBlatt(false); };
    document.addEventListener("keydown", zu);
    const vorher = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", zu);
      document.body.style.overflow = vorher;
    };
  }, [blatt]);

  useEffect(() => {
    if (lack || katalogNah) return;
    const el = katalogRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setKatalogNah(true);
      return;
    }
    const beobachter = new IntersectionObserver(([eintrag]) => {
      if (eintrag?.isIntersecting) setKatalogNah(true);
    }, { rootMargin: "600px 0px" });
    beobachter.observe(el);
    return () => beobachter.disconnect();
  }, [katalogNah, lack]);

  const { products: rohProdukte, isLoading, hasMore, fehler } = useVollerKatalog(lack ? "" : suchbegriff, !lack && katalogNah);
  const products = useMemo(
    () => rohProdukte.filter((p) => !istAboKonfigurator(p.node.handle)),
    [rohProdukte],
  );
  const katalogEintraege = useMemo(
    () => products.map((p) => ({ ...p.node, quelle: p })),
    [products],
  );
  const drinIds = useMemo(() => new Set(produkte.map((p) => p.id)), [produkte]);
  const onVorschau = useCallback((p: ShopifyProduct) => setVorschau(p), []);
  const stufeStand = useRef({ wahl, standard });
  stufeStand.current = { wahl, standard };
  const onStufe = useCallback((id: string, rabatt: number) => {
    const { wahl: aktuell, standard: basis } = stufeStand.current;
    const bisher = rabattGueltig(aktuell[id]) ? aktuell[id] : basis;
    if (bisher !== rabatt) aboStufeGewaehlt(rabatt);
    setWahl((alt) => (alt[id] === rabatt ? alt : { ...alt, [id]: rabatt }));
  }, []);
  const onHinzu = useCallback((p: ShopifyProduct, stufe: number) => {
    const liste = produkteRef.current;
    const neu = { ...alsAboProdukt(p), rabatt: stufe };
    if (liste.some((x) => x.id === neu.id)) return;
    if (liste.length >= MAX_PRODUKTE) {
      toast.error(`Mehr als ${MAX_PRODUKTE} Produkte gehen nicht — ruf uns an, dann machen wir es größer.`);
      return;
    }
    setProdukte((alt) => (alt.some((x) => x.id === neu.id) || alt.length >= MAX_PRODUKTE ? alt : [...alt, neu]));
    zumAboGelegt(p.node.handle);
  }, []);

  const gesamt = aboListeGesamt(produkte.map((p) => istMenge(p)
    ? { art: "menge", rabatt: p.rabatt, einzelpreis: p.einzelpreis, menge: p.menge }
    : { art: "einzel", rabatt: p.rabatt, preis: p.preis }));

  const drin = (id: string) => produkte.some((p) => p.id === id);

  function stufeVon(id: string) {
    const gewaehlt = wahl[id];
    return rabattGueltig(gewaehlt) ? gewaehlt : standard;
  }

  function hinzufuegen(p: ShopifyProduct, stufe = standard) {
    const neu = { ...alsAboProdukt(p), rabatt: stufe };
    if (drin(neu.id)) return;
    if (produkte.length >= MAX_PRODUKTE) {
      toast.error(`Mehr als ${MAX_PRODUKTE} Produkte gehen nicht — ruf uns an, dann machen wir es größer.`);
      return;
    }
    setProdukte((alt) => [...alt, neu]);
    zumAboGelegt(p.node.handle);
  }

  async function abschliessen(e: React.FormEvent) {
    e.preventDefault();
    if (!gesamt) { toast.error("Leg zuerst mindestens ein Produkt in die Liste."); return; }
    if (kontoLaedt) return;
    if (!user) { setAnmeldung(true); return; }
    const mail = user.email?.trim().toLowerCase() || "";
    if (!mail) { toast.error("Bitte E-Mail-Adresse angeben."); return; }

    setLaeuft(true);
    try {
      const { aboAbschliessen } = await import("@/lib/aboAbschluss");
      const erg = await aboAbschliessen({
        email: mail,
        zahlweg,
        price: gesamt.beitrag,
        produkte: produkte.map((p) => istMenge(p)
          ? { art: "menge" as const, id: p.id, handle: p.handle, titel: anzeigeTitel(p), variante: p.variante, lacksystem: p.lacksystem, menge: p.menge, einzelpreis: p.einzelpreis, rabatt: p.rabatt }
          : { art: "einzel" as const, id: p.id, handle: p.handle, titel: p.titel, preis: p.preis, rabatt: p.rabatt }),
      });
      if (erg.art === "anmelden") { setAnmeldung(true); return; }
      if (erg.art === "weiter") { window.location.href = erg.url; return; }
      if (erg.art === "anfrage") {
        toast.success("Anfrage gesendet! 📬", {
          description: "Wir melden uns zur Zahlung. Deine Produktliste liegt bei uns.",
        });
        return;
      }
      toast.error(erg.text);
    } finally {
      setLaeuft(false);
    }
  }

  return (
    <div className={produkte.length > 0 ? "abo-unten" : undefined}>
      {/* Rechner links, Abo-Liste rechts auf gleicher Höhe — nicht erst unter dem Katalog. */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px] gap-y-8 gap-x-6 items-start [&>*]:min-w-0">
        {/* Auf dem Handy löst sich die Spalte auf: Liste direkt unter dem Rechner, Katalog danach. */}
        <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-8">
      {lack && (
      <WunschfarbenLeiste
        rabatt={15}
        immerOffen
        onHinzufuegen={(e) => {
          if (produkte.some((p) => p.id === e.id)) {
            setProdukte((alt) => alt.map((p) => (p.id === e.id && istMenge(p) ? { ...p, menge: p.menge + e.menge } : p)));
            toast.success("Menge erhöht");
            return;
          }
          if (produkte.length >= MAX_PRODUKTE) { toast.error("Liste ist voll — ruf uns an."); return; }
          setProdukte((alt) => [...alt, e]);
          zumAboGelegt(e.handle);
        }}
      />
      )}

      {/* ── Rabattstufe, nur Werkstatt-Abo ────────────────────────────── */}
      {!lack && (
      <div id="abo-stufen" className="order-2 scroll-mt-40 lg:order-none">
        <h2 className="text-center font-display text-2xl sm:text-3xl mb-1">Werkstatt-Abo</h2>
        <p className="text-center text-sm font-semibold uppercase tracking-wide text-muted-foreground mb-4">
          Die drei Stufen
        </p>
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
          {ABO_RABATTE.map((r: number) => (
            <div
              key={r}
              className="rounded-2xl border-2 border-border bg-card px-2 py-4 sm:px-4 sm:py-5 text-center min-h-[100px]"
            >
              <span className="block font-display font-bold leading-none text-2xl sm:text-3xl text-foreground">
                {r}%
              </span>
              <span className="block text-[11px] sm:text-xs text-muted-foreground mt-1.5 leading-snug">
                {STUFEN_TEXT[r]}
              </span>
              <span className="block text-[11px] sm:text-xs font-semibold mt-1.5">
                {euro(PRODUKT_ABO_PREISE[r])} / Produkt
              </span>
            </div>
          ))}
        </div>
        <p className="text-center text-xs text-muted-foreground mt-3">
          Die Stufe wählst du direkt bei jedem Produkt.
        </p>
      </div>
      )}

        {/* ── Produkte suchen und hinzufügen ──────────────────────────── */}
        {!lack && (
        <div ref={katalogRef} className="card-tilt hover:translate-y-0 order-2 p-3 sm:p-4 lg:order-none lg:p-5">
          <h3 className="text-lg mb-1">Produkte auswählen</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Such dir die Artikel heraus, die du regelmäßig brauchst.
            {products.length > 0 && (
              <span className="block mt-1">{katalogHinweis(products.length, !!suchbegriff, hasMore || isLoading)}</span>
            )}
          </p>

          <label className="relative block mb-5">
            <span className="sr-only">Produkte suchen</span>
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input
              className="input-base pl-10"
              placeholder="Klarlack, Härter, Mikrofasertuch …"
              value={suche}
              onChange={(e) => setSuche(e.target.value)}
            />
          </label>

          {isLoading && products.length === 0 && (
            <p className="flex items-center gap-2 text-sm text-muted-foreground py-6 justify-center">
              <Loader2 className="w-4 h-4 animate-spin" /> Produkte werden geladen …
            </p>
          )}

          {suchbegriff && !isLoading && products.length === 0 && (
            <p className="text-sm text-muted-foreground py-6">
              Nichts gefunden zu „{suchbegriff}". Anderer Begriff oder ruf uns an, dann legen wir es für dich an.
            </p>
          )}

          {products.length > 0 && (
            <AboProduktKatalog
              produkte={katalogEintraege}
              kategorie={kategorie}
              onKategorie={setKategorie}
              marke={marke}
              onMarke={setMarke}
              geladen={reihenAnfang.current}
              onGeladen={(id, stand) => { reihenRef.current[id] = stand; }}
              startReihenMarke={reihenMarkeRef.current}
              onReihenMarke={(map) => { reihenMarkeRef.current = map; }}
              karte={(eintrag) => {
                const p = eintrag.quelle;
                return (
                  <AboKarte
                    product={p}
                    stufe={stufeVon(p.node.id)}
                    schon={drinIds.has(p.node.id)}
                    onStufe={onStufe}
                    onHinzu={onHinzu}
                    onVorschau={onVorschau}
                  />
                );
              }}
            />
          )}
          {(isLoading || hasMore) && products.length > 0 && (
            <p className="flex items-center gap-2 text-xs text-muted-foreground pt-3">
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Weitere Produkte …
            </p>
          )}
          {fehler && (
            <p className="text-sm text-destructive pt-3">{fehler}</p>
          )}
        </div>
        )}
        </div>

        {/* ── Abo-Liste und Rechner ───────────────────────────────────── */}
        {/* Klebt unter der fixierten Kopfzeile (Logozeile plus Kategorien). Höher als das Fenster: innen scrollen, auch über dem Cookie-Hinweis. */}
        <div
          id="abo-liste"
          ref={listeRef}
          className="order-1 space-y-4 scroll-mt-40 lg:sticky lg:top-36 lg:z-20 lg:order-none lg:max-h-[calc(100dvh-9.75rem-var(--abo-cookie,0px))] lg:overflow-y-auto lg:overscroll-y-contain"
        >
          <div className="card-tilt hover:translate-y-0 p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3 mb-4">
              <h3 className="text-lg inline-flex items-center gap-2">
                <ShoppingBasket className="w-5 h-5 text-primary" /> {listenTitel}
              </h3>
              <span className="text-sm font-semibold tabular-nums">{produkte.length}</span>
            </div>

            {produkte.length === 0 ? (
              <p className="flex items-start gap-2 text-sm text-muted-foreground py-4">
                <Package className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                {lack
                  ? "Noch nichts drin. Trag oben deinen Monatsbedarf ein und klick auf „Ins Lackierfarben-Abo“."
                  : "Noch nichts drin. Such links ein Produkt und klick auf „Hinzufügen“."}
              </p>
            ) : (
              <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                {produkte.map((p) => {
                  const rechnung = istMenge(p)
                    ? mengenPosition({ einzelpreis: p.einzelpreis, menge: p.menge, rabatt: p.rabatt })
                    : aboListeGesamt([{ art: "einzel", rabatt: p.rabatt, preis: (p as AboProdukt).preis }])?.zeilen[0] ?? null;
                  const mitglied = rechnung ? rechnung.mitglied : (p as AboProdukt).preis * (1 - p.rabatt / 100);
                  const beitrag = rechnung ? rechnung.beitrag : PRODUKT_ABO_PREISE[p.rabatt];
                  return (
                  <div key={p.id} className="flex items-center gap-3 rounded-xl bg-secondary/50 p-2.5">
                    <div className="w-12 h-12 rounded-lg bg-background shrink-0 overflow-hidden">
                      {p.bild && <img src={p.bild} alt="" className="w-full h-full object-cover" loading="lazy" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p lang="de" className="produkt-titel">{anzeigeTitel(p)}</p>
                      {istMenge(p) && (
                        <p className="text-[11px] text-muted-foreground leading-tight">
                          {mengenDetail(p)}
                        </p>
                      )}
                      <AboPreis
                        normal={rechnung ? rechnung.normal : (p as AboProdukt).preis}
                        mitglied={mitglied}
                        ab={!istMenge(p) && (p as AboProdukt).ab}
                        rabatt={p.rabatt}
                        beitrag={beitrag}
                        satz={rechnung ? beitragSatz(rechnung) : ""}
                      />
                      <div className="mt-1.5">
                        <StufenWahl
                          wert={p.rabatt}
                          label={`Rabatt für ${anzeigeTitel(p)}`}
                          onChange={(r) => {
                            if (r !== p.rabatt) aboStufeGewaehlt(r);
                            setProdukte((alt) => alt.map((x) => (x.id === p.id ? { ...x, rabatt: r } : x)));
                          }}
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setProdukte((alt) => alt.filter((x) => x.id !== p.id))}
                      aria-label={`${anzeigeTitel(p)} entfernen`}
                      className="shrink-0 w-8 h-8 rounded-lg inline-flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Live-Rechner */}
          <motion.div
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border-2 border-primary/50 bg-primary/5 p-5 sm:p-6"
          >
            <p className="text-sm text-muted-foreground">Monatlich gesamt</p>
            <p className="font-display font-bold text-3xl tabular-nums leading-none mt-1">
              {euro(gesamt?.beitrag ?? 0)} <span className="text-base font-normal text-muted-foreground">/ Monat</span>
            </p>
            <p className="text-xs text-muted-foreground mt-1.5">
              Summe der Positionen. Jede Position: 20 % der Ersparnis, mindestens 1 €, 2 € oder 3 € je nach Stufe.
            </p>
            {(gesamt?.ersparnis ?? 0) > 0 && (
              <p className="text-sm font-semibold text-red-600 mt-3">
                Du sparst ca. {euro(gesamt?.ersparnis ?? 0)} beim nächsten Einkauf dieser Liste
              </p>
            )}

            <form onSubmit={abschliessen} className="mt-5 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                {(["gocardless", "stripe"] as const).map((z) => (
                  <button
                    key={z} type="button" onClick={() => setZahlweg(z)} aria-pressed={zahlweg === z}
                    className={cn(
                      "rounded-lg border px-3 py-2 text-xs font-semibold transition-colors min-h-[40px]",
                      zahlweg === z ? "border-primary bg-primary/10 text-primary" : "border-border hover:border-primary/50"
                    )}
                  >
                    {z === "gocardless" ? "SEPA-Lastschrift" : "Karte"}
                  </button>
                ))}
              </div>
              <button
                type="submit"
                disabled={laeuft || produkte.length === 0}
                className={cn("btn-primary w-full", (laeuft || produkte.length === 0) && "opacity-50 cursor-not-allowed")}
              >
                {laeuft ? <><Loader2 className="w-5 h-5 animate-spin" /> Moment …</> : "Zahlungspflichtig bestellen"}
              </button>
            </form>

            <p className="text-xs text-muted-foreground mt-3 leading-relaxed">
              Der Rabatt gilt nur für die Produkte in dieser Liste. {LAUFZEIT_KURZ_DU} Produkte
              kannst du im Kundenkonto jederzeit tauschen.
            </p>
          </motion.div>
        </div>
      </div>
      <AboLeisteMobil
        produkte={produkte.map((p) => ({ id: p.id, titel: anzeigeTitel(p), bild: p.bild }))}
        beitrag={gesamt?.beitrag ?? 0}
        mitglied={gesamt ? Math.round(gesamt.zeilen.reduce((s, z) => s + z.mitglied, 0) * 100) / 100 : 0}
        verdeckt={listeSichtbar || blatt}
        onAnsehen={() => setBlatt(true)}
      />
      {blatt && createPortal(
        <div className="lg:hidden fixed inset-0 z-[45] flex items-end">
          <button type="button" className="absolute inset-0 bg-black/50" aria-label="Schließen" onClick={() => setBlatt(false)} />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="abo-blatt-titel"
            className="relative flex max-h-[88vh] w-full flex-col rounded-t-3xl bg-background shadow-2xl"
            style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + var(--abo-cookie, 0px))" }}
          >
            <div className="flex items-center justify-between gap-3 px-4 pt-4 pb-2">
              <h3 id="abo-blatt-titel" className="text-lg inline-flex items-center gap-2">
                <ShoppingBasket className="w-5 h-5 text-primary" /> {listenTitel}
              </h3>
              <button
                type="button"
                onClick={() => setBlatt(false)}
                aria-label="Abo-Liste schließen"
                className="w-11 h-11 rounded-full border border-border inline-flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-y-auto px-4 pb-4 space-y-3">
              {produkte.map((p) => {
                const rechnung = istMenge(p)
                  ? mengenPosition({ einzelpreis: p.einzelpreis, menge: p.menge, rabatt: p.rabatt })
                  : aboListeGesamt([{ art: "einzel", rabatt: p.rabatt, preis: (p as AboProdukt).preis }])?.zeilen[0] ?? null;
                const beitrag = rechnung ? rechnung.beitrag : PRODUKT_ABO_PREISE[p.rabatt];
                return (
                  <div key={p.id} className="flex items-center gap-3 rounded-xl bg-secondary/50 p-2.5">
                    <div className="w-12 h-12 rounded-lg bg-background shrink-0 overflow-hidden">
                      {p.bild && <img src={p.bild} alt="" className="w-full h-full object-cover" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p lang="de" className="produkt-titel">{anzeigeTitel(p)}</p>
                      {istMenge(p) && (
                        <p className="text-[11px] text-muted-foreground leading-tight">{mengenDetail(p)}</p>
                      )}
                      <AboPreis
                        normal={rechnung ? rechnung.normal : (p as AboProdukt).preis}
                        mitglied={rechnung ? rechnung.mitglied : (p as AboProdukt).preis * (1 - p.rabatt / 100)}
                        ab={!istMenge(p) && (p as AboProdukt).ab}
                        rabatt={p.rabatt}
                        beitrag={beitrag}
                        satz={rechnung ? beitragSatz(rechnung) : ""}
                      />
                      <div className="mt-1.5">
                        <StufenWahl
                          wert={p.rabatt}
                          label={`Rabatt für ${anzeigeTitel(p)}`}
                          onChange={(r) => {
                            if (r !== p.rabatt) aboStufeGewaehlt(r);
                            setProdukte((alt) => alt.map((x) => (x.id === p.id ? { ...x, rabatt: r } : x)));
                          }}
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setProdukte((alt) => alt.filter((x) => x.id !== p.id))}
                      aria-label={`${anzeigeTitel(p)} entfernen`}
                      className="shrink-0 w-11 h-11 rounded-lg inline-flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
              <form onSubmit={abschliessen} className="rounded-2xl border-2 border-primary/50 bg-primary/5 p-4 space-y-3">
                <p className="text-sm text-muted-foreground">Monatlich gesamt</p>
                <p className="font-display font-bold text-2xl tabular-nums leading-none">
                  {euro(gesamt?.beitrag ?? 0)} <span className="text-base font-normal text-muted-foreground">/ Monat</span>
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {(["gocardless", "stripe"] as const).map((z) => (
                    <button
                      key={z} type="button" onClick={() => setZahlweg(z)} aria-pressed={zahlweg === z}
                      className={cn(
                        "rounded-lg border px-3 py-2 text-xs font-semibold min-h-11",
                        zahlweg === z ? "border-primary bg-primary/10 text-primary" : "border-border"
                      )}
                    >
                      {z === "gocardless" ? "SEPA-Lastschrift" : "Karte"}
                    </button>
                  ))}
                </div>
                <button
                  type="submit"
                  disabled={laeuft || produkte.length === 0}
                  className={cn("btn-primary w-full", (laeuft || produkte.length === 0) && "opacity-50 cursor-not-allowed")}
                >
                  {laeuft ? <><Loader2 className="w-5 h-5 animate-spin" /> Moment …</> : "Zahlungspflichtig bestellen"}
                </button>
              </form>
            </div>
          </div>
        </div>,
        document.body,
      )}
      <AboAnmeldung offen={anmeldung} onZu={() => setAnmeldung(false)} />
      {vorschau && (
        <AboVorschau
          produkt={vorschau}
          stufe={stufeVon(vorschau.node.id)}
          schon={drin(vorschau.node.id)}
          misch={false}
          onStufe={(r) => setWahl((alt) => ({ ...alt, [vorschau.node.id]: r }))}
          onHinzu={() => {
            if (!drin(vorschau.node.id)) hinzufuegen(vorschau, stufeVon(vorschau.node.id));
          }}
          onZu={() => setVorschau(null)}
        />
      )}
    </div>
  );
}
