/**
 * Steuertrainer – 6 interaktive Übungsstationen
 * Unterstützt Tap-/Klick-Zuordnung & Drag & Drop, Inline-Feedback (kein alert()) und localStorage.
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'steuer_stations_v1';

  const STATIONS = [
    {
      id: 'st1',
      title: 'Station 1: Direkte vs. indirekte Steuern',
      type: 'assign',
      intro: 'Ordne jede Steuerart der richtigen Kategorie zu (tippen oder ziehen).',
      buckets: [
        { id: 'direct', label: 'Direkte Steuer' },
        { id: 'indirect', label: 'Indirekte Steuer' }
      ],
      items: [
        { id: 'est', label: 'Einkommensteuer', answer: 'direct' },
        { id: 'ust', label: 'Umsatzsteuer (MwSt.)', answer: 'indirect' },
        { id: 'lst', label: 'Lohnsteuer', answer: 'direct' },
        { id: 'kaffe', label: 'Kaffeesteuer', answer: 'indirect' },
        { id: 'erb', label: 'Erbschaftsteuer', answer: 'direct' },
        { id: 'energie', label: 'Energiesteuer (Benzin)', answer: 'indirect' }
      ]
    },
    {
      id: 'st2',
      title: 'Station 2: Steuerklassen-Profi',
      type: 'mc',
      intro: 'Welche Lohnsteuerklasse passt jeweils am besten?',
      questions: [
        {
          q: 'Lisa (22) ist ledig, hat keine Kinder und macht eine bezahlte Ausbildung.',
          options: ['Klasse I', 'Klasse II', 'Klasse III', 'Klasse VI'],
          answer: 0,
          explain: 'Ledige ohne Kinder im Hauptjob erhalten immer Steuerklasse I.'
        },
        {
          q: 'Markus (34) ist verheiratet und verdient deutlich mehr als seine Frau.',
          options: ['Klasse I', 'Klasse II', 'Klasse III (Partnerin V)', 'Klasse VI'],
          answer: 2,
          explain: 'Bei deutlichem Einkommensunterschied bietet III/V monatlich das höchste Netto.'
        },
        {
          q: 'Jonas arbeitet neben seinem Hauptjob auf Lohnsteuerkarte in einem zweiten Job (über Minijob-Grenze).',
          options: ['Klasse I', 'Klasse IV', 'Klasse V', 'Klasse VI'],
          answer: 3,
          explain: 'Für jeden weiteren steuerpflichtigen Nebenjob gilt Steuerklasse VI.'
        }
      ]
    },
    {
      id: 'st3',
      title: 'Station 3: Beleg-Check „Absetzbar oder privat?“',
      type: 'assign',
      intro: 'Wo gehört dieser Beleg in der Steuererklärung hin?',
      buckets: [
        { id: 'wk', label: 'Werbungskosten (Anlage N)' },
        { id: 'sa', label: 'Sonderausgaben' },
        { id: '35a', label: '§ 35a Direktabzug' },
        { id: 'priv', label: 'Privat (nicht absetzbar)' }
      ],
      items: [
        { id: 'i1', label: 'Fachbuch für den Beruf (49 €)', answer: 'wk' },
        { id: 'i2', label: 'Spende an Tierschutzverein (100 €)', answer: 'sa' },
        { id: 'i3', label: 'Schornsteinfeger-Rechnung überwiesen', answer: '35a' },
        { id: 'i4', label: 'Urlaubsflug nach Mallorca', answer: 'priv' },
        { id: 'i5', label: 'Bewerbungsmappe & Foto', answer: 'wk' },
        { id: 'i6', label: 'Kino-Ticket am Wochenende', answer: 'priv' },
        { id: 'i7', label: 'Treppenhausreinigung (Nebenkosten)', answer: '35a' },
        { id: 'i8', label: 'Basis-Krankenversicherung', answer: 'sa' }
      ]
    },
    {
      id: 'st4',
      title: 'Station 4: Rechenwerkstatt',
      type: 'calc',
      intro: 'Berechne die steuerlichen Pauschbeträge exakt (Euro, ganze Zahl).',
      problems: [
        {
          id: 'p1',
          q: 'Anna arbeitet 80 Tage im Jahr im Homeoffice (ohne häusliches Arbeitszimmer). Wie hoch ist ihre Homeoffice-Tagespauschale?',
          answer: 480,
          explain: '80 Tage × 6 € = 480 € (Deckelung erst ab 210 Tagen / 1.260 €).'
        },
        {
          id: 'p2',
          q: 'Ben fährt an 100 Arbeitstagen jeweils 15 km (einfache Strecke) ins Büro. Wie hoch ist seine Entfernungspauschale (Regel 0,30 €/km bis 20 km)?',
          answer: 450,
          explain: '15 km × 0,30 € × 100 Tage = 450 €.'
        },
        {
          id: 'p3',
          q: 'Clara (ledig) erhält 1.350 € Zinsen und Dividenden. Wie viele Euro muss sie nach Abzug des Sparer-Pauschbetrags versteuern?',
          answer: 350,
          explain: '1.350 € − 1.000 € Sparer-Pauschbetrag = 350 € steuerpflichtige Kapitalerträge.'
        }
      ]
    },
    {
      id: 'st5',
      title: 'Station 5: Vom Brutto zum zvE',
      type: 'mc',
      intro: 'Prüfe die richtige Reihenfolge und Pflichtabgaben bei der Einkommensteuer.',
      questions: [
        {
          q: 'Was wird zuerst vom Bruttoarbeitslohn abgezogen?',
          options: ['Kirchensteuer', 'Werbungskosten (mind. 1.230 €)', 'Solidaritätszuschlag', '§ 35a-Handwerkerkosten'],
          answer: 1,
          explain: 'Vom Bruttoarbeitslohn werden zuerst die Werbungskosten abgezogen, um die Einkünfte zu ermitteln.'
        },
        {
          q: 'Wann bist du nach § 46 EStG zur Abgabe einer Steuererklärung VERPFLICHTET?',
          options: [
            'Immer, sobald man 18 Jahre alt ist.',
            'Wenn man als Single in Steuerklasse I nur ein Gehalt hat.',
            'Wenn man über 410 € Elterngeld/ALG I oder Steuerklasse III/V hatte.',
            'Nur wenn man ein Haus besitzt.'
          ],
          answer: 2,
          explain: 'Lohnersatzleistungen > 410 € (Progressionsvorbehalt) oder III/V lösen eine Pflichtveranlagung aus.'
        }
      ]
    },
    {
      id: 'st6',
      title: 'Station 6: Steuer-Optimierungs-Challenge',
      type: 'mc',
      intro: 'Musterfall Mia (25, Berufseinsteigerin, ledig): Hilf ihr, das Maximum herauszuholen!',
      questions: [
        {
          q: 'Mia hat bisher 1.190 € Werbungskosten gesammelt. Jetzt kauft sie noch ein Fachbuch für 90 €. Lohnt sich das?',
          options: [
            'Nein, erst ab 2.000 €.',
            'Ja, sie springt damit auf 1.280 € – 50 € über die Pauschale von 1.230 €.',
            'Nur wenn sie verheiratet ist.'
          ],
          answer: 1,
          explain: 'Jeder Euro über 1.230 € senkt das zu versteuernde Einkommen direkt.'
        },
        {
          q: 'Mia mietet eine Wohnung. In ihrer Nebenkostenabrechnung stehen 400 € Lohnkosten für Hausmeister & Gartenpflege. Wie viel zieht das Finanzamt direkt von der Steuer ab?',
          options: ['0 € (nur für Eigentümer)', '80 € (20 % nach § 35a EStG)', '400 €'],
          answer: 1,
          explain: 'Auch Mieter können haushaltsnahe Dienstleistungen aus der Nebenkostenabrechnung mit 20 % direkt abziehen.'
        },
        {
          q: 'Ein Maler möchte 300 € Arbeitslohn bar ohne Rechnung. Was sollte Mia tun?',
          options: [
            'Bar zahlen, spart Zeit.',
            'Rechnung + Überweisung verlangen, um 60 € über § 35a zu sparen und legal abzusichern.'
          ],
          answer: 1,
          explain: 'Ohne Rechnung und unbare Zahlung (Überweisung) lehnt das Finanzamt den § 35a-Abzug komplett ab.'
        }
      ]
    }
  ];

  let progress = loadProgress();
  let activeStationId = STATIONS[0].id;
  let selectedItemId = null;
  let assignments = {};

  function loadProgress() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    } catch {
      return {};
    }
  }

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // ignore storage errors
    }
  }

  function renderStationNav() {
    const completed = STATIONS.filter((s) => progress[s.id]).length;
    return `
      <div class="stations-header">
        <div>
          <h2 class="section-heading" style="margin-bottom:0.25rem;">${getIcon('map', 24)}<span>Stationenlernen</span></h2>
          <p class="muted-note">Abgeschlossen: <strong>${completed} / ${STATIONS.length}</strong> Stationen</p>
        </div>
        <button type="button" class="btn-secondary" id="st-reset-all">${getIcon('refresh', 16)} Fortschritt zurücksetzen</button>
      </div>
      <div class="station-tabs" role="tablist">
        ${STATIONS.map((s, idx) => `
          <button type="button" role="tab" class="station-tab ${s.id === activeStationId ? 'active' : ''} ${progress[s.id] ? 'done' : ''}" data-station="${s.id}" aria-selected="${s.id === activeStationId}">
            ${progress[s.id] ? getIcon('checkCircle', 16) : `<span class="tab-num">${idx + 1}</span>`}
            <span>Station ${idx + 1}</span>
          </button>
        `).join('')}
      </div>
    `;
  }

  function renderAssignStation(station) {
    if (!assignments[station.id]) assignments[station.id] = {};
    const map = assignments[station.id];
    const unassigned = station.items.filter((it) => !map[it.id]);

    return `
      <div class="assign-pool">
        <p class="muted-note"><strong>So geht’s:</strong> Tippe einen Begriff an und wähle danach eine Kategorie – oder ziehe ihn per Drag &amp; Drop.</p>
        <div class="chip-pool">
          ${unassigned.length ? unassigned.map((it) => `
            <button type="button" draggable="true" class="assign-chip ${selectedItemId === it.id ? 'selected' : ''}" data-item="${it.id}">${it.label}</button>
          `).join('') : '<span class="muted-note">Alle Begriffe zugeordnet – jetzt prüfen!</span>'}
        </div>
      </div>
      <div class="bucket-grid">
        ${station.buckets.map((b) => {
          const placed = station.items.filter((it) => map[it.id] === b.id);
          return `
            <div class="drop-bucket" data-bucket="${b.id}">
              <h4>${b.label}</h4>
              <div class="bucket-items">
                ${placed.map((it) => `
                  <button type="button" class="assign-chip placed" data-unassign="${it.id}" title="Klicken zum Zurücklegen">${it.label} ×</button>
                `).join('')}
              </div>
            </div>
          `;
        }).join('')}
      </div>
      <div class="station-actions">
        <button type="button" class="btn-primary" id="st-check-assign">${getIcon('check', 18)} Auswertung prüfen</button>
        <button type="button" class="btn-secondary" id="st-clear-assign">${getIcon('refresh', 16)} Neu starten</button>
      </div>
      <div id="st-feedback" class="station-feedback" role="status" aria-live="polite"></div>
    `;
  }

  function renderMcStation(station) {
    return `
      <div class="mc-list">
        ${station.questions.map((item, qIdx) => `
          <div class="mc-item" data-q="${qIdx}">
            <p class="mc-question"><strong>${qIdx + 1}.</strong> ${item.q}</p>
            <div class="mc-options">
              ${item.options.map((opt, oIdx) => `
                <label class="mc-opt">
                  <input type="radio" name="st-${station.id}-q${qIdx}" value="${oIdx}">
                  <span>${opt}</span>
                </label>
              `).join('')}
            </div>
            <div class="mc-explain hidden" id="mc-exp-${qIdx}"></div>
          </div>
        `).join('')}
      </div>
      <div class="station-actions">
        <button type="button" class="btn-primary" id="st-check-mc">${getIcon('check', 18)} Antworten prüfen</button>
      </div>
      <div id="st-feedback" class="station-feedback" role="status" aria-live="polite"></div>
    `;
  }

  function renderCalcStation(station) {
    return `
      <div class="calc-list">
        ${station.problems.map((p, idx) => `
          <div class="field-group">
            <label for="calc-${p.id}"><strong>${idx + 1}.</strong> ${p.q}</label>
            <div class="input-with-unit">
              <input type="number" id="calc-${p.id}" inputmode="numeric" placeholder="Ergebnis in Euro">
              <span>€</span>
            </div>
            <div class="mc-explain hidden" id="calc-exp-${p.id}"></div>
          </div>
        `).join('')}
      </div>
      <div class="station-actions">
        <button type="button" class="btn-primary" id="st-check-calc">${getIcon('check', 18)} Ergebnisse prüfen</button>
      </div>
      <div id="st-feedback" class="station-feedback" role="status" aria-live="polite"></div>
    `;
  }

  function render() {
    const root = document.getElementById('stations-container');
    if (!root) return;

    const station = STATIONS.find((s) => s.id === activeStationId) || STATIONS[0];
    let body = '';
    if (station.type === 'assign') body = renderAssignStation(station);
    if (station.type === 'mc') body = renderMcStation(station);
    if (station.type === 'calc') body = renderCalcStation(station);

    root.innerHTML = `
      ${renderStationNav()}
      <div class="card">
        <h3>${station.title}</h3>
        <p class="muted-note" style="margin-bottom:1rem;">${station.intro}</p>
        ${body}
      </div>
    `;

    root.querySelectorAll('.station-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeStationId = btn.dataset.station;
        selectedItemId = null;
        render();
      });
    });

    const resetBtn = document.getElementById('st-reset-all');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        progress = {};
        assignments = {};
        selectedItemId = null;
        saveProgress();
        render();
      });
    }

    if (station.type === 'assign') {
      root.querySelectorAll('[data-item]').forEach((chip) => {
        chip.addEventListener('click', () => {
          selectedItemId = selectedItemId === chip.dataset.item ? null : chip.dataset.item;
          render();
        });
        chip.addEventListener('dragstart', (e) => {
          e.dataTransfer.setData('text/plain', chip.dataset.item);
        });
      });

      root.querySelectorAll('[data-unassign]').forEach((chip) => {
        chip.addEventListener('click', () => {
          delete assignments[station.id][chip.dataset.unassign];
          render();
        });
      });

      root.querySelectorAll('.drop-bucket').forEach((bucket) => {
        bucket.addEventListener('click', () => {
          if (!selectedItemId) return;
          assignments[station.id][selectedItemId] = bucket.dataset.bucket;
          selectedItemId = null;
          render();
        });
        bucket.addEventListener('dragover', (e) => {
          e.preventDefault();
          bucket.classList.add('drag-over');
        });
        bucket.addEventListener('dragleave', () => bucket.classList.remove('drag-over'));
        bucket.addEventListener('drop', (e) => {
          e.preventDefault();
          bucket.classList.remove('drag-over');
          const id = e.dataTransfer.getData('text/plain');
          if (id) {
            assignments[station.id][id] = bucket.dataset.bucket;
            render();
          }
        });
      });

      document.getElementById('st-clear-assign').addEventListener('click', () => {
        assignments[station.id] = {};
        selectedItemId = null;
        render();
      });

      document.getElementById('st-check-assign').addEventListener('click', () => {
        const map = assignments[station.id] || {};
        let correct = 0;
        const missing = station.items.filter((it) => !map[it.id]).length;
        station.items.forEach((it) => {
          if (map[it.id] === it.answer) correct += 1;
        });
        const fb = document.getElementById('st-feedback');
        if (missing > 0) {
          fb.className = 'station-feedback warn';
          fb.textContent = `Bitte ordne zuerst noch ${missing} Begriff(e) zu.`;
          return;
        }
        if (correct === station.items.length) {
          progress[station.id] = true;
          saveProgress();
          fb.className = 'station-feedback ok';
          fb.textContent = `Perfekt! Alle ${correct} von ${station.items.length} Zuordnungen sind richtig.`;
        } else {
          fb.className = 'station-feedback err';
          fb.textContent = `${correct} von ${station.items.length} richtig. Lege falsche Chips per Klick zurück und versuche es erneut.`;
        }
      });
    }

    if (station.type === 'mc') {
      document.getElementById('st-check-mc').addEventListener('click', () => {
        let correct = 0;
        let answered = 0;
        station.questions.forEach((item, qIdx) => {
          const checked = root.querySelector(`input[name="st-${station.id}-q${qIdx}"]:checked`);
          const exp = document.getElementById(`mc-exp-${qIdx}`);
          exp.classList.remove('hidden');
          if (!checked) {
            exp.className = 'mc-explain warn';
            exp.textContent = 'Bitte eine Antwort auswählen.';
            return;
          }
          answered += 1;
          if (Number(checked.value) === item.answer) {
            correct += 1;
            exp.className = 'mc-explain ok';
            exp.textContent = `Richtig! ${item.explain}`;
          } else {
            exp.className = 'mc-explain err';
            exp.textContent = `Leider falsch. ${item.explain}`;
          }
        });
        const fb = document.getElementById('st-feedback');
        if (answered < station.questions.length) {
          fb.className = 'station-feedback warn';
          fb.textContent = 'Bitte alle Fragen beantworten.';
        } else if (correct === station.questions.length) {
          progress[station.id] = true;
          saveProgress();
          fb.className = 'station-feedback ok';
          fb.textContent = `Sehr gut! Station abgeschlossen (${correct}/${station.questions.length}).`;
        } else {
          fb.className = 'station-feedback err';
          fb.textContent = `${correct} von ${station.questions.length} richtig. Lies die Hinweise oben und prüfe erneut.`;
        }
      });
    }

    if (station.type === 'calc') {
      document.getElementById('st-check-calc').addEventListener('click', () => {
        let correct = 0;
        station.problems.forEach((p) => {
          const val = Number(document.getElementById(`calc-${p.id}`).value);
          const exp = document.getElementById(`calc-exp-${p.id}`);
          exp.classList.remove('hidden');
          if (Math.abs(val - p.answer) <= 1) {
            correct += 1;
            exp.className = 'mc-explain ok';
            exp.textContent = `Richtig (${p.answer} €)! ${p.explain}`;
          } else {
            exp.className = 'mc-explain err';
            exp.textContent = `Erwartet: ${p.answer} €. ${p.explain}`;
          }
        });
        const fb = document.getElementById('st-feedback');
        if (correct === station.problems.length) {
          progress[station.id] = true;
          saveProgress();
          fb.className = 'station-feedback ok';
          fb.textContent = `Alle ${correct} Rechenaufgaben richtig gelöst!`;
        } else {
          fb.className = 'station-feedback warn';
          fb.textContent = `${correct} von ${station.problems.length} richtig. Schau dir die Rechenwege an.`;
        }
      });
    }
  }

  global.SteuerStations = { render };
})(typeof window !== 'undefined' ? window : globalThis);
