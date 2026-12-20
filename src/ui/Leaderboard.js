import { formatNumber, formatTime } from '../utils/MathUtils.js';

export class Leaderboard {
  constructor(root, game) {
    this.root = root;
    this.game = game;

    this.el = document.createElement('section');
    this.el.id = 'leaderboard-screen';
    this.el.className = 'overlay-screen subscreen-backdrop';
    this.el.innerHTML = `
      <div class="subscreen-header">
        <div class="subscreen-title-group">
          <span class="subscreen-eyebrow">STORED IN THIS BROWSER</span>
          <h2 class="subscreen-title">LOCAL LEADERBOARD</h2>
        </div>
        <button class="cyber-btn small" id="lb-back-btn" type="button">&larr; BACK</button>
      </div>

      <div class="cyber-panel modal-scroll-panel">
        <div class="lb-notice">
          <div>
            <strong>LOCAL ONLY:</strong> Top 10 runs saved on this device via LocalStorage (not a global online leaderboard).
          </div>
          <label style="display:flex;align-items:center;gap:8px;font-size:0.86rem">
            <span style="color:var(--cyan);font-family:var(--font-display);font-size:0.7rem;letter-spacing:0.12em">PILOT TAG</span>
            <input type="text" class="lb-name-input" id="lb-player-name" maxlength="12" placeholder="RUNNER" />
          </label>
        </div>

        <div id="lb-table-wrap"></div>
      </div>
    `;

    this.root.appendChild(this.el);

    this.nameInput = this.el.querySelector('#lb-player-name');
    this.nameInput.addEventListener('change', () => {
      const cleaned = this.nameInput.value.trim().toUpperCase().slice(0, 12) || 'RUNNER';
      this.nameInput.value = cleaned;
      this.game.save.data.settings.playerName = cleaned;
      this.game.save.save();
    });

    this.el.querySelector('#lb-back-btn').addEventListener('click', () => {
      this.game.audio.playClick();
      this.game.showScreen('menu');
    });
  }

  refresh() {
    const d = this.game.save.data;
    this.nameInput.value = d.settings.playerName || 'RUNNER';
    const wrap = this.el.querySelector('#lb-table-wrap');

    if (!d.leaderboard.length) {
      wrap.innerHTML = `<div class="lb-empty">No runs recorded yet. Hit PLAY and set your first Neo Tokyo escape record!</div>`;
      return;
    }

    const rows = d.leaderboard
      .map(
        (e, idx) => `
        <tr class="${idx === 0 ? 'top-1' : ''}">
          <td>#${idx + 1}</td>
          <td style="font-family:var(--font-display)">${e.name}</td>
          <td style="font-family:var(--font-display);color:var(--cyan)">${formatNumber(e.score)}</td>
          <td>${formatNumber(e.distance)} m</td>
          <td>${formatTime(e.duration)}</td>
          <td>${e.vehicle}</td>
          <td>LV.${e.wanted || 1}</td>
          <td style="color:var(--muted)">${e.date || ''}</td>
        </tr>
      `
      )
      .join('');

    wrap.innerHTML = `
      <table class="lb-table">
        <thead>
          <tr>
            <th>Rank</th>
            <th>Pilot</th>
            <th>Score</th>
            <th>Distance</th>
            <th>Time</th>
            <th>Vehicle</th>
            <th>Wanted</th>
            <th>Date</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    `;
  }

  show() {
    this.refresh();
    this.el.classList.add('active');
  }

  hide() {
    this.el.classList.remove('active');
  }
}
