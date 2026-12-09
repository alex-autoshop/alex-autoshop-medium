// ─────────────────────────────────────────────────────────────────────────────
// Großkunden — EINE Quelle für Seite UND Server.
//
// Staffeln gelten auf den Nettolistenpreis (Shop-Preis ist brutto, 19 % MwSt.).
// Der Warenkorb rechnet sie nicht. Bestellungen mit Staffel laufen über die
// Palettenanfrage, bis die Rabatte nach einer Margenprüfung freigeschaltet sind.
//
// Preise und Gruppen ändern: NUR HIER.
// Reine Daten und reine Funktionen — kein Zugriff aufs Netzwerk, damit die
// Datei im Browser und auf dem Server gleich funktioniert.
// ─────────────────────────────────────────────────────────────────────────────

export const MWST = 19;

export const GROSSKUNDEN_PFAD = "/grosskunden";
export const GROSSKUNDEN_TITEL = "Großkunden – Staffelpreise und Paletten | Alex Autoshop";
export const GROSSKUNDEN_BESCHREIBUNG =
  "Für Lackierer, Werkstätten und Händler: Staffelpreise, Palettenkauf und Rechnung für Stammkunden. Verkauf nur an Gewerbetreibende, Preise netto.";
export const GROSSKUNDEN_H1 = "Großkunden";
export const GROSSKUNDEN_LEAD =
  "Staffelpreise und Paletten für Lackierer, Werkstätten und Händler. Verkauf nur an Gewerbetreibende, Preise netto.";

export const NUR_GEWERBE = "Verkauf nur an Gewerbetreibende. Preise netto, zuzüglich gesetzlicher MwSt.";
export const ZAHLUNG_ERST = "Die erste Bestellung zahlst du per Vorkasse oder SEPA.";
export const ZAHLUNG_STAMM = "Danach gibt es für Stammkunden Rechnung mit 14 Tagen Zahlungsziel.";
export const STAFFEL_HINWEIS =
  "Die Staffelpreise gelten für die Palettenanfrage und das Angebot. Der Warenkorb im Shop rechnet sie noch nicht.";
export const PALETTE_HINWEIS =
  "Wir prüfen die Anfrage und schicken dir ein Angebot. Den Zahlungslink bekommst du von uns, nicht automatisch beim Absenden.";

export const BRANCHEN = ["Lackierer", "Werkstatt", "Händler", "Sonstiges"];

/**
 * Marken für die Händlerkatalog-Anfrage.
 * Quelle: audit/seo-produkte.csv. Erkennung über Titel und Handle, sonst das
 * Herstellerfeld, wenn es eine Produktmarke ist. Nur Marken mit mindestens
 * zwei Artikeln. Eigenmarken, SATA und Bezugsquellen stehen nicht in der Liste.
 * Der Katalog wird nicht automatisch verschickt.
 */
export const HAENDLER_MARKEN = [
  "3M",
  "Anest Iwata",
  "Baslac",
  "Beaven",
  "Caramba",
  "Castrol",
  "Colad",
  "Cromax",
  "Dr. Wack",
  "EUROLUB",
  "FanFaro",
  "Flex",
  "Glasurit",
  "Indasa",
  "Lechler",
  "Liqui Moly",
  "MANN-FILTER",
  "MANNOL",
  "Mipa",
  "Mirka",
  "Novol",
  "PPG",
  "RM",
  "Rupes",
  "Sikkens",
  "Sonax",
  "Spies Hecker",
  "Spray Max",
  "Standox",
  "TITAN",
  "Troton",
];

export const KATALOG_DANKE =
  "Danke! Wir prüfen deine Anfrage und schicken dir den Händlerkatalog per E-Mail bzw. WhatsApp.";

