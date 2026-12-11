import test from "node:test";
import assert from "node:assert/strict";
import {
  PETEC_RENNER_HANDLES,
  nurPetecMarke,
  petecRang,
  petecVergleich,
  petecZuerst,
} from "../shared/petec-reihenfolge.js";

const p = (handle, title) => ({ node: { handle, title, id: handle || title } });

test("Rennerliste ist eindeutig und beginnt mit den drei meistverkauften Artikeln", () => {
  assert.equal(PETEC_RENNER_HANDLES.length, 214);
  assert.equal(new Set(PETEC_RENNER_HANDLES).size, 214);
  assert.deepEqual(PETEC_RENNER_HANDLES.slice(0, 3), [
    "petec-bremsenreiniger-spray-70060-500-ml",
    "petec-k-d-karosserie-klebe-dichtmasse-schwarz-kartusche-94730-300-ml",
    "petec-hochtemperatur-silikondichtung-matic-schwarz-97720-200-ml",
  ]);
  assert.equal(petecRang(PETEC_RENNER_HANDLES[0]), 0);
  assert.equal(petecRang("unbekannt"), -1);
  assert.equal(petecRang(""), -1);
});

test("Renner zuerst, auch wenn der Titel alphabetisch später käme, Rest nach Titel", () => {
  const liste = [
    p("petec-unbekannt-z", "Zinkspray"),
    p(PETEC_RENNER_HANDLES[2], "Zzz Silikon"),
    p("petec-unbekannt-a", "Aluminium"),
    p(PETEC_RENNER_HANDLES[0], "Zzz Bremse"),
    p(PETEC_RENNER_HANDLES[1], "Aaa Kleben"),
    p("petec-unbekannt-m", "Montage"),
  ];
  assert.deepEqual(petecZuerst(liste).map((x) => x.node.title), [
    "Zzz Bremse",
    "Aaa Kleben",
    "Zzz Silikon",
    "Aluminium",
    "Montage",
    "Zinkspray",
  ]);
});

test("fehlende Handles werden nicht erfunden, die Liste bleibt unangetastet", () => {
  const liste = [p("petec-nur-dieser", "Nur dieser")];
  const aus = petecZuerst(liste);
  assert.deepEqual(aus.map((x) => x.node.handle), ["petec-nur-dieser"]);
  assert.notEqual(aus, liste);
  assert.deepEqual(petecZuerst(null), []);
});

test("ohne Renner-Handle bleibt der Vergleich neutral, damit Preis und Name entscheiden", () => {
  const klarlack = p("mipa-cc9-2k-hs-klarlack-5l", "Klarlack");
  const sonax = p("sonax-profiline", "Politur");
  assert.equal(petecVergleich(klarlack, sonax), 0);
  const teuer = { ...p(PETEC_RENNER_HANDLES[0], "Bremse"), preis: 20 };
  const guenstig = { ...p(PETEC_RENNER_HANDLES[5], "Silikon"), preis: 4 };
  const nachPreis = [teuer, guenstig].sort((a, b) => a.preis - b.preis);
  assert.deepEqual(nachPreis.map((x) => x.preis), [4, 20]);
});

test("nur eine gesetzte Marke Petec löst die Rennerfolge aus", () => {
  assert.equal(nurPetecMarke(["petec"]), true);
  assert.equal(nurPetecMarke(["Petec"]), true);
  assert.equal(nurPetecMarke(["petec", "mipa"]), false);
  assert.equal(nurPetecMarke(["mipa"]), false);
  assert.equal(nurPetecMarke([]), false);
  assert.equal(nurPetecMarke(null), false);
});
