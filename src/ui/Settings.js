export class Settings {
  constructor(root, game) {
    this.root = root;
    this.game = game;

    this.el = document.createElement('section');
    this.el.id = 'settings-screen';
    this.el.className = 'overlay-screen subscreen-backdrop';
    this.el.innerHTML = `
      <div class="subscreen-header">
        <div class="subscreen-title-group">
          <span class="subscreen-eyebrow">SYSTEM CONFIGURATION</span>
          <h2 class="subscreen-title">SETTINGS</h2>
        </div>
        <button class="cyber-btn small" id="settings-back-btn" type="button">&larr; BACK</button>
      </div>

      <div class="cyber-panel modal-scroll-panel">
        <div class="settings-grid">
          <div class="settings-card">
            <h3>GRAPHICS &amp; PERFORMANCE</h3>
            <div class="setting-row">
              <span class="setting-label">Quality Preset</span>
              <div class="preset-group" id="set-graphics-group">
                <button class="preset-btn" data-q="low" type="button">LOW</button>
                <button class="preset-btn" data-q="medium" type="button">MEDIUM</button>
                <button class="preset-btn" data-q="high" type="button">HIGH</button>
              </div>
            </div>
            <div class="setting-row-inline">
              <span class="setting-label">Show FPS Counter</span>
              <label class="toggle-switch">
                <input type="checkbox" id="set-show-fps" />
                <span class="toggle-track"></span>
              </label>
            </div>
            <div class="perf-readout" id="set-perf-readout">Renderer Ready &bull; Target 60 FPS</div>
          </div>

          <div class="settings-card">
            <h3>AUDIO MIXER</h3>
            <div class="setting-row">
              <div class="setting-row-inline">
                <span class="setting-label">Master Volume</span>
                <span class="setting-value" id="val-master">75%</span>
              </div>
              <input type="range" class="cyber-slider" id="set-master" min="0" max="1" step="0.05" />
            </div>
            <div class="setting-row">
              <div class="setting-row-inline">
                <span class="setting-label">Music Volume</span>
                <span class="setting-value" id="val-music">55%</span>
              </div>
              <input type="range" class="cyber-slider" id="set-music" min="0" max="1" step="0.05" />
            </div>
            <div class="setting-row">
              <div class="setting-row-inline">
                <span class="setting-label">SFX Volume</span>
                <span class="setting-value" id="val-sfx">85%</span>
              </div>
              <input type="range" class="cyber-slider" id="set-sfx" min="0" max="1" step="0.05" />
            </div>
            <div class="setting-row-inline">
              <span class="setting-label">Mute All Audio</span>
              <label class="toggle-switch">
                <input type="checkbox" id="set-muted" />
                <span class="toggle-track"></span>
              </label>
            </div>
          </div>

          <div class="settings-card">
            <h3>CONTROLS &amp; ACCESSIBILITY</h3>
            <div class="setting-row">
              <div class="setting-row-inline">
                <span class="setting-label">Steering Sensitivity</span>
                <span class="setting-value" id="val-sens">1.0x</span>
              </div>
              <input type="range" class="cyber-slider" id="set-sens" min="0.6" max="1.6" step="0.1" />
            </div>
            <div class="setting-row-inline">
              <span class="setting-label">Reduced Screen Shake</span>
              <label class="toggle-switch">
                <input type="checkbox" id="set-shake" />
                <span class="toggle-track"></span>
              </label>
            </div>
            <div class="setting-row-inline">
              <span class="setting-label">Reduced Motion</span>
              <label class="toggle-switch">
                <input type="checkbox" id="set-motion" />
                <span class="toggle-track"></span>
              </label>
            </div>
            <div class="setting-row-inline">
              <span class="setting-label">Mobile Tilt Steering</span>
              <label class="toggle-switch">
                <input type="checkbox" id="set-tilt" />
                <span class="toggle-track"></span>
              </label>
            </div>
          </div>

          <div class="settings-card">
            <h3>SAVE DATA</h3>
            <p style="font-size:0.9rem;color:var(--muted)">
              Credits, unlocked cars, upgrades, missions, and local leaderboard scores persist in your browser's LocalStorage.
            </p>
            <button class="cyber-btn danger small" id="set-reset-btn" type="button">
              RESET ALL PROGRESS
            </button>
            <div id="set-reset-confirm" style="display:none;gap:8px;flex-direction:column;margin-top:4px">
              <span style="font-size:0.84rem;color:var(--red)">Confirm erase? This cannot be undone.</span>
              <div style="display:flex;gap:8px">
                <button class="cyber-btn danger small" id="set-reset-yes" type="button">YES, RESET</button>
                <button class="cyber-btn small" id="set-reset-no" type="button">CANCEL</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    this.root.appendChild(this.el);

    this.el.querySelector('#settings-back-btn').addEventListener('click', () => {
      this.game.audio.playClick();
      this.game.showScreen('menu');
    });

    // Graphics preset buttons
    this.el.querySelectorAll('#set-graphics-group .preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.game.audio.playClick();
        const q = btn.dataset.q;
        this.game.save.data.settings.graphics = q;
        this.game.save.save();
        this.game.applyGraphicsQuality(q);
        this.refresh();
      });
    });

    const bindSlider = (id, key, labelId, fmt) => {
      const inp = this.el.querySelector(id);
      const lbl = this.el.querySelector(labelId);
      inp.addEventListener('input', () => {
        const val = Number(inp.value);
        this.game.save.data.settings[key] = val;
        lbl.textContent = fmt(val);
        this.game.audio.applyVolumes();
      });
      inp.addEventListener('change', () => this.game.save.save());
    };

    bindSlider('#set-master', 'masterVolume', '#val-master', (v) => `${Math.round(v * 100)}%`);
    bindSlider('#set-music', 'musicVolume', '#val-music', (v) => `${Math.round(v * 100)}%`);
    bindSlider('#set-sfx', 'sfxVolume', '#val-sfx', (v) => `${Math.round(v * 100)}%`);
    bindSlider('#set-sens', 'sensitivity', '#val-sens', (v) => `${v.toFixed(1)}x`);

    const bindCheck = (id, key, onChange) => {
      const inp = this.el.querySelector(id);
      inp.addEventListener('change', () => {
        this.game.save.data.settings[key] = inp.checked;
        this.game.save.save();
        if (onChange) onChange(inp.checked);
      });
    };

    bindCheck('#set-show-fps', 'showFps');
    bindCheck('#set-muted', 'muted', () => this.game.audio.applyVolumes());
    bindCheck('#set-shake', 'reducedShake');
    bindCheck('#set-motion', 'reducedMotion', (val) => {
      document.body.classList.toggle('reduced-motion', val);
    });
    bindCheck('#set-tilt', 'tiltSteering');

    // Reset with inline confirmation
    const confirmBox = this.el.querySelector('#set-reset-confirm');
    this.el.querySelector('#set-reset-btn').addEventListener('click', () => {
      this.game.audio.playClick();
      confirmBox.style.display = 'flex';
    });
    this.el.querySelector('#set-reset-no').addEventListener('click', () => {
      confirmBox.style.display = 'none';
    });
    this.el.querySelector('#set-reset-yes').addEventListener('click', () => {
      this.game.save.resetProgress();
      this.game.updateShowcaseVehicle(this.game.save.data.selectedVehicle);
      confirmBox.style.display = 'none';
      this.game.audio.playClick();
      this.refresh();
    });
  }

  refresh() {
    const s = this.game.save.data.settings;
    this.el.querySelectorAll('#set-graphics-group .preset-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.q === s.graphics);
    });
    this.el.querySelector('#set-show-fps').checked = !!s.showFps;
    this.el.querySelector('#set-master').value = s.masterVolume;
    this.el.querySelector('#val-master').textContent = `${Math.round(s.masterVolume * 100)}%`;
    this.el.querySelector('#set-music').value = s.musicVolume;
    this.el.querySelector('#val-music').textContent = `${Math.round(s.musicVolume * 100)}%`;
    this.el.querySelector('#set-sfx').value = s.sfxVolume;
    this.el.querySelector('#val-sfx').textContent = `${Math.round(s.sfxVolume * 100)}%`;
    this.el.querySelector('#set-muted').checked = !!s.muted;
    this.el.querySelector('#set-sens').value = s.sensitivity;
    this.el.querySelector('#val-sens').textContent = `${s.sensitivity.toFixed(1)}x`;
    this.el.querySelector('#set-shake').checked = !!s.reducedShake;
    this.el.querySelector('#set-motion').checked = !!s.reducedMotion;
    this.el.querySelector('#set-tilt').checked = !!s.tiltSteering;
    this.el.querySelector('#set-perf-readout').textContent = `Current: ${this.game.loop.fps} FPS • Preset: ${s.graphics.toUpperCase()}`;
  }

  show() {
    this.refresh();
    this.el.classList.add('active');
  }

  hide() {
    this.el.classList.remove('active');
  }
}
