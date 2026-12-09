import { lazy, Suspense, useEffect, useState } from "react";
import { Navigate, useLocation, useSearchParams } from "react-router-dom";
import { aboAktivMerken } from "@/lib/aboListe";
import { Phone, MessageCircle, ChevronDown, Wrench, Palette, PackageSearch } from "lucide-react";
import { Seo } from "@/components/Seo";
import { MembershipCalculator } from "@/components/MembershipCalculator";
import { ProduktAbo } from "@/components/ProduktAbo";
import { useAuth } from "@/context/AuthContext";
import { useAboSichtbar } from "@/lib/aboSichtbar";
import { DIENSTLEISTUNG_BUCHBAR } from "../../shared/mitgliedspreise.js";
import { PRODUKT_ABO_PREISE } from "../../shared/produktabo.js";
import { SHOP_INFO, whatsappLink } from "@/data/shopInfo";
import { cn } from "@/lib/utils";
import { useTeileboerseSichtbar } from "@/lib/teileboerseSichtbar";
import { labelFuer } from "../../shared/listen-zustand.js";
import { ListenRahmen } from "@/lib/listenRueckkehr";

const MembershipCards = DIENSTLEISTUNG_BUCHBAR
  ? lazy(() => import("@/components/MembershipCards").then((m) => ({ default: m.MembershipCards })))
  : null;

const euro = (n: number) =>
  new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(n);

type Bereich = "dienstleistung" | "lack" | "werkstatt";

const ANGEBOTE: { id: Bereich; titel: string; text: string; icon: typeof Wrench }[] = [
  {
    id: "dienstleistung",
    titel: "Dienstleistungs-Mitgliedschaft",
    text: "Rabatt im Shop, dazu Lieferung, Gratis-Farbe, Farbfehlerschutz und Aufbereitung. Nicht in der Teilebörse.",
    icon: Wrench,
  },
  {
    id: "lack",
    titel: "Lackierfarben-Abo",
    text: "Farbe nach Monatsbedarf: du sagst, wie viel Lack du im Monat brauchst.",
    icon: Palette,
  },
  {
    id: "werkstatt",
    titel: "Werkstatt-Abo",
    text: "Shop-Produkte mit 15, 28 oder 40 %. Der Beitrag hängt an der Ersparnis.",
    icon: PackageSearch,
  },
];

const FAQ_OEFFENTLICH = [
  {
    q: "Gilt die Mitgliedschaft nur in Wuppertal?",
    a: "Nein — deutschlandweit. Jeder kann Mitglied werden: Werkstätten, Aufbereiter, Selbstständige und auch Privatkunden. Die Mitgliedschaft gilt im Shop: dort ist der Versand mit aktiver bezahlter Mitgliedschaft (Level 1–3) kostenlos. In der Teilebörse gilt ein Preis für alle. Jedes Paket kostet 7,49 €, das erste ist ab 150 € Warenwert frei, jedes weitere wird berechnet. Ab vier Paketen nennen wir den Preis der Spedition — auch für Mitglieder.",
  },
  {
    q: "Wie werde ich Mitglied?",
    a: "Ruf uns an (0202 82690), schreib per WhatsApp oder komm direkt im Laden vorbei. Die Anmeldung dauert 5 Minuten — der Rabatt gilt sofort.",
  },
  {
    q: "Wie kündige ich?",
    a: "Über die Schaltfläche „Verträge hier kündigen“, per E-Mail an info@alex-autoshop.de oder per Brief. Dafür musst du dich nicht anmelden.",
  },
  {
    q: "Gilt der Rabatt auf alles?",
    a: "Der Rabatt gilt im Shop auf Lack und Werkstattbedarf. In der Teilebörse gibt es keine Mitgliedspreise und keinen Mitglieds-Versand: dort zahlt jeder denselben Paketpreis, 7,49 € je Paket, das erste frei ab 150 €.",
  },
];

