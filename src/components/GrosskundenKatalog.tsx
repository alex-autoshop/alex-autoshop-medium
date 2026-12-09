import { useEffect, useMemo, useState, type ReactNode } from "react";
import { FileDown, Loader2, Search, ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { kollektionDirekt } from "@/lib/katalog";
import { brandOf } from "@/lib/marken";
import { SHOP_INFO } from "@/data/shopInfo";
import { cn } from "@/lib/utils";
import {
  KATALOG_GRUPPEN,
  PALETTE_HINWEIS,
  STAFFEL_HINWEIS,
  ZAHLUNG_ERST,
  ZAHLUNG_STAMM,
  einordnen,
  euro,
  findeArtikel,
  katalogKollektionen,
  kundenArtikelnummer,
  markeSichtbar,
  nettoAusBrutto,
  preisNachStaffel,
  staffelProzent,
  staffelZeilen,
} from "../../shared/grosskunden.js";

interface Variante {
  id: string;
  title?: string;
  sku?: string | null;
  barcode?: string | null;
  price: { amount: string; currencyCode: string };
  availableForSale?: boolean;
}

interface Produkt {
  node: {
    id: string;
    title: string;
    handle: string;
    vendor?: string;
    tags?: string[];
    productType?: string;
    grosskundenSammlung?: string;
    images?: { edges: Array<{ node: { url: string; altText?: string | null } }> };
    variants?: { edges: Array<{ node: Variante }> };
    collections?: { edges: Array<{ node: { handle: string } }> };
  };
}

interface Zeile {
  key: string;
  produkt: Produkt;
  variante: Variante;
  titel: string;
  nummer: string;
  gruppe: string;
  gruppenId: string;
  profil: string;
  netto: number;
  marke: string;
  bild: string;
}

function zeilenAus(produkte: Produkt[]): Zeile[] {
  const aus: Zeile[] = [];
  const gesehen = new Set<string>();
  const rang: Record<string, number> = { lack: 0, verbrauch: 1, pflege: 2 };
  for (const produkt of produkte) {
    const ein = einordnen(produkt);
    if (!ein.katalog || !ein.profil || !ein.gruppe) continue;
    const kanten = produkt.node.variants?.edges || [];
    const varianten = kanten.length ? kanten.map((k) => k.node) : [];
    const mehr = varianten.length > 1;
    for (const variante of varianten) {
      const netto = nettoAusBrutto(variante.price?.amount);
      if (netto == null || !variante.id) continue;
      const key = variante.id;
      const markeRoh = brandOf(produkt);
      const zeile: Zeile = {
        key,
        produkt,
        variante,
        titel: mehr && variante.title && variante.title !== "Default Title"
          ? `${produkt.node.title} — ${variante.title}`
          : produkt.node.title,
        nummer: kundenArtikelnummer(variante.sku, variante.barcode),
        gruppe: ein.label,
        gruppenId: ein.gruppe,
        profil: ein.profil,
        netto,
        marke: markeSichtbar(markeRoh) ? markeRoh : "",
        bild: produkt.node.images?.edges?.[0]?.node?.url || "",
      };
      const alt = aus.find((z) => z.key === key);
      if (gesehen.has(key) && alt && (rang[zeile.gruppenId] ?? 9) >= (rang[alt.gruppenId] ?? 9)) continue;
      if (alt) {
        const index = aus.indexOf(alt);
        aus.splice(index, 1);
      }
      gesehen.add(key);
      aus.push(zeile);
    }
  }
  aus.sort((a, b) => a.titel.localeCompare(b.titel, "de"));
  return aus;
}

function fuerWerkzeug(zeilen: Zeile[]) {
  const nachProdukt = new Map<string, Produkt>();
  for (const zeile of zeilen) {
    const vorhanden = nachProdukt.get(zeile.produkt.node.id);
    const kante = {
      node: { ...zeile.variante, sku: zeile.nummer },
    };
    if (!vorhanden) {
      nachProdukt.set(zeile.produkt.node.id, {
        node: {
          ...zeile.produkt.node,
          vendor: undefined,
          variants: { edges: [kante] },
        },
      });
    } else {
      vorhanden.node.variants?.edges?.push(kante);
    }
  }
  return [...nachProdukt.values()];
}

export default function GrosskundenKatalog({ vorschau = false }: { vorschau?: boolean }) {
  const { user, session } = useAuth();
  const [produkte, setProdukte] = useState<Produkt[]>([]);
  const [laedt, setLaedt] = useState(true);
  const [fehler, setFehler] = useState("");
  const [gruppe, setGruppe] = useState("alle");
  const [marke, setMarke] = useState("");
  const [suche, setSuche] = useState("");
  const [sichtbarBis, setSichtbarBis] = useState(40);
  const [mengen, setMengen] = useState<Record<string, number>>({});
  const [paletten, setPaletten] = useState<Record<string, boolean>>({});
  const [korb, setKorb] = useState<string[]>([]);
  const [plz, setPlz] = useState("");
  const [sendet, setSendet] = useState(false);
  const [schnell, setSchnell] = useState({ code: "", menge: 1 });
  const [werkzeuge, setWerkzeuge] = useState(false);

  useEffect(() => {
    let lebt = true;
    const jobs = katalogKollektionen();
    const gefunden: Produkt[] = [];
    let cursor = 0;
    const worker = async () => {
      while (cursor < jobs.length) {
        const job = jobs[cursor];
        cursor += 1;
        try {
          let after: string | null = null;
          for (let seite = 0; seite < 6; seite += 1) {
            const daten = await kollektionDirekt(job.handle, 100, after);
            const collection = daten?.data?.collection as {
              products?: {
                edges?: Array<{ node?: Produkt["node"] }>;
                pageInfo?: { hasNextPage?: boolean; endCursor?: string | null };
              };
            } | null;
            if (!collection) break;
            for (const kante of collection.products?.edges || []) {
              if (!kante?.node?.id) continue;
              gefunden.push({
                node: {
                  ...kante.node,
                  grosskundenSammlung: job.handle,
                  collections: kante.node.collections?.edges?.length
                    ? kante.node.collections
                    : { edges: [{ node: { handle: job.handle } }] },
                },
              });
            }
            const info = collection.products?.pageInfo;
            if (!info?.hasNextPage || !info.endCursor) break;
            after = info.endCursor;
          }
          if (lebt) {
            setProdukte(gefunden.slice());
            setLaedt(false);
          }
        } catch {
          if (lebt) setFehler("Ein Teil des Katalogs konnte nicht geladen werden.");
        }
      }
    };
    Promise.all([worker(), worker(), worker()]).finally(() => {
      if (!lebt) return;
      setProdukte(gefunden.slice());
      setLaedt(false);
    });
    return () => { lebt = false; };
  }, []);

  const zeilen = useMemo(() => zeilenAus(produkte), [produkte]);
  const marken = useMemo(() => {
    const zaehler = new Map<string, number>();
    for (const zeile of zeilen) {
      if (!zeile.marke) continue;
      if (gruppe !== "alle" && zeile.gruppenId !== gruppe) continue;
      zaehler.set(zeile.marke, (zaehler.get(zeile.marke) || 0) + 1);
    }
    return [...zaehler.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "de"));
  }, [zeilen, gruppe]);

  const gefiltert = useMemo(() => {
    const worte = suche.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return zeilen.filter((zeile) => {
      if (gruppe !== "alle" && zeile.gruppenId !== gruppe) return false;
      if (marke && zeile.marke !== marke) return false;
      if (!worte.length) return true;
      const text = `${zeile.titel} ${zeile.nummer} ${zeile.marke}`.toLowerCase();
      return worte.every((wort) => text.includes(wort));
    });
  }, [zeilen, gruppe, marke, suche]);

  const gezeigt = gefiltert.slice(0, sichtbarBis);
  const werkzeugProdukte = useMemo(() => fuerWerkzeug(zeilen), [zeilen]);

  const mengeVon = (key: string) => mengen[key] ?? 1;
  const paletteVon = (zeile: Zeile) => paletten[zeile.key] === true && zeile.profil === "verbrauch";

  const dazu = (zeile: Zeile, menge = mengeVon(zeile.key)) => {
    setMengen((alt) => ({ ...alt, [zeile.key]: menge }));
    setKorb((alt) => (alt.includes(zeile.key) ? alt : [...alt, zeile.key]));
    toast.success(`${menge}× ${zeile.titel} in der Anfrage`);
  };

  const schnellDazu = () => {
    const treffer = findeArtikel(werkzeugProdukte, schnell.code);
    if (!treffer?.variant?.id) {
      toast.error("Artikel nicht gefunden", { description: "Bitte Artikelnummer oder Name aus diesem Katalog prüfen." });
      return;
    }
    const zeile = zeilen.find((z) => z.key === treffer.variant?.id) || zeilen.find((z) => z.produkt.node.handle === treffer.product.node.handle);
    if (!zeile) {
      toast.error("Dieser Artikel hat keine Staffel.");
      return;
    }
    dazu(zeile, Math.max(1, schnell.menge));
    setSchnell({ code: "", menge: 1 });
  };

  const pdf = async () => {
    const { katalogPdf } = await import("../../shared/grosskunden-pdf.js");
    const pdfBytes = katalogPdf(gefiltert.map((zeile) => ({
      titel: zeile.titel,
      nummer: zeile.nummer,
      gruppe: zeile.gruppe,
      netto: zeile.netto,
      staffel: staffelZeilen(zeile.profil).map((stufe) => ({
        label: stufe.label,
        prozent: stufe.prozent,
        preis: preisNachStaffel(zeile.netto, stufe.prozent) || zeile.netto,
      })),
    })), { stand: new Date() });
    const puffer = new ArrayBuffer(pdfBytes.byteLength);
    new Uint8Array(puffer).set(pdfBytes);
    const blob = new Blob([puffer], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const tag = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `grosskunden-katalog-${tag}.pdf`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const absenden = async () => {
    if (vorschau || !session?.access_token) {
      toast.error("Die Anfrage geht nur mit einem freigegebenen Konto.");
      return;
    }
    if (!/^\d{5}$/.test(plz)) {
      toast.error("Bitte eine deutsche Postleitzahl angeben.");
      return;
    }
    const positionen = korb
      .map((key) => zeilen.find((z) => z.key === key))
      .filter((z): z is Zeile => !!z)
      .map((zeile) => ({
        variantId: zeile.variante.id,
        menge: mengeVon(zeile.key),
        palette: paletteVon(zeile),
      }));
    if (!positionen.length) {
      toast.error("Noch keine Artikel in der Anfrage.");
      return;
    }
    setSendet(true);
    try {
      const antwort = await fetch("/api/grosskunden", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ aktion: "palette", plz, positionen }),
      });
      const daten = await antwort.json().catch(() => ({}));
      if (!antwort.ok) {
        toast.error(typeof daten.error === "string" ? daten.error : "Die Anfrage konnte nicht gesendet werden.");
        return;
      }
      toast.success("Palettenanfrage ist raus", { description: typeof daten.hinweis === "string" ? daten.hinweis : PALETTE_HINWEIS });
      setKorb([]);
    } catch {
      toast.error("Die Anfrage konnte nicht gesendet werden. Bitte anrufen: 0202 82690.");
    } finally {
      setSendet(false);
    }
  };

  return (
    <div className="container py-10 sm:py-14">
      <p className="text-primary font-semibold uppercase tracking-wide text-sm mb-3">Nettopreise für dein Gewerbekonto</p>
      <h1 className="text-3xl sm:text-5xl mb-4">Großkunden-Katalog</h1>
      <p className="text-muted-foreground max-w-3xl leading-relaxed">{STAFFEL_HINWEIS}</p>
      <p className="text-sm mt-3 max-w-3xl leading-relaxed">{ZAHLUNG_ERST} {ZAHLUNG_STAMM}</p>
      {vorschau && (
        <p className="mt-4 rounded-xl border border-border bg-secondary px-4 py-3 text-sm">
          Lokale Ansicht ohne Freigabe. Im Konto ist der Katalog erst nach der Prüfung sichtbar.
        </p>
      )}

      <div className="mt-8 flex flex-wrap gap-2">
        <Filter aktiv={gruppe === "alle"} onClick={() => { setGruppe("alle"); setMarke(""); setSichtbarBis(40); }}>Alle</Filter>
        {KATALOG_GRUPPEN.map((eintrag) => (
          <Filter
            key={eintrag.id}
            aktiv={gruppe === eintrag.id}
            onClick={() => { setGruppe(eintrag.id); setMarke(""); setSichtbarBis(40); }}
          >
            {eintrag.label}
          </Filter>
        ))}
      </div>

      {marken.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          <Filter aktiv={!marke} onClick={() => setMarke("")}>Alle Marken</Filter>
          {marken.map(([name, anzahl]) => (
            <Filter key={name} aktiv={marke === name} onClick={() => setMarke(marke === name ? "" : name)}>
              {name} <span className="text-muted-foreground font-normal">{anzahl}</span>
            </Filter>
          ))}
        </div>
      )}

      <div className="mt-6 grid lg:grid-cols-[1fr_280px] gap-3">
        <label className="relative block">
          <span className="sr-only">Artikel suchen</span>
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            value={suche}
            onChange={(e) => { setSuche(e.target.value); setSichtbarBis(40); }}
            placeholder="Name oder Artikelnummer"
            className="input-base pl-10"
          />
        </label>
        <button type="button" onClick={pdf} disabled={!gefiltert.length} className="btn-outline disabled:opacity-50">
          <FileDown className="w-4 h-4" /> PDF dieser Auswahl
        </button>
      </div>

      <form
        className="mt-4 rounded-2xl border border-border bg-card p-4 flex flex-wrap items-end gap-3"
        onSubmit={(e) => { e.preventDefault(); schnellDazu(); }}
      >
        <label className="flex-1 min-w-[200px]">
          <span className="block text-sm font-semibold mb-1.5">Schnellerfassung</span>
          <input
            value={schnell.code}
            onChange={(e) => setSchnell((alt) => ({ ...alt, code: e.target.value }))}
            placeholder="Artikelnummer und Menge"
            className="input-base"
          />
        </label>
        <label>
          <span className="block text-sm font-semibold mb-1.5">Menge</span>
          <input
            type="number"
            min={1}
            value={schnell.menge}
            onChange={(e) => setSchnell((alt) => ({ ...alt, menge: Math.max(1, Number(e.target.value) || 1) }))}
            className="input-base w-24"
          />
        </label>
        <button type="submit" className="btn-primary">In die Anfrage</button>
      </form>

      {laedt && (
        <p className="mt-8 flex items-center gap-2 text-muted-foreground">
          <Loader2 className="w-4 h-4 animate-spin" /> Katalog wird geladen …
        </p>
      )}
      {fehler && <p className="mt-4 text-sm text-destructive">{fehler}</p>}
      {!laedt && gefiltert.length === 0 && (
        <p className="mt-8 text-muted-foreground">In dieser Auswahl ist gerade nichts.</p>
      )}

      <div className="mt-6 space-y-3">
        {gezeigt.map((zeile) => {
          const menge = mengeVon(zeile.key);
          const palette = paletteVon(zeile);
          const prozent = staffelProzent(zeile.profil, menge, palette);
          const stueck = preisNachStaffel(zeile.netto, prozent) || zeile.netto;
          return (
            <article key={zeile.key} className="rounded-2xl border border-border bg-card p-4 flex flex-col sm:flex-row gap-4">
              {zeile.bild ? (
                <img src={zeile.bild} alt="" className="w-20 h-20 object-contain bg-white rounded-xl border border-border/60 p-1 shrink-0" />
              ) : (
                <div className="w-20 h-20 rounded-xl bg-secondary shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-primary">{zeile.gruppe}{zeile.marke ? ` · ${zeile.marke}` : ""}</p>
                <h2 className="text-lg leading-snug">{zeile.titel}</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  Artikelnr. {zeile.nummer || "—"}
                  {!zeile.variante.availableForSale && " · gerade nicht auf Lager"}
                </p>
                <p className="mt-2 font-bold tabular-nums">
                  {euro(stueck)} <span className="text-xs font-normal text-muted-foreground">netto{prozent ? ` · ${prozent} %` : ""}</span>
                </p>
                <ul className="mt-2 text-xs text-muted-foreground grid sm:grid-cols-2 gap-x-4">
                  {staffelZeilen(zeile.profil).map((stufe) => (
                    <li key={stufe.label}>
                      {stufe.label}: {stufe.prozent} % · {euro(preisNachStaffel(zeile.netto, stufe.prozent) || zeile.netto)}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex sm:flex-col items-center gap-2 shrink-0">
                <input
                  type="number"
                  min={1}
                  aria-label={`Menge für ${zeile.titel}`}
                  value={menge}
                  onChange={(e) => setMengen((alt) => ({ ...alt, [zeile.key]: Math.max(1, Number(e.target.value) || 1) }))}
                  className="input-base w-20 text-center"
                />
                {zeile.profil === "verbrauch" && (
                  <label className="text-xs flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={paletten[zeile.key] === true}
                      onChange={(e) => setPaletten((alt) => ({ ...alt, [zeile.key]: e.target.checked }))}
                    />
                    Palette
                  </label>
                )}
                <button type="button" onClick={() => dazu(zeile)} className="btn-primary text-sm px-3 py-2 min-h-0">
                  <ShoppingCart className="w-4 h-4" /> Dazu
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {gefiltert.length > gezeigt.length && (
        <button type="button" onClick={() => setSichtbarBis((n) => n + 40)} className="btn-outline mt-4">
          Weitere Artikel
        </button>
      )}

      <section className="mt-10 rounded-2xl border border-border bg-card p-5">
        <h2 className="text-xl mb-1">Palettenanfrage</h2>
        <p className="text-sm text-muted-foreground mb-4">{PALETTE_HINWEIS} {ZAHLUNG_ERST} {ZAHLUNG_STAMM}</p>
        {korb.length === 0 ? (
          <p className="text-sm text-muted-foreground">Noch keine Position. Artikel oben dazunehmen oder per Artikelnummer erfassen.</p>
        ) : (
          <ul className="text-sm space-y-1 mb-4">
            {korb.map((key) => {
              const zeile = zeilen.find((z) => z.key === key);
              if (!zeile) return null;
              const palette = paletteVon(zeile);
              const prozent = staffelProzent(zeile.profil, mengeVon(key), palette);
              return (
                <li key={key} className="flex justify-between gap-3">
                  <span className="min-w-0 truncate">{mengeVon(key)}× {zeile.titel}{palette ? " · Palette" : ""}</span>
                  <span className="tabular-nums shrink-0">{prozent} % · {euro(preisNachStaffel(zeile.netto, prozent) || zeile.netto)}</span>
                </li>
              );
            })}
          </ul>
        )}
        <div className="flex flex-wrap gap-2 items-end">
          <label>
            <span className="block text-sm font-semibold mb-1.5">Liefer-PLZ</span>
            <input value={plz} onChange={(e) => setPlz(e.target.value)} inputMode="numeric" maxLength={5} className="input-base w-32" placeholder="42277" />
          </label>
          <button type="button" onClick={absenden} disabled={sendet || korb.length === 0} className="btn-primary disabled:opacity-50">
            {sendet ? <Loader2 className="w-4 h-4 animate-spin" /> : "Palettenanfrage senden"}
          </button>
          <a className="text-sm font-semibold text-primary self-center" href={`tel:${SHOP_INFO.phoneIntl}`}>{SHOP_INFO.phone}</a>
        </div>
      </section>

      {user && (
        <details className="mt-8 rounded-2xl border border-border bg-card p-5" onToggle={(e) => setWerkzeuge((e.target as HTMLDetailsElement).open)}>
          <summary className="cursor-pointer font-semibold">Nachbestellen, Schnellerfassung und Bestelllisten</summary>
          <p className="text-sm text-muted-foreground mt-3 mb-4">
            Diese Werkzeuge legen in den normalen Warenkorb. Dort gilt der Shop-Preis inklusive MwSt., ohne Staffel.
            Die Staffel läuft über die Palettenanfrage.
          </p>
          {werkzeuge && <WerkzeugBlock userId={user.id} produkte={werkzeugProdukte} laedt={laedt} />}
        </details>
      )}
    </div>
  );
}

function Filter({ aktiv, onClick, children }: { aktiv: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "px-3 py-1.5 rounded-full border text-sm font-semibold",
        aktiv ? "bg-primary text-primary-foreground border-primary" : "border-border bg-card hover:border-primary/50",
      )}
    >
      {children}
    </button>
  );
}

function WerkzeugBlock({
  userId,
  produkte,
  laedt,
}: {
  userId: string;
  produkte: Produkt[];
  laedt: boolean;
}) {
  const [teile, setTeile] = useState<null | typeof import("@/components/B2BTools")>(null);
  useEffect(() => {
    let lebt = true;
    import("@/components/B2BTools").then((mod) => { if (lebt) setTeile(mod); });
    return () => { lebt = false; };
  }, []);
  if (!teile) return <p className="text-sm text-muted-foreground">Wird geladen …</p>;
  const { MeineArtikel, Schnellerfassung, Bestelllisten } = teile;
  return (
    <div className="space-y-8">
      <MeineArtikel userId={userId} discount={0} />
      <Schnellerfassung products={produkte as never} discount={0} isLoading={laedt} />
      <Bestelllisten userId={userId} discount={0} />
    </div>
  );
}
