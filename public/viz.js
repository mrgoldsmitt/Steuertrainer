/**
 * Steuertrainer – Interaktiver Steuer- & Brutto-Netto-Simulator
 * Dynamische Inline-SVG-Kurve (§ 32a EStG Grenz-/Durchschnittssteuersatz) + gestapelter Euro-Balken
 */
(function (global) {
  'use strict';

  const SCENARIOS = {
    azubi: { label: 'Azubi / Ferienjob (14.400 €)', gross: 14400, workCosts: 1230, splitting: false, year: 2026 },
    starter: { label: 'Berufseinsteiger Single (42.000 €)', gross: 42000, workCosts: 2200, splitting: false, year: 2026 },
    family: { label: 'Familie Zusammenveranlagung (78.000 €)', gross: 78000, workCosts: 3400, splitting: true, year: 2026 },
    high: { label: 'Gutverdiener + Optimierung (95.000 €)', gross: 95000, workCosts: 5200, splitting: false, year: 2026 }
  };

  let state = { ...SCENARIOS.starter };

  function buildCurveSvg(zvE, year, splitting) {
    const W = 640;
    const H = 260;
    const padL = 48;
    const padR = 20;
    const padT = 20;
    const padB = 38;
    const maxZvE = 120000;
    const innerW = W - padL - padR;
    const innerH = H - padT - padB;

    const xOf = (val) => padL + (Math.min(maxZvE, Math.max(0, val)) / maxZvE) * innerW;
    const yOf = (rate) => padT + (1 - Math.min(0.5, Math.max(0, rate)) / 0.5) * innerH;

    let margPts = [];
    let avgPts = [];
    for (let v = 0; v <= maxZvE; v += 2000) {
      const res = TaxEngine.calculateIncomeTax(v, year, splitting);
      margPts.push(`${xOf(v).toFixed(1)},${yOf(res.marginalRate).toFixed(1)}`);
      avgPts.push(`${xOf(v).toFixed(1)},${yOf(res.averageRate).toFixed(1)}`);
    }

    const cur = TaxEngine.calculateIncomeTax(zvE, year, splitting);
    const cx = xOf(zvE);
    const cyM = yOf(cur.marginalRate);
    const cyA = yOf(cur.averageRate);

    const yTicks = [0, 0.1, 0.2, 0.3, 0.4, 0.5];
    const xTicks = [0, 20000, 40000, 60000, 80000, 100000, 120000];

    return `
      <svg viewBox="0 0 ${W} ${H}" class="tax-curve-svg" role="img" aria-label="Einkommensteuerkurve § 32a EStG">
        ${yTicks.map((t) => `
          <line x1="${padL}" y1="${yOf(t)}" x2="${W - padR}" y2="${yOf(t)}" stroke="currentColor" stroke-opacity="0.14" stroke-dasharray="3 4"/>
          <text x="${padL - 8}" y="${yOf(t) + 4}" text-anchor="end" fill="currentColor" fill-opacity="0.72" font-size="11">${Math.round(t * 100)} %</text>
        `).join('')}
        ${xTicks.map((t) => `
          <line x1="${xOf(t)}" y1="${padT}" x2="${xOf(t)}" y2="${H - padB}" stroke="currentColor" stroke-opacity="0.1"/>
          <text x="${xOf(t)}" y="${H - padB + 18}" text-anchor="middle" fill="currentColor" fill-opacity="0.72" font-size="11">${t / 1000}k €</text>
        `).join('')}
        <polyline fill="none" stroke="var(--quiz-accent)" stroke-width="2.6" points="${margPts.join(' ')}"/>
        <polyline fill="none" stroke="var(--primary)" stroke-width="2.6" points="${avgPts.join(' ')}"/>
        <line x1="${cx}" y1="${padT}" x2="${cx}" y2="${H - padB}" stroke="var(--secondary)" stroke-width="1.6" stroke-dasharray="4 3"/>
        <circle cx="${cx}" cy="${cyM}" r="5.5" fill="var(--quiz-accent)" stroke="#fff" stroke-width="1.5"/>
        <circle cx="${cx}" cy="${cyA}" r="5.5" fill="var(--primary)" stroke="#fff" stroke-width="1.5"/>
      </svg>
    `;
  }

  function render() {
    const container = document.getElementById('viz-root');
    if (!container) return;

    const gross = state.gross;
    const socialApprox = Math.round(gross * 0.205);
    const workUsed = Math.max(1230, state.workCosts);
    const deductibleSocial = Math.round(socialApprox * 0.85);
    const zvE = Math.max(0, gross - workUsed - deductibleSocial - (state.splitting ? 72 : 36));
    const taxRes = TaxEngine.calculateIncomeTax(zvE, state.year, state.splitting);
    const soli = TaxEngine.calculateSolidaritySurcharge(taxRes.est, state.year, state.splitting);
    const net = Math.max(0, gross - socialApprox - taxRes.est - soli);

    const pctNet = gross > 0 ? (net / gross) * 100 : 0;
    const pctTax = gross > 0 ? (taxRes.est / gross) * 100 : 0;
    const pctSoli = gross > 0 ? (soli / gross) * 100 : 0;
    const pctSoc = gross > 0 ? (socialApprox / gross) * 100 : 0;

    container.innerHTML = `
      <div class="card">
        <div class="viz-toolbar">
          <div class="field-inline">
            <label for="viz-scenario">Szenario</label>
            <select id="viz-scenario" class="viz-select">
              ${Object.entries(SCENARIOS).map(([k, s]) => `<option value="${k}">${s.label}</option>`).join('')}
            </select>
          </div>
          <div class="field-inline">
            <label for="viz-year">Jahr</label>
            <select id="viz-year" class="viz-select">
              <option value="2025" ${state.year === 2025 ? 'selected' : ''}>2025</option>
              <option value="2026" ${state.year === 2026 ? 'selected' : ''}>2026</option>
            </select>
          </div>
          <label class="toggle-chip">
            <input type="checkbox" id="viz-splitting" ${state.splitting ? 'checked' : ''}>
            <span>Splitting (verheiratet)</span>
          </label>
        </div>

        <div class="viz-sliders">
          <div class="slider-block">
            <div class="slider-label-row">
              <label for="viz-gross">Bruttojahreslohn</label>
              <strong>${TaxEngine.formatEuro(gross)}</strong>
            </div>
            <input type="range" id="viz-gross" min="0" max="150000" step="1000" value="${gross}">
          </div>
          <div class="slider-block">
            <div class="slider-label-row">
              <label for="viz-work">Werbungskosten</label>
              <strong>${TaxEngine.formatEuro(workUsed)} ${state.workCosts <= 1230 ? '<small>(Pauschale)</small>' : ''}</strong>
            </div>
            <input type="range" id="viz-work" min="0" max="12000" step="100" value="${state.workCosts}">
          </div>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <span class="kpi-label">Geschätztes Jahresnetto</span>
          <strong class="kpi-value success">${TaxEngine.formatEuro(net)}</strong>
          <span class="kpi-sub">${TaxEngine.formatEuro(net / 12)} / Monat</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Zu versteuerndes Einkommen</span>
          <strong class="kpi-value">${TaxEngine.formatEuro(zvE)}</strong>
          <span class="kpi-sub">Jahr ${state.year}</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Einkommensteuer + Soli</span>
          <strong class="kpi-value warning">${TaxEngine.formatEuro(taxRes.est + soli)}</strong>
          <span class="kpi-sub">Soli: ${TaxEngine.formatEuro(soli)}</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Grenz- / Durchschnittssteuersatz</span>
          <strong class="kpi-value accent">${TaxEngine.formatPercent(taxRes.marginalRate)} / ${TaxEngine.formatPercent(taxRes.averageRate)}</strong>
          <span class="kpi-sub">§ 32a EStG ${state.splitting ? '(Splitting)' : '(Grundtarif)'}</span>
        </div>
      </div>

      <div class="card">
        <h3>Verteilung deines Bruttolohns</h3>
        <div class="stacked-bar" role="img" aria-label="Aufteilung des Bruttolohns">
          <div class="bar-seg seg-net" style="width:${pctNet.toFixed(1)}%" title="Netto"></div>
          <div class="bar-seg seg-soc" style="width:${pctSoc.toFixed(1)}%" title="Sozialabgaben"></div>
          <div class="bar-seg seg-tax" style="width:${pctTax.toFixed(1)}%" title="Einkommensteuer"></div>
          <div class="bar-seg seg-soli" style="width:${pctSoli.toFixed(1)}%" title="Soli"></div>
        </div>
        <div class="bar-legend">
          <span><i class="dot seg-net"></i>Netto (${pctNet.toFixed(1).replace('.', ',')} %)</span>
          <span><i class="dot seg-soc"></i>Sozialabgaben ca. (${pctSoc.toFixed(1).replace('.', ',')} %)</span>
          <span><i class="dot seg-tax"></i>ESt (${pctTax.toFixed(1).replace('.', ',')} %)</span>
          <span><i class="dot seg-soli"></i>Soli (${pctSoli.toFixed(1).replace('.', ',')} %)</span>
        </div>
      </div>

      <div class="card">
        <h3>Steuerkurve nach § 32a EStG (${state.year})</h3>
        <p class="muted-note">Die grüne Linie markiert dein aktuelles zu versteuerndes Einkommen (${TaxEngine.formatEuro(zvE)}).</p>
        ${buildCurveSvg(zvE, state.year, state.splitting)}
        <div class="bar-legend">
          <span><i class="dot" style="background:var(--quiz-accent)"></i>Grenzsteuersatz (${TaxEngine.formatPercent(taxRes.marginalRate)})</span>
          <span><i class="dot" style="background:var(--primary)"></i>Durchschnittssteuersatz (${TaxEngine.formatPercent(taxRes.averageRate)})</span>
        </div>
      </div>
    `;

    document.getElementById('viz-scenario').addEventListener('change', (e) => {
      const s = SCENARIOS[e.target.value];
      if (s) {
        state = { ...s };
        render();
      }
    });
    document.getElementById('viz-year').addEventListener('change', (e) => {
      state.year = Number(e.target.value);
      render();
    });
    document.getElementById('viz-splitting').addEventListener('change', (e) => {
      state.splitting = e.target.checked;
      render();
    });
    document.getElementById('viz-gross').addEventListener('input', (e) => {
      state.gross = Number(e.target.value);
      render();
    });
    document.getElementById('viz-work').addEventListener('input', (e) => {
      state.workCosts = Number(e.target.value);
      render();
    });
  }

  global.SteuerViz = { render };
})(typeof window !== 'undefined' ? window : globalThis);