const FAQ_ABO = [
  {
    q: "Kann ich monatlich kündigen?",
    a: "Lackierfarben-Abo und Werkstatt-Abo haben eine Mindestlaufzeit von 3 Monaten, danach jeweils zum Monatsende. Innerhalb der 3 Monate bleiben die offenen Monate zahlungspflichtig, und zwar zum höchsten Monatsbeitrag, der bis dahin angefallen ist. Kündigen können Sie über die Schaltfläche „Verträge hier kündigen“, per E-Mail an info@alex-autoshop.de oder per Brief.",
  },
  {
    q: "Kann ich den Rabatt später ändern?",
    a: "Jederzeit zum Monatswechsel — hoch oder runter, je nachdem wie viel dein Betrieb gerade braucht.",
  },
  {
    q: "Für wen lohnt sich welcher Rabatt?",
    a: `Je Position 20 % Ihrer Ersparnis, mindestens ${euro(PRODUKT_ABO_PREISE[15])} bei 15 %, ${euro(PRODUKT_ABO_PREISE[28])} bei 28 % und ${euro(PRODUKT_ABO_PREISE[40])} bei 40 %. Die Ersparnis selbst kürzen wir nicht. Die Stufe lohnt sich, sobald der Rabatt auf den Einkauf dieser Position den Beitrag übersteigt.`,
  },
];

function bereichAusPfad(pathname: string): Bereich | null {
  if (pathname.endsWith("/werkstatt-abo")) return "werkstatt";
  if (pathname.endsWith("/lackierfarben-abo")) return "lack";
  return null;
}

