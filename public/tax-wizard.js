/**
 * Steuertrainer – 6-Schritte-Steuererklärungs-Assistent & Mein-ELSTER-Übergabe
 */
(function (global) {
  'use strict';

  const LOCAL_DRAFT_KEY = 'steuer_wizard_draft_v1';
  const ELSTER_CHECKS_KEY = 'steuer_elster_checks_v1';

  const STEPS = [
    { id: 1, label: 'Person' },
    { id: 2, label: 'Einkünfte' },
    { id: 3, label: 'Werbungskosten' },
    { id: 4, label: 'Sonderausgaben' },
    { id: 5, label: 'AGB & § 35a' },
    { id: 6, label: 'Ergebnis & ELSTER' }
  ];

  let currentStep = 1;
  let formData = loadDraft();
  let elsterChecks = loadChecks();
  let statusMessage = '';

  function loadDraft() {
    try {
      const raw = localStorage.getItem(LOCAL_DRAFT_KEY);
      if (raw) return { ...TaxEngine.getDefaultInput(2026), ...JSON.parse(raw) };
    } catch {
      // ignore
    }
    return TaxEngine.getDefaultInput(2026);
  }

  function saveDraft() {
    try {
      localStorage.setItem(LOCAL_DRAFT_KEY, JSON.stringify(formData));
    } catch {
      // ignore
    }
  }

  function loadChecks() {
    try {
      return JSON.parse(localStorage.getItem(ELSTER_CHECKS_KEY) || '{}');
    } catch {
      return {};
    }
  }

  function saveChecks() {
    try {
      localStorage.setItem(ELSTER_CHECKS_KEY, JSON.stringify(elsterChecks));
    } catch {
      // ignore
    }
  }

  function getData() {
    return formData;
  }

  function setData(nextData) {
    formData = { ...TaxEngine.getDefaultInput(nextData?.year || 2026), ...(nextData || {}) };
    saveDraft();
    render();
  }

  function setStatus(msg) {
    statusMessage = msg;
    const el = document.getElementById('wizard-status-banner');
    if (el) {
      el.textContent = msg;
      el.classList.toggle('hidden', !msg);
    }
  }

  function escapeAttr(val) {
    return String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function numField(key, label, help = '', opts = {}) {
    const id = `tw-${key}`;
    const step = opts.step || '1';
    const min = opts.min ?? '0';
    const unit = opts.unit || '€';
    return `
      <div class="field-group">
        <label for="${id}">${label}</label>
        <div class="input-with-unit">
          <input type="number" id="${id}" data-key="${key}" data-type="number" inputmode="decimal" min="${min}" step="${step}" value="${escapeAttr(formData[key])}" enterkeyhint="next">
          <span>${unit}</span>
        </div>
        ${help ? `<span class="field-help">${help}</span>` : ''}
      </div>
    `;
  }

  function textField(key, label, help = '', opts = {}) {
    const id = `tw-${key}`;
    const type = opts.type || 'text';
    const autocomplete = opts.autocomplete ? `autocomplete="${opts.autocomplete}"` : '';
    const inputmode = opts.inputmode ? `inputmode="${opts.inputmode}"` : '';
    const maxlength = opts.maxlength ? `maxlength="${opts.maxlength}"` : '';
    return `
      <div class="field-group">
        <label for="${id}">${label}</label>
        <input type="${type}" id="${id}" data-key="${key}" value="${escapeAttr(formData[key])}" ${autocomplete} ${inputmode} ${maxlength} placeholder="${escapeAttr(opts.placeholder || '')}" enterkeyhint="next">
        ${help ? `<span class="field-help">${help}</span>` : ''}
      </div>
    `;
  }

  function checkField(key, label, help = '') {
    const id = `tw-${key}`;
    return `
      <div class="field-check-wrap">
        <label class="toggle-chip wide" for="${id}">
          <input type="checkbox" id="${id}" data-key="${key}" data-type="bool" ${formData[key] ? 'checked' : ''}>
          <span>${label}</span>
        </label>
        ${help ? `<span class="field-help">${help}</span>` : ''}
      </div>
    `;
  }

  function renderStepBody() {
    const res = TaxEngine.calculateFullReturn(formData);

    if (currentStep === 1) {
      return `
        <h3 tabindex="-1" id="wizard-step-heading">1. Persönliche Daten &amp; Veranlagung</h3>
        <p class="muted-note">Alle Angaben bleiben lokal im Browser – oder werden auf Wunsch <strong>Ende-zu-Ende verschlüsselt</strong> in deinem Cloud-Tresor gespeichert.</p>
        <div class="form-grid">
          <div class="field-group">
            <label for="tw-year">Steuerjahr (Veranlagungszeitraum)</label>
            <select id="tw-year" data-key="year" data-type="number">
              <option value="2025" ${Number(formData.year) === 2025 ? 'selected' : ''}>2025 (Grundfreibetrag 12.096 €)</option>
              <option value="2026" ${Number(formData.year) === 2026 ? 'selected' : ''}>2026 (Grundfreibetrag 12.348 €)</option>
            </select>
          </div>
          <div class="field-group">
            <label for="tw-state">Bundesland</label>
            <select id="tw-state" data-key="state">
              ${Object.entries(TaxEngine.BUNDESLAENDER).map(([code, info]) => `
                <option value="${code}" ${formData.state === code ? 'selected' : ''}>${info.name} (${Math.round(info.kistRate * 100)} % KiSt)</option>
              `).join('')}
            </select>
          </div>
          ${textField('firstName', 'Vorname', '', { autocomplete: 'given-name' })}
          ${textField('lastName', 'Nachname', '', { autocomplete: 'family-name' })}
          ${textField('taxId', 'Steuer-Identifikationsnummer (11 Ziffern)', 'Steht auf dem Einkommensteuerbescheid oder deiner Lohnsteuerbescheinigung.', { inputmode: 'numeric', maxlength: 11, placeholder: 'z. B. 12345678901' })}
          ${textField('birthDate', 'Geburtsdatum', '', { type: 'date', autocomplete: 'bday' })}
          ${textField('street', 'Straße und Hausnummer', '', { autocomplete: 'street-address' })}
          ${textField('zipCity', 'PLZ und Ort', '', { autocomplete: 'postal-code' })}
          ${textField('taxOffice', 'Zuständiges Finanzamt', 'Für die Zuordnung auf dem Hauptvordruck.')}
          ${textField('iban', 'IBAN (für Erstattungen)', 'Wird nicht an Dritte übertragen; erscheint nur im eigenen ELSTER-Übertragungshelfer.', { placeholder: 'DE...' })}
          <div class="field-group">
            <label for="tw-taxClass">Lohnsteuerklasse</label>
            <select id="tw-taxClass" data-key="taxClass">
              ${['1', '2', '3', '4', '5', '6'].map((c) => `<option value="${c}" ${String(formData.taxClass) === c ? 'selected' : ''}>Steuerklasse ${c}</option>`).join('')}
            </select>
          </div>
          ${numField('children', 'Anzahl berücksichtigter Kinder', 'Relevant für Kindergeld vs. Kinderfreibetrag (§ 31) und § 33-Stufen.', { unit: 'Kinder' })}
        </div>
        <div class="check-row">
          ${checkField('splitting', 'Zusammenveranlagung (Ehe-/Lebenspartner – Splittingtarif)')}
          ${checkField('churchTax', 'Kirchensteuerpflichtig')}
        </div>
      `;
    }

    if (currentStep === 2) {
      return `
        <h3 tabindex="-1" id="wizard-step-heading">2. Einkünfte (Lohnsteuerbescheinigung)</h3>
        <p class="muted-note">Übertrage die Werte direkt aus deiner elektronischen Lohnsteuerbescheinigung (LStB).</p>
        <div class="form-grid">
          ${numField('grossSalary', 'Bruttoarbeitslohn', 'LStB Zeile 3')}
          ${numField('paidWageTax', 'Einbehaltene Lohnsteuer', 'LStB Zeile 4')}
          ${numField('paidSoli', 'Einbehaltener Solidaritätszuschlag', 'LStB Zeile 5')}
          ${numField('paidChurchTax', 'Einbehaltene Kirchensteuer', 'LStB Zeile 6')}
          ${numField('paidPension', 'AN-Anteil Rentenversicherung', 'LStB Zeile 23a (100 % absetzbar)')}
          ${numField('paidHealth', 'AN-Anteil Krankenversicherung', 'LStB Zeile 25')}
          ${numField('paidCare', 'AN-Anteil Pflegeversicherung', 'LStB Zeile 26')}
          ${numField('paidUnemployment', 'AN-Anteil Arbeitslosenversicherung', 'LStB Zeile 27')}
          ${numField('sideIncome', 'Steuerpflichtige Nebeneinkünfte', 'Gewinn aus Nebengewerbe / freiberuflicher Tätigkeit')}
          ${numField('progressionIncome', 'Lohnersatzleistungen (§ 32b)', 'Elterngeld, ALG I, Krankengeld (nur Progressionsvorbehalt)')}
          ${numField('capitalGains', 'Kapitalerträge (Zinsen / Dividenden)', `Sparer-Pauschbetrag: ${TaxEngine.formatEuro(res.sparerPausch)}`)}
          ${numField('paidCapTax', 'Einbehaltene Kapitalertragsteuer', 'Für Günstigerprüfung Anlage KAP')}
        </div>
      `;
    }

    if (currentStep === 3) {
      const pct = Math.min(100, Math.round((res.itemizedWorkCosts / res.pauschbetrag) * 100));
      return `
        <h3 tabindex="-1" id="wizard-step-heading">3. Werbungskosten (Anlage N)</h3>
        <div class="pausch-meter ${res.workCostsBeatsPausch ? 'beaten' : ''}">
          <div class="pausch-meter-top">
            <span>Erfasste Werbungskosten: <strong>${TaxEngine.formatEuro(res.itemizedWorkCosts)}</strong></span>
            <span>Pauschale: <strong>${TaxEngine.formatEuro(res.pauschbetrag)}</strong></span>
          </div>
          <div class="quiz-progress-track" style="margin:0.5rem 0;">
            <div class="quiz-progress-fill" style="width:${pct}%; background:${res.workCostsBeatsPausch ? 'var(--secondary)' : 'var(--primary)'};"></div>
          </div>
          <small>${res.workCostsBeatsPausch
            ? `Super! Du liegst ${TaxEngine.formatEuro(res.itemizedWorkCosts - res.pauschbetrag)} über der Pauschale.`
            : `Noch ${TaxEngine.formatEuro(res.pauschbetrag - res.itemizedWorkCosts)} bis deine Einzelkosten besser als die Pauschale sind.`}</small>
        </div>
        <div class="form-grid">
          ${numField('commuteKm', 'Arbeitsweg (einfache Strecke)', 'Kürzeste Straßenverbindung', { unit: 'km' })}
          ${numField('commuteDays', 'Büro-Arbeitstage pro Jahr', 'Typisch ca. 220 (Vollzeit) abzgl. Homeoffice-Tage', { unit: 'Tage' })}
          ${numField('homeofficeDays', 'Homeoffice-Tage (6 €/Tag)', `Aktuell: ${TaxEngine.formatEuro(res.homeofficeDeduction)} (max. 210 Tage / 1.260 €)`, { unit: 'Tage' })}
          ${numField('workEquipment', 'Arbeitsmittel (Laptop, Fachbücher, Stuhl)', 'Beruflicher Nutzungsanteil')}
          ${numField('bankFee', 'Kontoführungsgebühren (Pauschale 16 €)', 'Standardmäßig mit 16 € vorbelegt.')}
          ${numField('telecomFee', 'Telefon & Internet (beruflicher Anteil)', 'Ohne Nachweis oft bis 240 €/Jahr (20 €/Monat).')}
          ${numField('trainingCosts', 'Fortbildung & Weiterbildung', 'Kurse, Prüfungsgebühren, Fahrtkosten')}
          ${numField('applicationCosts', 'Bewerbungskosten', 'Fotos, Mappen, Fahrt zu Gesprächen')}
          ${numField('mealAllowance', 'Verpflegungsmehraufwand', 'Dienstreisen (14 € / 28 €)')}
          ${numField('unionFees', 'Gewerkschafts- / Berufsverbandsbeiträge', 'Voll als Werbungskosten absetzbar')}
          ${numField('otherWorkCosts', 'Sonstige Werbungskosten', 'z. B. Umzug aus beruflichen Gründen')}
        </div>
        ${Number(formData.year) === 2026 ? checkField('commuteUniform2026', 'Option 2026: Entfernungspauschale 0,38 € bereits ab dem 1. km simulieren') : ''}
      `;
    }

    if (currentStep === 4) {
      return `
        <h3 tabindex="-1" id="wizard-step-heading">4. Sonderausgaben &amp; Vorsorgeaufwand</h3>
        <div class="check-row" style="margin-bottom:1rem;">
          ${checkField('autoImportSocial', 'Sozialversicherungsbeiträge automatisch aus Schritt 2 übernehmen')}
        </div>
        <div class="form-grid">
          ${numField('otherInsurance', 'Weitere Versicherungen', 'z. B. Haftpflicht, Unfall, BU (im Rahmen Höchstbetrag)')}
          ${numField('donations', 'Spenden & Mitgliedsbeiträge', 'Bis 300 € pro Spende reicht ein Kontoauszug.')}
          ${numField('childcareCosts', 'Kinderbetreuungskosten (Kita, Tagesmutter)', '80 % absetzbar, max. 4.800 € pro Kind.')}
          ${numField('firstStudyCosts', 'Erstausbildung / Erststudium', 'Als Sonderausgaben bis 6.000 €/Jahr')}
          ${numField('paidChurchTaxDeductible', 'Gezahlte Kirchensteuer (Sonderausgabe)', 'Laut Vorjahresbescheid / LStB abzgl. Erstattung')}
        </div>
      `;
    }

    if (currentStep === 5) {
      return `
        <h3 tabindex="-1" id="wizard-step-heading">5. Außergewöhnliche Belastungen &amp; § 35a EStG</h3>
        <p class="muted-note">Tipp: Auch Mieter können haushaltsnahe Dienstleistungen aus ihrer jährlichen Nebenkostenabrechnung ansetzen.</p>
        <div class="form-grid">
          ${numField('medicalCosts', 'Krankheits-, Zahnarzt-, Brillen- & Kurkosten', `Deine zumutbare Belastung: ${TaxEngine.formatEuro(res.reasonableBurden)}`)}
          <div class="field-group">
            <label for="tw-disabilityGrade">Grad der Behinderung (GdB)</label>
            <select id="tw-disabilityGrade" data-key="disabilityGrade" data-type="number">
              ${Object.entries(TaxEngine.DISABILITY_ALLOWANCE).map(([gdb, amt]) => `
                <option value="${gdb}" ${Number(formData.disabilityGrade) === Number(gdb) ? 'selected' : ''}>${gdb === '0' ? 'Keiner (0 €)' : `GdB ${gdb} (${TaxEngine.formatEuro(amt)})`}</option>
              `).join('')}
            </select>
          </div>
          ${numField('householdServices', 'Haushaltsnahe Dienstleistungen (Rechnung + Überweisung)', `20 % Direktabzug (max. 4.000 €) → aktuell ${TaxEngine.formatEuro(res.sec35aServices)}`)}
          ${numField('craftsmanLabor', 'Handwerkerleistungen – nur Lohn-/Fahrtkosten', `20 % Direktabzug (max. 1.200 €) → aktuell ${TaxEngine.formatEuro(res.sec35aCraftsman)}`)}
          ${numField('householdMiniJob', 'Haushaltsnaher Minijob', `20 % Direktabzug (max. 510 €) → aktuell ${TaxEngine.formatEuro(res.sec35aMiniJob)}`)}
        </div>
      `;
    }

    // Step 6: Ergebnis, Optimierung & ELSTER
    const hints = TaxEngine.generateOptimizationHints(formData, res);
    const elsterForms = TaxEngine.generateElsterSummary(formData, res);
    const vaultState = global.TaxVaultCrypto ? global.TaxVaultCrypto.state : { unlocked: false };

    return `
      <h3 tabindex="-1" id="wizard-step-heading">6. Ergebnis, Optimierungs-Check &amp; ELSTER-Übergabe</h3>

      <div class="result-hero ${res.isRefund ? 'refund' : 'payment'}">
        <span class="result-hero-label">${res.isRefund ? 'Voraussichtliche Erstattung' : 'Voraussichtliche Nachzahlung'} (${res.year})</span>
        <strong class="result-hero-value">${TaxEngine.formatEuro(Math.abs(res.refundOrPayment))}</strong>
        <span class="result-hero-sub">Festgesetzte Steuer gesamt: ${TaxEngine.formatEuro(res.totalAssessed)} · Bereits gezahlt: ${TaxEngine.formatEuro(res.totalPaid)}</span>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <span class="kpi-label">Zu versteuerndes Einkommen</span>
          <strong class="kpi-value">${TaxEngine.formatEuro(res.zvE)}</strong>
          <span class="kpi-sub">gdE: ${TaxEngine.formatEuro(res.gdE)}</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Grenz- / Durchschnittssteuersatz</span>
          <strong class="kpi-value accent">${TaxEngine.formatPercent(res.marginalRate)} / ${TaxEngine.formatPercent(res.averageRate)}</strong>
          <span class="kpi-sub">§ 32a EStG</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Direktabzüge (§ 35a EStG)</span>
          <strong class="kpi-value success">${TaxEngine.formatEuro(res.sec35aTotal)}</strong>
          <span class="kpi-sub">direkt von ESt abgezogen</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Soli &amp; Kirchensteuer</span>
          <strong class="kpi-value">${TaxEngine.formatEuro(res.assessedSoli + res.assessedChurchTax)}</strong>
          <span class="kpi-sub">Soli ${TaxEngine.formatEuro(res.assessedSoli)} · KiSt ${TaxEngine.formatEuro(res.assessedChurchTax)}</span>
        </div>
      </div>

      <div class="wizard-action-bar">
        <button type="button" class="btn-primary" id="btn-export-xml">${getIcon('download', 18)} ELSTER-XML exportieren</button>
        <button type="button" class="btn-secondary" id="btn-save-vault">${getIcon('lock', 18)} ${vaultState.unlocked ? 'Verschlüsselt im Tresor speichern' : 'Cloud-Tresor öffnen'}</button>
        <button type="button" class="btn-secondary" id="btn-export-json">${getIcon('save', 18)} Lokal sichern (JSON)</button>
        <button type="button" class="btn-secondary" id="btn-print-summary">${getIcon('printer', 18)} Drucken / PDF</button>
      </div>

      <div class="card" style="margin-top:1.25rem;">
        <h3>${getIcon('lightbulb', 20)} Das kannst du noch rausholen (${hints.length} Hinweise)</h3>
        ${hints.length ? `
          <ul class="hint-list">
            ${hints.map((h) => `
              <li class="hint-item ${h.priority}">
                <div>
                  <strong>${h.title}</strong>
                  <p>${h.description}</p>
                </div>
                ${h.potential > 0 ? `<span class="hint-pot">~ ${TaxEngine.formatEuro(h.potential)}</span>` : ''}
              </li>
            `).join('')}
          </ul>
        ` : '<p class="muted-note">Du hast alle wichtigen Standard-Hebel bereits ausgefüllt!</p>'}
      </div>

      <div class="card elster-panel" style="margin-top:1.25rem;">
        <div class="elster-header">
          <div>
            <h3>${getIcon('upload', 20)} Mein-ELSTER-Übertragungshelfer</h3>
            <p class="muted-note">Hinweis: Eine direkte Übertragung an die Finanzverwaltung erfordert eine zertifizierte ERiC-Client-Software. Mit dieser Checkliste und dem XML-Export überträgst du deine Daten in wenigen Minuten fehlerfrei in Mein ELSTER.</p>
          </div>
          <a href="https://www.elster.de/eportal/start" target="_blank" rel="noopener noreferrer" class="btn-primary">${getIcon('externalLink', 16)} Mein ELSTER öffnen</a>
        </div>

        <ol class="elster-checklist">
          <li><strong>Mein ELSTER öffnen</strong> und dort anmelden (<code>elster.de</code>).</li>
          <li><strong>Werte unten per Klick kopieren</strong>, in die genannte Anlage/Zeile eintragen und hier abhaken.</li>
          <li>In Mein ELSTER final prüfen und elektronisch an dein Finanzamt absenden.</li>
        </ol>

        <div class="elster-forms">
          ${elsterForms.map((f) => `
            <details class="elster-form-card" open>
              <summary>${f.title}</summary>
              <div class="elster-rows">
                ${f.fields.map((fld) => {
                  const ckKey = `${f.id}.${fld.key}`;
                  const checked = Boolean(elsterChecks[ckKey]);
                  return `
                    <div class="elster-row ${checked ? 'is-checked' : ''}">
                      <label class="elster-check">
                        <input type="checkbox" data-elster-check="${ckKey}" ${checked ? 'checked' : ''}>
                        <span><strong>${fld.label}</strong> <small>(${fld.line})</small></span>
                      </label>
                      <div class="elster-val-wrap">
                        <code>${fld.value}</code>
                        <button type="button" class="icon-btn" data-copy-val="${escapeAttr(fld.value)}" title="Wert kopieren" aria-label="Wert kopieren">${getIcon('copy', 15)}</button>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </details>
          `).join('')}
        </div>
      </div>
    `;
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function render() {
    const root = document.getElementById('wizard-root');
    if (!root) return;

    root.innerHTML = `
      <details class="howto-box" open>
        <summary>${getIcon('info', 18)} So funktioniert’s in 3 Schritten (Ablauf, Tresor &amp; ELSTER)</summary>
        <ol class="howto-steps">
          <li><strong>Schritte 1–5 ausfüllen:</strong> Gib deine Daten direkt hier ein. Dein Entwurf wird automatisch lokal im Browser gespeichert (auch ohne Konto).</li>
          <li><strong>Optional im Cloud-Tresor sichern:</strong> Melde dich oben rechts im Tresor an, um genau diesen Entwurf E2E-verschlüsselt für andere Geräte zu speichern oder wieder zu laden.</li>
          <li><strong>In Schritt 6 an ELSTER übertragen:</strong> Prüfe Erstattung &amp; Spar-Tipps, öffne <strong>Mein ELSTER</strong> und übernimm die Werte per 1-Klick-Kopieren Zeile für Zeile (oder als XML/PDF sichern). <em>Direktes automatisches Absenden ist gesetzlich nur für lizenzierte ERiC-Software zulässig.</em></li>
        </ol>
      </details>

      <div class="wizard-top-actions">
        <button type="button" class="btn-secondary" id="tw-load-sample">${getIcon('sparkles', 16)} Demo-Fall</button>
        <button type="button" class="btn-secondary" id="tw-reset-draft">${getIcon('trash', 16)} Leeren</button>
      </div>

      <div id="wizard-status-banner" class="status-banner ${statusMessage ? '' : 'hidden'}" role="status" aria-live="polite">${statusMessage}</div>

      <nav class="wizard-stepper" aria-label="Schritte der Steuererklärung">
        <ol>
          ${STEPS.map((s) => `
            <li>
              <button type="button" class="step-btn ${s.id === currentStep ? 'active' : ''} ${s.id < currentStep ? 'done' : ''}" data-step="${s.id}" ${s.id === currentStep ? 'aria-current="step"' : ''}>
                <span class="step-num">${s.id < currentStep ? getIcon('check', 14) : s.id}</span>
                <span class="step-label">${s.label}</span>
              </button>
            </li>
          `).join('')}
        </ol>
      </nav>

      <div class="card wizard-card">
        ${renderStepBody()}

        <div class="wizard-footer-nav">
          <button type="button" class="btn-secondary" id="tw-prev" ${currentStep === 1 ? 'disabled' : ''}>${getIcon('chevronLeft', 18)} Zurück</button>
          <span class="muted-note">Schritt ${currentStep} / ${STEPS.length}</span>
          ${currentStep < STEPS.length
            ? `<button type="button" class="btn-primary" id="tw-next">Weiter ${getIcon('chevronRight', 18)}</button>`
            : `<button type="button" class="btn-secondary" id="tw-goto-1">Start</button>`}
        </div>
      </div>
    `;

    // Form bindings
    root.querySelectorAll('[data-key]').forEach((el) => {
      const eventName = el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'input';
      el.addEventListener(eventName, () => {
        const key = el.dataset.key;
        if (el.dataset.type === 'bool') {
          formData[key] = el.checked;
        } else if (el.dataset.type === 'number') {
          formData[key] = el.value === '' ? 0 : Number(el.value);
        } else {
          formData[key] = el.value;
        }
        saveDraft();
        if (el.tagName === 'SELECT' || el.dataset.type === 'bool') {
          render();
        }
      });
    });

    // Stepper
    root.querySelectorAll('[data-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentStep = Number(btn.dataset.step);
        render();
        const heading = document.getElementById('wizard-step-heading');
        if (heading) heading.focus();
      });
    });

    const prevBtn = document.getElementById('tw-prev');
    if (prevBtn) prevBtn.addEventListener('click', () => {
      if (currentStep > 1) {
        currentStep -= 1;
        render();
        document.getElementById('wizard-step-heading')?.focus();
      }
    });

    const nextBtn = document.getElementById('tw-next');
    if (nextBtn) nextBtn.addEventListener('click', () => {
      if (currentStep < STEPS.length) {
        currentStep += 1;
        render();
        document.getElementById('wizard-step-heading')?.focus();
      }
    });

    const goto1 = document.getElementById('tw-goto-1');
    if (goto1) goto1.addEventListener('click', () => {
      currentStep = 1;
      render();
    });

    document.getElementById('tw-load-sample').addEventListener('click', () => {
      formData = TaxEngine.getSampleInput(Number(formData.year) || 2026);
      saveDraft();
      setStatus('Demo-Musterfall „Max Mustermann“ wurde geladen.');
      render();
    });

    document.getElementById('tw-reset-draft').addEventListener('click', () => {
      formData = TaxEngine.getDefaultInput(Number(formData.year) || 2026);
      saveDraft();
      setStatus('Formular wurde zurückgesetzt.');
      render();
    });

    // Step 6 actions
    const xmlBtn = document.getElementById('btn-export-xml');
    if (xmlBtn) {
      xmlBtn.addEventListener('click', () => {
        const res = TaxEngine.calculateFullReturn(formData);
        const xml = TaxEngine.generateElsterXml(formData, res);
        downloadFile(`steuertrainer-elster-${res.year}.xml`, xml, 'application/xml;charset=utf-8');
        setStatus(`ELSTER-XML für ${res.year} wurde heruntergeladen.`);
      });
    }

    const jsonBtn = document.getElementById('btn-export-json');
    if (jsonBtn) {
      jsonBtn.addEventListener('click', () => {
        downloadFile(`steuertrainer-entwurf-${formData.year}.json`, JSON.stringify(formData, null, 2), 'application/json;charset=utf-8');
        setStatus('Lokale JSON-Sicherung wurde heruntergeladen.');
      });
    }

    const printBtn = document.getElementById('btn-print-summary');
    if (printBtn) {
      printBtn.addEventListener('click', () => window.print());
    }

    const saveVaultBtn = document.getElementById('btn-save-vault');
    if (saveVaultBtn) {
      saveVaultBtn.addEventListener('click', async () => {
        if (!global.TaxVaultCrypto || !global.TaxVaultCrypto.state.unlocked) {
          if (typeof global.openVaultDialog === 'function') global.openVaultDialog();
          return;
        }
        try {
          await global.TaxVaultCrypto.saveVault({
            savedAt: new Date().toISOString(),
            version: '1.0.3',
            taxData: formData
          });
          setStatus('Steuerdaten wurden Ende-zu-Ende verschlüsselt in deinem Cloud-Tresor gespeichert.');
          if (typeof global.refreshVaultStatusUI === 'function') global.refreshVaultStatusUI();
        } catch (err) {
          setStatus(`Fehler beim Speichern: ${err.message}`);
        }
      });
    }

    root.querySelectorAll('[data-elster-check]').forEach((cb) => {
      cb.addEventListener('change', () => {
        elsterChecks[cb.dataset.elsterCheck] = cb.checked;
        saveChecks();
        cb.closest('.elster-row')?.classList.toggle('is-checked', cb.checked);
      });
    });

    root.querySelectorAll('[data-copy-val]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(btn.dataset.copyVal);
          setStatus(`Kopiert: ${btn.dataset.copyVal}`);
        } catch {
          setStatus('Kopieren in Zwischenablage nicht möglich.');
        }
      });
    });
  }

  global.TaxWizard = { render, getData, setData, setStatus };
})(typeof window !== 'undefined' ? window : globalThis);
