import { Seo } from "@/components/Seo";
import { teileboerseOeffentlich } from "../../shared/teileboerse-schalter.js";

const Datenschutz = () => {
  const teile = teileboerseOeffentlich();
  return (
  <div>
    <Seo
      title="Datenschutz"
      description="Datenschutzerklärung von Alex Autoshop: welche Daten wir verarbeiten und welche Rechte Sie haben."
    />
    <article className="prose-legal">
      <h1>Datenschutzerklärung</h1>
        <p><em>Stand: Dezember 2026</em></p>

      <h2>1. Verantwortlicher</h2>
      <p>
        Verantwortlicher im Sinne der Datenschutz-Grundverordnung (DSGVO):<br />
        <strong>Alex Autoshop</strong>, Inhaber: Alexander Haritopoulos<br />
        Handelstraße 64, 42277 Wuppertal, Deutschland<br />
        Telefon: 0202 82690 · E-Mail: info@alex-autoshop.de
      </p>

      <h2>2. Übersicht der Verarbeitungen</h2>
      <p>
        Wir verarbeiten personenbezogene Daten, wenn Sie unsere Website besuchen, ein Kundenkonto
        anlegen, bestellen, den Assistenten oder Materialplaner nutzen oder mit uns
        kommunizieren. Verarbeitet werden je nach Nutzung: Kontaktdaten (Name, Adresse, E-Mail,
        Telefon), Kontodaten (E-Mail, Passwort — verschlüsselt), Bestell- und Zahlungsdaten,
        Fahrzeugdaten, die Sie freiwillig hinterlegen (z.&nbsp;B. Modell, Farbcode, VIN), Inhalte
        Ihrer Anfragen sowie technische Daten (IP-Adresse, Browsertyp, Zugriffszeitpunkt).
      </p>

      <h2>3. Rechtsgrundlagen</h2>
      <p>
        Die Verarbeitung erfolgt zur Vertragserfüllung und -anbahnung (Art. 6 Abs. 1 lit. b DSGVO,
        z.&nbsp;B. Bestellungen, Kundenkonto), aufgrund berechtigter Interessen (Art. 6 Abs. 1 lit. f
        DSGVO, z.&nbsp;B. sicherer und stabiler Betrieb der Website), aufgrund Ihrer Einwilligung
        (Art. 6 Abs. 1 lit. a DSGVO, z.&nbsp;B. optionale Dienste wie die Übersetzungsfunktion) oder
        zur Erfüllung rechtlicher Pflichten (Art. 6 Abs. 1 lit. c DSGVO, z.&nbsp;B. handels- und
        steuerrechtliche Aufbewahrung).
      </p>

      <h2>4. Hosting (Vercel)</h2>
      <p>
        Diese Website wird bei Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, USA
        gehostet. Beim Aufruf der Website verarbeitet Vercel technisch notwendige Daten
        (IP-Adresse, Zeitpunkt, abgerufene Ressource) in Server-Logs. Rechtsgrundlage ist unser
        berechtigtes Interesse an der sicheren Bereitstellung der Website (Art. 6 Abs. 1 lit. f
        DSGVO). Mit Vercel besteht ein Auftragsverarbeitungsvertrag; die Übermittlung in die USA
        erfolgt auf Grundlage der EU-Standardvertragsklauseln bzw. des EU-US Data Privacy
        Framework.
      </p>
      <p>
        Besucherstatistik und Ladezeiten messen wir mit Vercel Web Analytics und Vercel Speed Insights.
        Beides arbeitet ohne Cookies und mit anonymisierten Daten. Auftragsverarbeiter ist Vercel Inc.,
        440 N Barranca Ave #4133, Covina, CA 91723, USA.
      </p>

      <h2>5. Shop &amp; Bezahlung</h2>
      <p>
        Für Produktkatalog, Warenkorb und Kaufabwicklung im Online-Shop nutzen wir einen
        Shop-Dienstleister (Shopify International Ltd., Victoria Buildings, 1-2 Haddington Road,
        Dublin 4, Irland). Bei einer Bestellung werden die dafür erforderlichen Daten
        (Bestelldaten, Liefer- und Rechnungsadresse, Zahlungsinformationen) durch diesen
        Dienstleister bzw. den jeweiligen Zahlungsdienstleister (z.&nbsp;B. Karte, PayPal, Klarna)
        verarbeitet. Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO.
        Details: <a href="https://www.shopify.com/de/legal/datenschutz" target="_blank" rel="noopener noreferrer">Datenschutzerklärung des Shop-Dienstleisters</a>.
      </p>

      <h2>6. Kundenkonto &amp; Datenbank (Supabase)</h2>
      <p>
        Kundenkonten, Bestellhistorie, Nachrichten und freiwillig hinterlegte Fahrzeugdaten
        speichern wir bei Supabase (Supabase Inc.), Serverstandort EU. Passwörter werden
        ausschließlich verschlüsselt gespeichert. Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO. Sie
        können Ihr Konto jederzeit löschen lassen (Kontakt unten).
      </p>

      <h2>7. Assistent &amp; Materialplaner (Anthropic)</h2>
      <p>
        Der Assistent und der Materialplaner verarbeiten Ihre Eingaben (z.&nbsp;B.
        Projektbeschreibung, Fahrzeugangaben) über die API von Anthropic PBC (USA), um
        Produktempfehlungen und Materiallisten zu erstellen. Geben Sie dort keine sensiblen
        persönlichen Daten ein. Die Eingaben werden von uns nicht zu Werbezwecken ausgewertet.
        Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO (Anbahnung/Erbringung der angefragten
        Leistung). Übermittlung in die USA auf Grundlage der EU-Standardvertragsklauseln.
      </p>

      <h2>8. Übersetzungsfunktion (Google Translate)</h2>
      <p>
        Auf Wunsch können Sie die Website über den Sprach-Umschalter übersetzen lassen. Das
        Google-Translate-Script wird <strong>erst geladen, wenn Sie den Sprach-Umschalter aktiv
        anklicken</strong>. Dabei werden Daten (u.&nbsp;a. IP-Adresse, Seiteninhalte) an Google
        Ireland Ltd. bzw. Google LLC (USA) übertragen und ein Cookie („googtrans") gesetzt.
        Rechtsgrundlage: Ihre Einwilligung durch aktive Nutzung (Art. 6 Abs. 1 lit. a DSGVO); Sie
        können die Übersetzung jederzeit über den Umschalter (Deutsch) beenden.
      </p>

      <h2>9. Schriftarten</h2>
      <p>
        Alle Schriftarten sind lokal auf unserem Server eingebunden. Es findet
        <strong> keine Verbindung zu Google Fonts</strong> oder anderen Font-Diensten statt.
      </p>

      <h2>10. Cookies &amp; lokale Speicherung</h2>
      <p>
        Wir setzen technisch notwendige Cookies und localStorage-Einträge ein (Warenkorb, Login,
        Materialplaner-Stand, Cookie-Auswahl). Damit „Zurück“ dieselbe Liste wieder öffnet
        (Kategorie, Filter, geladene Produkte und Scrollposition), merken wir die Auswahl in der
        Adresse und für die Sitzung im sessionStorage. Für Produktempfehlungen speichern wir zuletzt angesehene
        Produkte, Marken und Kategorien nur auf diesem Gerät (localStorage „aa:gesehen“ und das
        eigene Cookie „aa_gesehen“) — ohne Weitergabe an Dritte. Diese Einträge sind für den
        Betrieb des Shops erforderlich (Art. 6 Abs. 1 lit. f DSGVO bzw. § 25 Abs. 2 TDDDG). Das Übersetzungs-Cookie („googtrans")
        wird nur nach aktiver Nutzung der Übersetzungsfunktion gesetzt.
        Google Analytics 4 laden wir nur, wenn du im Cookie-Hinweis „Alle akzeptieren“ wählst
        (Art. 6 Abs. 1 lit. a DSGVO, § 25 Abs. 1 TDDDG). Ein Meta- bzw. Facebook-Pixel ist nicht
        eingebunden. „Nur notwendige“ lädt kein Google-Analytics-Skript. Vercel Web Analytics
        und Speed Insights setzen kein Cookie und laden unabhängig von dieser Auswahl.
      </p>

      <h2>11. Kommunikation (E-Mail, Telefon, WhatsApp)</h2>
      <p>
        Bei Kontaktaufnahme verarbeiten wir Ihre Angaben zur Bearbeitung der Anfrage (Art. 6 Abs. 1
        lit. b DSGVO). Nutzen Sie WhatsApp-Links auf unserer Seite, gelten zusätzlich die
        Datenschutzbestimmungen von WhatsApp Ireland Ltd.; die Nutzung ist freiwillig — alle
        Anliegen können auch per E-Mail oder Telefon geklärt werden.
      </p>

      <h2>12. Großkunden-Konto</h2>
      <p>
        Wer ein Großkunden-Konto beantragt, gibt Firma, Ansprechpartner, E-Mail, Telefon,
        eine Lieferadresse in Deutschland und einen Gewerbenachweis an. Die USt-IdNr. kann
        freiwillig mit angegeben werden. Wenn sie angegeben ist, prüfen wir sie über den
        Mehrwertsteuer-Informationsaustausch der Europäischen Kommission (VIES). Angaben und
        Nachweis nutzen wir, um zu prüfen, ob ein Verkauf an den Gewerbebetrieb möglich ist
        (Art. 6 Abs. 1 lit. b DSGVO). Die Datei geht nicht an andere Kunden.
      </p>

      <h2>13. Speicherdauer</h2>
      <p>
        Wir speichern personenbezogene Daten nur so lange, wie es für die genannten Zwecke
        erforderlich ist. Bestell- und Rechnungsdaten unterliegen den gesetzlichen
        Aufbewahrungsfristen (6 bzw. 10 Jahre, §§ 147 AO, 257 HGB). Kontodaten werden bei
        Kontolöschung entfernt, soweit keine gesetzlichen Pflichten entgegenstehen.
      </p>

      <h2>14. Ihre Rechte</h2>
      <p>
        Sie haben das Recht auf Auskunft (Art. 15 DSGVO), Berichtigung (Art. 16), Löschung
        (Art. 17), Einschränkung der Verarbeitung (Art. 18), Datenübertragbarkeit (Art. 20) sowie
        Widerspruch gegen Verarbeitungen auf Grundlage berechtigter Interessen (Art. 21 DSGVO).
        Eine erteilte Einwilligung können Sie jederzeit mit Wirkung für die Zukunft widerrufen.
        Außerdem haben Sie das Recht, sich bei einer Datenschutz-Aufsichtsbehörde zu beschweren —
        für uns zuständig: Landesbeauftragte für Datenschutz und Informationsfreiheit
        Nordrhein-Westfalen (LDI NRW), Kavalleriestraße 2-4, 40213 Düsseldorf.
      </p>

      <h2>15. Weitere Empfänger</h2>
      <p>
        Kartenzahlung läuft über Stripe, SEPA-Lastschrift über GoCardless.
        {teile ? " Teile- und Katalogdaten kommen von unserem Teilegroßhandel und von TecDoc-Datenanbietern." : ""} E-Mails
        (Bestellbestätigung, Widerruf, Kündigung, Großkunden-Anfragen und, bei Gewerbekunden, die Links zu
        Sicherheitsdatenblättern der bestellten Gefahrstoffe) versenden wir über Resend, sofern ein
        Versandschlüssel hinterlegt ist. Die Datenblätter versenden wir zur Vertragserfüllung und
        zur Erfüllung rechtlicher Pflichten (Art. 6 Abs. 1 lit. b und c DSGVO). Google Analytics und ein Meta-Pixel laden nur, wenn
        du „Alle akzeptieren“ wählst; das Pixel nur zusätzlich, wenn eine echte Pixel-ID
        gesetzt ist. Die Auswahl kannst du über „Cookie-Einstellungen“ im Fuß der Seite
        zurücknehmen.
      </p>
      <p>
        <strong>Widerspruch (Art. 21 DSGVO):</strong> Sie können einer Verarbeitung, die auf
        berechtigten Interessen beruht, jederzeit widersprechen — per E-Mail an
        info@alex-autoshop.de.
      </p>

      <h2>16. Kontakt in Datenschutzfragen</h2>
      <p>
        E-Mail: info@alex-autoshop.de<br />
        Post: Alex Autoshop, Handelstraße 64, 42277 Wuppertal
      </p>
    </article>
  </div>
  );
};

export default Datenschutz;
