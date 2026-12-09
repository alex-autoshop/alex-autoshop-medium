import test from "node:test";
import assert from "node:assert/strict";
import { namenTreffer, ordneTreffer, tokenisiere } from "../shared/shop-suche.js";

const hs = { title: "Spies Hecker Serie 600 Harz HS679 3.5L (glanzlos)", vendor: "Spies Hecker", productType: "Additiv", tags: ["Additiv"], skus: ["AA-2754"] };
const anderer = { title: "Spies Hecker Härter 3008 Normal HS 1 L", vendor: "Spies Hecker", skus: ["AA-9999"] };
const getrennt = { title: "Serie 600 Harz HS 679", vendor: "Spies Hecker", skus: [] };
const bindestrich = { title: "Harz HS-679 glanzlos", vendor: "Spies Hecker", skus: [] };
const punkt = { title: "Harz HS.679", vendor: "Spies Hecker", skus: [] };
const fremd = { title: "Sikkens Autoclear Klarlack 5 L", vendor: "Sikkens", productType: "Klarlack", skus: [] };
const lang = { title: "Set 16790", skus: ["X-6790"] };
const nurSku = { title: "Anderes Gebinde", vendor: "Mipa", skus: ["HS679"] };

test("679 steckt in HS679, auch mit Leerzeichen, Bindestrich und Punkt", () => {
  const liste = [anderer, hs, getrennt, bindestrich, punkt, fremd, lang, nurSku];
  for (const q of ["679", "spies hecker 679", "Spies Hecker HS679", "hs 679", "hs-679", "HS.679", "hs679"]) {
    const titel = ordneTreffer(liste, q).map((p) => p.title);
    assert.ok(titel.includes(hs.title), q);
    assert.ok(!titel.includes(lang.title), q);
    assert.ok(!titel.includes(anderer.title) || !/679/.test(q) || q === "679", q);
  }
  const nur = ordneTreffer(liste, "spies hecker 679").map((p) => p.title);
  assert.equal(nur[0], hs.title);
  assert.ok(nur.includes(getrennt.title));
  assert.ok(!nur.includes(anderer.title));
  assert.ok(!nur.includes(fremd.title));
  const zahlen = ordneTreffer(liste, "679").map((p) => p.title);
  assert.ok(zahlen.includes(getrennt.title));
  assert.ok(zahlen.includes(bindestrich.title));
  assert.ok(zahlen.includes(punkt.title));
  assert.ok(zahlen.includes(nurSku.title));
  assert.ok(zahlen.indexOf(hs.title) < zahlen.indexOf(nurSku.title));
});

test("Marke ohne Nummer bleibt vollständig", () => {
  const liste = [hs, anderer, fremd];
  const spies = ordneTreffer(liste, "spies hecker").map((p) => p.title);
  assert.deepEqual(spies, [anderer.title, hs.title].sort((a, b) => a.localeCompare(b, "de")));
  assert.deepEqual(ordneTreffer(liste, "sikkens").map((p) => p.title), [fremd.title]);
  assert.deepEqual(ordneTreffer(liste, "klarlack").map((p) => p.title), [fremd.title]);
});

test("Alle Wörter müssen irgendwo treffen, Titel schlägt den Rest", () => {
  const liste = [
    { title: "Klarlack Set", vendor: "Spies Hecker" },
    { title: "Spies Hecker Klarlack", vendor: "Alex Autoshop" },
    { title: "Nur Klarlack", vendor: "Mipa", tags: ["Spies"] },
  ];
  const aus = ordneTreffer(liste, "spies hecker");
  assert.equal(aus[0].title, "Spies Hecker Klarlack");
  assert.equal(aus[1].title, "Klarlack Set");
  assert.equal(aus.length, 2);
});

test("Code im Titel vor derselben Nummer nur in der Artikelnummer", () => {
  const liste = [nurSku, hs];
  assert.equal(ordneTreffer(liste, "679")[0].title, hs.title);
});

test("Umlaute und kleine Tippfehler", () => {
  const liste = [
    { title: "Kunststofffüller für Kunststoff", vendor: "Sikkens" },
    { title: "Härter Straße", vendor: "Mipa" },
  ];
  assert.equal(ordneTreffer(liste, "fueller").length, 1);
  assert.equal(ordneTreffer(liste, "füller")[0].title, liste[0].title);
  assert.equal(ordneTreffer(liste, "fuer")[0].title, liste[0].title);
  assert.equal(ordneTreffer(liste, "haerter")[0].title, liste[1].title);
  assert.equal(ordneTreffer(liste, "strasse")[0].title, liste[1].title);
  assert.equal(ordneTreffer([anderer], "heckr")[0].title, anderer.title);
  assert.equal(ordneTreffer([fremd, hs], "sikens")[0].title, fremd.title);
  assert.equal(ordneTreffer([hs], "hekr").length, 0);
  assert.deepEqual(
    ordneTreffer([{ title: "Harz HS679" }, { title: "Harz HS675" }], "HS679").map((p) => p.title),
    ["Harz HS679"],
  );
  assert.equal(ordneTreffer([{ title: "Harz HZ679" }], "HS679").length, 1);
  assert.equal(ordneTreffer([fremd], "zzzz").length, 0);
});

test("Interne AA-Nummer trifft gezielt, das Kürzel allein nicht", () => {
  const liste = [hs, { title: "Anderes Produkt", skus: ["AA-1000"] }];
  assert.equal(ordneTreffer(liste, "AA-2754")[0].title, hs.title);
  assert.equal(ordneTreffer(liste, "2754")[0].title, hs.title);
  assert.equal(ordneTreffer(liste, "aa").length, 0);
  assert.deepEqual(tokenisiere("AA-2754"), ["aa2754"]);
});

test("Schlagwort, Produkttyp und Variantennummer", () => {
  const p = {
    title: "Gebinde neutral",
    vendor: "Alex Autoshop",
    productType: "Schleifmittel",
    tags: ["Rhynogrip"],
    skus: [],
    variants: { edges: [{ node: { sku: "RG-800" } }] },
  };
  assert.equal(ordneTreffer([p], "schleifmittel").length, 1);
  assert.equal(ordneTreffer([p], "rhynogrip").length, 1);
  assert.equal(ordneTreffer([p], "rg 800").length, 1);
  assert.equal(ordneTreffer([p], "rg-800").length, 1);
});

test("3.5 und 35 treffen 3.5L, 679 nicht 6790", () => {
  const dose = { title: "Verdünnung 3.5L", skus: [] };
  assert.equal(ordneTreffer([dose], "3.5").length, 1);
  assert.equal(ordneTreffer([dose], "35").length, 1);
  assert.equal(ordneTreffer([lang], "6790").length, 1);
  assert.equal(ordneTreffer([lang], "679").length, 0);
});

test("Marken und Kategorien ignorieren die reine Nummer", () => {
  const namen = [
    { name: "Spies Hecker" },
    { name: "Sikkens" },
    { name: "Klarlack" },
    { name: "Teilebörse" },
    { name: "Empfehlung" },
  ];
  assert.deepEqual(namenTreffer("spies hecker 679", namen).map((n) => n.name), ["Spies Hecker"]);
  assert.deepEqual(namenTreffer("sikkens", namen).map((n) => n.name), ["Sikkens"]);
  assert.deepEqual(namenTreffer("klarlack", namen).map((n) => n.name), ["Klarlack"]);
  assert.deepEqual(namenTreffer("679", namen), []);
  assert.deepEqual(namenTreffer("haerter", [{ name: "Härter" }, { name: "Klarlack" }]).map((n) => n.name), ["Härter"]);
});
