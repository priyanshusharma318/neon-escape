import { aabbOverlap } from '../utils/MathUtils.js';

/**
 * Resolves collisions with traffic, police interceptors, roadblocks,
 * drone energy pulses, and detects skilled near misses.
 */
export class CollisionSystem {
  checkAll(player, traffic, policeAI, callbacks) {
    const px = player.x;
    const pz = 0;
    const phw = player.halfWidth;
    const phd = player.halfDepth;

    // 1. Traffic collisions & near-miss detection
    for (const car of traffic.active) {
      const hit = aabbOverlap(px, pz, phw, phd, car.x, car.z, car.halfWidth, car.halfDepth);
      if (hit && car.hitCooldown <= 0) {
        car.hitCooldown = 0.85;
        const relative = Math.max(12, player.speed - car.speed);
        const rawDmg = car.type === 'truck' ? 28 : 16 + relative * 0.25;
        // Push player slightly away laterally
        const pushDir = px >= car.x ? 1 : -1;
        player.vx = pushDir * 12;
        if (callbacks.onCrash) {
          callbacks.onCrash(rawDmg, car.x, car.z, 'traffic');
        }
        continue;
      }

      // Near miss detection: car passed right next to player without hitting
      if (!car.nearMissed && car.z > -0.5 && car.z < 3.6 && car.hitCooldown <= 0) {
        const gap = Math.abs(px - car.x) - (phw + car.halfWidth);
        if (gap > -0.1 && gap < 1.55) {
          car.nearMissed = true;
          const side = car.x < px ? -1 : 1;
          if (callbacks.onNearMiss) {
            callbacks.onNearMiss(side);
          }
        }
      }
    }

    // 2. Police Interceptor collisions
    for (const cop of policeAI.interceptors) {
      if (cop.hitCooldown > 0) continue;
      if (aabbOverlap(px, pz, phw, phd, cop.x, cop.z, cop.halfWidth, cop.halfDepth)) {
        cop.hitCooldown = 1.0;
        const pushDir = px >= cop.x ? 1 : -1;
        player.vx = pushDir * 13.5;
        cop.vx = -pushDir * 10;
        const dmg = cop.isElite ? 20 : 14;
        if (callbacks.onCrash) {
          callbacks.onCrash(dmg, cop.x, cop.z, 'police');
        }
      }
    }

    // 3. Roadblocks
    for (const rb of policeAI.roadblocks) {
      if (rb.hitCooldown > 0) continue;
      if (aabbOverlap(px, pz, phw, phd, rb.x, rb.z, rb.halfWidth, rb.halfDepth)) {
        rb.hitCooldown = 1.2;
        if (callbacks.onCrash) {
          callbacks.onCrash(30, rb.x, rb.z, 'roadblock');
        }
      }
    }

    // 4. Drone energy pulses
    for (let i = policeAI.pulses.length - 1; i >= 0; i--) {
      const p = policeAI.pulses[i];
      if (aabbOverlap(px, pz, phw, phd, p.x, p.z, p.radius, p.radius)) {
        policeAI.scene.remove(p.mesh);
        policeAI.pulses.splice(i, 1);
        if (callbacks.onCrash) {
          callbacks.onCrash(12, p.x, p.z, 'drone');
        }
      }
    }
  }
}
