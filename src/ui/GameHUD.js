import { formatNumber, formatTime } from '../utils/MathUtils.js';

export class GameHUD {
  constructor(root, game) {
    this.root = root;
    this.game = game;

    this.el = document.createElement('section');
    this.el.id = 'game-hud';
    this.el.className = 'overlay-screen';
    this.el.innerHTML = `
      <div class="hud-top">
        <div class="hud-top-left">
          <div class="hud-score" id="hud-score">0</div>
          <div class="hud-sub-metrics">
            <span>DIST <strong id="hud-dist">0 m</strong></span>
            <span>TIME <strong id="hud-time">00:00</strong></span>
          </div>
          <div class="hud-zone-badge" id="hud-zone">ZONE 1 // NEON DISTRICT</div>
        </div>

        <div class="hud-top-center">
          <div class="hud-wanted">
            <div class="hud-wanted-label">SENTINEL WANTED</div>
            <div class="hud-stars" id="hud-stars">
              <span class="wanted-star">&#9733;</span>
              <span class="wanted-star">&#9733;</span>
              <span class="wanted-star">&#9733;</span>
              <span class="wanted-star">&#9733;</span>
              <span class="wanted-star">&#9733;</span>
            </div>
            <div class="hud-police-alert" id="hud-alert">PURSUIT DETECTED</div>
            <div class="hud-buffs" id="hud-buffs"></div>
          </div>
          <div class="critical-banner" id="hud-critical">CRITICAL HULL DAMAGE</div>
        </div>

        <div class="hud-top-right">
          <div class="hud-fps" id="hud-fps" style="display:none">60 FPS</div>
          <div class="credit-pill">
            <span class="cr-label">RUN</span>
            <span id="hud-credits">+0 CR</span>
          </div>
          <button class="hud-pause-btn hud-interactive" id="hud-pause-btn" type="button" title="Pause (ESC)">
            &#10074;&#10074;
          </button>
        </div>
      </div>

      <div class="hud-combo-badge" id="hud-combo">COMBO x1</div>
      <div class="hud-center-alerts" id="hud-alerts"></div>

      <div class="hud-bottom">
        <div class="hud-speedo">
          <div class="hud-speed-val" id="hud-speed">0</div>
          <div class="hud-speed-meta">
            <span class="hud-speed-unit">KM/H</span>
            <span class="hud-gear" id="hud-gear">G1</span>
          </div>
        </div>

        <div class="hud-bars">
          <div class="hud-bar-group">
            <div class="hud-bar-head">
              <span>NITRO [SPACE]</span>
              <strong id="hud-nitro-pct">100%</strong>
            </div>
            <div class="hud-bar-track">
              <div class="hud-bar-fill nitro" id="hud-nitro-bar"></div>
            </div>
          </div>
          <div class="hud-bar-group">
            <div class="hud-bar-head">
              <span>HULL INTEGRITY</span>
              <strong id="hud-health-pct">100%</strong>
            </div>
            <div class="hud-bar-track">
              <div class="hud-bar-fill health" id="hud-health-bar"></div>
            </div>
          </div>
        </div>

        <div class="hud-bottom-right">
          <div class="hud-ability-box ready hud-interactive" id="hud-ability-box" role="button" tabindex="0">
            <div class="hud-ability-key">E</div>
            <div class="hud-ability-info">
              <div class="hud-ability-name" id="hud-ability-name">EMP BURST</div>
              <div class="hud-ability-state" id="hud-ability-state">READY</div>
            </div>
          </div>
          <div class="hud-key-hints">
            <span><kbd>A/D</kbd>STEER</span>
            <span><kbd>W/S</kbd>SPEED</span>
            <span><kbd>SHIFT</kbd>DRIFT</span>
            <span><kbd>SPACE</kbd>NITRO</span>
          </div>
        </div>
      </div>

      <div class="touch-controls" id="touch-controls">
        <div class="touch-cluster">
          <button class="touch-btn" data-touch="left" type="button" aria-label="Steer Left">&larr;</button>
          <button class="touch-btn" data-touch="right" type="button" aria-label="Steer Right">&rarr;</button>
        </div>
        <div class="touch-cluster">
          <button class="touch-btn ability-btn" data-touch="ability" type="button" aria-label="Special Ability">E</button>
          <button class="touch-btn brake-btn" data-touch="brake" type="button" aria-label="Brake">BRK</button>
          <button class="touch-btn nitro-btn" data-touch="nitro" type="button" aria-label="Nitro">NOS</button>
        </div>
      </div>
    `;

    this.root.appendChild(this.el);

    this.scoreEl = this.el.querySelector('#hud-score');
    this.distEl = this.el.querySelector('#hud-dist');
    this.timeEl = this.el.querySelector('#hud-time');
    this.zoneEl = this.el.querySelector('#hud-zone');
    this.stars = Array.from(this.el.querySelectorAll('.wanted-star'));
    this.alertEl = this.el.querySelector('#hud-alert');
    this.buffsEl = this.el.querySelector('#hud-buffs');
    this.fpsEl = this.el.querySelector('#hud-fps');
    this.creditsEl = this.el.querySelector('#hud-credits');
    this.speedEl = this.el.querySelector('#hud-speed');
    this.gearEl = this.el.querySelector('#hud-gear');
    this.nitroBar = this.el.querySelector('#hud-nitro-bar');
    this.nitroPct = this.el.querySelector('#hud-nitro-pct');
    this.healthBar = this.el.querySelector('#hud-health-bar');
    this.healthPct = this.el.querySelector('#hud-health-pct');
    this.abilityBox = this.el.querySelector('#hud-ability-box');
    this.abilityName = this.el.querySelector('#hud-ability-name');
    this.abilityState = this.el.querySelector('#hud-ability-state');
    this.comboEl = this.el.querySelector('#hud-combo');
    this.alertsEl = this.el.querySelector('#hud-alerts');
    this.criticalEl = this.el.querySelector('#hud-critical');
    this.touchControls = this.el.querySelector('#touch-controls');

    this.el.querySelector('#hud-pause-btn').addEventListener('click', () => {
      this.game.togglePause();
    });

    this.abilityBox.addEventListener('click', () => {
      this.game.triggerAbility();
    });

    // Wire touch controls
    this.el.querySelectorAll('[data-touch]').forEach((btn) => {
      const ctrl = btn.dataset.touch;
      const start = (e) => {
        e.preventDefault();
        btn.classList.add('active');
        this.game.input.setTouch(ctrl, true);
      };
      const end = (e) => {
        e.preventDefault();
        btn.classList.remove('active');
        this.game.input.setTouch(ctrl, false);
      };
      btn.addEventListener('pointerdown', start);
      btn.addEventListener('pointerup', end);
      btn.addEventListener('pointerleave', end);
      btn.addEventListener('pointercancel', end);
    });

    this._lastUpdate = 0;
  }

