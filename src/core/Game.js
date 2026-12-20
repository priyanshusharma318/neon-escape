import { AudioManager } from './AudioManager.js';
import { GameLoop } from './GameLoop.js';
import { InputManager } from './InputManager.js';
import { SaveManager } from './SaveManager.js';
import { SceneManager } from './SceneManager.js';
import { CityGenerator, ZONES, getZoneForDistance } from '../environment/CityGenerator.js';
import { RoadManager } from '../environment/RoadManager.js';
import { WeatherSystem } from '../environment/WeatherSystem.js';
import { ParticleSystem } from '../effects/ParticleSystem.js';
import { ScreenEffects } from '../effects/ScreenEffects.js';
import { CollisionSystem } from '../gameplay/CollisionSystem.js';
import { MissionManager } from '../gameplay/MissionManager.js';
import { PlayerVehicle } from '../gameplay/PlayerVehicle.js';
import { PoliceAI } from '../gameplay/PoliceAI.js';
import { PowerUpManager } from '../gameplay/PowerUpManager.js';
import { ScoreManager } from '../gameplay/ScoreManager.js';
import { TrafficManager } from '../gameplay/TrafficManager.js';
import { WantedSystem } from '../gameplay/WantedSystem.js';
import { SPECIAL_ABILITIES, getVehicleById } from '../vehicles/VehicleData.js';
import { VehicleManager } from '../vehicles/VehicleManager.js';
import { GameHUD } from '../ui/GameHUD.js';
import { GameOver } from '../ui/GameOver.js';
import { Garage } from '../ui/Garage.js';
import { Leaderboard } from '../ui/Leaderboard.js';
import { MainMenu } from '../ui/MainMenu.js';
import { Missions } from '../ui/Missions.js';
import { PauseMenu } from '../ui/PauseMenu.js';
import { Settings } from '../ui/Settings.js';
import { damp } from '../utils/MathUtils.js';

export class Game {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.fxCanvas = document.getElementById('fx-canvas');
    this.uiRoot = document.getElementById('ui-root');

    this.save = new SaveManager();
    document.body.classList.toggle('reduced-motion', !!this.save.data.settings.reducedMotion);

    const quality = this.save.data.settings.graphics || 'high';
    this.sceneManager = new SceneManager(this.canvas, quality);
    this.audio = new AudioManager(this.save);
    this.input = new InputManager(this.save);
    this.vehicleManager = new VehicleManager();

    this.road = new RoadManager(this.sceneManager.scene);
    this.city = new CityGenerator(this.sceneManager.scene, quality);
    this.weather = new WeatherSystem(this.sceneManager.scene, quality);
    this.particles = new ParticleSystem(this.sceneManager.scene, quality);
    this.screenFx = new ScreenEffects(this.fxCanvas, this.save);

    this.traffic = new TrafficManager(this.sceneManager.scene, this.vehicleManager);
    this.police = new PoliceAI(this.sceneManager.scene, this.vehicleManager);
    this.powerups = new PowerUpManager(this.sceneManager.scene);
    this.collisions = new CollisionSystem();
    this.wanted = new WantedSystem();
    this.score = new ScoreManager();
    this.missions = new MissionManager(this.save);

    // Player & showcase vehicle mesh
    this.currentCarMesh = null;
    this.player = null;
    this.showcaseVehicleId = this.save.data.selectedVehicle;
    this.buildActiveCarMesh(this.showcaseVehicleId);

    // State machine: 'menu' | 'garage' | 'missions' | 'leaderboard' | 'settings' | 'playing' | 'paused' | 'dying' | 'gameover'
    this.mode = 'menu';
    this.currentZone = ZONES[0];
    this.zone5Time = 0;
    this.abilityCooldown = 0;
    this.shakeIntensity = 0;
    this.showcaseAngle = 0.55;
    this.deathTimer = 0;
    this._missionCheckTimer = 0;

