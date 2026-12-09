import test from "node:test";
import assert from "node:assert/strict";
import anfrage from "../api/_grosskunden-anfrage.js";
import palette from "../api/_grosskunden-palette.js";
import freigabe from "../api/_grosskunden-freigabe.js";
import katalog from "../api/_grosskunden-katalog.js";
import { readFileSync, readdirSync } from "node:fs";

function res() {
  return {
    statusCode: 0,
    body: "",
    headers: {},
    setHeader(k, v) { this.headers[k] = v; },
    status(code) { this.statusCode = code; return this; },
    end(body) { this.body = body; },
    json() { return JSON.parse(this.body || "{}"); },
  };
}

function post(body, headers = {}) {
  return { method: "POST", body, headers };
}

function schluessel() {
  const vorher = process.env.VITE_SUPABASE_ANON_KEY;
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY && !process.env.SUPABASE_ANON_KEY && !vorher) {
    process.env.VITE_SUPABASE_ANON_KEY = "sb_test";
  }
  return () => {
    if (vorher === undefined) delete process.env.VITE_SUPABASE_ANON_KEY;
    else process.env.VITE_SUPABASE_ANON_KEY = vorher;
  };
}

async function mitFetch(handler, fn) {
  const original = globalThis.fetch;
  const aufrufe = [];
  globalThis.fetch = async (url, init) => {
    const adresse = String(url);
    aufrufe.push({ adresse, init });
    if (adresse.includes("/admin/api/") && !handler.admin) {
      throw new Error(`Admin-API aufgerufen: ${adresse}`);
    }
    return handler(adresse, init);
  };
  try {
    return await fn(aufrufe);
  } finally {
    globalThis.fetch = original;
  }
}

const pdf = Buffer.from("%PDF-1.4\n").toString("base64");

const anfrageBody = {
  firma: "Lack GmbH",
  ansprechpartner: "Ada Lack",
  email: "ada@lack.example",
  telefon: "0202 82690",
  ust: "DE123456789",
  branche: "Lackierer",
  strasse: "Handelstraße 1",
  plz: "42277",
  ort: "Wuppertal",
  gewerbe: true,
  datei: { name: "Gewerbe.pdf", inhalt: pdf },
};

const variante = {
  id: "gid://shopify/ProductVariant/42",
  sku: "AA-999",
  barcode: "4001234567890",
  price: { amount: "119.00" },
  product: {
    handle: "klarlack-test",
    title: "Klarlack Test",
    productType: "Klarlack",
    tags: [],
    collections: { edges: [{ node: { handle: "klarlack-produkte" } }] },
  },
};

test("Registrierung lehnt ein schlechtes Format ab, ohne VIES oder Mail", async () => {
  await mitFetch(() => { throw new Error("netz"); }, async (aufrufe) => {
    const out = res();
    await anfrage(post({ ...anfrageBody, ust: "DE12" }), out);
    assert.equal(out.statusCode, 400);
    assert.equal(aufrufe.length, 0);
  });
});

