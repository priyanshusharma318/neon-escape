import { MISSIONS } from '../gameplay/MissionManager.js';
import { formatNumber } from '../utils/MathUtils.js';

export class Missions {
  constructor(root, game) {
    this.root = root;
    this.game = game;

    this.el = document.createElement('section');
    this.el.id = 'missions-screen';
    this.el.className = 'overlay-screen subscreen-backdrop';
    this.el.innerHTML = `
      <div class="subscreen-header">
        <div class="subscreen-title-group">
          <span class="subscreen-eyebrow">SENTINEL BOUNTY NETWORK</span>
          <h2 class="subscreen-title">MISSIONS</h2>
        </div>
        <div style="display:flex;gap:12px;align-items:center">
          <div class="credit-pill">
            <span class="cr-label">COMPLETED</span>
            <span id="missions-summary">0 / 8</span>
          </div>
          <button class="cyber-btn small" id="missions-back-btn" type="button">&larr; BACK</button>
        </div>
      </div>

      <div class="cyber-panel modal-scroll-panel">
        <div class="missions-grid" id="missions-grid"></div>
      </div>
    `;

    this.root.appendChild(this.el);

    this.el.querySelector('#missions-back-btn').addEventListener('click', () => {
      this.game.audio.playClick();
      this.game.showScreen('menu');
    });
  }

  refresh() {
    const data = this.game.save.data;
    const stats = data.missionStats;
    const grid = this.el.querySelector('#missions-grid');
    grid.innerHTML = '';

    this.el.querySelector('#missions-summary').textContent = `${data.completedMissions.length} / ${MISSIONS.length}`;

    for (const m of MISSIONS) {
      const done = data.completedMissions.includes(m.id);
      const rawProg = m.getProgress(stats, null);
      const prog = done ? m.target : Math.min(m.target, rawProg);
      const pct = Math.min(100, (prog / m.target) * 100);

      const card = document.createElement('div');
      card.className = `mission-card ${done ? 'completed' : ''}`;
      card.innerHTML = `
        <div class="mission-card-head">
          <div>
            <div class="mission-id">${m.code}</div>
            <div class="mission-title">${m.title}</div>
          </div>
          <span class="tag-badge ${done ? 'green' : 'cyan'}">${done ? 'COMPLETED' : 'ACTIVE'}</span>
        </div>
        <p class="mission-desc">${m.description}</p>
        <div class="mission-progress-wrap">
          <div class="mission-progress-text">
            <span>Progress</span>
            <span>${Math.floor(prog)} / ${m.target} ${m.unit}</span>
          </div>
          <div class="mission-bar">
            <div class="mission-bar-fill" style="width:${pct}%"></div>
          </div>
        </div>
        <div class="mission-reward">REWARD: +${formatNumber(m.rewardCredits)} CR</div>
      `;
      grid.appendChild(card);
    }
  }

  show() {
    this.refresh();
    this.el.classList.add('active');
  }

  hide() {
    this.el.classList.remove('active');
  }
}
