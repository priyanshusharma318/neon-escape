/**
 * Five-level SENTINEL Wanted System escalating from basic pursuit to full lockdown.
 */
export class WantedSystem {
  constructor() {
    this.reset();
  }

  reset() {
    this.heat = 0;
    this.level = 1;
    this.maxLevelReached = 1;
    this.timeAtLevel5 = 0;
  }

  addHeat(amount) {
    this.heat += amount;
  }

  update(dt, speedKmh) {
    // Heat grows with survival time + aggressive high-speed driving
    const speedFactor = speedKmh > 210 ? 1.45 : speedKmh > 165 ? 1.15 : 0.9;
    this.heat += dt * speedFactor;

    let newLevel = 1;
    if (this.heat >= 145) newLevel = 5;
    else if (this.heat >= 95) newLevel = 4;
    else if (this.heat >= 52) newLevel = 3;
    else if (this.heat >= 20) newLevel = 2;

    const leveledUp = newLevel > this.level;
    this.level = newLevel;
    this.maxLevelReached = Math.max(this.maxLevelReached, this.level);

    if (this.level === 5) {
      this.timeAtLevel5 += dt;
    }

    return leveledUp;
  }

  getStatusLabel() {
    switch (this.level) {
      case 1:
        return 'PURSUIT DETECTED';
      case 2:
        return 'BACKUP DISPATCHED';
      case 3:
        return 'DRONES DEPLOYED';
      case 4:
        return 'ROADBLOCKS & ELITES';
      case 5:
        return 'SENTINEL LOCKDOWN';
      default:
        return 'EVADING';
    }
  }
}
