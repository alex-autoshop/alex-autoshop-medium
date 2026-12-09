export interface PdfArtikel {
  titel: string;
  nummer?: string;
  gruppe?: string;
  netto: number;
  staffel?: Array<{ label: string; prozent: number; preis: number }>;
}

export declare function katalogPdf(artikel: PdfArtikel[], opt?: { stand?: Date | string | number }): Uint8Array;