  pushCallout(text, type = 'near-miss') {
    const div = document.createElement('div');
    div.className = `hud-callout ${type}`;
    div.textContent = text;
    this.alertsEl.appendChild(div);
    setTimeout(() => div.remove(), 1350);
    while (this.alertsEl.children.length > 3) {
      this.alertsEl.firstChild.remove();
    }
  }

  update(state, force = false) {
    const now = performance.now();
    // Throttle DOM updates (~20Hz) for crisp 60fps performance
    if (!force && now - this._lastUpdate < 50) return;
    this._lastUpdate = now;

    this.scoreEl.textContent = formatNumber(state.score);
    this.distEl.textContent = `${formatNumber(state.distance)} m`;
    this.timeEl.textContent = formatTime(state.duration);
    this.zoneEl.textContent = `ZONE ${state.zoneIndex + 1} // ${state.zoneName}`;
    this.creditsEl.textContent = `+${formatNumber(state.runCredits)} CR`;

    this.speedEl.textContent = state.speedKmh;
    this.gearEl.textContent = `G${state.gear}`;

    const nitroPct = Math.round(state.nitroRatio * 100);
    this.nitroBar.style.width = `${nitroPct}%`;
    this.nitroPct.textContent = state.overchargeActive ? 'MAX' : `${nitroPct}%`;

    const hpPct = Math.round(state.healthRatio * 100);
    this.healthBar.style.width = `${hpPct}%`;
    this.healthPct.textContent = `${hpPct}%`;
    this.healthBar.className = 'hud-bar-fill health';
    if (hpPct <= 30) this.healthBar.classList.add('critical');
    else if (hpPct <= 58) this.healthBar.classList.add('warn');

    this.criticalEl.classList.toggle('visible', hpPct <= 30);

    // Wanted stars with alternating siren flash
    const altFlash = Math.floor(now / 260) % 2 === 0;
    for (let i = 0; i < 5; i++) {
      const active = i < state.wantedLevel;
      this.stars[i].classList.toggle('active', active);
      this.stars[i].classList.toggle('alt', active && altFlash && i % 2 === 1);
    }
    this.alertEl.textContent = state.wantedLabel;
    this.alertEl.classList.toggle('pursuit', state.wantedLevel >= 2);

    // Combo
    if (state.combo > 1) {
      this.comboEl.textContent = `COMBO x${state.combo}`;
      this.comboEl.classList.add('visible');
    } else {
      this.comboEl.classList.remove('visible');
    }

    // Active buffs
    const buffs = [];
    if (state.shieldTimer > 0) buffs.push(`<span class="hud-buff-pill tag-badge cyan">SHIELD ${Math.ceil(state.shieldTimer)}s</span>`);
    if (state.overdriveTimer > 0) buffs.push(`<span class="hud-buff-pill tag-badge pink">OVERDRIVE ${Math.ceil(state.overdriveTimer)}s</span>`);
    if (state.phaseTimer > 0) buffs.push(`<span class="hud-buff-pill tag-badge cyan">PHASE ${Math.ceil(state.phaseTimer)}s</span>`);
    this.buffsEl.innerHTML = buffs.join('');

    // Special Ability
    this.abilityName.textContent = state.abilityName;
    if (state.abilityCooldown > 0.1) {
      this.abilityState.textContent = `${Math.ceil(state.abilityCooldown)}s`;
      this.abilityBox.classList.remove('ready');
    } else {
      this.abilityState.textContent = 'READY';
      this.abilityBox.classList.add('ready');
    }

    // FPS indicator
    const showFps = this.game.save.data.settings.showFps;
    this.fpsEl.style.display = showFps ? 'block' : 'none';
    if (showFps) {
      this.fpsEl.textContent = `${state.fps} FPS`;
    }
  }

  show() {
    this.alertsEl.innerHTML = '';
    this.el.classList.add('active');
    this.touchControls.classList.add('visible');
  }

  hide() {
    this.el.classList.remove('active');
    this.touchControls.classList.remove('visible');
    this.criticalEl.classList.remove('visible');
  }
}
