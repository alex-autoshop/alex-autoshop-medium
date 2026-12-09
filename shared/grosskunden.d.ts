export declare const MWST: number;
export declare const GROSSKUNDEN_PFAD: string;
export declare const GROSSKUNDEN_TITEL: string;
export declare const GROSSKUNDEN_BESCHREIBUNG: string;
export declare const GROSSKUNDEN_H1: string;
export declare const GROSSKUNDEN_LEAD: string;
export declare const NUR_GEWERBE: string;
export declare const ZAHLUNG_ERST: string;
export declare const ZAHLUNG_STAMM: string;
export declare const STAFFEL_HINWEIS: string;
export declare const PALETTE_HINWEIS: string;
export declare const BRANCHEN: string[];
export declare const HAENDLER_MARKEN: string[];
export declare const KATALOG_DANKE: string;

export interface Stufe {
  ab?: number;
  prozent: number;
  palette?: boolean;
}

export declare const STUFEN: Record<string, Stufe[]>;

export interface KatalogGruppe {
  id: string;
  label: string;
  profil: string;
  kollektionen: string[];
}

export declare const KATALOG_GRUPPEN: KatalogGruppe[];
export declare const AUSSCHLUSS_HANDLES: string[];

export interface Einordnung {
  katalog: boolean;
  profil: string | null;
  gruppe: string | null;
  label: string;
  grund: string;
}

export interface StaffelZeile {
  label: string;
  prozent: number;
  palette: boolean;
  ab: number | null;
}

export interface UstId {
  land: string;
  nummer: string;
  anzeige: string;
}

export interface AnfrageWert {
  firma: string;
  ansprechpartner: string;
  email: string;
  telefon: string;
  ust: UstId;
  branche: string;
  strasse: string;
  plz: string;
  ort: string;
  land: string;
}

export interface DateiErgebnis {
  ok: boolean;
  grund?: string;
  name?: string;
  typ?: string;
  bytes?: Uint8Array;
  basis64?: string;
}

export declare function istB2B(user: { app_metadata?: Record<string, unknown> } | null | undefined): boolean;
export declare function katalogKollektionen(): Array<{ handle: string; gruppe: string; label: string; profil: string }>;
export declare function istInterneNummer(wert: unknown): boolean;
export declare function kundenArtikelnummer(sku: unknown, barcode: unknown): string;
export declare function markeSichtbar(name: unknown): boolean;
export declare function einordnen(produkt: unknown, ausschluss?: string[]): Einordnung;
export declare function staffelProzent(profil: string | null | undefined, menge: number, palette?: boolean): number;
export declare function staffelZeilen(profil: string | null | undefined): StaffelZeile[];
export declare function nettoAusBrutto(brutto: number | string, mwst?: number): number | null;
export declare function preisNachStaffel(netto: number, prozent: number): number | null;
export declare function euro(betrag: number): string;
export declare function findeArtikel(produkte: unknown[], code: string): { product: { node: Record<string, unknown> }; variant: Record<string, unknown> | null } | null;
export declare function ustIdZerlegen(roh: unknown): UstId | null;
export declare function anfragePruefen(roh: Record<string, unknown> | null | undefined): { ok: boolean; fehler: string[]; wert: AnfrageWert | null };

export interface KatalogAnfrageWert {
  firma: string;
  ansprechpartner: string;
  email: string;
  telefon: string;
  ust: UstId | null;
  umfang: "komplett" | "marken";
  marken: string[];
  kanal: "email" | "whatsapp";
}

export declare function katalogAnfragePruefen(roh: Record<string, unknown> | null | undefined): { ok: boolean; fehler: string[]; wert: KatalogAnfrageWert | null };
export declare function dateiPruefen(datei: { name?: string; inhalt?: string; basis64?: string } | null | undefined): DateiErgebnis;
export declare function plzDeutschland(wert: unknown): boolean;
export declare function positionenPruefen(liste: unknown): { ok: boolean; grund?: string; positionen?: Array<{ variantId: string; menge: number; palette: boolean }> };
