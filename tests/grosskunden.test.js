import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  AUSSCHLUSS_HANDLES,
  GROSSKUNDEN_BESCHREIBUNG,
  GROSSKUNDEN_LEAD,
  NUR_GEWERBE,
  PALETTE_HINWEIS,
  STAFFEL_HINWEIS,
  ZAHLUNG_ERST,
  ZAHLUNG_STAMM,
  anfragePruefen,
  dateiPruefen,
  einordnen,
  findeArtikel,
  istB2B,
  istInterneNummer,
  kundenArtikelnummer,
  markeSichtbar,
  nettoAusBrutto,
  positionenPruefen,
  preisNachStaffel,
  staffelProzent,
  staffelZeilen,
  ustIdZerlegen,
} from "../shared/grosskunden.js";
import { katalogPdf } from "../shared/grosskunden-pdf.js";
import {
  entwurfAnlegen,
  entwurfEingabe,
  gewerbeTagSetzen,
  paletteSchalter,
  tagSchalter,
} from "../api/_grosskunden-shopify.js";

const VERBOTEN = /shopify|\bbeta\b|\bfriz\b|\bavo\b|\bnapa\b|inter\s*cars|ds[\s-]?color|\bAA-|einkaufspreis|\bEK\b/i;

function produkt(handle, sammlung, extra = {}) {
  return {
    handle,
    title: extra.title || "Klarlack 5 L",
    productType: extra.productType || "Klarlack",
    tags: extra.tags || [],
    grosskundenSammlung: sammlung,
  };
}

test("Staffeln auf den Nettolistenpreis", () => {
  assert.equal(nettoAusBrutto(119), 100);
  assert.equal(preisNachStaffel(100, 10), 90);
  assert.equal(staffelProzent("lack", 5), 0);
  assert.equal(staffelProzent("lack", 6), 5);
  assert.equal(staffelProzent("lack", 12), 10);
  assert.equal(staffelProzent("lack", 24), 15);
  assert.equal(staffelProzent("lack", 100, true), 15);
  assert.equal(staffelProzent("verbrauch", 6), 5);
  assert.equal(staffelProzent("verbrauch", 12), 10);
  assert.equal(staffelProzent("verbrauch", 24), 15);
  assert.equal(staffelProzent("verbrauch", 1, true), 20);
  assert.equal(staffelProzent("oel", 11), 0);
  assert.equal(staffelProzent("oel", 12), 5);
  assert.equal(staffelProzent("oel", 500), 5);
  assert.deepEqual(staffelZeilen("lack").map((z) => z.prozent), [5, 10, 15]);
  assert.equal(staffelZeilen("verbrauch").some((z) => z.palette && z.prozent === 20), true);
});

test("Katalog startet bei Lack, Verbrauch und Pflege, der Rest hat keine Staffel", () => {
  assert.equal(einordnen(produkt("klar", "klarlack-produkte")).profil, "lack");
  assert.equal(einordnen(produkt("spachtel", "spachtel", { title: "3M 05096 Spachtel Putty Verde" })).profil, "verbrauch");
  assert.equal(einordnen(produkt("fein", "grundierung-fueller", { title: "Feinspachtel 200 g" })).gruppe, "verbrauch");
  assert.equal(einordnen(produkt("poly", "klarlack-produkte", { title: "Polyesterspachtel" })).profil, "verbrauch");
  assert.equal(einordnen(produkt("schliff", "schleifmittel-produkte")).katalog, true);
  assert.equal(einordnen(produkt("tuch", "mikrofasertuecher")).profil, "verbrauch");
  const oel = einordnen(produkt("oel", "motoroel", { title: "Motoröl 5W-30", productType: "Motoröl" }));
  assert.equal(oel.profil, "oel");
  assert.equal(oel.katalog, false);
  assert.equal(einordnen(produkt("maschine", "maschinen-werkzeug", { title: "Poliermaschine" })).profil, null);
  assert.equal(einordnen(produkt("pistole", "lackierpistolen-zubehor")).profil, null);
  assert.equal(einordnen(produkt("wunsch", "klarlack-produkte", { title: "Wunschfarbe Rot" })).profil, null);
  assert.equal(einordnen(produkt("misch", "haerter", { title: "Mischfarbe" })).profil, null);
  assert.equal(einordnen(produkt("abo", "verbrauchsmaterial", { title: "Abo-Set Schleifmittel", tags: ["Abo"] })).profil, null);
  assert.equal(einordnen(produkt("batt", "verbrauchsmaterial", { title: "Batterie 12V" })).profil, null);
  assert.equal(einordnen(produkt("boerse", "verbrauchsmaterial", { tags: ["Teilebörse"] })).profil, null);
  assert.equal(AUSSCHLUSS_HANDLES.length, 0);
  assert.equal(einordnen(produkt("sonder", "klarlack-produkte"), ["sonder"]).grund, "ausschluss");
});

