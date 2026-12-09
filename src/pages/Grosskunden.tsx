import { lazy, Suspense, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { FileText, Package, Percent, Phone } from "lucide-react";
import { Seo } from "@/components/Seo";
import { GrosskundenFormular } from "@/components/GrosskundenFormular";
import { useAuth } from "@/context/AuthContext";
import { SHOP_INFO } from "@/data/shopInfo";
import { supabase } from "@/lib/supabase";
import {
  GROSSKUNDEN_BESCHREIBUNG,
  GROSSKUNDEN_H1,
  GROSSKUNDEN_LEAD,
  GROSSKUNDEN_TITEL,
  NUR_GEWERBE,
  STAFFEL_HINWEIS,
  ZAHLUNG_ERST,
  ZAHLUNG_STAMM,
  istB2B,
  staffelZeilen,
} from "../../shared/grosskunden.js";

const Katalog = lazy(() => import("@/components/GrosskundenKatalog"));

const ANGEBOT = [
  { icon: Percent, titel: "Staffelpreise", text: "Ab Menge sinkt der Nettopreis. Die Stufen stehen unten." },
  { icon: Package, titel: "Palettenkauf", text: "Verbrauchsmaterial und Pflege: 20 % auf die Palette." },
  { icon: FileText, titel: "Rechnung für Stammkunden", text: `${ZAHLUNG_ERST} ${ZAHLUNG_STAMM}` },
  { icon: Phone, titel: "Persönlicher Ansprechpartner", text: `Du erreichst uns unter ${SHOP_INFO.phone}.` },
];

function StaffelBlock({ titel, profil, zusatz }: { titel: string; profil: string; zusatz?: string }) {
  const zeilen = staffelZeilen(profil);
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <h3 className="text-lg mb-2">{titel}</h3>
      {zusatz && <p className="text-sm text-muted-foreground mb-3">{zusatz}</p>}
      <ul className="text-sm space-y-1">
        {zeilen.map((zeile) => (
          <li key={zeile.label} className="flex justify-between gap-4">
            <span>{zeile.label}</span>
            <span className="font-semibold tabular-nums">{zeile.prozent} %</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Grosskunden() {
  const { user, loading } = useAuth();
  const [params] = useSearchParams();
  const vorschau = import.meta.env.DEV && params.get("vorschau") === "katalog";
  const frei = istB2B(user) || vorschau;
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (!user || istB2B(user) || !supabase) return;
    let lebt = true;
    supabase
      .from("grosskunden_anfragen")
      .select("status")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .then(({ data, error }) => {
        if (!lebt || error || !data?.length) return;
        setStatus(String(data[0].status || ""));
      });
    return () => { lebt = false; };
  }, [user]);

  return (
    <div>
      <Seo title={GROSSKUNDEN_TITEL} description={GROSSKUNDEN_BESCHREIBUNG} titelFertig />
      {loading ? (
        <div className="container py-20 text-center text-muted-foreground">Wird geladen …</div>
      ) : frei ? (
        <Suspense fallback={<div className="container py-20 text-center text-muted-foreground">Katalog wird geladen …</div>}>
          <Katalog vorschau={vorschau && !istB2B(user)} />
        </Suspense>
      ) : (
        <Oeffentlich email={user?.email || ""} status={status} angemeldet={!!user} />
      )}
    </div>
  );
}

function Oeffentlich({ email, status, angemeldet }: { email: string; status: string; angemeldet: boolean }) {
  return (
    <>
      <section className="container py-12 sm:py-16 max-w-3xl">
        <p className="text-primary font-semibold uppercase tracking-wide text-sm mb-3">Für Lackierer, Werkstätten und Händler</p>
        <h1 className="text-3xl sm:text-5xl leading-tight mb-5">{GROSSKUNDEN_H1}</h1>
        <p className="text-muted-foreground text-lg leading-relaxed">{GROSSKUNDEN_LEAD}</p>
        <p className="mt-4 text-sm font-semibold">{NUR_GEWERBE}</p>
      </section>

      <section className="container pb-12 grid sm:grid-cols-2 gap-4">
        {ANGEBOT.map((punkt) => {
          const Icon = punkt.icon;
          return (
          <div key={punkt.titel} className="card-tilt hover:translate-y-0 p-6">
            <Icon className="w-6 h-6 text-primary mb-3" />
            <h2 className="text-xl mb-2">{punkt.titel}</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">{punkt.text}</p>
          </div>
          );
        })}
      </section>

      <section className="container pb-12">
        <h2 className="text-2xl mb-2">Staffeln auf den Nettopreis</h2>
        <p className="text-sm text-muted-foreground mb-5 max-w-3xl leading-relaxed">{STAFFEL_HINWEIS}</p>
        <div className="grid lg:grid-cols-3 gap-4">
          <StaffelBlock
            titel="Lack"
            profil="lack"
            zusatz="Härter, Klarlack, Füller, Verdünnung und Additive."
          />
          <StaffelBlock
            titel="Verbrauchsmaterial und Pflege"
            profil="verbrauch"
            zusatz="Schleifmittel, Abdeckmaterial, Mikrofaser, Kleben, Dichten, Reiniger und Pflege."
          />
          <StaffelBlock
            titel="Öle"
            profil="oel"
            zusatz="Höchstens 5 %. Öle sind im ersten Katalog noch nicht enthalten."
          />
        </div>
        <p className="text-sm text-muted-foreground mt-4 max-w-3xl leading-relaxed">
          Keine Staffel gibt es für Maschinen und Werkzeug, Wunschfarben und Mischfarben, Abo-Sets, Batterien und die Teilebörse.
          Einzelne Artikel können nach einer Margenprüfung aus dem Katalog genommen werden.
        </p>
      </section>

      <section className="container pb-16 max-w-3xl">
        {status === "pending" ? (
          <div className="card-tilt hover:translate-y-0 p-6 sm:p-8">
            <h2 className="text-2xl mb-2">Anfrage wird geprüft</h2>
            <p className="text-muted-foreground leading-relaxed">
              Deine Unterlagen sind da. Sobald das Gewerbekonto freigegeben ist, siehst du den Katalog nach dem nächsten Login.
            </p>
          </div>
        ) : status === "accepted" ? (
          <div className="card-tilt hover:translate-y-0 p-6 sm:p-8">
            <h2 className="text-2xl mb-2">Freigabe ist hinterlegt</h2>
            <p className="text-muted-foreground leading-relaxed">
              Bitte einmal ab- und wieder anmelden. Danach ist der Katalog mit Nettopreisen sichtbar.
            </p>
          </div>
        ) : (
          <GrosskundenFormular vorbelegt={email} />
        )}
        {!angemeldet && (
          <p className="text-sm text-muted-foreground mt-4">
            Schon ein Konto? <Link to="/konto" className="text-primary font-semibold underline underline-offset-2">Anmelden</Link>
          </p>
        )}
        <p className="text-sm text-muted-foreground mt-6">
          Fragen vorab: <a className="text-primary font-semibold" href={`tel:${SHOP_INFO.phoneIntl}`}>{SHOP_INFO.phone}</a>
          {" · "}
          <a className="text-primary font-semibold" href={`mailto:${SHOP_INFO.email}`}>{SHOP_INFO.email}</a>
        </p>
      </section>
    </>
  );
}
