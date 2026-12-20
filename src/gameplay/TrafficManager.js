import { LANE_CENTERS } from '../environment/RoadManager.js';
import { pickRandom, randRange } from '../utils/MathUtils.js';

/**
 * Spawns and manages procedural civilian traffic across 4 highway lanes
 * using object reuse pools.
 */
export class TrafficManager {
  constructor(scene, vehicleManager) {
    this.scene = scene;
    this.vehicleManager = vehicleManager;
    this.active = [];
    this.pools = {
      sedan: [],
      truck: [],
      sports: [],
      van: [],
      taxi: [],
    };
    this.spawnTimer = 0.6;

    // Prewarm modest pool for zero mid-run stutter
    for (const type of ['sedan', 'truck', 'sports', 'van', 'taxi']) {
      const count = type === 'sedan' ? 6 : 3;
      for (let i = 0; i < count; i++) {
        const mesh = this.vehicleManager.buildTrafficVehicle(type);
        mesh.visible = false;
        this.scene.add(mesh);
        this.pools[type].push(mesh);
      }
    }
  }

  _acquireMesh(type) {
    if (this.pools[type].length > 0) {
      return this.pools[type].pop();
    }
    const mesh = this.vehicleManager.buildTrafficVehicle(type);
    this.scene.add(mesh);
    return mesh;
  }

  _releaseEntity(ent) {
    ent.mesh.visible = false;
    this.pools[ent.type].push(ent.mesh);
  }

  spawnVehicle(zoneIndex = 0) {
    // Pick a lane that doesn't already have a car near spawn Z
    const candidateLanes = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
    let chosenLane = -1;
    for (const lane of candidateLanes) {
      const lx = LANE_CENTERS[lane];
      const blocked = this.active.some(
        (c) => Math.abs(c.x - lx) < 2.2 && c.z < -105
      );
      if (!blocked) {
        chosenLane = lane;
        break;
      }
    }
    if (chosenLane === -1) return;

    // Prevent impossible 4-lane wall around same Z
    const nearCount = this.active.filter((c) => c.z < -118 && c.z > -168).length;
    if (nearCount >= 2) return;

    const types =
      zoneIndex === 1
        ? ['truck', 'van', 'truck', 'sedan', 'taxi']
        : ['sedan', 'sedan', 'sports', 'taxi', 'van', 'truck'];
    const type = pickRandom(types);
    const mesh = this._acquireMesh(type);

    const speedRanges = {
      sedan: [18, 26],
      truck: [13, 19],
      sports: [28, 36],
      van: [16, 22],
      taxi: [20, 27],
    };
    const [sMin, sMax] = speedRanges[type];
    const x = LANE_CENTERS[chosenLane];
    const z = -148 - randRange(0, 18);

    mesh.position.set(x, 0, z);
    mesh.visible = true;

    this.active.push({
      type,
      mesh,
      x,
      z,
      lane: chosenLane,
      speed: randRange(sMin, sMax),
      halfWidth: mesh.userData.halfWidth * 0.9,
      halfDepth: mesh.userData.halfDepth * 0.9,
      nearMissed: false,
      hitCooldown: 0,
      laneSwitchTimer: type === 'sports' ? randRange(2.5, 5.5) : 99,
    });
  }

  update(dt, playerSpeed, zone) {
    this.spawnTimer -= dt;
    const interval = Math.max(0.46, (1.12 / (zone.trafficMult || 1)));
    if (this.spawnTimer <= 0) {
      this.spawnTimer = interval * randRange(0.72, 1.25);
      this.spawnVehicle(zone.id);
    }

    for (let i = this.active.length - 1; i >= 0; i--) {
      const car = this.active[i];
      car.hitCooldown = Math.max(0, car.hitCooldown - dt);

      // Move relative to player scrolling world
      const relSpeed = playerSpeed - car.speed;
      car.z += relSpeed * dt;

      // Occasional subtle lane drift for sports cars far ahead
      if (car.type === 'sports' && car.z < -35 && car.z > -110) {
        car.laneSwitchTimer -= dt;
        if (car.laneSwitchTimer <= 0) {
          const targetLane = Math.max(0, Math.min(3, car.lane + (Math.random() < 0.5 ? -1 : 1)));
          const tx = LANE_CENTERS[targetLane];
          const clear = !this.active.some(
            (o) => o !== car && Math.abs(o.x - tx) < 2.2 && Math.abs(o.z - car.z) < 14
          );
          if (clear) {
            car.lane = targetLane;
          }
          car.laneSwitchTimer = randRange(3, 6);
        }
      }
      const targetX = LANE_CENTERS[car.lane];
      car.x += (targetX - car.x) * Math.min(1, dt * 3.2);

      car.mesh.position.set(car.x, 0, car.z);

      if (car.z > 28) {
        this._releaseEntity(car);
        this.active.splice(i, 1);
      }
    }
  }

  reset() {
    for (const car of this.active) {
      this._releaseEntity(car);
    }
    this.active.length = 0;
    this.spawnTimer = 0.55;
  }
}
