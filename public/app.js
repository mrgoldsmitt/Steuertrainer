/**
 * Steuertrainer – Hauptanwendung
 * Navigation, 7 Lerntoolbox-Themes, Swipe-Sidebar (Touch von links nach rechts),
 * PWA-Registrierung & Install-Prompt, Lernmodus, Quiz, native Dialoge & E2E Cloud-Tresor UI.
 */
(function () {
  'use strict';

  const THEMES = ['dark', 'light', 'gray', 'dark-gray', 'webuntis', 'mrgoldsmitt-light', 'mrgoldsmitt-dark'];
  const THEME_LABELS = {
    dark: 'Dunkel (FLB)',
    light: 'Hell (FLB)',
    gray: 'Graustufen',
    'dark-gray': 'Dunkelgrau',
    webuntis: 'WebUntis-Stil',
    'mrgoldsmitt-light': 'MrGoldsmitt Hell',
    'mrgoldsmitt-dark': 'MrGoldsmitt Dunkel'
  };
  const MODE_TITLES = {
    learn: 'Lernen',
    viz: 'Simulator',
    stations: 'Stationenlernen',
    quiz: 'Quiz',
    wizard: 'Steuererklärung',
    impressum: 'Impressum',
    datenschutz: 'Datenschutz',
    disclaimer: 'Disclaimer'
  };

  let currentMode = 'learn';
  let currentLevel = Number(localStorage.getItem('steuer_level') || '1');
  if (currentLevel < 1 || currentLevel > 4) currentLevel = 1;

  let deferredInstallPrompt = null;

  // --- Theme Engine ---
  function applyTheme(theme) {
    const valid = THEMES.includes(theme) ? theme : 'dark';
    document.documentElement.setAttribute('data-theme', valid);
    localStorage.setItem('steuer_theme', valid);
    const label = document.getElementById('sidebar-theme-label');
    if (label) label.textContent = `Theme: ${THEME_LABELS[valid] || valid}`;
    const iconWrap = document.getElementById('sidebar-theme-icon');
    if (iconWrap && window.THEME_ICON_SVGS) {
      iconWrap.innerHTML = window.THEME_ICON_SVGS[valid] || window.getIcon('moon', 16);
    }
  }

  function cycleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'dark';
    const next = THEMES[(THEMES.indexOf(current) + 1) % THEMES.length];
    applyTheme(next);
  }

  // --- Sidebar & Swipe Gesture ---
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebar-overlay');
  const toggleBtn = document.getElementById('sidebar-toggle-btn');

  function openSidebar() {
    sidebar.classList.add('open');
    sidebar.classList.remove('dragging');
    sidebar.style.transform = '';
    overlay.classList.add('open');
    toggleBtn?.setAttribute('aria-expanded', 'true');
  }

  function closeSidebar() {
    sidebar.classList.remove('open');
    sidebar.classList.remove('dragging');
    sidebar.style.transform = '';
    overlay.classList.remove('open');
    toggleBtn?.setAttribute('aria-expanded', 'false');
  }

  // Touch-Wischgeste: von links nach rechts öffnen, von rechts nach links schließen
  let swipeState = null;
  document.addEventListener('touchstart', (e) => {
    if (window.innerWidth >= 1024) return;
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    const isOpen = sidebar.classList.contains('open');
    if (!isOpen && t.clientX <= 36) {
      swipeState = { mode: 'open', startX: t.clientX, startY: t.clientY, dx: 0, active: false };
    } else if (isOpen) {
      swipeState = { mode: 'close', startX: t.clientX, startY: t.clientY, dx: 0, active: false };
    } else {
      swipeState = null;
    }
  }, { passive: true });

  document.addEventListener('touchmove', (e) => {
    if (!swipeState || e.touches.length !== 1) return;
    const t = e.touches[0];
    const dx = t.clientX - swipeState.startX;
    const dy = t.clientY - swipeState.startY;
    if (!swipeState.active) {
      if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 10) {
        swipeState = null;
        return;
      }
      if (Math.abs(dx) > 10) swipeState.active = true;
    }
    if (!swipeState.active) return;

    const width = sidebar.offsetWidth || 280;
    swipeState.dx = dx;
    sidebar.classList.add('dragging');
    if (swipeState.mode === 'open') {
      const clamped = Math.max(-width, Math.min(0, -width + dx));
      sidebar.style.transform = `translateX(${clamped}px)`;
    } else {
      const clamped = Math.max(-width, Math.min(0, dx));
      sidebar.style.transform = `translateX(${clamped}px)`;
    }
  }, { passive: true });

  document.addEventListener('touchend', () => {
    if (!swipeState) return;
    if (swipeState.active) {
      if (swipeState.mode === 'open' && swipeState.dx >= 48) {
        openSidebar();
      } else if (swipeState.mode === 'close' && swipeState.dx <= -48) {
        closeSidebar();
      } else if (swipeState.mode === 'open') {
        closeSidebar();
      } else {
        openSidebar();
      }
    }
    swipeState = null;
  });

  // --- Dialog Light-Dismiss Fallback (modern-web-guidance) ---
  function setupDialogFallback(dialog) {
    if (!dialog) return;
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      dialog.addEventListener('click', (event) => {
        if (event.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        const inside = (
          rect.top <= event.clientY &&
          event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX &&
          event.clientX <= rect.left + rect.width
        );
        if (!inside) dialog.close();
      });
    }
  }

  // --- Navigation ---
  function setMode(mode) {
    const valid = MODE_TITLES[mode] ? mode : 'learn';
    currentMode = valid;
    document.querySelectorAll('.section').forEach((sec) => {
      sec.classList.toggle('active', sec.id === `${valid}-section`);
    });
    document.querySelectorAll('.nav-btn[data-mode]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === valid);
    });
    const subtitle = document.getElementById('header-subtitle');
    if (subtitle) subtitle.textContent = MODE_TITLES[valid];
    closeSidebar();

    if (valid === 'viz') window.SteuerViz?.render();
    if (valid === 'stations') window.SteuerStations?.render();
    if (valid === 'wizard') window.TaxWizard?.render();
    if (valid === 'quiz' && !quizState.questions.length) startQuiz();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  // --- Learn Mode ---
  function renderLearn() {
    const lvlInfo = window.LearnData.LEVELS[currentLevel];
    const indicator = document.getElementById('level-indicator');
    if (indicator) indicator.textContent = lvlInfo.name;

    const glossaryBox = document.getElementById('glossary-box');
    if (glossaryBox) {
      glossaryBox.innerHTML = `
        <strong style="display:block; margin-bottom:0.5rem;">Wichtige Steuer-Begriffe (Glossar)</strong>
        <div class="glossary-grid">
          ${Object.entries(window.LearnData.GLOSSARY).map(([term, def]) => `
            <div class="glossary-item"><strong>${term}:</strong> ${def}</div>
          `).join('')}
        </div>
      `;
    }

    const container = document.getElementById('learn-pillars-container');
    if (!container) return;

    container.innerHTML = window.LearnData.PILLARS.map((pillar, idx) => {
      const content = pillar.levels[currentLevel];
      return `
        <details class="pillar-card" ${idx === 0 ? 'open' : ''}>
          <summary>
            ${window.getIcon(pillar.icon, 20)}
            <span>${pillar.number}. ${pillar.title}</span>
            <span class="pillar-badge">${pillar.badge}</span>
          </summary>
          <div class="pillar-body">
            <p>${content.summary}</p>
            <ul>
              ${content.points.map((pt) => `<li>${pt}</li>`).join('')}
            </ul>
            <div class="pillar-example"><strong>Praxisbeispiel:</strong> ${content.example}</div>
            <div class="pillar-mnemonic"><strong>Merksatz:</strong> ${pillar.mnemonic}</div>
            <button type="button" class="btn-secondary copy-prompt-btn" data-prompt="${pillar.prompt.replace(/"/g, '&quot;')}">
              ${window.getIcon('copy', 16)} KI-Lernprompt kopieren
            </button>
          </div>
        </details>
      `;
    }).join('');

    container.querySelectorAll('.copy-prompt-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(btn.dataset.prompt);
          btn.innerHTML = `${window.getIcon('check', 16)} Prompt kopiert!`;
          setTimeout(() => {
            btn.innerHTML = `${window.getIcon('copy', 16)} KI-Lernprompt kopieren`;
          }, 1800);
        } catch {
          // ignore
        }
      });
    });
  }

  // --- Quiz Mode ---
  let quizState = { questions: [], index: 0, score: 0, answered: false };

  function getBestScoreKey() {
    return `steuer_quiz_best_l${currentLevel}`;
  }

  function updateQuizBestUI() {
    const best = localStorage.getItem(getBestScoreKey());
    const el = document.getElementById('best-score-display');
    if (el) el.textContent = best !== null ? `${best} / 10` : '–';
  }

  function startQuiz() {
    const pool = (window.SteuerQuestions || []).filter((q) => q.level <= currentLevel);
    const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, 10);
    quizState = { questions: shuffled, index: 0, score: 0, answered: false };
    document.getElementById('quiz-end-screen')?.classList.add('hidden');
    document.getElementById('quiz-container')?.classList.remove('hidden');
    document.getElementById('score-display').textContent = '0';
    updateQuizBestUI();
    renderQuizQuestion();
  }

  function renderQuizQuestion() {
    const container = document.getElementById('quiz-container');
    if (!container) return;

    const total = quizState.questions.length;
    const progress = document.getElementById('quiz-progress-fill');
    if (progress) progress.style.width = `${total ? (quizState.index / total) * 100 : 0}%`;

    if (quizState.index >= total) {
      container.classList.add('hidden');
      const end = document.getElementById('quiz-end-screen');
      end.classList.remove('hidden');
      document.getElementById('final-score').textContent = `${quizState.score} / ${total}`;
      const prevBest = Number(localStorage.getItem(getBestScoreKey()) || '0');
      if (quizState.score > prevBest) {
        localStorage.setItem(getBestScoreKey(), String(quizState.score));
      }
      updateQuizBestUI();
      return;
    }

    const item = quizState.questions[quizState.index];
    container.innerHTML = `
      <div class="card">
        <p class="muted-note" style="margin:0 0 0.4rem;">Frage ${quizState.index + 1} von ${total}</p>
        <h3 style="margin:0 0 1rem;">${item.q}</h3>
        <div id="quiz-opts">
          ${item.opts.map((opt, i) => `
            <button type="button" class="quiz-opt-btn" data-opt="${i}">${opt}</button>
          `).join('')}
        </div>
        <div id="quiz-feedback" class="station-feedback hidden" role="status" aria-live="polite"></div>
        <div style="margin-top:0.85rem;">
          <button type="button" class="btn-primary hidden" id="quiz-next-btn">Nächste Frage</button>
        </div>
      </div>
    `;

    container.querySelectorAll('.quiz-opt-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (quizState.answered) return;
        quizState.answered = true;
        const chosen = Number(btn.dataset.opt);
        const fb = document.getElementById('quiz-feedback');
        fb.classList.remove('hidden');
        container.querySelectorAll('.quiz-opt-btn').forEach((b) => {
          b.disabled = true;
          if (Number(b.dataset.opt) === item.a) b.classList.add('correct');
        });
        if (chosen === item.a) {
          quizState.score += 1;
          document.getElementById('score-display').textContent = String(quizState.score);
          fb.className = 'station-feedback ok';
          fb.textContent = `Richtig! ${item.e}`;
        } else {
          btn.classList.add('wrong');
          fb.className = 'station-feedback err';
          fb.textContent = `Leider falsch. ${item.e}`;
        }
        document.getElementById('quiz-next-btn').classList.remove('hidden');
      });
    });

    document.getElementById('quiz-next-btn').addEventListener('click', () => {
      quizState.index += 1;
      quizState.answered = false;
      renderQuizQuestion();
    });
  }

  // --- Cloud Vault UI ---
  function refreshVaultStatusUI() {
    const st = window.TaxVaultCrypto?.state || {};
    const iconName = st.unlocked ? 'unlock' : (st.authenticated ? 'lock' : 'shieldCheck');
    const headerIcon = document.getElementById('header-vault-icon');
    const sideIcon = document.getElementById('sidebar-vault-icon');
    const sideLabel = document.getElementById('sidebar-vault-label');
    if (headerIcon) headerIcon.innerHTML = window.getIcon(iconName, 20);
    if (sideIcon) sideIcon.innerHTML = window.getIcon(iconName, 18);
    if (sideLabel) {
      sideLabel.textContent = st.unlocked
        ? `Tresor offen (${st.username})`
        : (st.authenticated ? `Tresor entsperren` : 'Cloud-Tresor (E2E)');
    }
  }

  function openVaultDialog() {
    const dialog = document.getElementById('vault-dialog');
    renderVaultDialogBody();
    dialog.showModal();
  }

  function renderVaultDialogBody(message = '') {
    const body = document.getElementById('vault-dialog-body');
    const st = window.TaxVaultCrypto.state;

    const msgHtml = message ? `<div class="status-banner" style="margin-bottom:0.9rem;">${message}</div>` : '';

    if (st.unlocked) {
      body.innerHTML = `
        ${msgHtml}
        <p>Angemeldet als <strong>${st.username}</strong>. Dein Schlüssel liegt ausschließlich im Arbeitsspeicher dieses Tabs (AES-256-GCM).</p>
        <p class="muted-note" style="margin-top:0.35rem;">Der Tresor ist kein eigenes Formular, sondern speichert und lädt deinen aktuellen Entwurf aus dem Modul <strong>Steuererklärung</strong> – Ende-zu-Ende verschlüsselt für alle deine Geräte.</p>
        ${st.updatedAt ? `<p class="muted-note">Letzte Cloud-Sicherung: ${new Date(st.updatedAt).toLocaleString('de-DE')}</p>` : ''}
        <div class="vault-action-grid">
          <button type="button" class="btn-primary" id="v-save-now">${window.getIcon('save', 16)} Speichern</button>
          <button type="button" class="btn-secondary" id="v-load-now">${window.getIcon('download', 16)} Laden</button>
          <button type="button" class="btn-secondary" id="v-goto-wizard">${window.getIcon('calculator', 16)} Steuererklärung</button>
          <button type="button" class="btn-secondary" id="v-logout">${window.getIcon('lock', 16)} Abmelden</button>
        </div>
        <hr style="border-color:var(--card-border); margin:1.25rem 0;">
        <details>
          <summary style="cursor:pointer; font-weight:600; color:var(--danger);">Konto &amp; alle Daten endgültig löschen (DSGVO)</summary>
          <form id="v-delete-form" style="margin-top:0.75rem; display:flex; flex-direction:column; gap:0.65rem;">
            <label for="v-del-pw">Passwort zur Bestätigung</label>
            <input type="password" id="v-del-pw" required autocomplete="current-password">
            <button type="submit" class="btn-danger">Unwiderruflich löschen</button>
          </form>
        </details>
      `;

      document.getElementById('v-save-now').addEventListener('click', async () => {
        try {
          await window.TaxVaultCrypto.saveVault({
            savedAt: new Date().toISOString(),
            version: '1.0.3',
            taxData: window.TaxWizard.getData()
          });
          refreshVaultStatusUI();
          renderVaultDialogBody('Erfolgreich verschlüsselt auf dem Cloudflare-Server gespeichert.');
        } catch (err) {
          renderVaultDialogBody(`Fehler: ${err.message}`);
        }
      });

      document.getElementById('v-load-now').addEventListener('click', async () => {
        try {
          const data = await window.TaxVaultCrypto.loadVault();
          if (data?.taxData) {
            window.TaxWizard.setData(data.taxData);
            renderVaultDialogBody('Verschlüsselte Steuerdaten wurden geladen und entschlüsselt.');
          } else {
            renderVaultDialogBody('Im Tresor liegen noch keine gespeicherten Daten.');
          }
        } catch (err) {
          renderVaultDialogBody(`Fehler beim Entschlüsseln: ${err.message}`);
        }
      });

      document.getElementById('v-goto-wizard').addEventListener('click', () => {
        document.getElementById('vault-dialog')?.close();
        setMode('wizard');
      });

      document.getElementById('v-logout').addEventListener('click', async () => {
        await window.TaxVaultCrypto.logout();
        refreshVaultStatusUI();
        renderVaultDialogBody('Abgemeldet und Schlüssel aus dem Arbeitsspeicher entfernt.');
      });

      document.getElementById('v-delete-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const pw = document.getElementById('v-del-pw').value;
        try {
          await window.TaxVaultCrypto.deleteAccount(pw);
          refreshVaultStatusUI();
          renderVaultDialogBody('Dein Konto und alle Cloud-Daten wurden gelöscht.');
        } catch (err) {
          renderVaultDialogBody(`Löschen fehlgeschlagen: ${err.message}`);
        }
      });
      return;
    }

    if (st.authenticated && !st.unlocked) {
      body.innerHTML = `
        ${msgHtml}
        <p>Deine Sitzung für <strong>${st.username}</strong> ist aktiv. Gib dein Master-Passwort ein, um deinen Tresor lokal im Browser zu entsperren.</p>
        <form id="v-unlock-form" style="display:flex; flex-direction:column; gap:0.75rem;">
          <label for="v-unlock-pw">Master-Passwort</label>
          <input type="password" id="v-unlock-pw" required autocomplete="current-password">
          <div class="vault-action-grid">
            <button type="submit" class="btn-primary">Entsperren</button>
            <button type="button" class="btn-secondary" id="v-logout-locked">Abmelden</button>
          </div>
        </form>
      `;
      document.getElementById('v-unlock-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const pw = document.getElementById('v-unlock-pw').value;
        try {
          const data = await window.TaxVaultCrypto.unlockCurrentSession(pw);
          if (data?.taxData) window.TaxWizard.setData(data.taxData);
          refreshVaultStatusUI();
          renderVaultDialogBody('Tresor entsperrt!');
        } catch {
          renderVaultDialogBody('Passwort ist nicht korrekt – Entschlüsselung fehlgeschlagen.');
        }
      });
      document.getElementById('v-logout-locked').addEventListener('click', async () => {
        await window.TaxVaultCrypto.logout();
        refreshVaultStatusUI();
        renderVaultDialogBody('Abgemeldet.');
      });
      return;
    }

    body.innerHTML = `
      ${msgHtml}
      <p class="muted-note">Zero-Knowledge-Sicherheit: Dein Passwort verlässt niemals dein Gerät. Der Cloudflare-Server speichert nur AES-256-GCM-Ciphertext.</p>
      <form id="v-auth-form" style="display:flex; flex-direction:column; gap:0.75rem;">
        <div class="field-group">
          <label for="v-username">Benutzername oder E-Mail</label>
          <input type="text" id="v-username" required minlength="3" maxlength="64" autocomplete="username" autocorrect="off" autocapitalize="none" spellcheck="false">
        </div>
        <div class="field-group">
          <label for="v-password">Master-Passwort (mind. 8 Zeichen)</label>
          <input type="password" id="v-password" required minlength="8" autocomplete="current-password">
        </div>
        <div class="vault-action-grid">
          <button type="submit" class="btn-primary" data-action="login">Anmelden</button>
          <button type="button" class="btn-secondary" id="v-register-btn">Konto erstellen</button>
        </div>
      </form>
    `;

    const doAuth = async (mode) => {
      const user = document.getElementById('v-username').value.trim();
      const pw = document.getElementById('v-password').value;
      if (user.length < 3 || pw.length < 8) {
        renderVaultDialogBody('Bitte gültigen Benutzernamen (min. 3) und Passwort (min. 8 Zeichen) eingeben.');
        return;
      }
      renderVaultDialogBody('Schlüssel wird lokal berechnet (PBKDF2 310.000 Iterationen) …');
      try {
        if (mode === 'register') {
          await window.TaxVaultCrypto.register(user, pw, {
            savedAt: new Date().toISOString(),
            version: '1.0.3',
            taxData: window.TaxWizard.getData()
          });
          refreshVaultStatusUI();
          renderVaultDialogBody('Konto erstellt und aktueller Steuerentwurf E2E-verschlüsselt gespeichert!');
        } else {
          await window.TaxVaultCrypto.login(user, pw);
          const data = await window.TaxVaultCrypto.loadVault();
          if (data?.taxData) window.TaxWizard.setData(data.taxData);
          refreshVaultStatusUI();
          renderVaultDialogBody('Erfolgreich angemeldet und Tresor entschlüsselt!');
        }
      } catch (err) {
        renderVaultDialogBody(`Fehler: ${err.message}`);
      }
    };

    document.getElementById('v-auth-form').addEventListener('submit', (e) => {
      e.preventDefault();
      doAuth('login');
    });
    document.getElementById('v-register-btn').addEventListener('click', () => doAuth('register'));
  }

  // Expose helpers for TaxWizard
  window.openVaultDialog = openVaultDialog;
  window.refreshVaultStatusUI = refreshVaultStatusUI;

  // --- Bootstrap ---
  function init() {
    applyTheme(localStorage.getItem('steuer_theme') || 'dark');

    const levelSlider = document.getElementById('level-slider');
    levelSlider.value = String(currentLevel);
    levelSlider.addEventListener('input', () => {
      currentLevel = Number(levelSlider.value);
      localStorage.setItem('steuer_level', String(currentLevel));
      renderLearn();
      if (currentMode === 'quiz') startQuiz();
    });

    document.getElementById('sidebar-theme-btn')?.addEventListener('click', cycleTheme);
    toggleBtn?.addEventListener('click', () => {
      if (sidebar.classList.contains('open')) closeSidebar();
      else openSidebar();
    });
    document.getElementById('sidebar-close-btn')?.addEventListener('click', closeSidebar);
    overlay?.addEventListener('click', closeSidebar);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && sidebar.classList.contains('open')) closeSidebar();
    });

    document.querySelectorAll('[data-mode]').forEach((el) => {
      el.addEventListener('click', () => setMode(el.dataset.mode));
    });

    document.getElementById('learn-expand-all')?.addEventListener('click', () => {
      document.querySelectorAll('.pillar-card').forEach((d) => { d.open = true; });
    });
    document.getElementById('learn-collapse-all')?.addEventListener('click', () => {
      document.querySelectorAll('.pillar-card').forEach((d) => { d.open = false; });
    });
    document.getElementById('learn-glossary-btn')?.addEventListener('click', (e) => {
      const box = document.getElementById('glossary-box');
      const open = box.classList.toggle('hidden') === false;
      e.currentTarget.setAttribute('aria-expanded', String(open));
      e.currentTarget.textContent = open ? 'Glossar aus' : 'Glossar';
    });

    document.getElementById('quiz-restart-btn')?.addEventListener('click', startQuiz);

    const changelogDialog = document.getElementById('changelog-dialog');
    const vaultDialog = document.getElementById('vault-dialog');
    setupDialogFallback(changelogDialog);
    setupDialogFallback(vaultDialog);

    document.getElementById('open-changelog-badge')?.addEventListener('click', () => changelogDialog.showModal());
    document.getElementById('open-changelog-link')?.addEventListener('click', () => changelogDialog.showModal());
    document.getElementById('header-vault-btn')?.addEventListener('click', openVaultDialog);
    document.getElementById('sidebar-vault-btn')?.addEventListener('click', () => {
      closeSidebar();
      openVaultDialog();
    });

    // PWA Install Prompt
    const installBtn = document.getElementById('pwa-install-btn');
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      installBtn?.classList.remove('hidden');
    });
    installBtn?.addEventListener('click', async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      installBtn.classList.add('hidden');
    });

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => null);
    }

    renderLearn();
    window.SteuerViz?.render();
    window.SteuerStations?.render();
    window.TaxWizard?.render();
    refreshVaultStatusUI();

    window.TaxVaultCrypto?.checkSession().then(() => refreshVaultStatusUI());

    // Hash routing shortcut (e.g. /#wizard)
    const hash = location.hash.replace('#', '');
    if (hash && MODE_TITLES[hash]) {
      setMode(hash);
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
