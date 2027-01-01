# Steuertrainer

Interaktive, mobile-first **Progressive Web App (PWA)** zum Erlernen des deutschen Steuersystems auf vier Wissensniveaus – inklusive realistischem **Steuererklärungs-Assistenten (2025/2026)**, **Mein-ELSTER-Übertragungshelfer & XML-Export** sowie einem **Zero-Knowledge End-to-End-verschlüsselten Cloud-Tresor** auf Cloudflare Workers + KV.

**Live:** https://steuertrainer.mrgoldsmitt.work

## Funktionen

- **4 Wissensniveaus:** Anfänger (8./9. Klasse), Fortgeschritten (10./11. Klasse & Ausbildung), Profi (12./13. Klasse & Berufskolleg), Experte (Studium & Praxis)
- **Lernmodus:** 7 Themen-Säulen des deutschen Steuersystems mit Paragraphen-Badges, Merksätzen, Touch-Glossar, Praxisbeispielen und kopierbaren KI-Lernprompts
- **Steuer-Visualisierung:** 4 Praxisszenarien mit Live-Schiebereglern, dynamischer § 32a EStG Grenz-/Durchschnittssteuersatz-Kurve (Inline-SVG) und gestapeltem Euro-Verteilungsbalken
- **Stationenlernen:** 6 interaktive Übungsstationen (Zuordnung per Drag & Drop **und** Tap, Rechenwerkstatt, Beleg-Check, Lückentext, Optimierungs-Challenge) mit `localStorage`-Fortschritt
- **Quiz-Modus:** 60+ Fragen verteilt auf alle 4 Niveaus mit Fortschrittsbalken, Bestwert-Speicherung und sofortigen Erklärungen
- **Steuererklärungs-Assistent (6 Schritte):**
  - ESt-Berechnung für **2025 & 2026** (§ 32a EStG, Splitting, Soli inkl. Milderungszone, Kirchensteuer, § 32b Progressionsvorbehalt, § 33 zumutbare Eigenbelastung, § 35a Direktabzüge, Kindergeld vs. Kinderfreibetrag, Sparer-Pauschbetrag)
  - Automatische Spar-Optimierungs-Hinweise („Das kannst du noch rausholen!“)
  - **ELSTER-Übergabe:** Strukturierter Zeilen-/Kennziffern-Übertragungshelfer mit 1-Klick-Kopieren & Abhakliste + Direktlink zu Mein ELSTER + Export als wohlgeformtes XML
  - **Demo-Musterfall** zum sofortigen Ausprobieren
- **Zero-Knowledge Cloud-Tresor (E2E-verschlüsselt):**
  - Clientseitige Schlüsselableitung via **PBKDF2-SHA-256 (310.000 Iterationen)** + **HKDF-SHA-256**
  - Clientseitige Verschlüsselung via **AES-256-GCM** (frischer 12-Byte-IV bei jedem Speichern)
  - Der Cloudflare Worker sieht und speichert ausschließlich Ciphertext, IV und gehashte Verifier in Cloudflare KV (`TAX_VAULT`). Der Verschlüsselungsschlüssel bleibt nur im Arbeitsspeicher des Browsers.
- **Mobile-First PWA & 7 Lerntoolbox-Themes:** Offline-fähige App-Shell, Swipe-Sidebar (Wischgeste von links nach rechts), durchgängiges Inline-SVG-Icon-System (emoji-frei), native `<dialog>`-Overlays.

## Entwicklung & Tests

```powershell
# Unit-Tests für die Steuer-Engine (2025 & 2026)
node --test tests/tax-engine.test.mjs

# Deployment auf Cloudflare Workers
npx.cmd wrangler deploy
```

## Hinweis zu ELSTER

Eine direkte serverseitige Datenübertragung an ELSTER ohne eigene lizenzierte ERiC-Client-Bibliothek (ELSTER Rich Client) ist gesetzlich/technisch nicht ohne zertifizierte Software gestattet. Der Steuertrainer erzeugt daher einen vollständigen **Übertragungshelfer mit amtlichen Anlagen/Zeilenhinweisen** sowie einen strukturierten **XML-Export** zur sicheren Prüfung und Übernahme in [Mein ELSTER](https://www.elster.de/eportal/start).

## Rechtlicher Hinweis

Der Steuertrainer ist eine **reine Lern-, Simulations- und Orientierungshilfe** und stellt **keine geschäftsmäßige Steuerberatung** im Sinne des Steuerberatungsgesetzes (StBerG) dar.

## Lizenz

Veröffentlicht unter **[CC BY-NC 4.0](LICENSE)** (Namensnennung – Nicht-kommerziell).  
Autor: **Sebastian Schmidt (mrgoldsmitt)** – Friedrich-List-Berufskolleg Bonn.
