/**
 * Petec-Verkaufsrang 2025. Reihenfolge = Anzeige bei der Standardsortierung.
 * Artikel, die nicht in der Liste stehen, folgen danach alphabetisch nach Titel.
 * Preis, Name, Marke und die Suche sortieren weiterhin selbst.
 */
import { markenSlug } from "./kundenmarke.js";

export const PETEC_RENNER_HANDLES = [
  "petec-bremsenreiniger-spray-70060-500-ml",
  "petec-k-d-karosserie-klebe-dichtmasse-schwarz-kartusche-94730-300-ml",
  "petec-hochtemperatur-silikondichtung-matic-schwarz-97720-200-ml",
  "petec-multifunktionsspray-mf500-71250-500-ml",
  "petec-steinschlag-unterbodenschutz-schwarz-73250-500-ml",
  "petec-silikonspray-70850-500-ml",
  "petec-scheibenkleber-set-kartusche-83333",
  "petec-mischrohr-a-system-ohne-adapter-1-1-98512",
  "petec-klima-fresh-clean-ocean-automatikspray-71450-75-ml",
  "petec-service-haftschmierspray-translucent-71550-500-ml",
  "petec-dieselpartikelfilterreiniger-72550-500-ml",
  "petec-rostloeser-spray-mos2-70050-500-ml",
  "petec-hohlraumschutz-konservierung-translucent-73550-500-ml",
  "petec-unterbodenschutz-bitumen-spray-schwarz-73150-500-ml",
  "petec-scheibenkleber-kartusche-83310-310-ml",
  "petec-mischrohr-1-1-98510",
  "petec-fluessigmetall-fuellen-spachteln-verkleben-97425-25-ml",
  "petec-seilfett-drahtseil-zahnradfett-spray-71650-500-ml",
  "petec-isolierband-vde-geprueft-87000",
  "petec-multi-ubs-wax-translucent-spray-73450-500-ml",
  "petec-plastbond-kunststoffreparatur-schwarz-98325-24-ml",
  "petec-hochtemperatur-silikondichtung-siko-schwarz-97780-70-ml",
  "petec-spruehkleber-transparente-verklebung-94340-400-ml",
  "petec-k-d-karosserie-klebe-dichtmasse-weiss-kartusche-94530-300-ml",
  "petec-steinschlag-unterbodenschutz-schwarz-73210-1000-ml",
  "petec-multi-ubs-wax-translucent-saugdose-73410-1000-ml",
  "petec-k-d-karosserie-klebe-dichtmasse-grau-kartusche-94630-300-ml",
  "petec-bremsenservicepaste-anti-quietsch-94405-5-g",
  "petec-kontaktspray-electronic-71150-500-ml",
  "petec-rostwandler-spray-70040-500-ml",
  "petec-intensiv-schaumreiniger-spray-multi-schaum-72850-500-ml",
  "petec-ansaugsystem-drosselklappenreiniger-spray-72450-500-ml",
  "petec-hochtemperatur-multimontagepaste-pinseldose-94420-200-ml",
  "petec-fettspray-weiss-70250-500-ml",
  "petec-profilgummikleber-tube-93870-70-ml",
  "petec-wollwischer-82222",
  "petec-kaeltespray-freeze-71950-400-ml",
  "petec-motorstarthilfe-spray-70450-500-ml",
  "petec-multi-ubs-wax-schwarz-saugdose-73420-1000-ml",
  "petec-power-bibond-extrem-starker-2k-universal-klebstoff-98625-24-ml",
  "petec-zink-alu-spray-rostschutz-71050-500-ml",
  "petec-intensiv-citrusreiniger-spray-spezial-72950-500-ml",
  "petec-kuehlerdicht-80250-250-ml",
  "petec-keramikpastenspray-70650-500-ml",
  "petec-schraubensicherung-mittelfest-blau-91005-5-g",
  "petec-unterbodenschutz-bitumen-saugdose-schwarz-73110-1000-ml",
  "petec-power-tape-panzerband-schwarz-86150",
  "petec-multi-ubs-wax-schwarz-spray-73460-500-ml",
  "petec-keramik-gleitspray-trockenschmiermittel-74050-500-ml",
  "petec-lecksuchspray-70750-400-ml",
  "petec-kraftkleber-universell-stark-schwarz-94229-290-ml",
  "petec-power-kleber-blitzschnell-sekundenklebstoff-93403-3-g",
  "petec-hohlraumschutz-konservierung-translucent-73510-1000-ml",
  "petec-klimaanlagenreiniger-spray-zitrus-schaum-71350-500-ml",
  "petec-slide-lube-schmierstoff-permanent-94435-35-ml",
  "petec-multifunktionelle-nahtabdichtung-schwarz-spritz-streichbar-94231-310-ml",
  "petec-silikonentferner-spray-70950-500-ml",
  "petec-kupferpastenspray-70350-500-ml",
  "petec-hochtemperatursilikondichtung-matic-grau-97620-200-ml",
  "petec-kettenspray-top-speed-70550-500-ml",
  "petec-poxy-transparenter-2k-universal-klebstoff-98425-24-ml",
  "petec-kabelschutzband-protection-tape-87500",
  "petec-kleben-dichten-montagekleber-transparent-94929-290-ml",
  "petec-steinschlag-unterbodenschutz-grau-73350-500-ml",
  "petec-dieselpartikelfilter-reiniger-fluessig-dpf-reiniger-80550-300-ml",
  "petec-klima-fresh-clean-orange-automatikspray-71460-75-ml",
  "petec-injektorenloeser-spray-70160-500-ml",
  "petec-scheibenkleber-economic-84290-290-ml",
  "petec-multifunktionelle-nahtabdichtung-grau-spritz-streichbar-94131-310-ml",
  "petec-oelfleckentferner-spray-72350-500-ml",
  "petec-scheiben-karosseriedichtmasse-schwarz-abtupfbar-83300-310-ml",
  "petec-dieselsystemreiniger-diesel-additiv-80650-300-ml",
  "petec-hochtemperatur-silikondichtung-siko-rot-97880-70-ml",
  "petec-karo-dicht-karosseriedichtmasse-grau-94130-1-kg",
  "petec-uni-gewebeband-schwarz-87350",
  "petec-spiegel-fest-klebe-set-93800",
  "petec-schraubensicherung-mittelfest-blau-91050-50-g",
  "petec-power-stahl-reparatur-knetmasse-97450-50-g",
  "petec-kleben-dichten-montagekleber-schwarz-94729-290-ml",
  "petec-uniplastdichtung-blau-dauerplastisch-97510-80-ml",
  "petec-schraubensicherung-mittelfest-blau-91010-10-g",
  "petec-mehrzweckfett-lithium-universal-94444-400-g",
  "petec-steinschlag-unterbodenschutz-grau-73310-1000-ml",
  "petec-power-kleber-gel-sekundenklebstoff-93720-20-g",
  "petec-druckluftspray-hochdruck-72150-400-ml",
  "petec-reinigungstuecher-wipes-box-praktisch-schnell-82120",
  "petec-scheibenkleber-schlauchbeutel-83400-400-ml",
  "petec-rostschock-kaelteschock-spray-70150-500-ml",
  "petec-mischrohr-profiline-fuer-96175-98195-94429-98508",
  "petec-hochtemperatur-silikondichtung-matic-rot-97820-200-ml",
  "petec-scheibenkleber-set-schlauchbeutel-83433",
  "petec-leck-stop-80150-150-ml",
  "petec-power-kleber-blitzschnell-sekundenklebstoff-93410-10-g",
  "petec-klima-fresh-clean-vanille-automatikspray-71470-75-ml",
  "petec-kuehlsystemreiniger-80450-250-ml",
  "petec-mischrohre-1-1-98603",
  "petec-2k-mischrohr-fuer-art-nr-93510-98110-98511",
  "petec-schaumstoff-montageband-schwarz-doppelseitig-klebend-87122",
  "petec-seilfett-drahtseil-zahnradfett-saugdose-73610-1000-ml",
  "petec-hochtemperatur-silikondichtung-siko-grau-97680-70-ml",
  "petec-unterbodenschutz-bitumen-pinseldose-schwarz-73100-1000-ml",
  "petec-schraubensicherung-hochfest-rot-92005-5-g",
  "petec-benzinsystemreiniger-benzin-additiv-80750-300-ml",
  "petec-graphitoel-spray-universal-oel-72250-500-ml",
  "petec-schaumstoff-montageband-schwarz-doppelseitig-klebend-87200",
  "petec-power-tape-panzerband-silber-86250",
  "petec-kleben-dichten-montagekleber-schwarz-94270-80-ml",
  "petec-schraubensicherungslack-rot-90220-20-ml",
  "petec-speedbond-set-klebe-schweissnaht-93550",
  "petec-power-stahl-reparatur-knetmasse-97350-50-g",
  "petec-uni-gewebeband-silber-87450",
  "petec-spruehsonde-inkl-spruehkopf-lang-94803",
  "petec-reparaturband-selbstverschweissend-94905",
  "petec-kleben-dichten-montagekleber-weiss-94529-290-ml",
  "petec-fluessigmetall-fuellen-spachteln-verkleben-97355-50-ml",
  "petec-kettenreiniger-spray-70540-500-ml",
  "petec-profilgummikleber-pinseldose-93835-350-ml",
  "petec-2k-powerkleber-high-performance-2k-sekundenklebstoff-93510-11-ml",
  "petec-inox-spray-schweissprimer-70360-500-ml",
  "petec-power-kleber-pinselflasche-sekundenklebstoff-93404",
  "petec-dicht-klebstoffentferner-spray-82150-500-ml",
  "petec-gewindedichtung-blau-97210-100-g",
  "petec-motoroelsystemreiniger-motoroelspuelung-80350-300-ml",
  "petec-montageband-transparent-doppelseitig-klebend-87192",
  "petec-industrie-schnell-teilereiniger-spray-71750-500-ml",
  "petec-kleben-dichten-montagekleber-grau-94629-290-ml",
  "petec-hochleistungs-bohr-schneidoel-spray-73050-500-ml",
  "petec-kupferpaste-tube-94550-55-ml",
  "petec-power-kleber-blitzschnell-sekundenklebstoff-93310-10-g",
  "petec-reifenpannenspray-pkw-70580-400-ml",
  "petec-multiaktiv-primer-kombistick-82410-10-ml",
  "petec-gewindedichtung-blau-97216-15-g",
  "petec-kleben-dichten-montagekleber-transparent-94170-80-ml",
  "petec-power-bibond-extrem-starker-2k-universal-klebstoff-98550-50-ml",
  "petec-schraubensicherung-hochfest-rot-92010-10-g",
  "petec-rostwandler-pinseldose-70042-250-ml",
  "petec-kettenoel-spray-wet-lube-70530-100-ml",
  "petec-kontaktkleber-universal-93935-350-ml",
  "petec-flaechendichtung-orange-mittelfest-aushaertend-97175-75-ml",
  "petec-power-kleber-blitzschnell-sekundenklebstoff-93303-3-g",
  "petec-batteriepol-schutzlack-spray-blau-72650-150-ml",
  "petec-speedbond-hochleistungsklebstoff-sekundenkleber-93520-20-g",
  "petec-duesensatz-94322",
  "petec-ersatzspitze-fuer-kunststoff-kartuschen-grobgewinde-94802",
  "petec-kettenwachs-spray-dry-lube-zur-trockenschmierung-70520-100-ml",
  "petec-schraubensicherungslack-gelb-90120-20-ml",
  "petec-scheibendraht-82322",
  "petec-oelbindemittel-typ-iii-r-fein-saugstark-72320-40-l",
  "petec-reparaturband-high-performance-transparent-selbstverschweissend-94903",
  "petec-reifenpannenspray-70575-75-ml",
  "petec-slide-lube-schmierstoff-permanent-94430-200-ml",
  "petec-impraegnierspray-one-for-all-72750-500-ml",
  "petec-ersatzduese-scheibenkleber-84504",
  "petec-flaechendichtung-gruen-niedrigfest-aushaertend-97075-75-ml",
  "petec-schraubensicherung-hochfest-rot-92050-50-g",
  "petec-multi-cleaner-82200-200-ml",
  "petec-schraubensicherung-superfest-gruen-93005-5-g",
  "petec-multi-cleaner-fluessig-82100-1000-ml",
  "petec-karo-schnur-karosseriedichtschnur-butyl-rund-schwarz-87510",
  "petec-karo-band-karosseriedichtband-butyl-flach-weiss-87530",
  "petec-schweiss-trennschutzspray-72050-500-ml",
  "petec-werkstattreiniger-konzentrat-60100-1000-ml",
  "petec-bike-cleaner-60150-500-ml",
  "petec-scheiben-karosseriedichtmasse-weiss-abtupfbar-83290-310-ml",
  "petec-speedbond-aktivator-spray-93515-150-ml",
  "petec-daemm-schallschutzplatte-bitumen-87610",
  "petec-karo-schaum-2k-karosserieschaum-spruehbarer-akustikschaum-daemmstoff-98140-400-ml",
  "petec-power-tape-panzerband-schwarz-86105",
  "petec-keilriemenspray-70460-500-ml",
  "petec-schraubensicherung-superfest-gruen-93010-10-g",
  "petec-poxy-transparenter-2k-universal-klebstoff-98050-50-ml",
  "petec-scheibenkleber-economic-84400-400-ml",
  "petec-pinsel-81130",
  "petec-2k-ausdrueckpistole-2k-gun-98502",
  "petec-kettenoel-tropfflasche-wet-lube-70560-100-ml",
  "petec-schraubensicherung-superfest-gruen-93050-50-g",
  "petec-daemm-schallschutzmatte-pu-schaum-87600",
  "petec-kunststoff-primer-spray-98315-150-ml",
  "petec-kunststoff-klebeband-fuer-alle-kunststoffe-auch-pe-pp-87210",
  "petec-ersatzspitze-94801",
  "petec-seilfett-drahtseil-zahnradfett-73615-5-l",
  "petec-ersatzduese-scheibenkleber-84505",
  "petec-kettenspray-top-speed-70510-100-ml",
  "petec-fluessig-kunststoff-kleben-fuellen-spachteln-98355-50-ml",
  "petec-rohr-gewindedichtung-gelb-hochfest-97217-50-g",
  "petec-lagerfix-lager-buchsen-fuegeklebstoff-93150-50-g",
  "petec-karo-band-karosseriedichtband-butyl-flach-grau-87520",
  "petec-ersatzduese-scheibenkleber-84501",
  "petec-reinigungstuch-rueckstandsfrei-82111",
  "petec-steinschlag-unterbodenschutz-alligator-dunkelgrau-73710-1000-ml",
  "petec-ersatzspitze-siko-tuben-97624",
  "petec-edelstahlreiniger-spray-nsf-70260-500-ml",
  "petec-hydraulik-pneumatikdichtung-hochdruck-90550-50-g",
  "petec-ersatzduese-scheibenkleber-84503",
  "petec-schlauchbeutel-adapter-84506",
  "petec-aktivator-anaerob-spray-90920-200-ml",
  "petec-ubs-pistole-98507",
  "petec-handausdrueckpistole-81500",
  "petec-cutter-messer-gruen-98308",
  "petec-ersatzpinsel-94421",
  "petec-flachstrahlduese-grobgewinde-94323",
  "petec-rohr-gewindedichtung-weiss-niedrigfest-97218-50-g",
  "petec-schleifschwamm-98310",
  "petec-strukturgewebe-98320",
  "petec-spruehsonde-mittel-94805",
  "petec-schraubensicherung-mittelfest-blau-910250-250-g",
  "petec-ersatz-maschengewebe-klebe-set-93801",
  "petec-breitstrahl-spachtelduese-mit-noppen-94324",
  "petec-ersatzspitze-matic-97625",
  "petec-flaechendichtung-orange-mittelfest-aushaertend-971250-250-ml",
  "petec-teleskop-druckluftpistole-multipress-94333",
  "petec-schraubensicherung-hochfest-rot-920250-250-g",
  "petec-fettpresse-81444",
  "petec-schraubensicherung-superfest-gruen-930250-250-g",
];

