/**
 * Shop-Suche im Browser.
 *
 * Die Storefront-Suche behandelt „HS679“ als ein Wort. „679“ und
 * „Spies hecker 679“ finden das Produkt dort nicht. Hier zählt jedes
 * Wort der Anfrage für sich: Titel, Marke, Typ, Schlagwort und
 * Artikelnummer, ohne Großschreibung, Umlaute und Trennzeichen.
 */

export function falten(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss");
}

/** Interne Artikelnummern (AA-1234) bleiben ein Token, nicht „aa“ + Zahl. */
export function tokenisiere(query) {
  const roh = falten(query).trim().slice(0, 80);
  if (!roh) return [];
  const kompakt = roh.replace(/[^a-z0-9]/g, "");
  if (/^aa\d{3,}$/.test(kompakt)) return [kompakt];
  return roh.split(/[^a-z0-9]+/).filter(Boolean);
}

function kern(code) {
  const m = String(code || "").match(/^[a-z]*(\d+)[a-z]*$/);
  return m ? m[1] : "";
}

function abstand(a, b) {
  if (a === b) return 0;
  let s = a;
  let t = b;
  if (s.length > t.length) {
    const tmp = s;
    s = t;
    t = tmp;
  }
  const m = s.length;
  const n = t.length;
  if (n - m > 1) return 2;
  const prev = new Array(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) {
    const cur = new Array(n + 1);
    cur[0] = i;
    let min = cur[0];
    const sc = s.charCodeAt(i - 1);
    for (let j = 1; j <= n; j++) {
      const kost = sc === t.charCodeAt(j - 1) ? 0 : 1;
      const v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + kost);
      cur[j] = v;
      if (v < min) min = v;
    }
    if (min > 1) return 2;
    for (let j = 0; j <= n; j++) prev[j] = cur[j];
  }
  return prev[n];
}

/** Teilstring, aber keine Zahl mitten in einer längeren Zahl (679 ≠ 16790). */
function zahlSicher(hay, token) {
  if (!hay || !token || hay.length < token.length || !hay.includes(token)) return false;
  const zahl = /^\d+$/.test(token);
  let i = hay.indexOf(token);
  while (i >= 0) {
    const davor = i > 0 ? hay.charAt(i - 1) : "";
    const danach = hay.charAt(i + token.length);
    if (!zahl || (!/\d/.test(davor) && !/\d/.test(danach))) return true;
    i = hay.indexOf(token, i + 1);
  }
  return false;
}

function feldAus(text) {
  const norm = falten(text);
  const folge = norm.split(/[^a-z0-9]+/).filter(Boolean);
  const wortSet = new Set(folge);
  const codes = new Set();
  for (const w of folge) if (/\d/.test(w)) codes.add(w);
  for (const chunk of norm.split(/\s+/)) {
    const c = chunk.replace(/[^a-z0-9]/g, "");
    if (c && /\d/.test(c)) codes.add(c);
  }
  for (let i = 0; i < folge.length - 1; i++) {
    const a = folge[i];
    const b = folge[i + 1];
    if (/^[a-z]{1,12}$/.test(a) && /^\d/.test(b)) codes.add(a + b);
    else if (/^\d+$/.test(a) && /^[a-z]/.test(b)) codes.add(a + b);
  }
  return { worte: [...wortSet], wortSet, codes, exact: new Set() };
}

function artIn(feld, token) {
  if (!feld) return "";
  if (feld.wortSet.has(token)) return /\d/.test(token) ? "code" : "exakt";
  if (feld.codes.has(token) || feld.exact.has(token)) return "code";
  if (/^\d{2,}$/.test(token)) {
    for (const code of feld.codes) {
      if (kern(code) === token && /[a-z]/.test(code)) return "code";
    }
    for (const wort of feld.worte) {
      if (kern(wort) === token && /[a-z]/.test(wort)) return "code";
    }
  }
  for (const wort of feld.worte) {
    if (zahlSicher(wort, token)) return "teil";
  }
  for (const code of feld.codes) {
    if (zahlSicher(code, token)) return "teil";
  }
  // Tippfehler nur in Buchstaben. 679 und 675 bleiben verschiedene Codes.
  if (token.length >= 4 && !/^\d+$/.test(token)) {
    const tz = (token.match(/\d+/g) || []).join(" ");
    for (const wort of feld.worte) {
      if (wort.length < 4 || Math.abs(wort.length - token.length) > 1) continue;
      const wz = (wort.match(/\d+/g) || []).join(" ");
      if (tz !== wz) continue;
      if (abstand(wort, token) <= 1) return "fuzzy";
    }
  }
  return "";
}

