import { ROAD_HALF_BOUND } from '../environment/RoadManager.js';
import { clamp, damp } from '../utils/MathUtils.js';
import { computeVehiclePhysics } from '../vehicles/VehicleData.js';

/**
 * Handles player vehicle movement, inertia, drifting, nitro, damage,
 * shield/phase/overcharge buffs, and visual lean/wheel animations.
 */
export class PlayerVehicle {
  constructor(vehicleDef, upgrades, mesh) {
    this.vehicleDef = vehicleDef;
    this.upgrades = upgrades;
    this.physics = computeVehiclePhysics(vehicleDef, upgrades);
    this.mesh = mesh;

    this.x = 0;
    this.vx = 0;
    this.speed = this.physics.baseSpeed;
    this.maxSpeedReached = 0;
    this.health = this.physics.maxHealth;
    this.nitro = this.physics.maxNitro;
    this.isNitroActive = false;
    this.isDrifting = false;
    this.steerAngle = 0;
    this.bodyRoll = 0;
    this.bodyYaw = 0;

    this.invulnTimer = 0;
    this.shieldTimer = 0;
    this.overdriveTimer = 0;
    this.phaseTimer = 0;
    this.overchargeTimer = 0;
    this.smokeTimer = 0;

    this.halfWidth = vehicleDef.dimensions.width * 0.45;
    this.halfDepth = vehicleDef.dimensions.length * 0.45;

    this.reset();
  }

  setMesh(mesh, vehicleDef, upgrades) {
    this.mesh = mesh;
    this.vehicleDef = vehicleDef;
    this.upgrades = upgrades;
    this.physics = computeVehiclePhysics(vehicleDef, upgrades);
    this.halfWidth = vehicleDef.dimensions.width * 0.45;
    this.halfDepth = vehicleDef.dimensions.length * 0.45;
    this.reset();
  }

  reset() {
    this.x = 0;
    this.vx = 0;
    this.speed = this.physics.baseSpeed * 0.85;
    this.maxSpeedReached = this.speed;
    this.health = this.physics.maxHealth;
    this.nitro = this.physics.maxNitro;
    this.isNitroActive = false;
    this.isDrifting = false;
    this.steerAngle = 0;
    this.bodyRoll = 0;
    this.bodyYaw = 0;
    this.invulnTimer = 0.8;
    this.shieldTimer = 0;
    this.overdriveTimer = 0;
    this.phaseTimer = 0;
    this.overchargeTimer = 0;
    this.smokeTimer = 0;
    if (this.mesh) {
      this.mesh.position.set(0, 0, 0);
      this.mesh.rotation.set(0, 0, 0);
    }
  }