test("Interne Nummern und Bezugsquellen bleiben unsichtbar", () => {
  assert.equal(istInterneNummer("AA-12345"), true);
  assert.equal(istInterneNummer("AA12345"), true);
  assert.equal(kundenArtikelnummer("AA-12345", "4001234567890"), "4001234567890");
  assert.equal(kundenArtikelnummer("AA-12345", ""), "");
  assert.equal(kundenArtikelnummer("MIPA-CC9", ""), "MIPA-CC9");
  assert.equal(markeSichtbar("Glasurit"), true);
  assert.equal(markeSichtbar("FRIZ"), false);
  assert.equal(markeSichtbar("AVO"), false);
  assert.equal(markeSichtbar("NAPA"), false);
  assert.equal(markeSichtbar("DS Color"), false);
  assert.equal(markeSichtbar("Inter Cars"), false);
  const treffer = findeArtikel([
    {
      node: {
        handle: "klarlack-test",
        title: "Klarlack Test",
        variants: { edges: [{ node: { id: "gid://shopify/ProductVariant/7", sku: "AA-9", barcode: "4001234567890", title: "Default Title" } }] },
      },
    },
  ], "AA-9");
  assert.equal(treffer, null);
  assert.equal(findeArtikel([
    {
      node: {
        handle: "klarlack-test",
        title: "Klarlack Test",
        variants: { edges: [{ node: { id: "gid://shopify/ProductVariant/7", sku: "AA-9", barcode: "4001234567890" } }] },
      },
    },
  ], "4001234567890")?.variant.id, "gid://shopify/ProductVariant/7");
});

test("Kundentexte bleiben sachlich", () => {
  const texte = [GROSSKUNDEN_BESCHREIBUNG, NUR_GEWERBE, ZAHLUNG_ERST, ZAHLUNG_STAMM, STAFFEL_HINWEIS, PALETTE_HINWEIS].join("\n");
  assert.equal(VERBOTEN.test(texte), false);
  assert.match(texte, /Gewerbetreibende/);
  assert.match(texte, /netto/);
  assert.match(texte, /Vorkasse/);
  assert.match(texte, /14 Tagen/);
  assert.match(texte, /Warenkorb/);
  assert.match(GROSSKUNDEN_LEAD, /Verkauf nur an Gewerbetreibende/);
  const formular = readFileSync(new URL("../src/components/GrosskundenFormular.tsx", import.meta.url), "utf8");
  const seite = readFileSync(new URL("../src/pages/Grosskunden.tsx", import.meta.url), "utf8");
  const inbox = readFileSync(new URL("../src/components/Inbox.tsx", import.meta.url), "utf8");
  assert.equal(formular.includes("Verkauf nur an Gewerbetreibende"), false);
  assert.equal(seite.includes("Verkauf nur an Gewerbetreibende"), false);
  assert.match(seite, /GROSSKUNDEN_LEAD/);
  assert.equal(seite.includes("Staffeln auf den Nettopreis"), false);
  assert.equal(seite.includes("STAFFEL_HINWEIS"), false);
  assert.equal(seite.includes("staffelZeilen"), false);
  assert.equal(seite.includes("Keine Staffel gibt es"), false);
  assert.equal(seite.includes("Die Stufen stehen unten"), false);
  assert.match(formular, /Ich kaufe als Gewerbetreibender\./);
  assert.match(formular, /Preise netto, zuzüglich gesetzlicher MwSt\./);
  assert.match(formular, /USt-IdNr\. \(optional\)/);
  assert.equal(/Branche|<select/.test(formular), false);
  assert.equal(/branche/.test(inbox), false);
  for (const datei of [
    "../src/pages/Grosskunden.tsx",
    "../src/components/GrosskundenKatalog.tsx",
    "../src/components/GrosskundenFormular.tsx",
  ]) {
    const quell = readFileSync(new URL(datei, import.meta.url), "utf8")
      .split("\n")
      .filter((zeile) => !zeile.trim().startsWith("import "))
      .join("\n");
    assert.equal(VERBOTEN.test(quell), false, datei);
  }
});

