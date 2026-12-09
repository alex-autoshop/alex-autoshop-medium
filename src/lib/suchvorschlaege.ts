import { useEffect, useMemo, useState } from "react";
import { namenTreffer, ordneTreffer } from "../../shared/shop-suche.js";
import { markenSlug } from "../../shared/kundenmarke.js";
import { BRAND_ORDER } from "@/lib/marken";
import { istAusgeblendet } from "@/lib/ausgeblendet";
import {
  kategoriePfad,
  menueKinder,
  SHOP_CATEGORIES,
  unterkategoriePfad,
} from "@/lib/shopCategories";
import { type ShopifyProduct } from "@/lib/shopify";
import { useProduktIndex } from "@/lib/produktIndex";

export interface SuchZeile {
  art: "marke" | "kategorie" | "produkt" | "alle";
  id: string;
  label: string;
  href?: string;
  preis?: string;
  bild?: string;
  ab?: boolean;
}

const MARKEN = BRAND_ORDER.map((b) => ({ name: b.brand }));

const KATEGORIEN = SHOP_CATEGORIES.flatMap((main) => [
  { name: main.label, href: kategoriePfad(main.handle) },
  ...menueKinder(main.children).map((sub) => ({ name: sub.label, href: unterkategoriePfad(sub) })),
]);

function preisText(amount: string, currency: string) {
  const n = Number(amount);
  if (!Number.isFinite(n)) return "";
  try {
    return new Intl.NumberFormat("de-DE", { style: "currency", currency: currency || "EUR" }).format(n);
  } catch {
    return `${n.toFixed(2).replace(".", ",")} €`;
  }
}

function zeigbar(p: ShopifyProduct) {
  const n = p?.node;
  if (!n?.handle || !n.title || istAusgeblendet(n.handle)) return false;
  const text = `${n.title} ${n.productType || ""} ${(n.tags || []).join(" ")}`;
  if (/teileb[oö]rse/i.test(text) || /\bempfehlung\b/i.test(text)) return false;
  return true;
}

export function baueVorschlaege(products: ShopifyProduct[], query: string): SuchZeile[] {
  const q = query.trim();
  if (q.length < 2) return [];
  const facetten: SuchZeile[] = [
    ...namenTreffer(q, MARKEN).map((m) => ({
      art: "marke" as const,
      id: `marke:${markenSlug(m.name)}`,
      label: m.name,
      href: `/marken/${markenSlug(m.name)}`,
    })),
    ...namenTreffer(q, KATEGORIEN).map((k) => ({
      art: "kategorie" as const,
      id: `kat:${k.href}`,
      label: k.name,
      href: k.href,
    })),
  ].slice(0, 3);

  const produkte = ordneTreffer(products.filter(zeigbar), q).slice(0, 8).map((p) => {
    const n = p.node;
    const preis = n.priceRange?.minVariantPrice;
    const betrag = preis?.amount ? preisText(preis.amount, preis.currencyCode || "EUR") : "";
    return {
      art: "produkt" as const,
      id: n.id || n.handle,
      label: n.title,
      href: `/produkt/${n.handle}`,
      preis: betrag,
      bild: n.images?.edges?.[0]?.node?.url || "",
      ab: (n.variants?.edges?.length || 0) > 1,
    };
  });

  return [
    ...facetten,
    ...produkte,
    { art: "alle", id: "alle", label: `Alle Ergebnisse für „${q}“` },
  ];
}

/** Vorschläge erst nach einer kurzen Pause, die Liste selbst bleibt im Speicher. */
export function useSuchvorschlaege(live: string) {
  const [anfrage, setAnfrage] = useState("");
  const katalog = useProduktIndex();

  useEffect(() => {
    const wert = live.trim();
    if (wert.length < 2) {
      setAnfrage("");
      return;
    }
    const t = window.setTimeout(() => setAnfrage(wert), 200);
    return () => window.clearTimeout(t);
  }, [live]);

  const eintraege = useMemo(
    () => baueVorschlaege(katalog.products, anfrage),
    [katalog.products, anfrage],
  );

  return {
    anfrage,
    eintraege,
    laedt: katalog.isLoading && katalog.products.length === 0 && live.trim().length >= 2,
  };
}