  update(dt, input, sensitivity = 1.0, wantedLevel = 1, particles = null) {
    const p = this.physics;
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.shieldTimer = Math.max(0, this.shieldTimer - dt);
    this.overdriveTimer = Math.max(0, this.overdriveTimer - dt);
    this.phaseTimer = Math.max(0, this.phaseTimer - dt);
    this.overchargeTimer = Math.max(0, this.overchargeTimer - dt);

    // Nitro logic
    const wantsNitro = input.nitro || this.overchargeTimer > 0;
    const canNitro = wantsNitro && (this.nitro > 2 || this.overchargeTimer > 0);
    this.isNitroActive = canNitro;

    if (canNitro && this.overchargeTimer <= 0) {
      this.nitro = Math.max(0, this.nitro - p.nitroDrain * dt);
    } else if (!canNitro) {
      this.nitro = Math.min(p.maxNitro, this.nitro + (4.8 + wantedLevel * 0.4) * dt);
    }

    // Target forward speed
    const overdriveBonus = this.overdriveTimer > 0 ? 15 : 0;
    const nitroBonus = this.isNitroActive ? p.nitroSpeedBonus : 0;
    const wantedBonus = (wantedLevel - 1) * 2.2;
    let targetSpeed = p.baseSpeed + wantedBonus + overdriveBonus + nitroBonus;

    if (input.accelerate) {
      targetSpeed = p.maxSpeed + wantedBonus + overdriveBonus + nitroBonus;
    } else if (input.brake) {
      targetSpeed = Math.max(22, p.baseSpeed * 0.54);
    }

    const rate = targetSpeed > this.speed ? p.accelRate * (this.isNitroActive ? 1.6 : 1) : p.brakeRate * 0.55;
    this.speed = damp(this.speed, targetSpeed, rate * 0.08, dt);
    this.maxSpeedReached = Math.max(this.maxSpeedReached, this.speed);

    // Steering & controlled drift
    const speedRatio = clamp((this.speed - 20) / 70, 0, 1);
    this.isDrifting = input.drift && Math.abs(input.steer) > 0.1;
    const driftFactor = this.isDrifting ? p.driftMultiplier : 1.0;
    const steerSensitivity = (1.0 - speedRatio * 0.12) * sensitivity;
    const targetVx = input.steer * p.steerSpeed * driftFactor * steerSensitivity;

    this.vx = damp(this.vx, targetVx, this.isDrifting ? 6.5 : 11.5, dt);
    this.x += this.vx * dt;

    // Soft guardrail bounce if touching edges
    if (this.x < -ROAD_HALF_BOUND) {
      this.x = -ROAD_HALF_BOUND;
      this.vx = Math.abs(this.vx) * 0.35;
    } else if (this.x > ROAD_HALF_BOUND) {
      this.x = ROAD_HALF_BOUND;
      this.vx = -Math.abs(this.vx) * 0.35;
    }

    // Visual roll, yaw, wheel spin, exhaust flames & shield
    this.bodyYaw = damp(this.bodyYaw, -this.vx * (this.isDrifting ? 0.026 : 0.015), 10, dt);
    this.bodyRoll = damp(this.bodyRoll, -this.vx * 0.0085, 10, dt);

    if (this.mesh) {
      this.mesh.position.x = this.x;
      this.mesh.position.y = Math.sin(performance.now() * 0.016) * 0.015;
      this.mesh.rotation.y = this.bodyYaw;
      this.mesh.rotation.z = this.bodyRoll;

      const u = this.mesh.userData;
      if (u.wheels) {
        const wheelSpin = this.speed * dt * 2.2;
        for (let i = 0; i < u.wheels.length; i++) {
          u.wheels[i].rotation.x -= wheelSpin;
          if (i < 2) {
            u.wheels[i].rotation.y = damp(u.wheels[i].rotation.y, -input.steer * 0.32, 12, dt);
          }
        }
      }

      if (u.flames) {
        const showFlame = this.isNitroActive || this.overdriveTimer > 0;
        const flicker = 0.8 + Math.random() * 0.55;
        for (const f of u.flames) {
          f.visible = showFlame;
          if (showFlame) {
            f.scale.set(1, 1, flicker * (this.overdriveTimer > 0 ? 1.5 : 1.15));
          }
        }
        if (u.exhaustMat) {
          u.exhaustMat.color.setHex(this.overdriveTimer > 0 ? 0xff2e93 : 0x00e5ff);
        }
      }

      if (u.shieldMesh) {
        const showShield = this.shieldTimer > 0 || this.phaseTimer > 0;
        u.shieldMesh.visible = showShield;
        if (showShield) {
          u.shieldMesh.rotation.y += dt * 2.4;
          u.shieldMesh.material.color.setHex(this.phaseTimer > 0 ? 0x9d4edd : 0x00e5ff);
        }
      }

      // Phase shift translucency feedback
      if (u.bodyMat) {
        const ghost = this.phaseTimer > 0;
        u.bodyMat.transparent = ghost;
        u.bodyMat.opacity = ghost ? 0.48 : 1.0;
      }

      // Flicker briefly during hit invulnerability
      this.mesh.visible = this.invulnTimer <= 0 || this.phaseTimer > 0 || Math.floor(this.invulnTimer * 18) % 2 === 0;
    }

    // Emit nitro trail particles
    if (particles && (this.isNitroActive || this.overdriveTimer > 0)) {
      particles.emitExhaust(this.x, 0, this.overdriveTimer > 0 ? 0xff2e93 : 0x00e5ff, 2);
    }

    // Emit smoke when damaged below 45%
    const healthRatio = this.health / this.physics.maxHealth;
    if (particles && healthRatio < 0.45) {
      this.smokeTimer -= dt;
      if (this.smokeTimer <= 0) {
        this.smokeTimer = healthRatio < 0.25 ? 0.06 : 0.14;
        particles.emitSmoke(this.x, 0);
      }
    }
  }

  applyDamage(rawAmount) {
    if (this.shieldTimer > 0 || this.phaseTimer > 0 || this.invulnTimer > 0) {
      return 0;
    }
    const finalDmg = Math.max(4, Math.round(rawAmount * this.physics.damageScale));
    this.health = Math.max(0, this.health - finalDmg);
    this.invulnTimer = 0.65;
    return finalDmg;
  }

  heal(amount) {
    this.health = Math.min(this.physics.maxHealth, this.health + amount);
  }

  addNitro(amount) {
    this.nitro = Math.min(this.physics.maxNitro, this.nitro + amount);
  }

  getSpeedKmh() {
    return Math.round(this.speed * 3.6);
  }

  getSpeedRatio() {
    return clamp(this.speed / (this.physics.maxSpeed + this.physics.nitroSpeedBonus), 0, 1);
  }

  getGear() {
    const kmh = this.getSpeedKmh();
    if (kmh < 70) return 1;
    if (kmh < 120) return 2;
    if (kmh < 170) return 3;
    if (kmh < 220) return 4;
    if (kmh < 275) return 5;
    return 6;
  }

  getHealthRatio() {
    return clamp(this.health / this.physics.maxHealth, 0, 1);
  }

  getNitroRatio() {
    return clamp(this.nitro / this.physics.maxNitro, 0, 1);
  }
}