test("Anfrage und Nachweis werden vor dem Versand geprüft", () => {
  const basis = {
    firma: "Lack GmbH",
    ansprechpartner: "Ada Lack",
    email: "ada@lack.example",
    telefon: "0202 82690",
    ust: "DE123456789",
    strasse: "Handelstraße 1",
    plz: "42277",
    ort: "Wuppertal",
    gewerbe: true,
  };
  const gueltig = anfragePruefen(basis);
  assert.equal(gueltig.ok, true);
  assert.equal(gueltig.wert.ust.anzeige, "DE123456789");
  assert.equal("branche" in gueltig.wert, false);
  assert.equal(anfragePruefen({ ...basis, plz: "1010" }).ok, false);
  assert.equal(anfragePruefen({ ...basis, ust: "DE123" }).ok, false);
  assert.match(anfragePruefen({ ...basis, ust: "DE123" }).fehler[0], /USt-IdNr/);
  const ohneUst = anfragePruefen({ ...basis, ust: "" });
  assert.equal(ohneUst.ok, true);
  assert.equal(ohneUst.wert.ust, null);
  assert.equal(anfragePruefen({ ...basis, ust: "   " }).ok, true);
  const { ust: _weg, ...ohneFeld } = basis;
  assert.equal(anfragePruefen(ohneFeld).ok, true);
  assert.equal(anfragePruefen({ ...basis, branche: "Privat" }).ok, true);
  assert.equal(anfragePruefen({ ...basis, branche: "Privat" }).wert.branche, undefined);
  assert.deepEqual(ustIdZerlegen("de 123456789"), { land: "DE", nummer: "123456789", anzeige: "DE123456789" });
  assert.equal(ustIdZerlegen(""), null);
  const pdf = Buffer.from("%PDF-1.4\n").toString("base64");
  assert.equal(dateiPruefen({ name: "Gewerbe.pdf", inhalt: pdf }).ok, true);
  assert.equal(dateiPruefen({ name: "x.txt", inhalt: Buffer.from("hallo").toString("base64") }).grund, "typ");
  assert.equal(positionenPruefen([{ variantId: "gid://shopify/ProductVariant/5", menge: 12 }]).ok, true);
  assert.equal(positionenPruefen([{ variantId: "frei", menge: 1 }]).ok, false);
});

test("PDF nennt Stand, Nettopreise und Staffel", () => {
  const bytes = katalogPdf([
    {
      titel: "Klarlack 5 L",
      nummer: "4001234567890",
      gruppe: "Lack",
      netto: 100,
      staffel: [{ label: "ab 12 Stück", prozent: 10, preis: 90 }],
    },
  ], { stand: new Date("2026-12-09T12:00:00Z") });
  const text = Buffer.from(bytes).toString("latin1");
  assert.match(text, /^%PDF-1.4/);
  assert.match(text, /Stand: 09\.12\.2026/);
  assert.match(text, /netto/);
  assert.match(text, /ab 12/);
  assert.equal(VERBOTEN.test(text), false);
});