const RANG = new Map();
PETEC_RENNER_HANDLES.forEach((handle, index) => {
  if (!RANG.has(handle)) RANG.set(handle, index);
});

function knoten(produkt) {
  return (produkt && produkt.node) || produkt || {};
}

function handleVon(produkt) {
  return String(knoten(produkt).handle || "").trim().toLowerCase();
}

function titelVon(produkt) {
  return String(knoten(produkt).title || "");
}

/** Index in der Rennerliste, sonst -1. */
export function petecRang(handle) {
  const key = String(handle || "").trim().toLowerCase();
  if (!key) return -1;
  const rang = RANG.get(key);
  return rang === undefined ? -1 : rang;
}

/** Negativ, wenn a in der Rennerliste vor b steht. 0, wenn keiner von beiden drin ist. */
export function petecVergleich(a, b) {
  const ra = petecRang(handleVon(a));
  const rb = petecRang(handleVon(b));
  if (ra === -1 && rb === -1) return 0;
  if (ra === -1) return 1;
  if (rb === -1) return -1;
  return ra - rb;
}

/** Renner zuerst, übrige danach nach Titel. Für eine reine Petec-Liste. */
export function petecZuerst(liste) {
  const arr = Array.isArray(liste) ? liste.slice() : [];
  arr.sort((a, b) => petecVergleich(a, b) || titelVon(a).localeCompare(titelVon(b), "de"));
  return arr;
}

/** Genau eine gewählte Marke, und die ist Petec. */
export function nurPetecMarke(marken) {
  return Array.isArray(marken) && marken.length === 1 && markenSlug(marken[0]) === "petec";
}
