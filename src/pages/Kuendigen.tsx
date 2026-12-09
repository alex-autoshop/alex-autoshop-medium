import { Seo } from "@/components/Seo";
import { VertragsErklaerung } from "@/components/VertragsErklaerung";
import { useAboSichtbar } from "@/lib/aboSichtbar";

/** Kündigungsbutton nach § 312k BGB — für Mitgliedschaft und die Abos. */
export default function Kuendigen() {
  const aboSichtbar = useAboSichtbar();
  return (
    <div>
      <Seo
        title="Verträge hier kündigen"
        description={aboSichtbar
          ? "Mitgliedschaft, Lackierfarben-Abo oder Werkstatt-Abo bei Alex Autoshop online kündigen."
          : "Mitgliedschaft bei Alex Autoshop online kündigen."}
      />
      <article className="prose-legal">
        <h1>Verträge hier kündigen</h1>
        <p>
          Hier kündigen Sie Ihre Mitgliedschaft{aboSichtbar ? ", Ihr Lackierfarben-Abo oder Ihr Werkstatt-Abo" : ""} bei Alex Autoshop. Sie müssen
          sich dafür nicht anmelden. Nach dem Klick auf „Jetzt kündigen“ sehen Sie sofort eine
          Bestätigung mit Datum und Uhrzeit und erhalten sie zusätzlich per E-Mail.
          {aboSichtbar && " Lackierfarben-Abo und Werkstatt-Abo haben eine Mindestlaufzeit von 3 Monaten. Kündigen Sie vorher, berechnen wir die offenen Monate zum höchsten bisherigen Monatsbeitrag. Danach endet das Abo zum Monatsende."}
        </p>
        <VertragsErklaerung typ="kuendigung" />
        <p><em>Sie können auch formlos per E-Mail an info@alex-autoshop.de oder per Brief kündigen.</em></p>
      </article>
    </div>
  );
}
