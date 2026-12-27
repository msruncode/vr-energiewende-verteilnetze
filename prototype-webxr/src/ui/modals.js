import { t, STRINGS } from '../i18n.js';

/**
 * Accessible native <dialog> modals for GDPR sensor consent, Pause/Sensors-Off,
 * 7-step interactive tutorial and Lecturer active-sessions overview.
 */
export class ModalManager {
  constructor(callbacks) {
    this.callbacks = callbacks;
    this.consentDlg = document.getElementById('consent-dialog');
    this.pauseDlg = document.getElementById('pause-dialog');
    this.tutorialDlg = document.getElementById('tutorial-dialog');
    this.sessionsDlg = document.getElementById('sessions-dialog');
    this.tutorialIdx = 0;

    // Reset returnValue cleanly on close (per modern web dialog guidance)
    for (const dlg of [this.consentDlg, this.pauseDlg, this.tutorialDlg, this.sessionsDlg]) {
      dlg.addEventListener('close', () => {
        const rv = dlg.returnValue;
        dlg.returnValue = '';
        if (dlg === this.pauseDlg && rv === 'resume') {
          this.callbacks.onResume?.();
        }
      });
    }

    // Fallback light-dismiss for closedby="any" on browsers without native closedBy support
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e, dlg) => {
        const r = dlg.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      for (const dlg of [this.tutorialDlg, this.sessionsDlg]) {
        let downOut = false;
        dlg.addEventListener('pointerdown', (e) => { downOut = outside(e, dlg); });
        dlg.addEventListener('pointerup', (e) => { if (downOut && outside(e, dlg)) dlg.close(); });
      }
    }
  }

  openConsent(lang = 'de') {
    const el = document.getElementById('consent-content');
    el.innerHTML = `
      <h1 id="consent-title">${t(lang, 'consentTitle')}</h1>
      <p>${t(lang, 'consentIntro')}</p>
      <label class="checkbox-row"><input type="checkbox" id="chk-hand" checked><span>${t(lang, 'consentHand')}</span></label>
      <label class="checkbox-row"><input type="checkbox" id="chk-room" checked><span>${t(lang, 'consentRoom')}</span></label>
      <p class="muted">${t(lang, 'consentNote')}</p>
      <form method="dialog" class="modal-actions">
        <button class="btn" value="minimal">${t(lang, 'consentMinimal')}</button>
        <button class="btn btn-primary" value="accept" autofocus>${t(lang, 'consentAccept')}</button>
      </form>
    `;
    this.consentDlg.showModal();
  }

  openPause(lang = 'de') {
    const el = document.getElementById('pause-content');
    el.innerHTML = `
      <h1 id="pause-title">${t(lang, 'pauseTitle')}</h1>
      <p>${t(lang, 'pauseText')}</p>
      <form method="dialog" class="modal-actions">
        <button class="btn btn-primary" value="resume" autofocus>${t(lang, 'resumeBtn')}</button>
      </form>
    `;
    if (!this.pauseDlg.open) this.pauseDlg.showModal();
  }

  openTutorial(lang = 'de', step = 0) {
    const steps = (STRINGS[lang] || STRINGS.de).tutorialSteps;
    this.tutorialIdx = Math.max(0, Math.min(steps.length - 1, step));
    const cur = steps[this.tutorialIdx];
    const el = document.getElementById('tutorial-content');
    el.innerHTML = `
      <h1 id="tutorial-title">${cur.title}</h1>
      <p>${cur.body}</p>
      <div class="modal-actions">
        <button type="button" class="btn" id="tut-prev" ${this.tutorialIdx === 0 ? 'disabled' : ''}>${t(lang, 'prevBtn')}</button>
        <button type="button" class="btn btn-primary" id="tut-next" autofocus>${this.tutorialIdx === steps.length - 1 ? t(lang, 'finishBtn') : t(lang, 'nextBtn')}</button>
      </div>
    `;
    el.querySelector('#tut-prev').addEventListener('click', () => {
      const next = this.tutorialIdx - 1;
      this.callbacks.onTutorialStep?.(next);
      this.openTutorial(lang, next);
    });
    el.querySelector('#tut-next').addEventListener('click', () => {
      if (this.tutorialIdx >= steps.length - 1) this.tutorialDlg.close();
      else {
        const next = this.tutorialIdx + 1;
        this.callbacks.onTutorialStep?.(next);
        this.openTutorial(lang, next);
      }
    });
    if (!this.tutorialDlg.open) {
      this.callbacks.onTutorialStep?.(this.tutorialIdx);
      this.tutorialDlg.showModal();
    }
  }

  openSessions(sessions = [], lang = 'de') {
    const el = document.getElementById('sessions-content');
    const rows = sessions.map((s) => `
      <tr>
        <td><strong>${s.session_id}</strong> (${s.mode})</td>
        <td>${s.participants_count}</td>
        <td>${s.score}/100</td>
        <td>${s.grid_stable ? 'OK' : 'WARN'} · ${s.max_line_load_pct}%</td>
        <td><button type="button" class="btn btn-sm btn-primary" data-join="${s.session_id}">${t(lang, 'joinBtn')}</button></td>
      </tr>
    `).join('');
    el.innerHTML = `
      <h1 id="sessions-title">${t(lang, 'sessionsTitle')}</h1>
      <p class="muted">${t(lang, 'sessionsDesc')}</p>
      <table class="session-table">
        <thead><tr><th>Session</th><th>Users</th><th>Score</th><th>Status</th><th></th></tr></thead>
        <tbody>${rows || '<tr><td colspan="5" class="muted">Keine aktiven Sitzungen</td></tr>'}</tbody>
      </table>
      <form method="dialog" class="modal-actions">
        <button class="btn" value="close" autofocus>${t(lang, 'closeBtn')}</button>
      </form>
    `;
    el.querySelectorAll('[data-join]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.callbacks.onJoinSession?.(btn.dataset.join);
        this.sessionsDlg.close();
      });
    });
    if (!this.sessionsDlg.open) this.sessionsDlg.showModal();
  }
}
