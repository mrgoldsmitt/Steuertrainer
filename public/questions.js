/**
 * Steuertrainer – Quiz-Fragenkatalog (4 Wissensniveaus)
 */
(function (global) {
  'use strict';

  const QUESTIONS = [
    // Level 1 – Anfänger
    { level: 1, q: 'Welche Aussage beschreibt eine Steuer am besten?', opts: ['Freiwillige Spende an den Staat', 'Geldleistung ohne direkte Gegenleistung', 'Mitgliedsbeitrag im Sportverein', 'Strafzettel fürs Falschparken'], a: 1, e: 'Nach § 3 AO sind Steuern Geldleistungen ohne Anspruch auf eine besondere Gegenleistung.' },
    { level: 1, q: 'Welches ist eine indirekte Steuer?', opts: ['Einkommensteuer', 'Umsatzsteuer (MwSt.)', 'Lohnsteuer', 'Erbschaftsteuer'], a: 1, e: 'Die Umsatzsteuer wird im Laden über den Preis an den Käufer weitergereicht.' },
    { level: 1, q: 'Was bleibt vom Gehalt nach Abzug von Steuern und Sozialabgaben übrig?', opts: ['Bruttolohn', 'Nettolohn', 'Grundfreibetrag', 'Werbungskosten'], a: 1, e: 'Netto = Brutto minus Steuern und Sozialversicherungsbeiträge.' },
    { level: 1, q: 'Wie hoch ist der reguläre Mehrwertsteuersatz in Deutschland?', opts: ['7 %', '12 %', '19 %', '25 %'], a: 2, e: 'Der Regelsteuersatz beträgt 19 % (ermäßigt 7 %, z. B. für Grundnahrungsmittel).' },
    { level: 1, q: 'Wie hoch ist der Grundfreibetrag 2026 für Ledige?', opts: ['6.000 €', '10.000 €', '12.348 €', '20.000 €'], a: 2, e: 'Bis 12.348 € zvE fällt 2026 keine Einkommensteuer an.' },
    { level: 1, q: 'Welche Steuerklasse haben die meisten ledigen Berufseinsteiger?', opts: ['Klasse I', 'Klasse II', 'Klasse III', 'Klasse VI'], a: 0, e: 'Steuerklasse I gilt für Ledige und Geschiedene im Hauptjob.' },
    { level: 1, q: 'Wie heißt das offizielle kostenlose Online-Portal der Finanzverwaltung?', opts: ['STEUER-APP', 'Mein ELSTER', 'FinanzCloud', 'ESt-Portal'], a: 1, e: 'Unter elster.de stellt die Finanzverwaltung Mein ELSTER bereit.' },
    { level: 1, q: 'Wie hoch ist der automatische Arbeitnehmer-Pauschbetrag?', opts: ['500 €', '1.000 €', '1.230 €', '2.500 €'], a: 2, e: 'Jeder Arbeitnehmer erhält ohne Nachweis 1.230 € Werbungskosten abgezogen.' },
    { level: 1, q: 'Wofür gilt der ermäßigte Mehrwertsteuersatz von 7 %?', opts: ['Neuwagen', 'Bücher & Grundnahrungsmittel', 'Smartphones', 'Schmuck'], a: 1, e: 'Grundnahrungsmittel, Bücher, Zeitungen und ÖPNV unterliegen 7 % USt.' },
    { level: 1, q: 'Wie viele Jahre rückwirkend kann man eine freiwillige Steuererklärung abgeben?', opts: ['1 Jahr', '2 Jahre', '4 Jahre', '10 Jahre'], a: 2, e: 'Für eine Antragsveranlagung hast du 4 Jahre Zeit.' },
    { level: 1, q: 'Was ist das Kindergeld pro Kind im Jahr 2026?', opts: ['150 €/Monat', '219 €/Monat', '259 €/Monat', '350 €/Monat'], a: 2, e: '2025 sind es 255 €, ab 2026 beträgt das Kindergeld 259 € pro Monat.' },
    { level: 1, q: 'Wozu gehört ein beruflich genutztes Fachbuch?', opts: ['Werbungskosten', 'Umsatzsteuer', 'Privatvergnügen', 'Kirchensteuer'], a: 0, e: 'Fachbücher sind klassische Arbeitsmittel und damit Werbungskosten.' },

    // Level 2 – Fortgeschritten
    { level: 2, q: 'Wie hoch ist die Homeoffice-Tagespauschale pro Tag?', opts: ['3 €', '5 €', '6 € (max. 1.260 €)', '10 €'], a: 2, e: 'Für bis zu 210 Homeoffice-Tage gibt es 6 €/Tag (max. 1.260 €/Jahr).' },
    { level: 2, q: 'Wie hoch ist der Sparer-Pauschbetrag für Ledige?', opts: ['801 €', '1.000 €', '1.230 €', '2.000 €'], a: 1, e: 'Ledige erhalten 1.000 €, Zusammenveranlagte 2.000 €.' },
    { level: 2, q: 'Welche Voraussetzung gilt für § 35a EStG (Handwerker)?', opts: ['Barzahlung ohne Beleg', 'Rechnung + unbare Überweisung', 'Nur für Hauseigentümer', 'Mindestens 10.000 €'], a: 1, e: 'Ohne Rechnung und Überweisung erkennt das Finanzamt § 35a nicht an.' },
    { level: 2, q: 'Wie hoch ist der Steuerabzug für Handwerker-Lohnkosten nach § 35a?', opts: ['10 % max. 500 €', '20 % max. 1.200 €', '50 % max. 4.000 €', '100 %'], a: 1, e: '20 % von maximal 6.000 € Lohnkosten = max. 1.200 € Direktabzug.' },
    { level: 2, q: 'Welche Steuerklasse wird für einen zweiten steuerpflichtigen Job vergeben?', opts: ['Klasse I', 'Klasse III', 'Klasse V', 'Klasse VI'], a: 3, e: 'Ab dem zweiten aktiven Dienstverhältnis gilt Steuerklasse VI.' },
    { level: 2, q: 'Welche Pauschale erkennt das Finanzamt ohne Beleg für Kontoführung an?', opts: ['0 €', '16 €', '50 €', '100 €'], a: 1, e: 'Für ein Gehaltskonto werden pauschal 16 €/Jahr akzeptiert.' },
    { level: 2, q: 'In welchen Bundesländern beträgt die Kirchensteuer 8 % statt 9 %?', opts: ['NRW & Hessen', 'Bayern & Baden-Württemberg', 'Berlin & Brandenburg', 'Sachsen & Thüringen'], a: 1, e: 'Nur Bayern und Baden-Württemberg erheben 8 % Kirchensteuer.' },
    { level: 2, q: 'Bis zu welcher Spendenhöhe genügt der einfache Kontoauszug als Nachweis?', opts: ['50 €', '100 €', '300 €', '1.000 €'], a: 2, e: 'Für Spenden bis 300 € pro Spende reicht der vereinfachte Nachweis.' },
    { level: 2, q: 'Welche Entfernungspauschale zählt für den Arbeitsweg?', opts: ['Hin- und Rückweg', 'Nur die einfache Wegstrecke', 'Nur per Auto', 'Nur ab 50 km'], a: 1, e: 'Es zählt stets nur die einfache Entfernung (kürzeste Straßenverbindung).' },
    { level: 2, q: 'Wofür gilt Steuerklasse II?', opts: ['Verheiratete', 'Alleinerziehende', 'Zweitjob', 'Rentner'], a: 1, e: 'Alleinerziehende erhalten über Klasse II den Entlastungsbetrag.' },
    { level: 2, q: 'Wie hoch ist der reguläre Abgabetermin bei Pflichtveranlagung (ohne Berater)?', opts: ['31. März', '31. Mai', '31. Juli des Folgejahres', '31. Dezember'], a: 2, e: 'Grundsätzlich endet die Frist für Pflichtveranlagungen am 31. Juli des Folgejahres.' },
    { level: 2, q: 'Was bedeutet „Einspruchsfrist 1 Monat“ beim Steuerbescheid?', opts: ['Erstattung dauert 1 Monat', 'Nach Bekanntgabe 1 Monat Zeit für Einspruch', 'Nur 1 Monat gültig', 'Pflicht zum Anruf'], a: 1, e: 'Nach Ablauf eines Monats wird der Bescheid bestandskräftig.' },

    // Level 3 – Profi
    { level: 3, q: 'Was bewirkt der Progressionsvorbehalt (§ 32b EStG)?', opts: ['Lohnersatzleistungen werden direkt mit 25 % besteuert', 'Steuerfreie Lohnersatzleistungen erhöhen den Steuersatz auf das übrige Einkommen', 'Er senkt die Mehrwertsteuer', 'Er ersetzt den Soli'], a: 1, e: 'Elterngeld, ALG I und Krankengeld erhöhen den besonderen Steuersatz.' },
    { level: 3, q: 'Wie funktioniert das Ehegattensplitting?', opts: ['Steuer wird halbiert', 'Gemeinsames zvE halbieren, Tarif anwenden, Steuer verdoppeln', 'Ein Partner zahlt 0 %', 'Nur mit Kindern'], a: 1, e: 'Durch das Halbieren vor dem Tarif werden die Progressionsspitzen geglättet.' },
    { level: 3, q: 'Wann ist die Günstigerprüfung in Anlage KAP sinnvoll?', opts: ['Persönlicher Steuersatz < 25 %', 'Immer über 100.000 € Gehalt', 'Bei Verlusten über 10 €', 'Nie'], a: 0, e: 'Liegt die eigene Tarifbelastung unter 25 %, wird zu viel Abgeltungsteuer erstattet.' },
    { level: 3, q: 'Wie hoch ist die Soli-Freigrenze (ESt-Betrag) für Ledige 2026?', opts: ['12.348 €', '18.130 €', '20.350 €', '40.700 €'], a: 2, e: '2026 liegt die Soli-Freigrenze bei 20.350 € festgesetzter Einkommensteuer (Splitting: 40.700 €).' },
    { level: 3, q: 'Ab welchem zvE (Ledige) beginnt der Spitzensteuersatz von 42 % im Jahr 2026?', opts: ['52.000 €', '69.879 €', '100.000 €', '277.826 €'], a: 1, e: 'Zone 3 endet 2026 bei 69.878 €; ab 69.879 € greifen 42 % Grenzsteuersatz.' },
    { level: 3, q: 'Wie viel Prozent der Kinderbetreuungskosten sind absetzbar?', opts: ['50 %', '66,6 %', '80 % (max. 4.800 €/Kind)', '100 %'], a: 2, e: 'Ab 2025 sind 80 % der Kinderbetreuungskosten bis max. 4.800 € pro Kind absetzbar.' },
    { level: 3, q: 'Wie hoch ist der maximale Steuerabzug für haushaltsnahe Dienstleistungen (§ 35a)?', opts: ['510 €', '1.200 €', '4.000 €', '6.000 €'], a: 2, e: '20 % von bis zu 20.000 € = max. 4.000 € Direktabzug.' },
    { level: 3, q: 'Was regelt § 33b EStG?', opts: ['Pendlerpauschale', 'Behinderten-Pauschbetrag', 'Sparer-Pauschbetrag', 'Gewerbesteuer'], a: 1, e: 'Ab GdB 20 gibt es gestaffelte Pauschbeträge (384 € bis 2.840 €).' },
    { level: 3, q: 'Wie werden Arbeitsmittel über der GWG-Grenze (800 € netto) abgesetzt?', opts: ['Gar nicht', 'Über die Nutzungsdauer (AfA)', 'Als Spende', 'Über § 35a'], a: 1, e: 'Ausnahme: Bestimmte digitale Wirtschaftsgüter dürfen sofort abgeschrieben werden.' },
    { level: 3, q: 'Welche Grenze gilt für Erstausbildungskosten als Sonderausgaben?', opts: ['1.230 €', '4.000 €', '6.000 €/Jahr', 'Unbegrenzt'], a: 2, e: 'Erstausbildung als Sonderausgabe ist auf 6.000 € pro Jahr gedeckelt.' },

    // Level 4 – Experte
    { level: 4, q: 'Wie wirkt der maximale Grenzsteuersatz („Reichensteuer“) ab 277.826 € zvE?', opts: ['42 %', '45 %', '48 %', '50 %'], a: 1, e: 'In Zone 5 nach § 32a EStG gilt ein linearer Grenzsteuersatz von 45 %.' },
    { level: 4, q: 'Mit welchem Faktor steigt der Soli innerhalb der Milderungszone an?', opts: ['5,5 %', '11,9 % des Überschreitungsbetrags', '14,0 %', '25,0 %'], a: 1, e: 'Die Milderungszone verhindert einen sprunghaften Anstieg oberhalb der Freigrenze.' },
    { level: 4, q: 'Wie wendet das BFH-Stufenmodell die Prozentsätze bei § 33 Abs. 3 EStG an?', opts: ['Immer den höchsten Satz auf das gesamte gdE', 'Jeden Satz nur auf den Teil innerhalb der jeweiligen Einkommensstufe', 'Nur auf die Werbungskosten', 'Gar nicht bei Kindern'], a: 1, e: 'Die Stufengrenzen liegen bei 15.340 € und 51.130 €.' },
    { level: 4, q: 'Warum kann eine Masterstudentin Studienkosten als Verlustvortrag (§ 10d EStG) nutzen?', opts: ['Zweitstudium = Werbungskosten', 'Erststudium = Sonderausgaben', 'Master = § 35a', 'Nie möglich'], a: 0, e: 'Sonderausgaben sind nicht vortragsfähig; Werbungskosten hingegen schon.' },
    { level: 4, q: 'Was ist die Voraussetzung für eine direkte elektronische API-Übermittlung an ELSTER?', opts: ['Einfacher HTTP-POST', 'Lizenzierte ERiC-Client-Bibliothek & Zertifikat', 'Passwort im Klartext', 'Keine Voraussetzung'], a: 1, e: 'Die Finanzverwaltung verlangt die offizielle ERiC-Schnittstelle (ELSTER Rich Client).' },
    { level: 4, q: 'Was schützt bei der E2E-Verschlüsselung im Steuertrainer vor dem Mitlesen durch den Server?', opts: ['Base64-Kodierung', 'PBKDF2 + HKDF + AES-256-GCM im Browser', 'Nur HTTPS', 'Cookie-Flag'], a: 1, e: 'Der AES-256-GCM Schlüssel verlässt niemals den Arbeitsspeicher des Clients.' },
    { level: 4, q: 'Welcher Paragraph regelt die Günstigerprüfung Kindergeld vs. Kinderfreibetrag?', opts: ['§ 9 EStG', '§ 10 EStG', '§ 31 EStG', '§ 35a EStG'], a: 2, e: '§ 31 EStG sichert die verfassungsrechtliche Freistellung des Kinderexistenzminimums.' },
    { level: 4, q: 'Was bezeichnet man als objektives Nettoprinzip?', opts: ['Freistellung des Existenzminimums', 'Abziehbarkeit beruflicher Aufwendungen (Werbungskosten)', 'Steuerfreiheit von Trinkgeld', 'Splittingtarif'], a: 1, e: 'Objektives Nettoprinzip = Erwerbsaufwendungen mindern die Bemessungsgrundlage.' }
  ];

  global.SteuerQuestions = QUESTIONS;
})(typeof window !== 'undefined' ? window : globalThis);
