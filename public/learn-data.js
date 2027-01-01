/**
 * Steuertrainer – Fachinhalte für den Lernmodus
 * 7 Steuer-Säulen × 4 Wissensniveaus + Glossar + KI-Prompts
 */
(function (global) {
  'use strict';

  const LEVELS = {
    1: { id: 1, name: 'Anfänger (8./9. Klasse)', short: 'Anfänger' },
    2: { id: 2, name: 'Fortgeschritten (10./11. Klasse / Ausbildung)', short: 'Fortgeschritten' },
    3: { id: 3, name: 'Profi (12./13. Klasse / Berufskolleg)', short: 'Profi' },
    4: { id: 4, name: 'Experte (Studium / Praxis)', short: 'Experte' }
  };

  const GLOSSARY = {
    'Einkommensteuer': 'Direkte Steuer auf das Einkommen natürlicher Personen (Rechtsgrundlage: EStG).',
    'Grundfreibetrag': 'Einkommensbetrag, der steuerfrei bleibt (Existenzminimum: 12.096 € in 2025, 12.348 € in 2026).',
    'Progression': 'Mit steigendem Einkommen wächst der Steuersatz überproportional an (14 % bis 45 %).',
    'Werbungskosten': 'Alle beruflichen Ausgaben zur Erwerbung, Sicherung und Erhaltung der Einnahmen (Anlage N).',
    'Sonderausgaben': 'Private, aber steuerlich geförderte Ausgaben wie Vorsorgeaufwendungen, Spenden oder Kinderbetreuung.',
    'zvE': 'Zu versteuerndes Einkommen – die eigentliche Bemessungsgrundlage für die Einkommensteuer-Formel.',
    'ELSTER': 'Elektronische Steuererklärung der deutschen Finanzverwaltung (Mein ELSTER: elster.de).',
    'Progressionsvorbehalt': 'Steuerfreie Lohnersatzleistungen (z. B. Elterngeld, ALG I) erhöhen den Steuersatz für das übrige Einkommen (§ 32b EStG).',
    'Grenzsteuersatz': 'Steuersatz, der für den nächsten zusätzlich verdienten Euro anfällt.',
    'Durchschnittssteuersatz': 'Tatsächlicher Prozentanteil der gesamten Einkommensteuer am zu versteuernden Einkommen.',
    'Splitting': 'Zusammenveranlagung für Ehe-/Lebenspartner: Gemeinsames zvE wird halbiert, versteuert und verdoppelt.',
    'Sparer-Pauschbetrag': 'Steuerfreier Betrag für Kapitalerträge (1.000 € ledig / 2.000 € zusammenveranlagt).',
    '§ 35a EStG': 'Steuerermäßigung direkt von der Steuerschuld: 20 % der Lohnkosten für Haushaltshilfe oder Handwerker.'
  };

  const PILLARS = [
    {
      id: 'basics',
      number: 1,
      title: 'Warum Steuern? & Steuerarten',
      badge: 'AO / GG',
      icon: 'scale',
      mnemonic: 'Direkte Steuern treffen den Steuerzahler selbst (z. B. Einkommensteuer) – indirekte werden über den Preis weitergereicht (z. B. Umsatzsteuer).',
      levels: {
        1: {
          summary: 'Steuern sind Geldleistungen ohne direkte Gegenleistung, mit denen Staat, Länder und Gemeinden Schulen, Straßen, Polizei und Krankenhäuser finanzieren.',
          points: [
            'Beispiel direkte Steuer: Einkommensteuer / Lohnsteuer (wird direkt vom Lohn abgezogen).',
            'Beispiel indirekte Steuer: Mehrwertsteuer (19 % oder 7 % beim Einkaufen im Supermarkt).',
            'Steuern gehören nicht in einen persönlichen Topf („Gesamtdeckungsprinzip“).'
          ],
          example: 'Beim Kauf eines Fahrrads für 595 € brutto sind bereits 95 € Umsatzsteuer (19 %) enthalten.'
        },
        2: {
          summary: 'Nach § 3 Abs. 1 Abgabenordnung (AO) sind Steuern Geldleistungen ohne Gegenleistung für eine besondere Leistung, die dem Gemeinwesen dienen.',
          points: [
            'Unterschied zu Gebühren (z. B. Reisepass) und Beiträgen (z. B. Sozialversicherung): Hier gibt es eine Gegenleistung.',
            'Steuerhoheit verteilt sich auf Bund, Länder und Gemeinden (Gemeinschaftssteuern wie ESt und USt werden geteilt).',
            'Ermäßigter USt-Satz (7 %) gilt u. a. für Grundnahrungsmittel, Bücher und ÖPNV.'
          ],
          example: 'Gemeinden erhalten die Gewerbesteuer und Grundsteuer, um u. a. lokale Schulen und Straßen instand zu halten.'
        },
        3: {
          summary: 'Das deutsche Steuersystem unterscheidet Besitz-, Verkehr- und Verbrauchsteuern sowie direkte und indirekte Steuern nach dem Leistungsfähigkeitsprinzip.',
          points: [
            'Leistungsfähigkeitsprinzip: Wer mehr verdient, trägt einen höheren Anteil zur Finanzierung öffentlicher Güter bei.',
            'Steuerträger vs. Steuerschuldner: Bei der Umsatzsteuer ist das Unternehmen Steuerschuldner, der Endverbraucher wirtschaftlich Steuerträger.',
            'Vertikaler und horizontaler Finanzausgleich regelt die Verteilung der Einnahmen nach Art. 106 GG.'
          ],
          example: 'Die Einkommensteuer wird zu 42,5 % Bund, 42,5 % Ländern und 15 % Gemeinden zugewiesen.'
        },
        4: {
          summary: 'Steuersystematische Einordnung gemäß Art. 105–108 GG, § 3 AO und ökonomischer Inzidenzanalyse (Steuerüberwälzung & Zusatzlast).',
          points: [
            'Unterscheidung zwischen subjektiven (Personen-)Steuern (ESt, KSt) und objektiven Real-/Sachsteuern (GewSt, GrSt).',
            'Nettoprinzip: objektives Nettoprinzip (Erwerbsaufwendungen abziehbar) vs. subjektives Nettoprinzip (Existenzminimum steuerfrei).',
            'Effizienz vs. Verteilungsgerechtigkeit: Trade-off zwischen Aufkommenselastizität, Bürokratiekosten und Allokationsverzerrung.'
          ],
          example: 'Die Gewerbesteuer wirkt über den Hebesatz als kommunale Standortsteuer, wird aber für Einzelunternehmer teilweise nach § 35 EStG angerechnet.'
        }
      },
      prompt: 'Erkläre mir den Unterschied zwischen direkten und indirekten Steuern anhand von 3 Alltagsbeispielen für Jugendliche.'
    },
    {
      id: 'gross-net',
      number: 2,
      title: 'Brutto, Netto & Lohnsteuerklassen',
      badge: '§ 38 EStG',
      icon: 'euro',
      mnemonic: 'Vom Brutto gehen zwei große Blöcke ab: Steuern (LSt, Soli, ggf. KiSt) und Sozialabgaben (RV, KV, PV, AV).',
      levels: {
        1: {
          summary: 'Bruttolohn ist das vereinbarte Gehalt vor Abzügen. Nettolohn ist der Betrag, der tatsächlich auf deinem Konto landet.',
          points: [
            'Vier Sozialversicherungen: Rente (RV), Kranken (KV), Pflege (PV), Arbeitslosigkeit (AV).',
            'Steuerklasse 1 gilt für die meisten Ledigen, Schüler mit Nebenjob über Minijob-Grenze und Azubis.',
            'Lohnsteuer ist eine Vorauszahlung auf die spätere Einkommensteuer.'
          ],
          example: 'Wer 1.200 € brutto verdient, bekommt rund 950 € netto ausgezahlt – die genauen Abzüge stehen auf der Lohnabrechnung.'
        },
        2: {
          summary: 'Es gibt sechs Lohnsteuerklassen (I–VI), die bestimmen, wie hoch der monatliche Lohnsteuerabzug ausfällt.',
          points: [
            'I: ledig/geschieden · II: Alleinerziehend (Entlastungsbetrag) · III/V: Verheiratete mit ungleichem Einkommen · IV/IV: Verheiratete mit ähnlichem Einkommen · VI: Zweitjob.',
            'Die Steuerklasse ändert nicht die Jahressteuer nach Abgabe einer Steuererklärung – nur den monatlichen Cashflow.',
            'Am Jahresende erhält man die elektronische Lohnsteuerbescheinigung (LStB) mit Zeilen 3 bis 34.'
          ],
          example: 'Wechselt ein Ehepaar von IV/IV zu III/V, hat der Besserverdiener monatlich mehr Netto – nach der Erklärung gleicht sich die Summe aber aus.'
        },
        3: {
          summary: 'Die Lohnsteuer ist eine Erhebungsform der Einkommensteuer (Quellensteuerabzug durch den Arbeitgeber nach § 38 EStG).',
          points: [
            'Kombination III/V führt fast immer zur Pflichtveranlagung (§ 46 Abs. 2 Nr. 3a EStG).',
            'Vorsorgepauschale ist bereits in den Lohnsteuertabellen eingearbeitet; Zusatzbeiträge der Krankenkasse beeinflussen das Netto.',
            'Beitragsbemessungsgrenzen deckeln die Sozialversicherungsbeiträge ab bestimmten Einkommenshöhen.'
          ],
          example: 'In Steuerklasse VI wird kein Grundfreibetrag berücksichtigt, weshalb bereits ab dem ersten Euro Lohnsteuer anfällt.'
        },
        4: {
          summary: 'Steuerabzugsverfahren nach §§ 38–42f EStG, Faktorverfahren (§ 39f EStG) und ELStAM-Datenabruf.',
          points: [
            'Das Faktorverfahren (IV mit Faktor) bildet die voraussichtliche Jahressteuerschuld schon monatlich realistisch ab.',
            'Arbeitgeber haften für korrekt abgeführte Lohnsteuer (§ 42d EStG).',
            'Geldwerte Vorteile (Dienstwagen 1-%-Regel, Sachbezugsfreigrenze 50 €/Monat) erhöhen das steuerpflichtige Brutto.'
          ],
          example: 'Steuerfreie Arbeitgeberleistungen wie Jobticket (§ 3 Nr. 15 EStG) oder Sachbezüge bis 50 € bleiben abgabenfrei.'
        }
      },
      prompt: 'Erkläre die 6 deutschen Lohnsteuerklassen in einer übersichtlichen Tabelle mit einem typischen Personenbeispiel.'
    },
    {
      id: 'tariff',
      number: 3,
      title: 'Einkommensteuer-Tarif & Progression',
      badge: '§ 32a EStG',
      icon: 'chart',
      mnemonic: 'Du zahlst nie den höchsten Steuersatz auf dein gesamtes Einkommen – immer nur auf den Teil über der jeweiligen Grenze!',
      levels: {
        1: {
          summary: 'Wer wenig verdient, zahlt 0 % Einkommensteuer. Erst oberhalb des Grundfreibetrags steigt der Steuersatz Schritt für Schritt an.',
          points: [
            'Grundfreibetrag 2025: 12.096 € · 2026: 12.348 €.',
            'Ein Euro mehr Gehalt führt nie dazu, dass du weniger Netto hast (Mythos „Steuerfalle“!).',
            'Kirchensteuer (8 % in BW/BY, sonst 9 %) zahlen nur Mitglieder einer steuererhebenden Kirche.'
          ],
          example: 'Bei 12.348 € zu versteuerndem Einkommen im Jahr 2026 beträgt die Einkommensteuer genau 0 €.'
        },
        2: {
          summary: 'Der deutsche Einkommensteuertarif hat fünf Zonen: Nullzone, zwei linear-progressive Zonen, Proportionalzone (42 %) und Reichensteuer (45 %).',
          points: [
            'Grenzsteuersatz: Steuersatz für den nächsten zusätzlichen Euro (14 % bis 45 %).',
            'Durchschnittssteuersatz: Gesamte Steuer geteilt durch zvE – immer niedriger als der Grenzsteuersatz.',
            'Solidaritätszuschlag (5,5 % der ESt) entfällt für die meisten Arbeitnehmer dank hoher Freigrenze (2026: 20.350 € ESt).'
          ],
          example: 'Bei 45.000 € zvE liegt der Grenzsteuersatz bei ca. 35 %, der Durchschnittssteuersatz aber nur bei ca. 20 %.'
        },
        3: {
          summary: 'Analytischer Aufbau der Tarifformel § 32a EStG inklusive Splittingtarif (§ 32a Abs. 5) und Milderungszone beim Solidaritätszuschlag.',
          points: [
            'Formelzone 2 (2026): ESt = (914,51 · y + 1.400) · y mit y = (zvE − 12.348) / 10.000.',
            'Formelzone 3 (2026): ESt = (173,10 · z + 2.397) · z + 1.034,87 mit z = (zvE − 17.799) / 10.000.',
            'Ehegattensplitting halbiert die Progressionswirkung bei unterschiedlich hohen Einkommen.'
          ],
          example: 'In der Soli-Milderungszone steigt der Zuschlag mit 11,9 % des Überschreitungsbetrags bis zur vollen Höhe von 5,5 %.'
        },
        4: {
          summary: 'Wirkung von Progressionsvorbehalt (§ 32b EStG), Tarifglättung, kalter Progression und Fünftelregelung (§ 34 EStG).',
          points: [
            'Bei § 32b EStG wird das steuerfreie Ersatzeinkommen nur zur Ermittlung des besonderen Steuersatzes addiert.',
            'Kalte Progression entsteht, wenn Inflation die Nominaleinkommen ohne Tarifverschiebung in höhere Progressionsstufen schiebt.',
            'Außerordentliche Einkünfte (Abfindungen) werden durch die Fünftelregelung tariflich geglättet.'
          ],
          example: '8.000 € Elterngeld sind zwar selbst steuerfrei, erhöhen aber den Steuersatz auf das übrige Arbeitseinkommen spürbar.'
        }
      },
      prompt: 'Erkläre den Unterschied zwischen Grenzsteuersatz und Durchschnittssteuersatz mit einer kurzen Beispielrechnung.'
    },
    {
      id: 'work-costs',
      number: 4,
      title: 'Werbungskosten & Anlage N',
      badge: '§ 9 EStG',
      icon: 'laptop',
      mnemonic: '1.230 € Werbungskosten gibt es automatisch – ab dem 1.231. Euro lohnt sich jeder Beleg!',
      levels: {
        1: {
          summary: 'Werbungskosten sind alle Ausgaben, die du für deinen Beruf, deine Ausbildung oder deinen Arbeitsweg hast.',
          points: [
            'Jeder Arbeitnehmer bekommt automatisch 1.230 € pro Jahr abgezogen (Arbeitnehmer-Pauschbetrag).',
            'Arbeitsweg, Laptop für den Job, Fachbücher und Bewerbungskosten zählen dazu.',
            'Sammle Belege und Rechnungen digital, sobald du mehr als 1.230 € erwartest.'
          ],
          example: 'Wer 300 € für Fachliteratur und 1.100 € für den Arbeitsweg ausgibt (1.400 €), spart auf die zusätzlichen 170 € Steuern.'
        },
        2: {
          summary: 'Zu den wichtigsten Posten der Anlage N zählen Entfernungspauschale, Homeoffice-Tagespauschale, Arbeitsmittel und Fortbildungen.',
          points: [
            'Entfernungspauschale: 0,30 €/km (ab 21. km 0,38 €/km; 2026 optional ab km 1: 0,38 €) für die einfache Wegstrecke.',
            'Homeoffice-Tagespauschale: 6 €/Tag für bis zu 210 Tage (max. 1.260 €/Jahr).',
            'Kontoführungsgebühren (16 € pauschal) und Telefon/Internet (bis 20 % / max. 240 € pauschal).'
          ],
          example: '100 Homeoffice-Tage (600 €) + 120 Bürotäge × 25 km + 300 € Arbeitsmittel überschreiten die 1.230 € deutlich.'
        },
        3: {
          summary: 'Abgrenzung von sofort abziehbaren GWG (bis 800 € netto / 952 € brutto) und AfA sowie Reisekosten & Verpflegungsmehraufwand.',
          points: [
            'Arbeitsmittel über 952 € brutto (800 € netto) werden über die Nutzungsdauer abgeschrieben (Ausnahme: digitale Wirtschaftsgüter oft 1 Jahr).',
            'Verpflegungsmehraufwand: 14 € bei 8–24 Std. Abwesenheit, 28 € bei voller Abwesenheit.',
            'Mischaufwendungen (z. B. beruflich/privat genutzter Laptop) können prozentual (z. B. 50 %) aufgeteilt werden.'
          ],
          example: 'Ein beruflicher Schreibtisch für 1.190 € brutto (1.000 € netto) wird als Büromöbel über 13 Jahre abgeschrieben.'
        },
        4: {
          summary: 'Zweite Ausbildungsstätte vs. Erstausbildung, doppelte Haushaltsführung (§ 9 Abs. 1 Satz 3 Nr. 5) und Verlustvortrag (§ 10d EStG).',
          points: [
            'Kosten eines Zweitstudiums (Master) sind volle Werbungskosten und können als Verlustvortrag in spätere Berufsjahre gerettet werden.',
            'Doppelte Haushaltsführung: tatsächliche Unterkunftskosten bis 1.000 €/Monat + wöchentliche Familienheimfahrt.',
            'Belegvorhaltepflicht statt Belegvorlagepflicht: Belege erst auf Nachfrage des Finanzamts einreichen.'
          ],
          example: 'Ein Masterstudent ohne Einkommen kann Studiengebühren und Fachbücher als vorweggenommene Werbungskosten vortragen.'
        }
      },
      prompt: 'Gib mir eine Checkliste mit den 10 häufigsten Werbungskosten für Berufseinsteiger und Azubis.'
    },
    {
      id: 'special-agb',
      number: 5,
      title: 'Sonderausgaben & Außergewöhnliche Belastungen',
      badge: '§§ 10, 33 EStG',
      icon: 'receipt',
      mnemonic: 'Sozialversicherungen, Spenden und Kita-Kosten sind Sonderausgaben – hohe Arzt- oder Brillenrechnungen sind außergewöhnliche Belastungen.',
      levels: {
        1: {
          summary: 'Auch wichtige private Ausgaben für Absicherung, Gesundheit und gute Zwecke werden vom Staat steuerlich unterstützt.',
          points: [
            'Renten-, Kranken- und Pflegeversicherungsbeiträge senken dein zu versteuerndes Einkommen stark.',
            'Spenden an gemeinnützige Vereine können abgesetzt werden.',
            'Hohe Krankheitskosten (z. B. Zahnarzt, Brille) zählen bei Überschreiten einer Grenze.'
          ],
          example: 'Für eine Spende von 100 € an eine Hilfsorganisation reicht als Nachweis ein Kontoauszug (vereinfacht bis 300 €).'
        },
        2: {
          summary: 'Vorsorgeaufwendungen werden in der Anlage Vorsorgeaufwand eingetragen; die übrigen Sonderausgaben in der Anlage Sonderausgaben.',
          points: [
            'Beiträge zur gesetzlichen Rentenversicherung sind zu 100 % absetzbar.',
            'Kinderbetreuungskosten können zu 80 % (max. 4.800 € pro Kind/Jahr) angesetzt werden.',
            'Sonderausgaben-Pauschbetrag beträgt 36 € (ledig) bzw. 72 € (zusammenveranlagt).'
          ],
          example: 'Krankheitskosten wirken erst, wenn sie die individuelle zumutbare Eigenbelastung (1 % bis 7 % des gdE) übersteigen.'
        },
        3: {
          summary: 'Gestaffelte Berechnung der zumutbaren Belastung nach § 33 Abs. 3 EStG (BFH-Stufenmodell) und Behinderten-Pauschbetrag (§ 33b).',
          points: [
            'Das BFH-Stufenmodell wendet den jeweiligen Prozentsatz nur auf den Einkommensanteil jeder Stufe (15.340 € / 51.130 €) an.',
            'Behinderten-Pauschbeträge liegen zwischen 384 € (GdB 20) und 2.840 € (GdB 100).',
            'Erstausbildungskosten sind als Sonderausgaben bis 6.000 €/Jahr abziehbar (nicht vortragsfähig).'
          ],
          example: 'Wer mehrere kostspielige Zahn- oder Brillenbehandlungen bewusst in dasselbe Kalenderjahr legt, überschreitet die Schwelle leichter.'
        },
        4: {
          summary: 'Höchstbetragsberechnung für sonstige Vorsorgeaufwendungen (§ 10 Abs. 4 EStG) und Abgrenzung von Altersvorsorgeaufwendungen (§ 10 Abs. 1 Nr. 2).',
          points: [
            'Basis-Kranken- und Pflegeversicherungsbeiträge sind unbegrenzt absetzbar; sie verdrängen bei Arbeitnehmern ab 1.900 € (3.800 €) weitere Versicherungen wie Haftpflicht.',
            'Riester-Beiträge (§ 10a EStG) werden über eine automatische Günstigerprüfung (Zulage vs. Sonderausgabenabzug) geprüft.',
            'Zuwendungsbestätigungen unterliegen der Spendenhaftung nach § 10b Abs. 4 EStG.'
          ],
          example: 'Zahlt ein Arbeitnehmer 3.200 € Basis-KV/PV, bleibt die private Haftpflichtversicherung steuerlich innerhalb des 1.900-€-Höchstbetrags unberücksichtigt.'
        }
      },
      prompt: 'Erkläre an einem Rechenbeispiel, wie die zumutbare Eigenbelastung bei Krankheitskosten (§ 33 EStG) funktioniert.'
    },
    {
      id: 'family-35a',
      number: 6,
      title: 'Familie, Kapital & § 35a Direktabzug',
      badge: '§§ 31, 32d, 35a',
      icon: 'home',
      mnemonic: 'Bei § 35a (Handwerker & Nebenkosten) gehen 20 % der Lohnkosten DIREKT von der fertigen Steuer ab!',
      levels: {
        1: {
          summary: 'Familien, Sparer und Haushalte profitieren von besonderen Freibeträgen und direkten Steuerabzügen.',
          points: [
            'Kindergeld: 255 €/Monat (2025) bzw. 259 €/Monat (2026) pro Kind.',
            'Sparer-Pauschbetrag: Zinsen und Dividenden bis 1.000 € (ledig) / 2.000 € (verheiratet) sind steuerfrei.',
            'Auch Mieter können Kosten aus der Nebenkostenabrechnung (z. B. Hausmeister, Gartenpflege) absetzen!'
          ],
          example: 'Wenn ein Handwerker 500 € Arbeitslohn per Überweisung abrechnet, zieht das Finanzamt 100 € direkt von deiner Steuer ab.'
        },
        2: {
          summary: 'Wichtige Voraussetzung für § 35a EStG: Es muss eine ordentliche Rechnung vorliegen und per Überweisung bezahlt worden sein (keine Barzahlung!).',
          points: [
            'Haushaltsnahe Dienstleistungen: 20 % der Kosten, max. 4.000 €/Jahr Steuerabzug.',
            'Handwerkerleistungen (nur Arbeits-/Fahrtkosten, kein Material): 20 %, max. 1.200 €/Jahr.',
            'Freistellungsauftrag bei jeder Bank einrichten, damit der Sparer-Pauschbetrag sofort genutzt wird.'
          ],
          example: 'Die Bank hat 25 % Abgeltungsteuer einbehalten, obwohl du unter 1.000 € Zinsen lagst? Mit Anlage KAP holst du dir das Geld zurück.'
        },
        3: {
          summary: 'Günstigerprüfung zwischen Kindergeld und Kinderfreibetrag (§ 31 EStG) sowie zwischen Abgeltungsteuer und persönlichem Tarif (§ 32d Abs. 6).',
          points: [
            'Das Finanzamt prüft automatisch, ob Kindergeld oder Kinderfreibetrag (2026: 9.756 € gesamt) günstiger ist.',
            'Bei einem persönlichen Steuersatz unter 25 % lohnt sich der Antrag auf Günstigerprüfung in Anlage KAP.',
            'Haushaltsnahe Minijobs werden mit 20 % (max. 510 €/Jahr) direkt von der Steuerschuld abgezogen.'
          ],
          example: 'Die Steuerersparnis durch den Kinderfreibetrag übersteigt das Kindergeld typischerweise erst bei höheren Einkommen.'
        },
        4: {
          summary: 'Steuerermäßigungen nach § 35a EStG wirken auch jenseits des Werbungskosten-Pauschbetrags, können aber die tarifliche ESt nicht unter 0 € drücken.',
          points: [
            'Nicht ausgenutzte § 35a-Höchstbeträge sind nicht ins Folgejahr übertragbar (kein Anrechnungsüberhang).',
            'Verlustverrechnungskreise in § 20 Abs. 6 EStG trennen Aktienverluste von sonstigen Kapitalerträgen.',
            'Bei Teilfreistellungen (z. B. 30 % für Aktien-ETFs nach InvStG) reduziert sich die effektive Abgeltungsteuerbelastung.'
          ],
          example: 'Für ETF-Sparpläne fällt jährlich die Vorabpauschale an, die aber auf den Sparer-Pauschbetrag angerechnet wird.'
        }
      },
      prompt: 'Warum dürfen Handwerkerrechnungen nach § 35a EStG nicht bar bezahlt werden, und was darf ich als Mieter absetzen?'
    },
    {
      id: 'elster-process',
      number: 7,
      title: 'Steuererklärung, Bescheid & ELSTER',
      badge: 'AO / ELSTER',
      icon: 'fileText',
      mnemonic: 'Freiwillige Abgabe: 4 Jahre Zeit! Pflichtabgabe: in der Regel bis zum 31. Juli des Folgejahres.',
      levels: {
        1: {
          summary: 'Mit einer freiwilligen Steuererklärung holen sich Arbeitnehmer und Azubis im Schnitt über 1.000 € zu viel gezahlte Lohnsteuer zurück.',
          points: [
            'Online-Portal der Finanzämter: Mein ELSTER (elster.de) – kostenlos und sicher.',
            'Du hast für eine freiwillige Erklärung bis zu 4 Jahre rückwirkend Zeit.',
            'Nach Prüfung schickt das Finanzamt einen Steuerbescheid und überweist die Erstattung.'
          ],
          example: 'Eine freiwillige Steuererklärung für das Jahr 2023 kann noch bis zum 31. Dezember 2027 abgegeben werden.'
        },
        2: {
          summary: 'Pflichtveranlagung (§ 46 EStG) gilt u. a. bei Steuerklasse III/V, Nebeneinkünften über 410 € oder Lohnersatzleistungen über 410 €.',
          points: [
            'Mit Steuerberater oder Lohnsteuerhilfeverein verlängern sich die Fristen für Pflichtveranlagungen deutlich.',
            'Einspruch gegen den Steuerbescheid muss innerhalb eines Monats nach Bekanntgabe eingelegt werden.',
            'Belege aufbewahren, aber erst auf Aufforderung nachreichen.'
          ],
          example: 'Wer 600 € Arbeitslosengeld I bezogen hat, ist zur Abgabe der Steuererklärung verpflichtet.'
        },
        3: {
          summary: 'Ablauf des Besteuerungsverfahrens: Vorausgefüllte Steuererklärung (VaSt), elektronischer Bescheidabgleich und Rechtsbehelfsverfahren.',
          points: [
            'Über VaSt ruft Mein ELSTER Lohnsteuerbescheinigungen, RV- und KV-Beiträge direkt vom Finanzamt ab.',
            'Vorläufigkeitsvermerk (§ 165 AO) vs. Vorbehalt der Nachprüfung (§ 164 AO).',
            'Abweichungen zwischen eigener Berechnung und Bescheid gezielt prüfen und ggf. begründeten Einspruch (§ 347 AO) einlegen.'
          ],
          example: 'Wird ein Arbeitsmittel im Bescheid gestrichen, genügt oft ein kurzer Einspruch mit Kaufbeleg und kurzer Begründung.'
        },
        4: {
          summary: 'Technische Schnittstelle ELSTER/ERiC, elektronische Übermittlungspflichten (§ 25 Abs. 4 EStG) und Festsetzungsverjährung (§ 169 AO).',
          points: [
            'Direkte API-Übermittlung an die Finanzverwaltung erfordert eine lizenzierte ERiC-Client-Bibliothek und ein ELSTER-Zertifikat.',
            'Festsetzungsfrist beträgt regulär 4 Jahre (bei Steuerhinterziehung 10 Jahre).',
            'Verspätungszuschlag (§ 152 AO) beträgt mindestens 25 € pro angefangenem Verspätungsmonat bei Pflichtveranlagung.'
          ],
          example: 'Der Steuertrainer erstellt einen vollständigen Mein-ELSTER-Übertragungshelfer und XML-Export für die sichere Übernahme.'
        }
      },
      prompt: 'Wann muss man eine Steuererklärung abgeben (Pflicht) und wann darf man sie freiwillig machen? Gib 4 Beispiele.'
    }
  ];

  global.LearnData = { LEVELS, GLOSSARY, PILLARS };
})(typeof window !== 'undefined' ? window : globalThis);