export default function Mitgliedschaft() {
  const { loading } = useAuth();
  const aboSichtbar = useAboSichtbar();
  const { pathname } = useLocation();
  const pfadBereich = bereichAusPfad(pathname);
  const [suchParams] = useSearchParams();
  useEffect(() => {
    if (aboSichtbar && suchParams.get("status") === "success") aboAktivMerken();
  }, [suchParams, aboSichtbar]);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [bereich, setBereich] = useState<Bereich>(pfadBereich ?? (aboSichtbar ? "lack" : "dienstleistung"));
  const { sichtbar: teileSichtbar } = useTeileboerseSichtbar();

  useEffect(() => {
    if (pfadBereich && aboSichtbar) setBereich(pfadBereich);
  }, [pfadBereich, aboSichtbar]);

  if (!loading && !aboSichtbar && pfadBereich) {
    return <Navigate to="/mitgliedschaft" replace />;
  }

  const angebote = ANGEBOTE.filter((a) => {
    if (a.id === "dienstleistung") return DIENSTLEISTUNG_BUCHBAR;
    return aboSichtbar;
  });
  const aktiv = angebote.some((a) => a.id === bereich) ? bereich : (angebote[0]?.id ?? "dienstleistung");

  const faqRoh = aboSichtbar ? [...FAQ_OEFFENTLICH, ...FAQ_ABO] : FAQ_OEFFENTLICH;
  const faq = faqRoh.map((eintrag) => {
    if (teileSichtbar) return eintrag;
    if (eintrag.q === "Gilt die Mitgliedschaft nur in Wuppertal?") {
      return { ...eintrag, a: "Nein — deutschlandweit. Jeder kann Mitglied werden: Werkstätten, Aufbereiter, Selbstständige und auch Privatkunden. Die Mitgliedschaft gilt im Shop: dort ist der Versand mit aktiver bezahlter Mitgliedschaft (Level 1–3) kostenlos." };
    }
    if (eintrag.q === "Gilt der Rabatt auf alles?") {
      return { ...eintrag, a: "Der Rabatt gilt im Shop auf Lack und Werkstattbedarf." };
    }
    return eintrag;
  });

  const jsonLd = aboSichtbar && aktiv === "werkstatt"
    ? {
        "@context": "https://schema.org",
        "@type": "OfferCatalog",
        name: "Werkstatt-Abo",
        itemListElement: ([15, 28, 40] as const).map((stufe) => ({
          "@type": "Offer",
          name: `Werkstatt-Abo ${stufe} %`,
          priceCurrency: "EUR",
          price: PRODUKT_ABO_PREISE[stufe].toFixed(2),
          description: `${stufe} % Rabatt, mindestens ${euro(PRODUKT_ABO_PREISE[stufe])} im Monat, sonst 20 % der Ersparnis`,
        })),
      }
    : undefined;

  return (
    <ListenRahmen label={labelFuer("/mitgliedschaft")} seite={1} bereit>
    <div>
      <Seo
        title={aboSichtbar && aktiv === "werkstatt"
          ? "Werkstatt-Abo – 15, 28 oder 40 % auf Shop-Produkte"
          : aboSichtbar && aktiv === "lack"
            ? "Lackierfarben-Abo – Farbe nach Monatsbedarf"
            : "Mitgliedschaft – Rabatt im Shop, deutschlandweit"}
        description={aboSichtbar
          ? "Lackierfarben-Abo und Werkstatt-Abo für angemeldete Kunden. Mindestlaufzeit 3 Monate, danach monatlich kündbar."
          : teileSichtbar
            ? "Mitgliedschaft im Shop: Rabatt auf Lack und Werkstattbedarf, kostenloser Versand für Mitglieder. Die Teilebörse hat einen Preis für alle."
            : "Mitgliedschaft im Shop: Rabatt auf Lack und Werkstattbedarf, kostenloser Versand für Mitglieder."}
        noindex={Boolean(pfadBereich)}
        jsonLd={jsonLd}
      />

      <section className="section-dark py-10 sm:py-14">
        <div className="container text-center max-w-2xl mx-auto">
          <span className="inline-flex items-center gap-2 rounded-full bg-gold-bright/15 border border-gold-bright/30 text-gold-accent text-xs font-bold uppercase tracking-wide px-4 py-1.5 mb-5">
            Mitgliedschaft
          </span>
          <h1 className="text-3xl sm:text-5xl mb-4">
            {aboSichtbar ? (
              <>Dein Rabatt. <span className="text-gold-accent">Auf genau das, was du brauchst.</span></>
            ) : (
              <>Mitglied werden. <span className="text-gold-accent">Rabatt im Shop.</span></>
            )}
          </h1>
          <p className="text-white/65 text-base sm:text-lg">
            {aboSichtbar
              ? "Lackierfarben-Abo für den monatlichen Lackbedarf, Werkstatt-Abo für einzelne Shop-Produkte. Mindestlaufzeit 3 Monate, danach monatlich kündbar. Plus kostenloser Versand im Shop."
              : "Rabatt auf Lack und Werkstattbedarf, kostenloser Versand für Mitglieder. Deutschlandweit, für Werkstatt und privat."}
          </p>
          {!aboSichtbar && (
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {["Deutschlandweit verfügbar", "Für Werkstatt und privat", "Lieferung direkt zu dir"].map((t) => (
                <span key={t} className="rounded-full bg-white/5 border border-white/15 px-4 py-1.5 text-sm font-semibold text-white/85">
                  {t}
                </span>
              ))}
            </div>
          )}
        </div>
      </section>

      {angebote.length > 0 && (
        <section className="container pt-6 pb-12 sm:pb-16">
          {angebote.length > 1 && (
            <div className={cn("grid gap-4 mx-auto mb-10", angebote.length > 2 ? "sm:grid-cols-3 max-w-5xl" : "sm:grid-cols-2 max-w-3xl")} role="tablist" aria-label="Mitgliedschaft wählen">
              {angebote.map((a) => {
                const an = aktiv === a.id;
                return (
                  <button
                    key={a.id}
                    type="button"
                    role="tab"
                    aria-selected={an}
                    onClick={() => setBereich(a.id)}
                    className={cn(
                      "rounded-2xl border-2 p-5 sm:p-6 text-left transition-all duration-200",
                      an
                        ? "border-primary bg-primary/10 shadow-sm"
                        : "border-border bg-card hover:border-primary/50 hover:bg-primary/5"
                    )}
                  >
                    <span className={cn(
                      "w-11 h-11 rounded-xl flex items-center justify-center mb-3",
                      an ? "bg-primary/20" : "bg-primary/10"
                    )}>
                      <a.icon className="w-5 h-5 text-primary" />
                    </span>
                    <span className="block font-display font-bold text-lg leading-snug">{a.titel}</span>
                    <span className="block text-sm text-muted-foreground mt-1 leading-relaxed">
                      {teileSichtbar ? a.text : a.text.replace(" Nicht in der Teilebörse.", "")}
                    </span>
                    <span className={cn(
                      "inline-block text-xs font-semibold mt-3",
                      an ? "text-primary" : "text-muted-foreground"
                    )}>
                      {an ? "ausgewählt" : "auswählen"}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {MembershipCards && aktiv === "dienstleistung" ? (
            <Suspense fallback={null}>
              <MembershipCards />
            </Suspense>
          ) : aboSichtbar && aktiv === "lack" ? (
            <ProduktAbo key="lack" bereich="lack" />
          ) : aboSichtbar && aktiv === "werkstatt" ? (
            <ProduktAbo key="werkstatt" bereich="werkstatt" />
          ) : null}
        </section>
      )}

      {DIENSTLEISTUNG_BUCHBAR && aktiv === "dienstleistung" && (
        <section className="container pb-12 sm:pb-16">
          <MembershipCalculator />
        </section>
      )}

      {!aboSichtbar && !DIENSTLEISTUNG_BUCHBAR && (
        <section className="container pt-8 pb-4">
          <div className="max-w-3xl mx-auto rounded-2xl border border-border bg-card p-6 sm:p-8">
            <h2 className="text-2xl mb-2">Dienstleistungs-Mitgliedschaft</h2>
            <p className="text-muted-foreground leading-relaxed">
              Rabatt im Shop, Lieferung, Gratis-Farbe, Farbfehlerschutz und Aufbereitung.
              Bestehende Mitgliedschaften bleiben unverändert. Fragen klären wir am Telefon oder per WhatsApp.
            </p>
          </div>
        </section>
      )}

      <section className="container pb-12 sm:pb-16 pt-6">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-2xl mb-6">Häufige Fragen</h2>
          <div className="space-y-3">
            {faq.map((item, i) => (
              <div key={item.q} className="card-tilt hover:translate-y-0 overflow-hidden">
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="w-full flex items-center justify-between gap-3 p-5 text-left font-semibold min-h-[56px]"
                  aria-expanded={openFaq === i}
                >
                  {item.q}
                  <ChevronDown
                    className={cn("w-5 h-5 shrink-0 transition-transform", openFaq === i && "rotate-180")}
                  />
                </button>
                {openFaq === i && (
                  <p className="px-5 pb-5 text-muted-foreground leading-relaxed animate-fade-up">{item.a}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container pb-16">
        <div className="section-dark rounded-3xl p-8 sm:p-12 text-center max-w-3xl mx-auto">
          <h2 className="text-2xl sm:text-3xl mb-3">
            In 5 Minuten <span className="text-gold-accent">Mitglied</span>
          </h2>
          <p className="text-white/65 mb-8">
            Anruf oder WhatsApp genügt — der Rabatt gilt ab dem ersten Einkauf.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <a href={`tel:${SHOP_INFO.phoneIntl}`} className="btn-gold-bright text-lg px-8">
              <Phone className="w-5 h-5" /> {SHOP_INFO.phone}
            </a>
            <a
              href={whatsappLink("Hallo, ich interessiere mich für eine Mitgliedschaft bei Alex Autoshop.")}
              target="_blank"
              rel="noopener noreferrer"
              className="btn bg-white/10 text-white hover:bg-white/20 text-lg px-8"
            >
              <MessageCircle className="w-5 h-5" /> Per WhatsApp
            </a>
          </div>
        </div>
      </section>
    </div>
    </ListenRahmen>
  );
}
