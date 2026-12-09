import { useEffect } from "react";
import { Link } from "react-router-dom";
import { bildAdresse } from "../../shared/katalog-regeln.js";
import { type SuchZeile } from "@/lib/suchvorschlaege";
import { cn } from "@/lib/utils";

const KOPF: Record<SuchZeile["art"], string> = {
  marke: "Marken",
  kategorie: "Kategorien",
  produkt: "Produkte",
  alle: "",
};

export function Suchvorschlaege({
  id,
  eintraege,
  laedt,
  aktiv,
  onAktiv,
  onBeruehren,
  onSchliessen,
  onAlle,
}: {
  id: string;
  eintraege: SuchZeile[];
  laedt: boolean;
  aktiv: number;
  onAktiv: (index: number) => void;
  /** Hält das Feld fokussiert, bis der Tipp auf dem iPhone ankommt. */
  onBeruehren: () => void;
  onSchliessen: () => void;
  onAlle: () => void;
}) {
  useEffect(() => {
    if (aktiv < 0) return;
    document.getElementById(`${id}-opt-${aktiv}`)?.scrollIntoView({ block: "nearest" });
  }, [aktiv, id]);

  const hatProdukt = eintraege.some((e) => e.art === "produkt");

  return (
    <div
      id={id}
      role="listbox"
      aria-label="Suchvorschläge"
      className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xl"
    >
      <div className="max-h-[min(24rem,45dvh)] overflow-y-auto overscroll-contain py-1">
        {laedt && !hatProdukt && (
          <p className="px-3 py-3 text-sm text-muted-foreground">Produkte werden geladen …</p>
        )}
        {eintraege.map((eintrag, index) => {
          const kopf = KOPF[eintrag.art];
          const vorher = index > 0 ? eintraege[index - 1].art : "";
          const zeigen = Boolean(kopf) && eintrag.art !== vorher;
          const gewaehlt = index === aktiv;
          const klasse = cn(
            "flex w-full items-center gap-3 px-3 text-left min-h-12",
            eintrag.art === "produkt" ? "py-1.5" : "py-2",
            gewaehlt ? "bg-primary/10 text-foreground" : "hover:bg-muted/70 active:bg-primary/10",
          );
          const inhalt = eintrag.art === "produkt" ? (
            <>
              {eintrag.bild ? (
                <img
                  src={bildAdresse(eintrag.bild, 96, "webp")}
                  alt=""
                  width={44}
                  height={44}
                  className="h-11 w-11 shrink-0 rounded-lg border border-border/60 bg-white object-contain p-0.5"
                />
              ) : (
                <span className="h-11 w-11 shrink-0 rounded-lg bg-muted" />
              )}
              <span className="min-w-0 flex-1 text-sm font-semibold leading-snug line-clamp-2">{eintrag.label}</span>
              {eintrag.preis && (
                <span className="shrink-0 text-sm font-semibold tabular-nums">
                  {eintrag.ab ? `Ab ${eintrag.preis}` : eintrag.preis}
                </span>
              )}
            </>
          ) : (
            <span className={cn("min-w-0 flex-1 text-sm", eintrag.art === "alle" ? "font-semibold text-primary" : "font-medium")}>
              {eintrag.label}
            </span>
          );

          return (
            <div key={eintrag.id}>
              {zeigen && (
                <p className="px-3 pt-2 pb-0.5 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                  {kopf}
                </p>
              )}
              {eintrag.art === "alle" && !laedt && !hatProdukt && (
                <p className="px-3 py-2 text-sm text-muted-foreground">Keine passenden Produkte</p>
              )}
              {eintrag.art === "alle" && <div className="mx-3 my-1 h-px bg-border/70" />}
              {eintrag.href ? (
                <Link
                  id={`${id}-opt-${index}`}
                  role="option"
                  aria-selected={gewaehlt}
                  to={eintrag.href}
                  onPointerDown={onBeruehren}
                  onMouseEnter={() => onAktiv(index)}
                  onClick={onSchliessen}
                  className={klasse}
                >
                  {inhalt}
                </Link>
              ) : (
                <button
                  id={`${id}-opt-${index}`}
                  type="button"
                  role="option"
                  aria-selected={gewaehlt}
                  onPointerDown={onBeruehren}
                  onMouseEnter={() => onAktiv(index)}
                  onClick={onAlle}
                  className={klasse}
                >
                  {inhalt}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