/** Ab-Mengen auf den Nettolistenpreis. Palette ist keine Stückzahl. */
export const STUFEN = {
  lack: [
    { ab: 6, prozent: 5 },
    { ab: 12, prozent: 10 },
    { ab: 24, prozent: 15 },
  ],
  verbrauch: [
    { ab: 6, prozent: 5 },
    { ab: 12, prozent: 10 },
    { ab: 24, prozent: 15 },
    { palette: true, prozent: 20 },
  ],
  oel: [
    { ab: 12, prozent: 5 },
  ],
};

/**
 * Startumfang des Katalogs. Öle haben eine Staffel, stehen aber noch nicht drin.
 * Maschinen, Wunschfarben, Abo-Sets, Batterien und die Teilebörse haben keine.
 */
export const KATALOG_GRUPPEN = [
  {
    id: "lack",
    label: "Lack",
    profil: "lack",
    kollektionen: ["grundierung-fueller", "klarlack-produkte", "haerter", "verduennung-zusaetze"],
  },
  {
    id: "verbrauch",
    label: "Verbrauchsmaterial",
    profil: "verbrauch",
    kollektionen: ["schleifmittel-produkte", "abdecken-produkte", "verbrauchsmaterial", "dichten-kleben-produkte", "spachtel"],
  },
  {
    id: "pflege",
    label: "Pflege",
    profil: "verbrauch",
    kollektionen: ["mikrofasertuecher", "pflegemittel-versiegelung", "politur-schleifpaste", "handreinigung", "werkstatt-reiniger"],
  },
];

const OEL_KOLLEKTIONEN = ["motoroel", "getriebeoel"];

/** Keine Staffel, auch wenn der Artikel sonst in einer Katalog-Gruppe läge. */
const OHNE_KOLLEKTION = new Set([
  "maschinen-werkzeug",
  "lackierpistolen-zubehor",
  "poliermaschinen-pads",
  "wunschfarbe-lackstift",
  "wunschfarbe-spraydose-lackstift",
  "sets-sonstiges",
]);

const OHNE_MUSTER = [
  /wunschfarbe/i,
  /mischfarbe/i,
  /mischlack/i,
  /\babo\b/i,
  /abo[\s-]?set/i,
  /abonnement/i,
  /\bbatter/i,
  /teileb[oö]rse/i,
];

/**
 * Einzelne Artikel nach der Margenprüfung aus dem Katalog nehmen.
 * Produkt-Handle eintragen, zum Beispiel "mein-artikel". Leer = nichts extra ausblenden.
 */
export const AUSSCHLUSS_HANDLES = [];

