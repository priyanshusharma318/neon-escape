import { formatNumber } from '../utils/MathUtils.js';
import {
  BODY_COLORS,
  PAINT_FINISHES,
  SPECIAL_ABILITIES,
  UNDERGLOW_COLORS,
  UPGRADE_DEFS,
  VEHICLES,
  WHEEL_COLORS,
  computeVehicleStats,
  getUpgradeCost,
  getVehicleById,
} from '../vehicles/VehicleData.js';

export class Garage {
  constructor(root, game) {
    this.root = root;
    this.game = game;
    this.previewVehicleId = game.save.data.selectedVehicle;
    this.activeTab = 'upgrades';

    this.el = document.createElement('section');
    this.el.id = 'garage-screen';
    this.el.className = 'overlay-screen';
    this.el.innerHTML = `
      <div class="subscreen-header">
        <div class="subscreen-title-group">
          <span class="subscreen-eyebrow">NEO TOKYO // CUSTOM SHOP</span>
          <h2 class="subscreen-title">VEHICLE GARAGE</h2>
        </div>
        <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">
          <div class="credit-pill">
            <span class="cr-label">BALANCE</span>
            <span id="garage-credits">0 CR</span>
          </div>
          <button class="cyber-btn small" id="garage-back-btn" type="button">&larr; BACK</button>
        </div>
      </div>

      <div class="garage-layout">
        <aside class="cyber-panel garage-vehicle-list" id="garage-car-list"></aside>

        <div class="garage-viewport-spacer">
          <div class="garage-action-dock">
            <div class="car-title" id="garage-preview-name">PHANTOM X</div>
            <div class="car-desc" id="garage-preview-desc"></div>
            <div style="display:flex;gap:10px;align-items:center">
              <button class="cyber-btn primary small" id="garage-select-btn" type="button">EQUIPPED</button>
              <button class="cyber-btn small" id="garage-race-btn" type="button">RACE NOW</button>
            </div>
          </div>
        </div>

        <aside class="cyber-panel garage-inspector">
          <div class="tab-row">
            <button class="tab-btn active" data-tab="upgrades" type="button">Upgrades</button>
            <button class="tab-btn" data-tab="customize" type="button">Paint</button>
            <button class="tab-btn" data-tab="abilities" type="button">Ability</button>
          </div>
          <div id="garage-stats-summary" style="display:flex;flex-direction:column;gap:6px;margin-bottom:12px"></div>
          <div class="garage-tab-content" id="garage-tab-content"></div>
        </aside>
      </div>
    `;

    this.root.appendChild(this.el);

    this.el.querySelector('#garage-back-btn').addEventListener('click', () => {
      this.game.audio.playClick();
      // Restore equipped car on preview when exiting garage
      this.previewVehicleId = this.game.save.data.selectedVehicle;
      this.game.updateShowcaseVehicle(this.previewVehicleId);
      this.game.showScreen('menu');
    });

    this.el.querySelector('#garage-race-btn').addEventListener('click', () => {
      this.game.audio.playClick();
      this.game.startGame();
    });

    this.el.querySelector('#garage-select-btn').addEventListener('click', () => {
      this._handleVehicleAction();
    });

    this.el.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.game.audio.playClick();
        this.activeTab = btn.dataset.tab;
        this.el.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
        this.renderTab();
      });
    });
  }

  _handleVehicleAction() {
    const save = this.game.save;
    const car = getVehicleById(this.previewVehicleId);
    const unlocked = save.data.unlockedVehicles.includes(car.id);

    if (unlocked) {
      save.data.selectedVehicle = car.id;
      save.save();
      this.game.audio.playClick();
      this.game.updateShowcaseVehicle(car.id);
      this.refresh();
    } else if (save.spendCredits(car.price)) {
      save.data.unlockedVehicles.push(car.id);
      save.data.selectedVehicle = car.id;
      save.save();
      this.game.audio.playPurchase();
      this.game.updateShowcaseVehicle(car.id);
      this.refresh();
    }
  }

  refresh() {
    const save = this.game.save;
    const car = getVehicleById(this.previewVehicleId);
    const unlocked = save.data.unlockedVehicles.includes(car.id);
    const equipped = save.data.selectedVehicle === car.id;

    this.el.querySelector('#garage-credits').textContent = `${formatNumber(save.data.totalCredits)} CR`;
    this.el.querySelector('#garage-preview-name').textContent = car.name;
    this.el.querySelector('#garage-preview-desc').textContent = car.description;

    // Action button
    const actionBtn = this.el.querySelector('#garage-select-btn');
    if (equipped) {
      actionBtn.textContent = 'EQUIPPED';
      actionBtn.disabled = true;
      actionBtn.className = 'cyber-btn small';
    } else if (unlocked) {
      actionBtn.textContent = 'EQUIP VEHICLE';
      actionBtn.disabled = false;
      actionBtn.className = 'cyber-btn primary small';
    } else {
      const canAfford = save.data.totalCredits >= car.price;
      actionBtn.textContent = `UNLOCK ${formatNumber(car.price)} CR`;
      actionBtn.disabled = !canAfford;
      actionBtn.className = canAfford ? 'cyber-btn primary small' : 'cyber-btn small';
    }

    // Vehicle list
    const listEl = this.el.querySelector('#garage-car-list');
    listEl.innerHTML = '';
    for (const v of VEHICLES) {
      const vUnlocked = save.data.unlockedVehicles.includes(v.id);
      const vEquipped = save.data.selectedVehicle === v.id;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `garage-car-card ${v.id === this.previewVehicleId ? 'selected' : ''}`;
      card.innerHTML = `
        <div class="card-top">
          <span class="card-name">${v.name}</span>
          <span class="tag-badge ${vEquipped ? 'green' : vUnlocked ? 'cyan' : 'amber'}">
            ${vEquipped ? 'ACTIVE' : vUnlocked ? 'OWNED' : `${formatNumber(v.price)} CR`}
          </span>
        </div>
        <span class="card-role">${v.role}</span>
      `;
      card.addEventListener('click', () => {
        this.game.audio.playClick();
        this.previewVehicleId = v.id;
        this.game.updateShowcaseVehicle(v.id);
        this.refresh();
      });
      listEl.appendChild(card);
    }

    // Stats summary bars
    const upgrades = save.data.upgrades[car.id];
    const stats = computeVehicleStats(car, upgrades);
    const statRows = [
      ['Top Speed', stats.topSpeed],
      ['Acceleration', stats.acceleration],
      ['Handling', stats.handling],
      ['Hull Armor', stats.health],
      ['Nitro System', stats.nitro],
    ];
    this.el.querySelector('#garage-stats-summary').innerHTML = statRows
      .map(
        ([label, val]) => `
        <div class="stat-bar-row">
          <div class="stat-bar-label"><span>${label}</span><strong>${Math.round(val)}</strong></div>
          <div class="stat-bar-track"><div class="stat-bar-fill" style="width:${Math.round(val)}%"></div></div>
        </div>
      `
      )
      .join('');

    this.renderTab();
  }

  renderTab() {
    const container = this.el.querySelector('#garage-tab-content');
    const save = this.game.save;
    const car = getVehicleById(this.previewVehicleId);
    const unlocked = save.data.unlockedVehicles.includes(car.id);
    const custom = save.data.customization[car.id];
    const upgrades = save.data.upgrades[car.id];

    container.innerHTML = '';

    if (this.activeTab === 'upgrades') {
      for (const u of UPGRADE_DEFS) {
        const level = upgrades[u.id] || 0;
        const cost = getUpgradeCost(u.id, level);
        const canBuy = unlocked && cost !== null && save.data.totalCredits >= cost;
        const row = document.createElement('div');
        row.className = 'upgrade-item';
        const pips = Array.from({ length: u.maxLevel })
          .map((_, i) => `<span class="upgrade-pip ${i < level ? 'filled' : ''}"></span>`)
          .join('');
        row.innerHTML = `
          <div>
            <div class="u-name">${u.label} <span style="color:var(--cyan)">LV.${level}</span></div>
            <div style="font-size:0.78rem;color:var(--muted)">${u.desc}</div>
            <div class="upgrade-pips">${pips}</div>
          </div>
          <button class="cyber-btn small ${canBuy ? 'primary' : ''}" type="button" ${canBuy ? '' : 'disabled'}>
            ${cost === null ? 'MAX' : `${formatNumber(cost)} CR`}
          </button>
        `;
        row.querySelector('button').addEventListener('click', () => {
          if (cost !== null && unlocked && save.spendCredits(cost)) {
            upgrades[u.id] = level + 1;
            save.save();
            this.game.audio.playPurchase();
            this.refresh();
          }
        });
        container.appendChild(row);
      }
      if (!unlocked) {
        const note = document.createElement('div');
        note.style.cssText = 'font-size:0.84rem;color:var(--amber);text-align:center;padding:8px';
        note.textContent = 'Unlock this vehicle to purchase performance upgrades.';
        container.appendChild(note);
      }
    } else if (this.activeTab === 'customize') {
      const makeSwatches = (label, list, currentHex, onPick) => {
        const grp = document.createElement('div');
        grp.className = 'swatch-group';
        grp.innerHTML = `<span class="swatch-group-label">${label}</span><div class="swatch-row"></div>`;
        const row = grp.querySelector('.swatch-row');
        for (const item of list) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.title = item.name;
          btn.className = `color-swatch ${currentHex.toLowerCase() === item.hex.toLowerCase() ? 'active' : ''}`;
          btn.style.background = item.hex;
          btn.addEventListener('click', () => {
            this.game.audio.playClick();
            onPick(item.hex);
          });
          row.appendChild(btn);
        }
        return grp;
      };

      container.appendChild(
        makeSwatches('Body Paint', BODY_COLORS, custom.bodyColor, (hex) => {
          custom.bodyColor = hex;
          save.save();
          this.game.applyShowcaseCustomization(car.id);
          this.renderTab();
        })
      );

      container.appendChild(
        makeSwatches('Neon Underglow', UNDERGLOW_COLORS, custom.underglowColor, (hex) => {
          custom.underglowColor = hex;
          save.save();
          this.game.applyShowcaseCustomization(car.id);
          this.renderTab();
        })
      );

      container.appendChild(
        makeSwatches('Wheel Rims', WHEEL_COLORS, custom.wheelColor, (hex) => {
          custom.wheelColor = hex;
          save.save();
          this.game.applyShowcaseCustomization(car.id);
          this.renderTab();
        })
      );

      const finishGrp = document.createElement('div');
      finishGrp.className = 'swatch-group';
      finishGrp.innerHTML = `<span class="swatch-group-label">Paint Finish</span><div class="finish-grid"></div>`;
      const grid = finishGrp.querySelector('.finish-grid');
      for (const f of PAINT_FINISHES) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `preset-btn ${custom.paintFinish === f.id ? 'active' : ''}`;
        b.textContent = f.label;
        b.addEventListener('click', () => {
          this.game.audio.playClick();
          custom.paintFinish = f.id;
          save.save();
          this.game.applyShowcaseCustomization(car.id);
          this.renderTab();
        });
        grid.appendChild(b);
      }
      container.appendChild(finishGrp);
    } else if (this.activeTab === 'abilities') {
      for (const ab of SPECIAL_ABILITIES) {
        const owned = save.data.unlockedAbilities.includes(ab.id);
        const equipped = save.data.selectedAbility === ab.id;
        const canBuy = !owned && save.data.totalCredits >= ab.cost;
        const card = document.createElement('div');
        card.className = `ability-card ${equipped ? 'equipped' : ''}`;
        card.innerHTML = `
          <div class="ability-card-top">
            <span class="a-name">${ab.name}</span>
            <span class="tag-badge ${equipped ? 'green' : owned ? 'cyan' : 'amber'}">
              ${equipped ? 'ACTIVE' : owned ? 'OWNED' : `${formatNumber(ab.cost)} CR`}
            </span>
          </div>
          <div class="a-desc">${ab.desc}</div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:4px">
            <span style="font-size:0.75rem;color:var(--muted)">Cooldown: ${ab.cooldown}s &bull; Press [E]</span>
            <button class="cyber-btn small ${equipped ? '' : 'primary'}" type="button" ${equipped || (!owned && !canBuy) ? 'disabled' : ''}>
              ${equipped ? 'EQUIPPED' : owned ? 'EQUIP' : 'UNLOCK'}
            </button>
          </div>
        `;
        card.querySelector('button').addEventListener('click', () => {
          if (owned) {
            save.data.selectedAbility = ab.id;
            save.save();
            this.game.audio.playClick();
            this.renderTab();
          } else if (save.spendCredits(ab.cost)) {
            save.data.unlockedAbilities.push(ab.id);
            save.data.selectedAbility = ab.id;
            save.save();
            this.game.audio.playPurchase();
            this.refresh();
          }
        });
        container.appendChild(card);
      }
    }
  }

  show() {
    this.previewVehicleId = this.game.save.data.selectedVehicle;
    this.game.updateShowcaseVehicle(this.previewVehicleId);
    this.refresh();
    this.el.classList.add('active');
  }

  hide() {
    this.el.classList.remove('active');
  }
}