test("Shop-Schalter sind aus und rufen das Netz nicht auf", async () => {
  assert.equal(paletteSchalter({}), false);
  assert.equal(tagSchalter({}), false);
  assert.equal(istB2B({ app_metadata: { b2b: true } }), true);
  assert.equal(istB2B({ app_metadata: { b2b: "true" } }), false);
  let aufrufe = 0;
  const fetchImpl = async () => { aufrufe += 1; throw new Error("netz"); };
  const aus = await entwurfAnlegen({ email: "a@b.de" }, { ausfuehren: false, fetchImpl, token: "shpat_test" });
  assert.deepEqual(aus, { ok: false, aktion: "aus", ausgefuehrt: false });
  const tag = await gewerbeTagSetzen("a@b.de", { ausfuehren: false, fetchImpl, token: "shpat_test" });
  assert.equal(tag.ausgefuehrt, false);
  assert.equal(aufrufe, 0);

  const eingabe = entwurfEingabe({
    email: "ada@lack.example",
    firma: "Lack GmbH",
    plz: "42277",
    positionen: [{ variantId: "gid://shopify/ProductVariant/5", menge: 12, profil: "lack", palette: false }],
  });
  assert.deepEqual(eingabe.tags, ["grosskunden-anfrage"]);
  assert.equal(eingabe.shippingLine.priceWithCurrency.amount, "0.00");
  assert.equal(eingabe.lineItems[0].appliedDiscount.value, 10);
  assert.equal(eingabe.lineItems[0].appliedDiscount.valueType, "PERCENTAGE");
  assert.equal(/shopify/i.test(`${eingabe.note} ${eingabe.shippingLine.title} ${eingabe.lineItems[0].appliedDiscount.description}`), false);

  const schritte = [];
  const mock = async (_url, init) => {
    const body = JSON.parse(init.body);
    schritte.push(body.query.includes("draftOrderCreate") ? "entwurf" : "anders");
    assert.equal(body.variables.input.lineItems[0].appliedDiscount.value, 10);
    return { ok: true, status: 200, json: async () => ({ data: { draftOrderCreate: { draftOrder: { id: "gid://shopify/DraftOrder/1", name: "#D1" }, userErrors: [] } } }) };
  };
  const an = await entwurfAnlegen(eingabe, { ausfuehren: true, fetchImpl: mock, token: "shpat_test" });
  assert.equal(an.aktion, "angelegt");
  assert.deepEqual(schritte, ["entwurf"]);
});

test("Migration setzt b2b nur für Admins und bleibt im Repo", () => {
  const sql = readFileSync(new URL("../supabase/migrations/20261209_grosskunden.sql", import.meta.url), "utf8");
  assert.match(sql, /NICHT in der Produktion/);
  assert.match(sql, /enable row level security/);
  assert.match(sql, /approve_grosskunden_anfrage/);
  assert.match(sql, /jsonb_build_object\('b2b', true\)/);
  assert.match(sql, /'rolle'\) = 'admin'/);
  assert.match(sql, /revoke all on function public\.approve_grosskunden_anfrage/);
  assert.match(sql, /gewerbenachweis/);
  assert.equal(/draftOrderCreate/.test(sql), false);
  assert.match(sql, /ust_idnr text not null/);
  assert.match(sql, /ust_land text not null/);
  assert.match(sql, /branche text not null check \(branche in \('Lackierer', 'Werkstatt', 'Händler', 'Sonstiges'\)\)/);
});

test("Neue Migration lockert nur USt und Branche und wird nicht angewendet", () => {
  const sql = readFileSync(new URL("../supabase/migrations/20261210_grosskunden_ust_branche.sql", import.meta.url), "utf8");
  assert.match(sql, /NICHT ausführen/);
  assert.match(sql, /alter column ust_idnr drop not null/i);
  assert.match(sql, /alter column ust_land drop not null/i);
  assert.match(sql, /alter column branche drop not null/i);
  assert.match(sql, /drop constraint if exists grosskunden_anfragen_branche_check/);
  assert.equal(/create table/i.test(sql), false);
  assert.equal(/drop column/i.test(sql), false);
});
