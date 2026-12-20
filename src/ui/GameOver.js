import { formatNumber, formatTime } from '../utils/MathUtils.js';

export class GameOver {
  constructor(root, game) {
    this.root = root;
    this.game = game;
    this.lastRunSummary = null;
    this.savedToBoard = false;

    this.el = document.createElement('section');
    this.el.id = 'gameover-screen';
    this.el.className = 'overlay-screen';
    this.el.innerHTML = `
      <div class="cyber-panel dialog-card gameover-card">
        <div>
          <span class="subscreen-eyebrow" style="color:var(--red)">SENTINEL INTERCEPTION CONFIRMED</span>
          <h2 class="gameover-title">RUN TERMINATED</h2>
        </div>

        <div class="gameover-grid" id="go-stats-grid"></div>

        <div class="go-missions-box" id="go-missions-box" style="display:none"></div>

        <div class="go-name-row">
          <label for="go-name-input" style="font-family:var(--font-display);font-size:0.72rem;letter-spacing:0.14em;color:var(--muted)">
            PILOT TAG
          </label>
          <input type="text" id="go-name-input" class="lb-name-input" maxlength="12" placeholder="RUNNER" />
          <button class="cyber-btn small" id="go-save-score-btn" type="button">SAVE TO BOARD</button>
        </div>

        <div class="dialog-actions">
          <button class="cyber-btn primary" id="go-retry-btn" type="button">RETRY</button>
          <button class="cyber-btn" id="go-garage-btn" type="button">GARAGE</button>
          <button class="cyber-btn" id="go-menu-btn" type="button">MAIN MENU</button>
        </div>
      </div>
    `;

    this.root.appendChild(this.el);

    this.nameInput = this.el.querySelector('#go-name-input');
    this.saveBtn = this.el.querySelector('#go-save-score-btn');

    this.saveBtn.addEventListener('click', () => {
      if (!this.lastRunSummary || this.savedToBoard) return;
      const name = this.nameInput.value.trim().toUpperCase().slice(0, 12) || 'RUNNER';
      this.game.save.data.settings.playerName = name;
      this.game.save.recordLeaderboardEntry({
        name,
        score: this.lastRunSummary.score,
        distance: this.lastRunSummary.distance,
        duration: this.lastRunSummary.duration,
        vehicle: this.lastRunSummary.vehicleName,
        wanted: this.lastRunSummary.maxWanted,
      });
      this.savedToBoard = true;
      this.saveBtn.textContent = 'SAVED!';
      this.saveBtn.disabled = true;
      this.game.audio.playPurchase();
    });

    this.el.querySelector('#go-retry-btn').addEventListener('click', () => {
      this.game.audio.playClick();
      this.game.startGame();
    });
    this.el.querySelector('#go-garage-btn').addEventListener('click', () => {
      this.game.audio.playClick();
      this.game.showScreen('garage');
    });
    this.el.querySelector('#go-menu-btn').addEventListener('click', () => {
      this.game.audio.playClick();
      this.game.showScreen('menu');
    });
  }

  populate(summary) {
    this.lastRunSummary = summary;
    this.savedToBoard = false;
    this.nameInput.value = this.game.save.data.settings.playerName || 'RUNNER';
    this.saveBtn.textContent = 'SAVE TO BOARD';
    this.saveBtn.disabled = false;

    const stats = [
      ['Final Score', formatNumber(summary.score)],
      ['Distance', `${formatNumber(summary.distance)} m`],
      ['Survival Time', formatTime(summary.duration)],
      ['Max Speed', `${summary.maxSpeedKmh} km/h`],
      ['Near Misses', `${summary.nearMisses}`],
      ['Units Avoided', `${summary.unitsAvoided}`],
      ['Credits Earned', `+${formatNumber(summary.creditsEarned)} CR`],
      ['Peak Wanted', `LV.${summary.maxWanted}`],
    ];

    this.el.querySelector('#go-stats-grid').innerHTML = stats
      .map(
        ([k, v]) => `
        <div class="go-stat">
          <div class="k">${k}</div>
          <div class="v" style="${k === 'Credits Earned' ? 'color:var(--cyan)' : ''}">${v}</div>
        </div>
      `
      )
      .join('');

    const mBox = this.el.querySelector('#go-missions-box');
    if (summary.completedMissions && summary.completedMissions.length > 0) {
      mBox.style.display = 'block';
      mBox.innerHTML =
        `<strong style="color:var(--green);font-family:var(--font-display);font-size:0.74rem;letter-spacing:0.14em">MISSIONS COMPLETED</strong><br>` +
        summary.completedMissions.map((m) => `&#10003; ${m.title} (+${m.rewardCredits} CR)`).join('<br>');
    } else {
      mBox.style.display = 'none';
    }
  }

  show(summary) {
    if (summary) this.populate(summary);
    this.el.classList.add('active');
  }

  hide() {
    this.el.classList.remove('active');
  }
}