test("Registrierung prüft VIES und schreibt nicht in den Shop", async () => {
  const env = process.env.RESEND_API_KEY;
  process.env.RESEND_API_KEY = "re_test";
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  try {
    await mitFetch(async (adresse, init) => {
      if (adresse.includes("vies")) {
        const body = JSON.parse(init.body);
        assert.equal(body.countryCode, "DE");
        assert.equal(body.vatNumber, "123456789");
        return { ok: true, status: 200, json: async () => ({ valid: true, name: "---" }) };
      }
      if (adresse.includes("api.resend.com")) {
        const body = JSON.parse(init.body);
        assert.match(body.subject, /Großkunden-Anfrage/);
        assert.equal(/shopify|\bAA-/i.test(body.text), false);
        assert.equal(body.attachments[0].filename, "Gewerbe.pdf");
        return { ok: true, status: 200, json: async () => ({ id: "mail" }) };
      }
      throw new Error(`unerwartet ${adresse}`);
    }, async (aufrufe) => {
      const out = res();
      await anfrage(post(anfrageBody), out);
      assert.equal(out.statusCode, 200);
      assert.equal(out.json().ok, true);
      assert.equal(aufrufe.some((a) => a.adresse.includes("/admin/api/")), false);
    });
  } finally {
    if (env === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = env;
  }
});

test("Palettenanfrage ohne Schalter erzeugt keinen Entwurf", async () => {
  const vorher = {
    palette: process.env.GROSSKUNDEN_PALETTE,
    token: process.env.SHOPIFY_ADMIN_TOKEN,
    resend: process.env.RESEND_API_KEY,
    svc: process.env.SUPABASE_SERVICE_ROLE_KEY,
  };
  delete process.env.GROSSKUNDEN_PALETTE;
  process.env.SHOPIFY_ADMIN_TOKEN = "shpat_test_nicht_echt";
  process.env.RESEND_API_KEY = "re_test";
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  const zurueck = schluessel();
  try {
    await mitFetch(async (adresse, init) => {
      if (adresse.includes("/auth/v1/user")) {
        return { ok: true, status: 200, json: async () => ({ id: "11111111-1111-1111-1111-111111111111", email: "ada@lack.example", email_confirmed_at: "2026-01-01", app_metadata: { b2b: true }, user_metadata: { company_name: "Lack GmbH" } }) };
      }
      if (adresse.includes("/api/2025-07/graphql.json")) {
        return { ok: true, status: 200, json: async () => ({ data: { nodes: [variante] } }) };
      }
      if (adresse.includes("api.resend.com")) {
        const body = JSON.parse(init.body);
        assert.match(body.text, /Kein Bestellentwurf/);
        assert.equal(body.text.includes("AA-999"), false);
        assert.equal(/shopify/i.test(body.text), false);
        assert.match(body.text, /4001234567890/);
        assert.match(body.text, /10 %/);
        return { ok: true, status: 200, json: async () => ({ id: "mail" }) };
      }
      throw new Error(`unerwartet ${adresse}`);
    }, async (aufrufe) => {
      const out = res();
      await palette(post({
        plz: "42277",
        positionen: [{ variantId: "gid://shopify/ProductVariant/42", menge: 12, prozent: 99 }],
      }, { authorization: "Bearer test" }), out);
      assert.equal(out.statusCode, 200, out.body);
      assert.equal(out.json().entwurf, false);
      assert.equal(aufrufe.some((a) => a.adresse.includes("/admin/api/")), false);
    });
  } finally {
    for (const [key, name] of [["GROSSKUNDEN_PALETTE", "palette"], ["SHOPIFY_ADMIN_TOKEN", "token"], ["RESEND_API_KEY", "resend"], ["SUPABASE_SERVICE_ROLE_KEY", "svc"]]) {
      if (vorher[name] === undefined) delete process.env[key];
      else process.env[key] = vorher[name];
    }
    zurueck();
  }
});

test("Mit Schalter baut der Entwurf den Staffelrabatt, ohne das echte Konto", async () => {
  const vorher = {
    palette: process.env.GROSSKUNDEN_PALETTE,
    token: process.env.SHOPIFY_ADMIN_TOKEN,
    resend: process.env.RESEND_API_KEY,
  };
  process.env.GROSSKUNDEN_PALETTE = "1";
  process.env.SHOPIFY_ADMIN_TOKEN = "shpat_test_nicht_echt";
  delete process.env.RESEND_API_KEY;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  const zurueck = schluessel();
  try {
    await mitFetch(Object.assign(async (adresse, init) => {
      if (adresse.includes("/auth/v1/user")) {
        return { ok: true, status: 200, json: async () => ({ id: "11111111-1111-1111-1111-111111111111", email: "ada@lack.example", email_confirmed_at: "2026-01-01", app_metadata: { b2b: true }, user_metadata: {} }) };
      }
      if (adresse.includes("/api/2025-07/graphql.json")) {
        return { ok: true, status: 200, json: async () => ({ data: { nodes: [variante] } }) };
      }
      if (adresse.includes("/admin/api/")) {
        const body = JSON.parse(init.body);
        assert.match(body.query, /draftOrderCreate/);
        assert.deepEqual(body.variables.input.tags, ["grosskunden-anfrage"]);
        assert.equal(body.variables.input.shippingLine.title, "Spedition");
        assert.equal(body.variables.input.shippingLine.priceWithCurrency.amount, "0.00");
        assert.equal(body.variables.input.lineItems[0].quantity, 12);
        assert.equal(body.variables.input.lineItems[0].appliedDiscount.value, 10);
        assert.equal(body.variables.input.lineItems[0].appliedDiscount.valueType, "PERCENTAGE");
        assert.equal(/AA-999|shopify/i.test(JSON.stringify(body.variables.input.note)), false);
        return { ok: true, status: 200, json: async () => ({ data: { draftOrderCreate: { draftOrder: { id: "gid://shopify/DraftOrder/9", name: "#D9" }, userErrors: [] } } }) };
      }
      throw new Error(`unerwartet ${adresse}`);
    }, { admin: true }), async (aufrufe) => {
      const out = res();
      await palette(post({
        plz: "42277",
        positionen: [{ variantId: "gid://shopify/ProductVariant/42", menge: 12 }],
      }, { authorization: "Bearer test" }), out);
      assert.equal(out.statusCode, 200, out.body);
      assert.equal(out.json().entwurf, true);
      assert.equal(aufrufe.filter((a) => a.adresse.includes("/admin/api/")).length, 1);
    });
  } finally {
    if (vorher.palette === undefined) delete process.env.GROSSKUNDEN_PALETTE;
    else process.env.GROSSKUNDEN_PALETTE = vorher.palette;
    if (vorher.token === undefined) delete process.env.SHOPIFY_ADMIN_TOKEN;
    else process.env.SHOPIFY_ADMIN_TOKEN = vorher.token;
    if (vorher.resend === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = vorher.resend;
    zurueck();
  }
});

test("Nur eine Edge-Funktion, damit das Funktionslimit hält", () => {
  const dateien = readdirSync(new URL("../api", import.meta.url))
    .filter((name) => name.startsWith("grosskunden"));
  assert.deepEqual(dateien, ["grosskunden.js"]);
  const quelle = readFileSync(new URL("../api/grosskunden.js", import.meta.url), "utf8");
  assert.match(quelle, /runtime:\s*"edge"/);
  assert.equal(quelle.includes("runtime: \"nodejs\""), false);
  assert.match(quelle, /katalog/);
  const katalogQuelle = readFileSync(new URL("../api/_grosskunden-katalog.js", import.meta.url), "utf8");
  assert.equal(/shopify|vies|einkaufspreis|attachment/i.test(katalogQuelle), false);
});

const katalogBody = {
  firma: "Lack GmbH",
  ansprechpartner: "Ada Lack",
  email: "katalog@lack.example",
  telefon: "0202 82690",
  ust: "",
  umfang: "marken",
  marken: ["Mipa", "Glasurit"],
  kanal: "whatsapp",
  gewerbe: true,
};

test("Händlerkatalog lehnt fehlende Angaben ab, ohne Mail", async () => {
  await mitFetch(() => { throw new Error("netz"); }, async (aufrufe) => {
    const out = res();
    await katalog(post({ ...katalogBody, kanal: "whatsapp", telefon: "" }), out);
    assert.equal(out.statusCode, 400);
    assert.match(out.json().error, /WhatsApp/);
    assert.equal(aufrufe.length, 0);
  });
});

test("Händlerkatalog schickt nur die Anfrage, keinen Katalog und keine Preise", async () => {
  const env = process.env.RESEND_API_KEY;
  process.env.RESEND_API_KEY = "re_test";
  try {
    await mitFetch(async (adresse, init) => {
      if (adresse.includes("api.resend.com")) {
        const body = JSON.parse(init.body);
        assert.match(body.subject, /Händlerkatalog-Anfrage: Lack GmbH/);
        assert.match(body.text, /Nur bestimmte Marken/);
        assert.match(body.text, /Mipa, Glasurit/);
        assert.match(body.text, /per WhatsApp/);
        assert.match(body.text, /USt-IdNr\.: nicht angegeben/);
        assert.match(body.text, /manuell/);
        assert.equal(body.attachments, undefined);
        assert.equal(/shopify|\bbeta\b|einkaufspreis|\d+[.,]\d{2}\s*€|€\s*\d/i.test(body.text), false);
        assert.equal(body.to[0], "info@alex-autoshop.de");
        assert.equal(body.reply_to, "katalog-mail@lack.example");
        return { ok: true, status: 200, json: async () => ({ id: "mail" }) };
      }
      throw new Error(`unerwartet ${adresse}`);
    }, async (aufrufe) => {
      const out = res();
      await katalog(post({ ...katalogBody, email: "katalog-mail@lack.example" }), out);
      assert.equal(out.statusCode, 200, out.body);
      assert.equal(out.json().ok, true);
      assert.equal(aufrufe.length, 1);

      const nochmal = res();
      await katalog(post({ ...katalogBody, email: "katalog-mail@lack.example" }), nochmal);
      assert.equal(nochmal.statusCode, 429);
    });
  } finally {
    if (env === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = env;
  }
});

test("Ohne Freigabe keine Palettenanfrage, Tag bleibt aus", async () => {
  const vorherTag = process.env.GROSSKUNDEN_SHOPIFY_TAG;
  const vorherToken = process.env.SHOPIFY_ADMIN_TOKEN;
  delete process.env.GROSSKUNDEN_SHOPIFY_TAG;
  process.env.SHOPIFY_ADMIN_TOKEN = "shpat_test_nicht_echt";
  const zurueck = schluessel();
  try {
    await mitFetch(async (adresse) => {
      if (adresse.includes("/auth/v1/user")) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            id: "22222222-2222-2222-2222-222222222222",
            email: "alexanderharitopoulos@gmail.com",
            email_confirmed_at: "2026-01-01",
            app_metadata: { rolle: "admin" },
          }),
        };
      }
      throw new Error(`unerwartet ${adresse}`);
    }, async (aufrufe) => {
      const gesperrt = res();
      await palette(post({ plz: "42277", positionen: [{ variantId: "gid://shopify/ProductVariant/42", menge: 1 }] }, { authorization: "Bearer kunde" }), gesperrt);
      // Der Nutzer oben ist Admin, aber nicht b2b. Die Palette muss ablehnen.
      assert.equal(gesperrt.statusCode, 403);

      const out = res();
      await freigabe(post({ anfrageId: "33333333-3333-3333-3333-333333333333" }, { authorization: "Bearer admin" }), out);
      assert.equal(out.statusCode, 200);
      assert.equal(out.json().tag, "aus");
      assert.equal(out.json().ausgefuehrt, false);
      assert.equal(aufrufe.some((a) => a.adresse.includes("/admin/api/")), false);
    });
  } finally {
    if (vorherTag === undefined) delete process.env.GROSSKUNDEN_SHOPIFY_TAG;
    else process.env.GROSSKUNDEN_SHOPIFY_TAG = vorherTag;
    if (vorherToken === undefined) delete process.env.SHOPIFY_ADMIN_TOKEN;
    else process.env.SHOPIFY_ADMIN_TOKEN = vorherToken;
    zurueck();
  }
});