const GEWICHT = { code: 60, exakt: 50, teil: 28, fuzzy: 8 };

export function felderVon(roh) {
  const node = roh && roh.node ? roh.node : (roh || {});
  const skus = [];
  if (node.sku) skus.push(String(node.sku));
  if (Array.isArray(node.skus)) {
    for (const sku of node.skus) if (sku) skus.push(String(sku));
  }
  const kanten = node.variants && node.variants.edges;
  if (Array.isArray(kanten)) {
    for (const kante of kanten) {
      const sku = kante && kante.node && kante.node.sku;
      if (sku) skus.push(String(sku));
    }
  }
  const tags = Array.isArray(node.tags) ? node.tags.map((t) => String(t)) : [];
  return {
    title: String(node.title || ""),
    vendor: String(node.vendor || ""),
    productType: String(node.productType || ""),
    tags,
    skus,
  };
}

const dokumentCache = new WeakMap();

function dokument(roh) {
  if (roh && typeof roh === "object") {
    const hit = dokumentCache.get(roh);
    if (hit) return hit;
  }
  const f = felderVon(roh);
  const titel = feldAus(f.title);
  const oeffentlich = [];
  const exact = new Set();
  for (const sku of f.skus) {
    const kompakt = falten(sku).replace(/[^a-z0-9]/g, "");
    if (/^aa\d{3,}$/.test(kompakt)) {
      exact.add(kompakt);
      const zahl = kompakt.slice(2);
      if (zahl) oeffentlich.push(zahl);
    } else if (String(sku).trim()) {
      oeffentlich.push(sku);
    }
  }
  const rest = feldAus([f.vendor, f.productType, f.tags.join(" "), oeffentlich.join(" ")].join(" "));
  for (const code of exact) rest.exact.add(code);
  const doc = { titel, rest, title: f.title };
  if (roh && typeof roh === "object") {
    try { dokumentCache.set(roh, doc); } catch { /* egal */ }
  }
  return doc;
}

function bewerte(doc, tokens) {
  let score = 0;
  let exactCode = false;
  let alleImTitel = true;
  for (const token of tokens) {
    const imTitel = artIn(doc.titel, token);
    const gesamt = imTitel || artIn(doc.rest, token);
    if (!gesamt) return null;
    if (!imTitel || imTitel === "fuzzy") alleImTitel = false;
    const zahl = /\d/.test(token);
    if (imTitel === "code" || gesamt === "code" || (zahl && (imTitel === "exakt" || gesamt === "exakt"))) {
      exactCode = true;
    }
    score += imTitel ? GEWICHT[imTitel] : Math.max(4, GEWICHT[gesamt] - 18);
  }
  if (doc.titel.wortSet.has(tokens[0])) score += 15;
  let stufe = 3;
  if (exactCode && alleImTitel) stufe = 0;
  else if (exactCode) stufe = 1;
  else if (alleImTitel) stufe = 2;
  return { stufe, score };
}

function titelVon(item) {
  const node = item && item.node ? item.node : item;
  return String((node && node.title) || "");
}

/** Treffer, beste zuerst. Leere Anfrage lässt die Liste, wie sie ist. */
export function ordneTreffer(liste, query) {
  const tokens = tokenisiere(query);
  if (!Array.isArray(liste)) return [];
  if (!tokens.length) return liste;
  const aus = [];
  for (const item of liste) {
    const wert = bewerte(dokument(item), tokens);
    if (wert) aus.push({ item, stufe: wert.stufe, score: wert.score });
  }
  aus.sort((a, b) => (
    a.stufe - b.stufe
    || b.score - a.score
    || titelVon(a.item).localeCompare(titelVon(b.item), "de")
  ));
  return aus.map((e) => e.item);
}

/**
 * Marken und Kategorien. Reine Zahlen („679“) zählen nicht mit,
 * damit „spies hecker 679“ die Marke trotzdem trifft.
 */
export function namenTreffer(query, eintraege) {
  const tokens = tokenisiere(query).filter((t) => !/^\d+$/.test(t));
  if (!tokens.length || !Array.isArray(eintraege)) return [];
  const aus = [];
  for (const item of eintraege) {
    const name = String((item && (item.name || item.label)) || "");
    if (!name) continue;
    if (/teileb[oö]rse|\bempfehlung\b/i.test(name)) continue;
    const wert = bewerte(dokument({ title: name }), tokens);
    if (!wert) continue;
    aus.push({ item, stufe: wert.stufe, score: wert.score, name });
  }
  aus.sort((a, b) => a.stufe - b.stufe || b.score - a.score || a.name.localeCompare(b.name, "de"));
  return aus.map((e) => e.item);
}
