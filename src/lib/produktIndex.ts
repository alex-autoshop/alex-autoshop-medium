import { useEffect, useState } from "react";
import { type ShopifyProduct } from "@/lib/shopify";
import { produkteHolen } from "@/lib/katalog";

/**
 * Der ganze Katalog, einmal pro Sitzung.
 * Suche und Vorschläge lesen nur noch diese Liste — nicht bei jedem Tastendruck.
 */
let stand: ShopifyProduct[] | null = null;
let lauf: Promise<ShopifyProduct[]> | null = null;

async function alleProdukte() {
  const alle: ShopifyProduct[] = [];
  const gesehen = new Set<string>();
  let after: string | null = null;
  for (let seite = 0; seite < 40; seite++) {
    const data = await produkteHolen({ first: 100, after });
    const kante = data?.data?.products;
    const edges = (kante?.edges ?? []) as ShopifyProduct[];
    if (!edges.length) break;
    for (const p of edges) {
      const id = p?.node?.id;
      if (!id || gesehen.has(id)) continue;
      gesehen.add(id);
      alle.push(p);
    }
    const info = kante?.pageInfo;
    const cursor = info?.endCursor ?? null;
    if (!info?.hasNextPage || !cursor || cursor === after) break;
    after = cursor;
  }
  return alle;
}

export function katalogIndexLaden() {
  if (stand) return Promise.resolve(stand);
  if (!lauf) {
    lauf = alleProdukte()
      .then((liste) => {
        stand = liste;
        return liste;
      })
      .catch((fehler) => {
        lauf = null;
        throw fehler;
      });
  }
  return lauf;
}

const LEER: ShopifyProduct[] = [];

export function useProduktIndex() {
  const [products, setProducts] = useState<ShopifyProduct[]>(stand ?? LEER);
  const [isLoading, setIsLoading] = useState(stand == null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let aktiv = true;
    katalogIndexLaden()
      .then((liste) => {
        if (!aktiv) return;
        setProducts(liste);
        setIsLoading(false);
      })
      .catch(() => {
        if (!aktiv) return;
        setError("Der Katalog konnte gerade nicht geladen werden.");
        setIsLoading(false);
      });
    return () => { aktiv = false; };
  }, []);

  return { products, isLoading, error };
}
