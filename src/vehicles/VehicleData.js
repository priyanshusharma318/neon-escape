export const PAINT_FINISHES = [
  { id: 'metallic', label: 'Metallic', metalness: 0.78, roughness: 0.24, clearcoat: 0.7 },
  { id: 'gloss', label: 'Gloss', metalness: 0.22, roughness: 0.14, clearcoat: 1.0 },
  { id: 'matte', label: 'Matte', metalness: 0.18, roughness: 0.72, clearcoat: 0.0 },
  { id: 'chrome', label: 'Chrome', metalness: 0.96, roughness: 0.08, clearcoat: 0.9 },
];

export const BODY_COLORS = [
  { name: 'Cyber Cyan', hex: '#00c8ff' },
  { name: 'Obsidian', hex: '#1a1f2e' },
  { name: 'Neon Violet', hex: '#7b2cbf' },
  { name: 'Crimson Edge', hex: '#e62246' },
  { name: 'Hot Magenta', hex: '#ff2e93' },
  { name: 'Ghost White', hex: '#e8eeff' },
  { name: 'Solar Amber', hex: '#ff9500' },
  { name: 'Toxic Mint', hex: '#00e699' },
];

export const UNDERGLOW_COLORS = [
  { name: 'Electric Cyan', hex: '#00e5ff' },
  { name: 'Hot Pink', hex: '#ff2e93' },
  { name: 'Neon Purple', hex: '#9d4edd' },
  { name: 'Warning Red', hex: '#ff304f' },
  { name: 'Emerald', hex: '#26f0a5' },
  { name: 'Solar Gold', hex: '#ffaa2b' },
];

export const WHEEL_COLORS = [
  { name: 'Cyan Rim', hex: '#00e5ff' },
  { name: 'Stealth Dark', hex: '#283044' },
  { name: 'Hot Pink', hex: '#ff2e93' },
  { name: 'Alloy Silver', hex: '#c8d2ec' },
  { name: 'Gold Flux', hex: '#ffaa2b' },
];

export const SPECIAL_ABILITIES = [
  {
    id: 'emp',
    name: 'EMP BURST',
    cost: 0,
    cooldown: 16,
    duration: 2.2,
    color: '#00e5ff',
    desc: 'Emits a pulse wave that disables nearby police drones and slows interceptors.',
  },
  {
    id: 'phase',
    name: 'PHASE SHIFT',
    cost: 900,
    cooldown: 20,
    duration: 3.6,
    color: '#9d4edd',
    desc: 'Temporarily phases the chassis out of reality — immune to all collisions.',
  },
  {
    id: 'overcharge',
    name: 'OVERCHARGE',
    cost: 1500,
    cooldown: 18,
    duration: 5.0,
    color: '#ff2e93',
    desc: 'Locks nitro output to maximum with zero drain and boosted score multiplier.',
  },
];

export const UPGRADE_DEFS = [
  { id: 'engine', label: 'Engine', maxLevel: 5, baseCost: 220, stepCost: 240, desc: 'Raises top speed & base cruise velocity.' },
  { id: 'turbo', label: 'Turbo', maxLevel: 5, baseCost: 240, stepCost: 260, desc: 'Increases acceleration & gear punch.' },
  { id: 'tires', label: 'Tires', maxLevel: 5, baseCost: 200, stepCost: 220, desc: 'Sharpens steering & drift stability.' },
  { id: 'armor', label: 'Armor', maxLevel: 5, baseCost: 220, stepCost: 250, desc: 'Boosts max hull integrity & impact reduction.' },
  { id: 'nitro', label: 'Nitro System', maxLevel: 5, baseCost: 230, stepCost: 260, desc: 'Expands boost tank & recharge efficiency.' },
];