const EMAIL_OK = /^[^\s@<>"'`,;]{1,64}@[^\s@<>"'`,;]{1,190}\.[A-Za-z]{2,24}$/;
const DATEI_MAX = 2_500_000;

const UST_FORMAT = {
  AT: /^U\d{8}$/,
  BE: /^\d{10}$/,
  BG: /^\d{9,10}$/,
  CY: /^\d{8}[A-Z]$/,
  CZ: /^\d{8,10}$/,
  DE: /^\d{9}$/,
  DK: /^\d{8}$/,
  EE: /^\d{9}$/,
  EL: /^\d{9}$/,
  ES: /^[A-Z0-9]\d{7}[A-Z0-9]$/,
  FI: /^\d{8}$/,
  FR: /^[A-Z0-9]{2}\d{9}$/,
  HR: /^\d{11}$/,
  HU: /^\d{8}$/,
  IE: /^[A-Z0-9]{8,9}$/,
  IT: /^\d{11}$/,
  LT: /^(?:\d{9}|\d{12})$/,
  LU: /^\d{8}$/,
  LV: /^\d{11}$/,
  MT: /^\d{8}$/,
  NL: /^\d{9}B\d{2}$/,
  PL: /^\d{10}$/,
  PT: /^\d{9}$/,
  RO: /^\d{2,10}$/,
  SE: /^\d{12}$/,
  SI: /^\d{8}$/,
  SK: /^\d{10}$/,
};

/** Bezugsquellen, die im Großkunden-Bereich nicht als Marke stehen. */
const BEZUG = [/friz/i, /^avo$/i, /^napa$/i, /ds[\s-]?color/i, /inter\s*cars/i, /alex\s*autoshop/i];

function text(wert) {
  return String(wert || "").replace(/\s+/g, " ").trim();
}

function knoten(produkt) {
  return produkt?.node || produkt || {};
}

export function istB2B(user) {
  const a = user?.app_metadata || {};
  return a.b2b === true;
}

export function katalogKollektionen() {
  return KATALOG_GRUPPEN.flatMap((gruppe) =>
    gruppe.kollektionen.map((handle) => ({
      handle,
      gruppe: gruppe.id,
      label: gruppe.label,
      profil: gruppe.profil,
    })),
  );
}

export function istInterneNummer(wert) {
  const s = text(wert).replace(/\s+/g, "");
  return /^AA[-_]/i.test(s) || /^AA\d{2,}/i.test(s);
}

/** Öffentliche Artikelnummer. Interne AA-Nummern bleiben leer. */
export function kundenArtikelnummer(sku, barcode) {
  const b = text(barcode);
  if (b && !istInterneNummer(b)) return b;
  const s = text(sku);
  if (s && !istInterneNummer(s)) return s;
  return "";
}

export function markeSichtbar(name) {
  const wert = text(name);
  if (!wert || wert === "Sonstige") return false;
  return !BEZUG.some((re) => re.test(wert));
}

function sammler(node) {
  const aus = [];
  const stempel = text(node.grosskundenSammlung);
  if (stempel) aus.push(stempel);
  const kanten = node.collections?.edges || [];
  for (const kante of kanten) {
    const handle = text(kante?.node?.handle);
    if (handle) aus.push(handle);
  }
  return aus;
}

function ohneStaffel(node) {
  const roh = [node.title, node.productType, node.handle, ...(Array.isArray(node.tags) ? node.tags : [])]
    .join("\n")
    .replace(/-/g, " ");
  return OHNE_MUSTER.some((re) => re.test(roh));
}

/**
 * @param {object} produkt Shopify-Produkt oder { node }
 * @param {string[]} [ausschluss] Handles, die zusätzlich entfallen. Standard ist AUSSCHLUSS_HANDLES.
 */
export function einordnen(produkt, ausschluss = AUSSCHLUSS_HANDLES) {
  const node = knoten(produkt);
  const handle = text(node.handle);
  const liste = Array.isArray(ausschluss) ? ausschluss : AUSSCHLUSS_HANDLES;
  if (handle && liste.includes(handle)) {
    return { katalog: false, profil: null, gruppe: null, label: "", grund: "ausschluss" };
  }
  if (ohneStaffel(node)) {
    return { katalog: false, profil: null, gruppe: null, label: "", grund: "ausgeschlossen" };
  }
  const handles = sammler(node);
  if (handles.some((h) => OHNE_KOLLEKTION.has(h))) {
    return { katalog: false, profil: null, gruppe: null, label: "", grund: "ausgeschlossen" };
  }
  // Spachtel liegt im Shop unter Lackierbedarf, gehört aber zum Verbrauch
  // (Karosserie und Reparatur), nicht zur Lack-Staffel.
  const roh = [node.title, node.productType, node.handle, ...(Array.isArray(node.tags) ? node.tags : [])]
    .join("\n")
    .replace(/-/g, " ");
  if (handles.includes("spachtel") || /\b(?:fein|polyester)?spachtel|\bputty\b/i.test(roh)) {
    const verbrauch = KATALOG_GRUPPEN.find((gruppe) => gruppe.id === "verbrauch");
    return { katalog: true, profil: verbrauch.profil, gruppe: verbrauch.id, label: verbrauch.label, grund: "" };
  }
  for (const gruppe of KATALOG_GRUPPEN) {
    if (handles.some((h) => gruppe.kollektionen.includes(h))) {
      return { katalog: true, profil: gruppe.profil, gruppe: gruppe.id, label: gruppe.label, grund: "" };
    }
  }
  if (handles.some((h) => OEL_KOLLEKTIONEN.includes(h))) {
    return { katalog: false, profil: "oel", gruppe: "oel", label: "Öle", grund: "spaeter" };
  }
  return { katalog: false, profil: null, gruppe: null, label: "", grund: "ausserhalb" };
}

export function staffelProzent(profil, menge, palette = false) {
  const n = Math.floor(Number(menge));
  if (!profil || !Number.isFinite(n) || n < 1) return 0;
  if (profil === "verbrauch" && palette) return 20;
  const stufen = STUFEN[profil] || [];
  let prozent = 0;
  for (const stufe of stufen) {
    if (stufe.palette) continue;
    if (n >= stufe.ab) prozent = stufe.prozent;
  }
  if (profil === "oel") return Math.min(prozent, 5);
  return prozent;
}

export function staffelZeilen(profil) {
  const stufen = STUFEN[profil] || [];
  return stufen.map((stufe) => (
    stufe.palette
      ? { label: "Palette", prozent: stufe.prozent, palette: true, ab: null }
      : { label: `ab ${stufe.ab} Stück`, prozent: stufe.prozent, palette: false, ab: stufe.ab }
  ));
}

export function nettoAusBrutto(brutto, mwst = MWST) {
  const n = Number(brutto);
  if (!Number.isFinite(n)) return null;
  return Math.round((n / (1 + mwst / 100)) * 100) / 100;
}

export function preisNachStaffel(netto, prozent) {
  const n = Number(netto);
  const p = Number(prozent);
  if (!Number.isFinite(n) || !Number.isFinite(p)) return null;
  return Math.round(n * (1 - p / 100) * 100) / 100;
}

export function euro(betrag) {
  const n = Number(betrag);
  if (!Number.isFinite(n)) return "";
  return `${n.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
}

function norm(wert) {
  return String(wert || "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

/**
 * Artikelnummer, Strichcode, Handle oder Titel. Interne AA-Nummern treffen nichts,
 * damit sie im Katalog nicht als gültige Nummer bestätigt werden.
 */
export function findeArtikel(produkte, code) {
  const roh = text(code);
  const n = norm(roh);
  if (!n || istInterneNummer(roh)) return null;
  const liste = (Array.isArray(produkte) ? produkte : []).map((p) => (p?.node ? p : { node: p }));
  for (const produkt of liste) {
    for (const kante of produkt.node.variants?.edges || []) {
      const variante = kante?.node;
      if (!variante) continue;
      const nummer = kundenArtikelnummer(variante.sku, variante.barcode);
      const barcode = text(variante.barcode);
      if ((nummer && norm(nummer) === n) || (barcode && !istInterneNummer(barcode) && norm(barcode) === n)) {
        return { product: produkt, variant: variante };
      }
    }
  }
  const perHandle = liste.find((p) => norm(p.node.handle) === n);
  if (perHandle) {
    return { product: perHandle, variant: perHandle.node.variants?.edges?.[0]?.node || null };
  }
  if (n.length < 4) return null;
  const perTitel = liste.find((p) => norm(p.node.title).includes(n));
  if (!perTitel) return null;
  return { product: perTitel, variant: perTitel.node.variants?.edges?.[0]?.node || null };
}

export function ustIdZerlegen(roh) {
  let s = String(roh || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (s.startsWith("GR")) s = `EL${s.slice(2)}`;
  if (s.length < 4) return null;
  const land = s.slice(0, 2);
  const nummer = s.slice(2);
  const format = UST_FORMAT[land];
  if (!format || !format.test(nummer)) return null;
  return { land, nummer, anzeige: `${land}${nummer}` };
}

function rein(wert, max) {
  return text(wert).replace(/[<>]/g, "").slice(0, max);
}

export function anfragePruefen(roh) {
  const quelle = roh || {};
  const fehler = [];
  const firma = rein(quelle.firma, 120);
  const ansprechpartner = rein(quelle.ansprechpartner, 120);
  const email = rein(quelle.email, 190).toLowerCase();
  const telefon = rein(quelle.telefon, 40);
  const ust = ustIdZerlegen(quelle.ust || quelle.ustId || quelle.ust_idnr);
  const branche = BRANCHEN.includes(quelle.branche) ? quelle.branche : "";
  const strasse = rein(quelle.strasse, 160);
  const plz = rein(quelle.plz, 10);
  const ort = rein(quelle.ort, 80);
  const gewerbe = quelle.gewerbe === true || quelle.gewerbe === "ja";

  if (firma.length < 2) fehler.push("Bitte die Firma angeben.");
  if (ansprechpartner.length < 2) fehler.push("Bitte den Ansprechpartner angeben.");
  if (!EMAIL_OK.test(email)) fehler.push("Bitte eine gültige E-Mail angeben.");
  if ((telefon.match(/\d/g) || []).length < 6) fehler.push("Bitte eine Telefonnummer angeben.");
  if (!ust) fehler.push("Die USt-IdNr. hat nicht das erwartete Format.");
  if (!branche) fehler.push("Bitte die Branche wählen.");
  if (strasse.length < 3) fehler.push("Bitte die Lieferstraße angeben.");
  if (!/^\d{5}$/.test(plz)) fehler.push("Die Lieferung geht nur an eine deutsche Postleitzahl.");
  if (ort.length < 2) fehler.push("Bitte den Lieferort angeben.");
  if (!gewerbe) fehler.push("Bitte bestätigen, dass du als Gewerbetreibender kaufst.");

  return {
    ok: fehler.length === 0,
    fehler,
    wert: ust
      ? { firma, ansprechpartner, email, telefon, ust, branche, strasse, plz, ort, land: "DE" }
      : null,
  };
}

const KATALOG_UMFANG = ["komplett", "marken"];
const KATALOG_KANAL = ["email", "whatsapp"];

function markenAusListe(roh) {
  if (!Array.isArray(roh)) return { ok: false, fehlt: true, marken: [] };
  if (roh.length > HAENDLER_MARKEN.length) return { ok: false, fehlt: false, marken: [] };
  const marken = [];
  const gesehen = new Set();
  for (const eintrag of roh) {
    const name = HAENDLER_MARKEN.find((marke) => marke.toLowerCase() === text(eintrag).toLowerCase());
    if (!name) return { ok: false, fehlt: false, marken: [] };
    if (gesehen.has(name)) continue;
    gesehen.add(name);
    marken.push(name);
  }
  return { ok: true, fehlt: false, marken };
}

/** Händlerkatalog-Anfrage. USt-IdNr. ist optional. Preise werden nicht geprüft und nicht verschickt. */
export function katalogAnfragePruefen(roh) {
  const quelle = roh || {};
  const fehler = [];
  const firma = rein(quelle.firma, 120);
  const ansprechpartner = rein(quelle.ansprechpartner, 120);
  const email = rein(quelle.email, 190).toLowerCase();
  const telefon = rein(quelle.telefon, 40);
  const ustRoh = text(quelle.ust || quelle.ustId || quelle.ust_idnr);
  const ust = ustRoh ? ustIdZerlegen(ustRoh) : null;
  const umfang = KATALOG_UMFANG.includes(quelle.umfang) ? quelle.umfang : "";
  const kanal = KATALOG_KANAL.includes(quelle.kanal) ? quelle.kanal : "";
  const gewerbe = quelle.gewerbe === true || quelle.gewerbe === "ja";
  const markenWahl = umfang === "marken" ? markenAusListe(quelle.marken) : { ok: true, marken: [] };

  if (firma.length < 2) fehler.push("Bitte die Firma angeben.");
  if (ansprechpartner.length < 2) fehler.push("Bitte den Ansprechpartner angeben.");
  if (!EMAIL_OK.test(email)) fehler.push("Bitte eine gültige E-Mail angeben.");
  const ziffern = (telefon.match(/\d/g) || []).length;
  if (kanal === "whatsapp" && ziffern < 6) fehler.push("Für WhatsApp brauchen wir eine Telefonnummer.");
  else if (telefon && ziffern < 6) fehler.push("Bitte eine Telefonnummer angeben.");
  if (ustRoh && !ust) fehler.push("Die USt-IdNr. hat nicht das erwartete Format.");
  if (!umfang) fehler.push("Bitte das Sortiment wählen.");
  if (umfang === "marken" && (markenWahl.fehlt || markenWahl.marken.length < 1) && markenWahl.ok) {
    fehler.push("Bitte mindestens eine Marke wählen.");
  } else if (umfang === "marken" && !markenWahl.ok) {
    fehler.push(markenWahl.fehlt ? "Bitte mindestens eine Marke wählen." : "Bitte nur Marken aus der Liste wählen.");
  }
  if (!kanal) fehler.push("Bitte E-Mail oder WhatsApp wählen.");
  if (!gewerbe) fehler.push("Bitte bestätigen, dass du als Gewerbetreibender kaufst.");

  const ok = fehler.length === 0;
  return {
    ok,
    fehler,
    wert: ok
      ? {
          firma,
          ansprechpartner,
          email,
          telefon,
          ust,
          umfang,
          marken: umfang === "marken" ? markenWahl.marken : [],
          kanal,
        }
      : null,
  };
}

function basis64Bytes(text) {
  const rein64 = String(text || "").replace(/^data:[^,]*,/, "").replace(/\s/g, "");
  if (!rein64 || rein64.length % 4 === 1 || /[^A-Za-z0-9+/=]/.test(rein64)) return null;
  try {
    if (typeof Buffer !== "undefined") return new Uint8Array(Buffer.from(rein64, "base64"));
  } catch {
    return null;
  }
  try {
    const bin = atob(rein64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

function typAusBytes(bytes) {
  if (!bytes || bytes.length < 4) return "";
  if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) return "application/pdf";
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  return "";
}

/** Gewerbenachweis: nur PDF, JPEG oder PNG, höchstens 2,5 MB. */
export function dateiPruefen(datei) {
  if (!datei || typeof datei !== "object") return { ok: false, grund: "fehlt" };
  const name = text(datei.name || "nachweis").replace(/[^\w.\-äöüÄÖÜß ]+/g, "").slice(0, 80) || "nachweis";
  const bytes = basis64Bytes(datei.inhalt || datei.basis64 || "");
  if (!bytes || !bytes.length) return { ok: false, grund: "datei" };
  if (bytes.length > DATEI_MAX) return { ok: false, grund: "groesse" };
  const typ = typAusBytes(bytes);
  if (!typ) return { ok: false, grund: "typ" };
  let basis64 = "";
  if (typeof Buffer !== "undefined") basis64 = Buffer.from(bytes).toString("base64");
  else {
    let bin = "";
    for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i]);
    basis64 = btoa(bin);
  }
  return { ok: true, name, typ, bytes, basis64 };
}

export function plzDeutschland(wert) {
  return /^\d{5}$/.test(text(wert));
}

const VARIANTE = /^gid:\/\/shopify\/ProductVariant\/\d+$/;

export function positionenPruefen(liste) {
  if (!Array.isArray(liste) || !liste.length || liste.length > 40) return { ok: false, grund: "positionen" };
  const positionen = [];
  for (const roh of liste) {
    const variantId = text(roh?.variantId || roh?.id);
    const menge = Math.floor(Number(roh?.menge ?? roh?.quantity));
    if (!VARIANTE.test(variantId) || !Number.isFinite(menge) || menge < 1 || menge > 9999) {
      return { ok: false, grund: "position" };
    }
    positionen.push({ variantId, menge, palette: roh?.palette === true });
  }
  return { ok: true, positionen };
}
