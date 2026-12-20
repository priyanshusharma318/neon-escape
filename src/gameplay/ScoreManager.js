/**
 * Tracks score, distance, survival timer, combo multiplier, near misses, and run credits.
 */
export class ScoreManager {
  constructor() {
    this.reset();
  }

  reset() {
    this.score = 0;
    this.distance = 0;
    this.duration = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.nearMisses = 0;
    this.chipsCollected = 0;
    this.creditsEarned = 0;
  }

  update(dt, speed, wantedLevel, overdriveActive) {
    this.duration += dt;
    const distDelta = speed * dt;
    this.distance += distDelta;

    const mult = this.combo * (overdriveActive ? 2 : 1) * (1 + (wantedLevel - 1) * 0.2);
    this.score += distDelta * 2.2 * mult;

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 1;
      }
    }
    return distDelta;
  }

  registerNearMiss() {
    this.nearMisses++;
    this.combo = Math.min(10, this.combo + 1);
    this.comboTimer = 4.2;
    const bonus = Math.round(150 * this.combo);
    this.score += bonus;
    this.creditsEarned += 8;
    return { bonus, combo: this.combo };
  }

  registerChip() {
    this.chipsCollected++;
    const value = 25;
    this.creditsEarned += value;
    this.score += 100 * this.combo;
    return value;
  }

  addBonusScore(pts) {
    this.score += pts * this.combo;
  }

  finalizeRunCredits() {
    const distanceBonus = Math.floor(this.distance / 25);
    const total = this.creditsEarned + distanceBonus;
    this.creditsEarned = total;
    return total;
  }
}