export const VEHICLES = [
  {
    id: 'phantom-x',
    name: 'PHANTOM X',
    role: 'STREET RUNNER',
    price: 0,
    description: 'Agile wedge coupe stolen from Sector 4. Built for tight traffic weaving.',
    defaultColor: '#00c8ff',
    defaultUnderglow: '#00e5ff',
    defaultWheel: '#00e5ff',
    defaultFinish: 'metallic',
    bodyStyle: 'wedge',
    // Stats (0..100 display scale, used to derive physics)
    stats: {
      topSpeed: 58,
      acceleration: 62,
      handling: 68,
      health: 58,
      nitro: 60,
    },
    dimensions: { width: 2.02, height: 1.05, length: 4.55 },
  },
  {
    id: 'volt-gt',
    name: 'VOLT GT',
    role: 'BALANCED GT',
    price: 1200,
    description: 'Wide-body grand tourer with reinforced alloy frame and twin-rail intakes.',
    defaultColor: '#7b2cbf',
    defaultUnderglow: '#9d4edd',
    defaultWheel: '#c8d2ec',
    defaultFinish: 'gloss',
    bodyStyle: 'gt',
    stats: {
      topSpeed: 68,
      acceleration: 66,
      handling: 72,
      health: 70,
      nitro: 68,
    },
    dimensions: { width: 2.16, height: 1.08, length: 4.7 },
  },
  {
    id: 'nightfury',
    name: 'NIGHTFURY',
    role: 'SPRINTER',
    price: 2200,
    description: 'Aggressive angular street interceptor tuned for brutal launch velocity.',
    defaultColor: '#e62246',
    defaultUnderglow: '#ff2e93',
    defaultWheel: '#ff2e93',
    defaultFinish: 'matte',
    bodyStyle: 'fury',
    stats: {
      topSpeed: 76,
      acceleration: 86,
      handling: 70,
      health: 64,
      nitro: 74,
    },
    dimensions: { width: 2.12, height: 1.02, length: 4.75 },
  },
  {
    id: 'cyclone-r',
    name: 'CYCLONE R',
    role: 'AERO SPEC',
    price: 3400,
    description: 'Active-aero track hypercar engineered for razor-sharp high-speed drift exits.',
    defaultColor: '#e8eeff',
    defaultUnderglow: '#00e5ff',
    defaultWheel: '#00e5ff',
    defaultFinish: 'gloss',
    bodyStyle: 'aero',
    stats: {
      topSpeed: 82,
      acceleration: 78,
      handling: 94,
      health: 68,
      nitro: 78,
    },
    dimensions: { width: 2.2, height: 0.96, length: 4.68 },
  },
  {
    id: 'ghost-rs',
    name: 'GHOST RS',
    role: 'NITRO PROTOTYPE',
    price: 4800,
    description: 'Long-tail plasma prototype packing dual cryogenic boost chambers.',
    defaultColor: '#1a1f2e',
    defaultUnderglow: '#26f0a5',
    defaultWheel: '#ffaa2b',
    defaultFinish: 'chrome',
    bodyStyle: 'longtail',
    stats: {
      topSpeed: 88,
      acceleration: 86,
      handling: 82,
      health: 76,
      nitro: 96,
    },
    dimensions: { width: 2.14, height: 0.98, length: 4.95 },
  },
  {
    id: 'sentinel-breaker',
    name: 'SENTINEL BREAKER',
    role: 'APEX MACHINE',
    price: 7500,
    description: 'Experimental anti-lockdown hyperframe. Armored, relentless, untouchable.',
    defaultColor: '#ff2e93',
    defaultUnderglow: '#00e5ff',
    defaultWheel: '#ffaa2b',
    defaultFinish: 'metallic',
    bodyStyle: 'apex',
    stats: {
      topSpeed: 96,
      acceleration: 94,
      handling: 92,
      health: 96,
      nitro: 94,
    },
    dimensions: { width: 2.26, height: 1.04, length: 4.9 },
  },
];

export function getVehicleById(id) {
  return VEHICLES.find((v) => v.id === id) || VEHICLES[0];
}

export function getUpgradeCost(upgradeId, currentLevel) {
  const def = UPGRADE_DEFS.find((u) => u.id === upgradeId);
  if (!def || currentLevel >= def.maxLevel) return null;
  return def.baseCost + currentLevel * def.stepCost;
}

export function computeVehicleStats(vehicle, upgrades = {}) {
  const e = upgrades.engine || 0;
  const t = upgrades.turbo || 0;
  const tr = upgrades.tires || 0;
  const a = upgrades.armor || 0;
  const n = upgrades.nitro || 0;

  return {
    topSpeed: Math.min(100, vehicle.stats.topSpeed + e * 4.5),
    acceleration: Math.min(100, vehicle.stats.acceleration + t * 5),
    handling: Math.min(100, vehicle.stats.handling + tr * 5),
    health: Math.min(100, vehicle.stats.health + a * 6),
    nitro: Math.min(100, vehicle.stats.nitro + n * 5.5),
  };
}

export function computeVehiclePhysics(vehicle, upgrades = {}) {
  const s = computeVehicleStats(vehicle, upgrades);
  return {
    baseSpeed: 38 + (s.topSpeed / 100) * 16,         // m/s cruise (~137–194 km/h)
    maxSpeed: 54 + (s.topSpeed / 100) * 28,          // m/s throttle (~194–295 km/h)
    nitroSpeedBonus: 20 + (s.nitro / 100) * 16,      // extra m/s on nitro
    accelRate: 18 + (s.acceleration / 100) * 22,     // m/s^2
    brakeRate: 36,
    steerSpeed: 13.5 + (s.handling / 100) * 8.5,     // lateral m/s
    driftMultiplier: 1.24 + (s.handling / 100) * 0.16,
    maxHealth: Math.round(100 + (upgrades.armor || 0) * 16 + ((vehicle.stats.health - 58) * 0.9)),
    damageScale: 1 - (upgrades.armor || 0) * 0.08,
    maxNitro: 100 + (upgrades.nitro || 0) * 18 + (vehicle.stats.nitro - 60) * 0.6,
    nitroDrain: 24 - (upgrades.nitro || 0) * 1.6,
    nitroRegenPerNearMiss: 16 + (upgrades.nitro || 0) * 2.2,
  };
}
