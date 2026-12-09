export function falten(s: string): string;
export function tokenisiere(query: string): string[];
export function felderVon(roh: unknown): {
  title: string;
  vendor: string;
  productType: string;
  tags: string[];
  skus: string[];
};
export function ordneTreffer<T>(liste: T[], query: string): T[];
export function namenTreffer<T extends { name?: string; label?: string }>(query: string, eintraege: T[]): T[];