    // UI Screens
    this.screens = {
      menu: new MainMenu(this.uiRoot, this),
      garage: new Garage(this.uiRoot, this),
      missions: new Missions(this.uiRoot, this),
      leaderboard: new Leaderboard(this.uiRoot, this),
      settings: new Settings(this.uiRoot, this),
      hud: new GameHUD(this.uiRoot, this),
      pause: new PauseMenu(this.uiRoot, this),
      gameover: new GameOver(this.uiRoot, this),
    };

    // Wire pause / ability callbacks
    this.input.onPauseToggle = () => {
      if (this.mode === 'playing' || this.mode === 'paused') {
        this.togglePause();
      }
    };
    this.input.onAbilityTrigger = () => {
      if (this.mode === 'playing') {
        this.triggerAbility();
      }
    };

    // Main loop
    this.loop = new GameLoop(
      (dt, rawDt) => this.update(dt, rawDt),
      () => this.sceneManager.render()
    );

    // Initial atmosphere & menu
    this.applyZone(ZONES[0], true);
    this.showScreen('menu');
    this.loop.start();
  }

  buildActiveCarMesh(vehicleId) {
    if (this.currentCarMesh) {
      this.sceneManager.scene.remove(this.currentCarMesh);
    }
    const def = getVehicleById(vehicleId);
    const custom = this.save.data.customization[vehicleId] || {};
    const upgrades = this.save.data.upgrades[vehicleId] || {};
    this.currentCarMesh = this.vehicleManager.buildPlayerVehicle(def, custom);
    this.sceneManager.scene.add(this.currentCarMesh);
    if (!this.player) {
      this.player = new PlayerVehicle(def, upgrades, this.currentCarMesh);
    } else {
      this.player.setMesh(this.currentCarMesh, def, upgrades);
    }
  }

  updateShowcaseVehicle(vehicleId) {
    this.showcaseVehicleId = vehicleId;
    this.buildActiveCarMesh(vehicleId);
  }

  applyShowcaseCustomization(vehicleId) {
    if (vehicleId !== this.showcaseVehicleId || !this.currentCarMesh) return;
    const custom = this.save.data.customization[vehicleId] || {};
    this.vehicleManager.applyCustomization(this.currentCarMesh, custom);
  }

  applyGraphicsQuality(quality) {
    this.sceneManager.setQuality(quality);
  }

  showScreen(name, payload = null) {
    for (const s of Object.values(this.screens)) {
      s.hide();
    }

    if (name === 'playing') {
      this.mode = 'playing';
      this.input.gameplayActive = true;
      this.screens.hud.show();
    } else if (name === 'paused') {
      this.mode = 'paused';
      this.input.gameplayActive = false;
      this.screens.hud.show();
      this.screens.pause.show();
    } else if (name === 'gameover') {
      this.mode = 'gameover';
      this.input.gameplayActive = false;
      this.screens.gameover.show(payload);
    } else {
      this.mode = name;
      this.input.gameplayActive = false;
      this.loop.timeScale = 1.0;
      this.traffic.reset();
      this.police.reset();
      this.powerups.reset();
      this.particles.reset();
      this.applyZone(ZONES[0], true);
      if (this.currentCarMesh) {
        this.currentCarMesh.visible = true;
        this.currentCarMesh.position.set(0, 0, 0);
        if (this.currentCarMesh.userData.shieldMesh) {
          this.currentCarMesh.userData.shieldMesh.visible = false;
        }
        if (this.currentCarMesh.userData.flames) {
          for (const f of this.currentCarMesh.userData.flames) f.visible = false;
        }
        if (this.currentCarMesh.userData.bodyMat) {
          this.currentCarMesh.userData.bodyMat.transparent = false;
          this.currentCarMesh.userData.bodyMat.opacity = 1.0;
        }
      }
      if (this.screens[name]) this.screens[name].show();
    }
  }

  startGame() {
    this.audio.unlock();
    this.loop.timeScale = 1.0;

    // Ensure equipped vehicle & upgrades are loaded
    const selectedId = this.save.data.selectedVehicle;
    this.showcaseVehicleId = selectedId;
    this.buildActiveCarMesh(selectedId);

    this.road.reset();
    this.city.reset();
    this.traffic.reset();
    this.police.reset();
    this.powerups.reset();
    this.particles.reset();
    this.wanted.reset();
    this.score.reset();
    this.missions.startRun();
    this.player.reset();

    this.zone5Time = 0;
    this.abilityCooldown = 0;
    this.shakeIntensity = 0;
    this.deathTimer = 0;
    this.currentZone = ZONES[0];
    this.applyZone(ZONES[0], true);

    this.save.data.missionStats.totalRuns++;
    this.save.save();

    this.showScreen('playing');
    this.screens.hud.pushCallout('ESCAPE NEO TOKYO', 'zone');
    this.screens.hud.update(this._buildHudState(0), true);
  }

  togglePause() {
    if (this.mode === 'playing') {
      this.showScreen('paused');
    } else if (this.mode === 'paused') {
      this.showScreen('playing');
    }
  }

  triggerAbility() {
    if (this.mode !== 'playing' || this.abilityCooldown > 0) return;
    const abilityId = this.save.data.selectedAbility || 'emp';
    const def = SPECIAL_ABILITIES.find((a) => a.id === abilityId) || SPECIAL_ABILITIES[0];
    this.abilityCooldown = def.cooldown;
    this.audio.playAbility(def.id);

    if (def.id === 'emp') {
      const count = this.police.disableByEMP(this.player.x);
      this.particles.triggerEMP(this.player.x, 0);
      this.screenFx.triggerEMP();
      this.addShake(0.45);
      this.screens.hud.pushCallout(
        count > 0 ? `EMP BURST // ${count} DISABLED` : 'EMP BURST ACTIVE',
        'near-miss'
      );
    } else if (def.id === 'phase') {
      this.player.phaseTimer = def.duration;
      this.screens.hud.pushCallout('PHASE SHIFT ENGAGED', 'near-miss');
    } else if (def.id === 'overcharge') {
      this.player.overchargeTimer = def.duration;
      this.player.nitro = this.player.physics.maxNitro;
      this.screens.hud.pushCallout('OVERCHARGE MAXIMUM', 'zone');
    }
  }

  addShake(amount) {
    if (this.save.data.settings.reducedShake) {
      amount *= 0.25;
    }
    this.shakeIntensity = Math.min(1.4, this.shakeIntensity + amount);
  }

  applyZone(zone, instant = false) {
    this.currentZone = zone;
    this.road.setZoneColors(zone.accentColor, zone.secondaryColor);
    this.city.setZoneTheme(zone);
    this.weather.setZoneStyle(zone.accentColor, zone.rainOpacity);
    this.sceneManager.applyZoneAtmosphere(zone, instant ? 1.0 : 0.08);
  }

  _buildHudState() {
    const abId = this.save.data.selectedAbility || 'emp';
    const abDef = SPECIAL_ABILITIES.find((a) => a.id === abId) || SPECIAL_ABILITIES[0];
    return {
      score: this.score.score,
      distance: this.score.distance,
      duration: this.score.duration,
      zoneIndex: this.currentZone.id,
      zoneName: this.currentZone.name,
      runCredits: this.score.creditsEarned,
      speedKmh: this.player.getSpeedKmh(),
      gear: this.player.getGear(),
      nitroRatio: this.player.getNitroRatio(),
      healthRatio: this.player.getHealthRatio(),
      wantedLevel: this.wanted.level,
      wantedLabel: this.wanted.getStatusLabel(),
      combo: this.score.combo,
      shieldTimer: this.player.shieldTimer,
      overdriveTimer: this.player.overdriveTimer,
      phaseTimer: this.player.phaseTimer,
      overchargeActive: this.player.overchargeTimer > 0,
      abilityName: abDef.name,
      abilityCooldown: this.abilityCooldown,
      fps: this.loop.fps,
    };
  }

  _triggerCrash(rawDmg, x, z, source) {
    const applied = this.player.applyDamage(rawDmg);
    this.particles.emitSparks(x, 0.75, Math.min(1, z * 0.5), applied > 0 ? 22 : 10);

    if (applied <= 0) {
      // Blocked by Shield / Phase Shift
      this.audio.playTone(680, 0.1, 'sine', 0.12, 980);
      return;
    }

    this.audio.playCrash(Math.min(1.3, rawDmg / 18));
    this.addShake(Math.min(1.1, rawDmg / 22));
    this.screenFx.triggerDamage(Math.min(0.95, rawDmg / 25));

    // Drop speed slightly on heavy crash
    this.player.speed = Math.max(24, this.player.speed * (source === 'roadblock' ? 0.68 : 0.84));
    this.score.combo = 1;
    this.score.comboTimer = 0;

    if (source === 'roadblock') {
      this.screens.hud.pushCallout('ROADBLOCK IMPACT', 'warning');
    } else if (source === 'drone') {
      this.screens.hud.pushCallout('EMP PULSE HIT', 'warning');
    } else if (this.player.getHealthRatio() < 0.32) {
      this.screens.hud.pushCallout('CRITICAL DAMAGE', 'warning');
    }

    if (this.player.health <= 0 && this.mode === 'playing') {
      this.mode = 'dying';
      this.deathTimer = 1.25;
      this.loop.timeScale = 0.25;
      this.audio.playGameOver();
      this.particles.emitSparks(this.player.x, 0.9, 0, 40);
      this.screenFx.triggerDamage(1.0);
    }
  }

  _finalizeGameOver() {
    this.loop.timeScale = 1.0;
    const totalRunCredits = this.score.finalizeRunCredits();
    const d = this.save.data;

    // Final mission check
    this.missions.evaluate(
      {
        duration: this.score.duration,
        distance: this.score.distance,
        maxWanted: this.wanted.maxLevelReached,
        wanted5Time: this.wanted.timeAtLevel5,
        zone5Time: this.zone5Time,
        vehicleId: d.selectedVehicle,
      },
      (m) => {
        this.audio.playMissionComplete();
      }
    );

    d.totalCredits += totalRunCredits;
    if (this.score.score > d.highScore) d.highScore = Math.floor(this.score.score);
    if (this.score.distance > d.bestDistance) d.bestDistance = Math.floor(this.score.distance);
    this.save.save();

    const carDef = getVehicleById(d.selectedVehicle);
    this.showScreen('gameover', {
      score: this.score.score,
      distance: this.score.distance,
      duration: this.score.duration,
      maxSpeedKmh: Math.round(this.player.maxSpeedReached * 3.6),
      nearMisses: this.score.nearMisses,
      unitsAvoided: this.police.unitsAvoided,
      creditsEarned: totalRunCredits,
      maxWanted: this.wanted.maxLevelReached,
      vehicleName: carDef.name,
      completedMissions: this.missions.newlyCompletedThisRun,
    });
  }

  update(dt, rawDt) {
    const cam = this.sceneManager.camera;

    // ---- MENU / GARAGE / SUBSCREENS SHOWCASE ----
    if (
      this.mode === 'menu' ||
      this.mode === 'garage' ||
      this.mode === 'missions' ||
      this.mode === 'leaderboard' ||
      this.mode === 'settings'
    ) {
      this.road.update(14 * rawDt, 0);
      this.city.update(14 * rawDt);
      this.weather.update(rawDt, 16);
      this.showcaseAngle += rawDt * (this.mode === 'garage' ? 0.42 : 0.24);

      if (this.currentCarMesh) {
        this.currentCarMesh.rotation.y = this.showcaseAngle;
        this.currentCarMesh.rotation.z = 0;
        this.currentCarMesh.position.y = Math.sin(performance.now() * 0.002) * 0.03;
      }

      if (this.mode === 'menu') {
        // Position camera so vehicle sits dramatically on the RIGHT side
        cam.position.x = damp(cam.position.x, -2.6, 4, rawDt);
        cam.position.y = damp(cam.position.y, 2.55, 4, rawDt);
        cam.position.z = damp(cam.position.z, 7.6, 4, rawDt);
        cam.lookAt(-1.6, 0.85, 0);
      } else {
        // Center showcase for Garage
        cam.position.x = damp(cam.position.x, 0, 4, rawDt);
        cam.position.y = damp(cam.position.y, 2.6, 4, rawDt);
        cam.position.z = damp(cam.position.z, 7.2, 4, rawDt);
        cam.lookAt(0, 0.72, 0);
      }
      cam.fov = damp(cam.fov, 54, 4, rawDt);
      cam.updateProjectionMatrix();

      this.audio.updateContinuous({ active: false, dt: rawDt });
      this.screenFx.render(rawDt, { active: false });
      return;
    }

    // ---- PAUSED ----
    if (this.mode === 'paused') {
      this.audio.updateContinuous({ active: false, dt: rawDt });
      return;
    }

    // ---- SLOW-MOTION DEATH TRANSITION ----
    if (this.mode === 'dying') {
      this.deathTimer -= rawDt;
      const distDelta = this.player.speed * dt;
      this.road.update(distDelta, this.currentZone.id);
      this.city.update(distDelta);
      this.weather.update(dt, this.player.speed);
      this.particles.update(dt, this.player.speed);
      this.audio.updateContinuous({ active: false, dt: rawDt });
      this.screenFx.render(rawDt, { active: true, healthRatio: 0, speedRatio: 0.4 });
      if (this.deathTimer <= 0) {
        this._finalizeGameOver();
      }
      return;
    }

    if (this.mode === 'gameover') {
      this.audio.updateContinuous({ active: false, dt: rawDt });
      this.screenFx.render(rawDt, { active: false });
      return;
    }

    // ---- ACTIVE GAMEPLAY ----
    const inputState = this.input.getState();
    const sens = this.save.data.settings.sensitivity || 1.0;

    this.abilityCooldown = Math.max(0, this.abilityCooldown - dt);
    this.player.update(dt, inputState, sens, this.wanted.level, this.particles);

    // Distance, score, zones
    const distDelta = this.score.update(
      dt,
      this.player.speed,
      this.wanted.level,
      this.player.overdriveTimer > 0
    );

    const newZone = getZoneForDistance(this.score.distance);
    if (newZone.id !== this.currentZone.id) {
      this.applyZone(newZone, false);
      this.screens.hud.pushCallout(`ZONE ${newZone.id + 1}: ${newZone.name}`, 'zone');
    } else {
      this.sceneManager.applyZoneAtmosphere(this.currentZone, dt * 1.4);
    }
    if (this.currentZone.id === 4) {
      this.zone5Time += dt;
    }

    // World scrolling
    this.road.update(distDelta, this.currentZone.id);
    this.city.update(distDelta);
    this.weather.update(dt, this.player.speed);
    this.particles.update(dt, this.player.speed);

    // Traffic & Police AI
    this.traffic.update(dt, this.player.speed, this.currentZone);
    const wantedUp = this.wanted.update(dt, this.player.getSpeedKmh());
    if (wantedUp) {
      this.audio.playWantedUp();
      this.screens.hud.pushCallout(
        `WANTED LV.${this.wanted.level}: ${this.wanted.getStatusLabel()}`,
        'warning'
      );
    }

    const sirenLevel = this.police.update(dt, this.player, this.wanted.level, {
      onDroneAlert: () => {
        this.audio.playDroneAlert();
        this.screens.hud.pushCallout('DRONE SCANNER DETECTED', 'warning');
      },
    });

    // Power-ups & Collectibles
    this.powerups.update(dt, this.player, this.traffic.active, (item) => {
      this.audio.playPickup(item.type);
      this.particles.emitPickup(item.x, 1.0, item.z, item.color);
      this.screenFx.triggerPickup(`#${item.color.toString(16).padStart(6, '0')}`);

      if (item.type === 'credit') {
        const val = this.score.registerChip();
        this.missions.recordChip();
        this.screens.hud.pushCallout(`+${val} CR`, 'near-miss');
      } else if (item.type === 'nitro') {
        this.player.addNitro(45);
        this.screens.hud.pushCallout('NITRO REFILLED', 'near-miss');
      } else if (item.type === 'repair') {
        this.player.heal(32);
        this.screens.hud.pushCallout('HULL REPAIRED', 'mission');
      } else if (item.type === 'shield') {
        this.player.shieldTimer = 6.5;
        this.screens.hud.pushCallout('SHIELD ACTIVE', 'near-miss');
      } else if (item.type === 'overdrive') {
        this.player.overdriveTimer = 5.5;
        this.score.addBonusScore(250);
        this.screens.hud.pushCallout('OVERDRIVE 2x SCORE', 'zone');
      }
    });

    // Collisions & Near Misses
    this.collisions.checkAll(this.player, this.traffic, this.police, {
      onCrash: (rawDmg, x, z, src) => this._triggerCrash(rawDmg, x, z, src),
      onNearMiss: (side) => {
        const { bonus, combo } = this.score.registerNearMiss();
        this.player.addNitro(this.player.physics.nitroRegenPerNearMiss);
        this.wanted.addHeat(1.8);
        this.missions.recordNearMiss();
        this.audio.playNearMiss(combo);
        this.screenFx.triggerNearMiss(side);
        this.screens.hud.pushCallout(`NEAR MISS +${bonus} (x${combo})`, 'near-miss');
      },
    });

    // Periodic mission completion check during run
    this._missionCheckTimer -= rawDt;
    if (this._missionCheckTimer <= 0) {
      this._missionCheckTimer = 1.0;
      this.missions.evaluate(
        {
          duration: this.score.duration,
          distance: this.score.distance,
          maxWanted: this.wanted.maxLevelReached,
          wanted5Time: this.wanted.timeAtLevel5,
          zone5Time: this.zone5Time,
          vehicleId: this.save.data.selectedVehicle,
        },
        (m) => {
          this.audio.playMissionComplete();
          this.screens.hud.pushCallout(`MISSION COMPLETE: ${m.title}`, 'mission');
        }
      );
    }

    // Dynamic chase camera with speed-dependent FOV & impact shake
    this.shakeIntensity = Math.max(0, this.shakeIntensity - rawDt * 2.8);
    const sx = (Math.random() - 0.5) * this.shakeIntensity * 0.65;
    const sy = (Math.random() - 0.5) * this.shakeIntensity * 0.5;
    const speedRatio = this.player.getSpeedRatio();
    const targetFov = 60 + speedRatio * 14 + (this.player.isNitroActive ? 8 : 0);

    cam.position.x = damp(cam.position.x, this.player.x * 0.62, 7.5, dt) + sx;
    cam.position.y = damp(cam.position.y, 4.15 - (this.player.isNitroActive ? 0.35 : 0), 6, dt) + sy;
    cam.position.z = damp(cam.position.z, 9.6 + (this.player.isNitroActive ? 0.9 : 0), 5, dt);
    cam.lookAt(this.player.x * 0.85, 1.05, -24);
    cam.fov = damp(cam.fov, targetFov, 6, dt);
    cam.updateProjectionMatrix();

    // Local point light tracks car
    this.sceneManager.playerGlowLight.position.set(this.player.x, 2.2, 1.4);
    this.sceneManager.playerGlowLight.color.setHex(
      this.player.isNitroActive ? 0x00e5ff : this.currentZone.accentColor
    );

    // Continuous Web Audio
    this.audio.updateContinuous({
      active: true,
      speedRatio,
      nitro: this.player.isNitroActive || this.player.overdriveTimer > 0,
      drifting: this.player.isDrifting,
      sirenLevel,
      wanted: this.wanted.level,
      dt: rawDt,
    });

    // Screen Overlay FX
    this.screenFx.render(rawDt, {
      active: true,
      speedRatio,
      nitro: this.player.isNitroActive,
      healthRatio: this.player.getHealthRatio(),
      phaseActive: this.player.phaseTimer > 0,
      overdriveActive: this.player.overdriveTimer > 0,
    });

    // Update HUD
    this.screens.hud.update(this._buildHudState());
  }

  dispose() {
    this.loop.dispose();
    this.input.dispose();
    this.audio.dispose();
    this.weather.dispose();
    this.particles.dispose();
    this.screenFx.dispose();
    this.sceneManager.dispose();
  }
}
