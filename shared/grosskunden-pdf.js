// Text-PDF für den Großkunden-Katalog. Keine Zusatzbibliothek.
// Preise netto, Staffel, Stand-Datum. Keine Bezugsquellen, keine internen Nummern.

import { PALETTE_HINWEIS, STAFFEL_HINWEIS, euro } from "./grosskunden.js";

function pdfString(wert) {
  return String(wert || "")
    .replace(/[–—]/g, "-")
    .replace(/[·•]/g, "|")
    .replace(/[„“”]/g, "\"")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
    .replace(/€/g, " EUR")
    .replace(/[^\x20-\x7eäöüÄÖÜß]/g, "?");
}

function standText(stand) {
  const datum = stand instanceof Date ? stand : new Date(stand || Date.now());
  if (Number.isNaN(datum.getTime())) return "";
  return new Intl.DateTimeFormat("de-DE", {
    timeZone: "Europe/Berlin",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(datum);
}

function zeile(titel, nummer, gruppe, netto, staffel) {
  const name = String(titel || "").replace(/\s+/g, " ").trim().slice(0, 78);
  const nr = String(nummer || "").trim().slice(0, 24);
  const kopf = `${name}${nr ? `  ·  ${nr}` : ""}  ·  ${gruppe || ""}`;
  const preise = (staffel || [])
    .map((s) => `${s.label} ${s.prozent} % ${euro(s.preis)}`)
    .join("   ");
  return [kopf, `netto ${euro(netto)}${preise ? `    ${preise}` : ""}`];
}

/**
 * @param {Array<{ titel: string, nummer?: string, gruppe?: string, netto: number, staffel?: Array<{label:string, prozent:number, preis:number}> }>} artikel
 * @param {{ stand?: Date | string | number }} [opt]
 * @returns {Uint8Array}
 */
export function katalogPdf(artikel, opt = {}) {
  const stand = standText(opt.stand);
  const seiten = [];
  let inhalt = [];
  const kopf = () => {
    inhalt = [
      `BT /F1 16 Tf 40 800 Td (${pdfString("Alex Autoshop — Großkunden-Katalog")}) Tj`,
      `ET`,
      `BT /F1 10 Tf 40 780 Td (${pdfString(`Stand: ${stand}. Alle Preise netto, zzgl. MwSt.`)}) Tj ET`,
      `BT /F1 9 Tf 40 766 Td (${pdfString(STAFFEL_HINWEIS)}) Tj ET`,
      `BT /F1 9 Tf 40 752 Td (${pdfString(PALETTE_HINWEIS)}) Tj ET`,
    ];
  };
  kopf();
  let y = 724;
  const liste = Array.isArray(artikel) ? artikel : [];
  for (const artikelZeile of liste) {
    const paar = zeile(artikelZeile.titel, artikelZeile.nummer, artikelZeile.gruppe, artikelZeile.netto, artikelZeile.staffel);
    if (y < 70) {
      seiten.push(inhalt.join("\n"));
      kopf();
      y = 724;
    }
    inhalt.push(`BT /F1 10 Tf 40 ${y} Td (${pdfString(paar[0])}) Tj ET`);
    inhalt.push(`BT /F1 9 Tf 40 ${y - 14} Td (${pdfString(paar[1])}) Tj ET`);
    y -= 32;
  }
  if (!liste.length) {
    inhalt.push(`BT /F1 11 Tf 40 700 Td (${pdfString("Keine Artikel in dieser Auswahl.")}) Tj ET`);
  }
  seiten.push(inhalt.join("\n"));

  const objekte = [];
  objekte.push("1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj");
  const kinder = seiten.map((_, i) => `${3 + i * 2} 0 R`).join(" ");
  objekte.push(`2 0 obj << /Type /Pages /Count ${seiten.length} /Kids [${kinder}] >> endobj`);
  seiten.forEach((stream, i) => {
    const seiteNr = 3 + i * 2;
    const stromNr = seiteNr + 1;
    objekte.push(
      `${seiteNr} 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents ${stromNr} 0 R /Resources << /Font << /F1 ${3 + seiten.length * 2} 0 R >> >> >> endobj`,
    );
    objekte.push(`${stromNr} 0 obj << /Length ${stream.length} >> stream\n${stream}\nendstream endobj`);
  });
  const fontNr = 3 + seiten.length * 2;
  objekte.push(`${fontNr} 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >> endobj`);

  let pdf = "%PDF-1.4\n";
  const xref = [0];
  for (const objekt of objekte) {
    xref.push(pdf.length);
    pdf += `${objekt}\n`;
  }
  const start = pdf.length;
  pdf += `xref\n0 ${xref.length}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i < xref.length; i += 1) {
    pdf += `${String(xref[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer << /Size ${xref.length} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF`;
  const bytes = new Uint8Array(pdf.length);
  for (let i = 0; i < pdf.length; i += 1) bytes[i] = pdf.charCodeAt(i) & 0xff;
  return bytes;
}
