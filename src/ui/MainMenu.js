import { formatNumber } from '../utils/MathUtils.js';
import { getVehicleById } from '../vehicles/VehicleData.js';

export class MainMenu {
  constructor(root, game) {
    this.root = root;
    this.game = game;
    this.el = document.createElement('section');
    this.el.id = 'main-menu';
    this.el.className = 'overlay-screen';
    this.el.innerHTML = `
      <div class="menu-top-bar">
        <div class="menu-sector-tag">
          <span class="pulse-dot"></span>
          <span>NEO TOKYO // 2099 &bull; SENTINEL ALERT ACTIVE</span>
        </div>
        <div class="credit-pill">
          <span class="cr-label">CREDITS</span>
          <span id="menu-credits">0 CR</span>
        </div>
      </div>

      <div class="menu-center">
        <div class="menu-left">
          <div class="menu-title-block">
            <h1 class="brand-logo">
              <span class="logo-neon">NEON</span>
              <span class="logo-escape">ESCAPE</span>
            </h1>
            <p class="menu-subtitle">RUN FROM THE SYSTEM</p>
          </div>

          <div class="menu-stats-strip">
            <div class="menu-stat">
              <span class="label">High Score</span>
              <span class="value" id="menu-high-score">0</span>
            </div>
            <div class="menu-stat">
              <span class="label">Best Run</span>
              <span class="value" id="menu-best-dist">0 m</span>
            </div>
            <div class="menu-stat">
              <span class="label">Missions</span>
              <span class="value" id="menu-missions-count">0 / 8</span>
            </div>
          </div>

          <nav class="menu-nav" aria-label="Main menu">
            <button class="cyber-btn primary play-btn" data-action="play">
              <span class="btn-icon">&#9654;</span> PLAY
            </button>
            <button class="cyber-btn" data-action="garage">
              <span class="btn-icon">&#9881;</span> GARAGE
            </button>
            <button class="cyber-btn" data-action="missions">
              <span class="btn-icon">&#10022;</span> MISSIONS
            </button>
            <button class="cyber-btn" data-action="leaderboard">
              <span class="btn-icon">&#9733;</span> LEADERBOARD
            </button>
            <button class="cyber-btn" data-action="settings">
              <span class="btn-icon">&#9776;</span> SETTINGS
            </button>
          </nav>
        </div>

        <div class="menu-right-hint">
          <div class="car-class" id="menu-car-role">STREET RUNNER</div>
          <div class="car-name" id="menu-car-name">PHANTOM X</div>
          <div class="car-note">Active Pursuit Vehicle</div>
        </div>
      </div>

      <footer class="menu-footer">
        <div class="menu-footer-left">
          <span>VERSION 1.0.0</span>
          <button class="icon-toggle-btn" id="menu-sound-toggle" type="button">
            SOUND: ON
          </button>
        </div>
        <div class="menu-footer-right">
          <span>&copy; 2026 NEON ESCAPE &bull; Built with Three.js &amp; Web Audio</span>
        </div>
      </footer>
    `;

    this.root.appendChild(this.el);

    this.el.querySelectorAll('[data-action]').forEach((btn) => {
      btn.addEventListener('mouseenter', () => this.game.audio.playHover());
      btn.addEventListener('click', () => {
        this.game.audio.playClick();
        const act = btn.dataset.action;
        if (act === 'play') this.game.startGame();
        else this.game.showScreen(act);
      });
    });

    this.soundBtn = this.el.querySelector('#menu-sound-toggle');
    this.soundBtn.addEventListener('click', () => {
      this.game.save.data.settings.muted = !this.game.save.data.settings.muted;
      this.game.save.save();
      this.game.audio.unlock();
      this.game.audio.applyVolumes();
      this.refresh();
    });
  }

  refresh() {
    const d = this.game.save.data;
    const car = getVehicleById(d.selectedVehicle);
    this.el.querySelector('#menu-credits').textContent = `${formatNumber(d.totalCredits)} CR`;
    this.el.querySelector('#menu-high-score').textContent = formatNumber(d.highScore);
    this.el.querySelector('#menu-best-dist').textContent = `${formatNumber(d.bestDistance)} m`;
    this.el.querySelector('#menu-missions-count').textContent = `${d.completedMissions.length} / 8`;
    this.el.querySelector('#menu-car-role').textContent = car.role;
    this.el.querySelector('#menu-car-name').textContent = car.name;
    this.soundBtn.textContent = d.settings.muted ? 'SOUND: OFF' : 'SOUND: ON';
  }

  show() {
    this.refresh();
    this.el.classList.add('active');
  }

  hide() {
    this.el.classList.remove('active');
  }
}
