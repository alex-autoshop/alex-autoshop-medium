export const PETEC_RENNER_HANDLES: readonly string[];

export function petecRang(handle: string | null | undefined): number;

export function petecVergleich(a: unknown, b: unknown): number;

export function petecZuerst<T>(liste: T[] | null | undefined): T[];

export function nurPetecMarke(marken: readonly string[] | null | undefined): boolean;
