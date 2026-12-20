import { VEHICLES } from '../vehicles/VehicleData.js';

const STORAGE_KEY = 'neon_escape_save_v1';

function createDefaultSave() {
  const customization = {};
  const upgrades = {};
  for (const v of VEHICLES) {
    customization[v.id] = {
      bodyColor: v.defaultColor,
      underglowColor: v.defaultUnderglow,
      wheelColor: v.defaultWheel,
      paintFinish: v.defaultFinish,
    };
    upgrades[v.id] = {
      engine: 0,
      turbo: 0,
      tires: 0,
      armor: 0,
      nitro: 0,
    };
  }

  return {
    version: 1,
    highScore: 0,
    bestDistance: 0,
    totalCredits: 500,
    unlockedVehicles: ['phantom-x'],
    selectedVehicle: 'phantom-x',
    unlockedAbilities: ['emp'],
    selectedAbility: 'emp',
    customization,
    upgrades,
    completedMissions: [],
    missionStats: {
      totalCreditsCollected: 0,
      totalNearMisses: 0,
      maxWantedReached: 1,
      bestSurvivalTime: 0,
      totalRuns: 0,
      bestWanted5Time: 0,
      bestPhantomDistance: 0,
      bestZone5Time: 0,
    },
    leaderboard: [],
    settings: {
      playerName: 'RUNNER',
      graphics: 'high',
      masterVolume: 0.75,
      musicVolume: 0.55,
      sfxVolume: 0.85,
      muted: false,
      sensitivity: 1.0,
      reducedShake: false,
      reducedMotion: false,
      tiltSteering: false,
      showFps: false,
    },
  };
}

export class SaveManager {
  constructor() {
    this.data = this.load();
  }

  load() {
    const defaults = createDefaultSave();
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return defaults;

      const merged = {
        ...defaults,
        ...parsed,
        missionStats: {
          ...defaults.missionStats,
          ...(parsed.missionStats && typeof parsed.missionStats === 'object' ? parsed.missionStats : {}),
        },
        settings: {
          ...defaults.settings,
          ...(parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : {}),
        },
        customization: { ...defaults.customization },
        upgrades: { ...defaults.upgrades },
      };

      // Validate arrays
      merged.unlockedVehicles = Array.isArray(parsed.unlockedVehicles)
        ? parsed.unlockedVehicles.filter((id) => VEHICLES.some((v) => v.id === id))
        : ['phantom-x'];
      if (!merged.unlockedVehicles.includes('phantom-x')) {
        merged.unlockedVehicles.unshift('phantom-x');
      }
      if (!merged.unlockedVehicles.includes(merged.selectedVehicle)) {
        merged.selectedVehicle = 'phantom-x';
      }

      merged.unlockedAbilities = Array.isArray(parsed.unlockedAbilities)
        ? parsed.unlockedAbilities.filter((id) => ['emp', 'phase', 'overcharge'].includes(id))
        : ['emp'];
      if (!merged.unlockedAbilities.includes('emp')) {
        merged.unlockedAbilities.unshift('emp');
      }
      if (!merged.unlockedAbilities.includes(merged.selectedAbility)) {
        merged.selectedAbility = 'emp';
      }

      merged.completedMissions = Array.isArray(parsed.completedMissions)
        ? parsed.completedMissions.filter((id) => typeof id === 'string')
        : [];

      merged.leaderboard = Array.isArray(parsed.leaderboard)
        ? parsed.leaderboard
            .filter((e) => e && typeof e.score === 'number' && Number.isFinite(e.score))
            .slice(0, 10)
        : [];

      // Validate per-vehicle objects
      for (const v of VEHICLES) {
        if (parsed.customization && parsed.customization[v.id]) {
          merged.customization[v.id] = {
            ...defaults.customization[v.id],
            ...parsed.customization[v.id],
          };
        }
        if (parsed.upgrades && parsed.upgrades[v.id]) {
          const u = parsed.upgrades[v.id];
          merged.upgrades[v.id] = {
            engine: Math.max(0, Math.min(5, Number(u.engine) || 0)),
            turbo: Math.max(0, Math.min(5, Number(u.turbo) || 0)),
            tires: Math.max(0, Math.min(5, Number(u.tires) || 0)),
            armor: Math.max(0, Math.min(5, Number(u.armor) || 0)),
            nitro: Math.max(0, Math.min(5, Number(u.nitro) || 0)),
          };
        }
      }

      // Sanitize numbers
      merged.highScore = Math.max(0, Number(merged.highScore) || 0);
      merged.bestDistance = Math.max(0, Number(merged.bestDistance) || 0);
      merged.totalCredits = Math.max(0, Math.floor(Number(merged.totalCredits) || 0));

      return merged;
    } catch {
      return defaults;
    }
  }

  save() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore quota / privacy mode errors gracefully
    }
  }

  resetProgress() {
    const keepSettings = { ...this.data.settings };
    this.data = createDefaultSave();
    this.data.settings = keepSettings;
    this.save();
  }

  addCredits(amount) {
    this.data.totalCredits = Math.max(0, Math.floor(this.data.totalCredits + amount));
    this.save();
  }

  spendCredits(amount) {
    if (this.data.totalCredits < amount) return false;
    this.data.totalCredits = Math.floor(this.data.totalCredits - amount);
    this.save();
    return true;
  }

  recordLeaderboardEntry(entry) {
    const cleanName = String(entry.name || this.data.settings.playerName || 'RUNNER')
      .trim()
      .toUpperCase()
      .slice(0, 12) || 'RUNNER';

    const record = {
      name: cleanName,
      score: Math.floor(entry.score),
      distance: Math.floor(entry.distance),
      duration: Math.floor(entry.duration),
      vehicle: entry.vehicle || 'PHANTOM X',
      wanted: entry.wanted || 1,
      date: new Date().toISOString().slice(0, 10),
    };

    this.data.leaderboard.push(record);
    this.data.leaderboard.sort((a, b) => b.score - a.score);
    this.data.leaderboard = this.data.leaderboard.slice(0, 10);
    this.save();
    return this.data.leaderboard;
  }
}
