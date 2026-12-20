import * as THREE from 'three';
import { LANE_CENTERS, ROAD_HALF_BOUND } from '../environment/RoadManager.js';
import { getHazardStripeTexture } from '../utils/ProceduralTextures.js';
import { clamp, damp, randRange } from '../utils/MathUtils.js';

/**
 * Manages all SENTINEL pursuit enemies:
 * 1. Police Interceptors (flashing beacons, ramming AI)
 * 2. Elite Hunters (Wanted 4–5 aggressive flankers)
 * 3. Surveillance Drones (overhead scanner beam + energy pulse shots)
 * 4. Roadblock Units (hazardous barrier gates leaving navigable gap)
 */
export class PoliceAI {
  constructor(scene, vehicleManager) {
    this.scene = scene;
    this.vehicleManager = vehicleManager;

    this.interceptors = [];
    this.drones = [];
    this.pulses = [];
    this.roadblocks = [];

    this.interceptorSpawnTimer = 2.0;
    this.droneSpawnTimer = 5.0;
    this.roadblockSpawnTimer = 8.0;
    this.flashTimer = 0;
    this.unitsAvoided = 0;

    this.hazardTex = getHazardStripeTexture();
    this.pulseGeo = new THREE.SphereGeometry(0.42, 10, 8);
    this.pulseMat = new THREE.MeshBasicMaterial({ color: 0xff304f });

    // Pre-build modest reusable roadblock meshes
    this.roadblockPool = [];
    for (let i = 0; i < 4; i++) {
      const rb = this._createRoadblockMesh();
      rb.visible = false;
      this.scene.add(rb);
      this.roadblockPool.push(rb);
    }
  }

  _createRoadblockMesh() {
    const group = new THREE.Group();
    const barrierMat = new THREE.MeshStandardMaterial({
      map: this.hazardTex,
      emissiveMap: this.hazardTex,
      emissive: new THREE.Color(0xff304f),
      emissiveIntensity: 0.75,
      roughness: 0.4,
      metalness: 0.5,
    });
    const postMat = new THREE.MeshStandardMaterial({ color: 0x161b2e, metalness: 0.7 });
    const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff304f });

    const bar = new THREE.Mesh(new THREE.BoxGeometry(4.1, 1.05, 0.75), barrierMat);
    bar.position.y = 0.78;
    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.45, 0.8), postMat);
    postL.position.set(-1.85, 0.72, 0);
    const postR = postL.clone();
    postR.position.x = 1.85;
    const beaconL = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), beaconMat);
    beaconL.position.set(-1.85, 1.65, 0);
    const beaconR = beaconL.clone();
    beaconR.position.x = 1.85;

    // Holographic LOCKDOWN warning strip floating slightly above
    const holo = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 0.45),
      new THREE.MeshBasicMaterial({
        color: 0xff304f,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
      })
    );
    holo.position.set(0, 2.3, 0);

    group.add(bar, postL, postR, beaconL, beaconR, holo);
    group.userData = { beaconL, beaconR, beaconMat };
    return group;
  }

  spawnInterceptor(wantedLevel, playerX) {
    const isElite = wantedLevel >= 4 && Math.random() < (wantedLevel === 5 ? 0.65 : 0.4);
    const mesh = this.vehicleManager.buildPoliceVehicle(isElite);
    const fromAhead = Math.random() < 0.35;
    const sideOffset = Math.random() < 0.5 ? -4.5 : 4.5;
    const x = clamp(playerX + sideOffset, -ROAD_HALF_BOUND, ROAD_HALF_BOUND);
    const z = fromAhead ? -95 : 22;

    mesh.position.set(x, 0, z);
    this.scene.add(mesh);

    this.interceptors.push({
      mesh,
      isElite,
      x,
      vx: 0,
      z,
      targetZ: randRange(-10, 9),
      ramCooldown: randRange(1.8, 3.8),
      ramming: false,
      disabledTimer: 0,
      hitCooldown: 0,
      life: randRange(14, 24),
      halfWidth: mesh.userData.halfWidth * 0.9,
      halfDepth: mesh.userData.halfDepth * 0.9,
    });
  }

  spawnDrone(onAlert) {
    const mesh = this.vehicleManager.buildDrone();
    const x = LANE_CENTERS[Math.floor(Math.random() * 4)];
    const z = -65;
    mesh.position.set(x, 5.8, z);
    this.scene.add(mesh);

    this.drones.push({
      mesh,
      x,
      z,
      y: 5.8,
      fireTimer: 2.2,
      chargeTimer: 0,
      disabledTimer: 0,
      life: 16,
      alerted: false,
    });

    if (onAlert) onAlert();
  }

  spawnRoadblock(wantedLevel) {
    // Block 1 or 2 lanes, ALWAYS leaving at least 2 open lanes so player has a fair path!
    const numBlocked = wantedLevel >= 5 ? 2 : 1;
    const available = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
    const chosen = available.slice(0, numBlocked);
    const z = -148;

    for (const lane of chosen) {
      let mesh = this.roadblockPool.pop();
      if (!mesh) {
        mesh = this._createRoadblockMesh();
        this.scene.add(mesh);
      }
      mesh.position.set(LANE_CENTERS[lane], 0, z);
      mesh.visible = true;
      this.roadblocks.push({
        mesh,
        x: LANE_CENTERS[lane],
        z,
        halfWidth: 1.95,
        halfDepth: 0.65,
        hitCooldown: 0,
      });
    }
  }

  disableByEMP(playerX) {
    let disabledCount = 0;
    for (const d of this.drones) {
      d.disabledTimer = 6.0;
      d.chargeTimer = 0;
      d.mesh.userData.eyeMat.color.setHex(0x00e5ff);
      d.mesh.userData.ringMat.color.setHex(0x334466);
      d.mesh.userData.beam.visible = false;
      disabledCount++;
    }
    for (const cop of this.interceptors) {
      if (Math.abs(cop.x - playerX) < 16) {
        cop.disabledTimer = 4.2;
        cop.ramming = false;
        disabledCount++;
      }
    }
    // Clear active energy pulses
    for (const p of this.pulses) {
      this.scene.remove(p.mesh);
    }
    this.pulses.length = 0;
    return disabledCount;
  }

  update(dt, player, wantedLevel, callbacks = {}) {
    this.flashTimer += dt * 11;
    const flashOn = Math.floor(this.flashTimer) % 2 === 0;

    // --- Spawning scaled by Wanted Level ---
    const maxCops = wantedLevel === 1 ? 1 : wantedLevel === 2 ? 2 : wantedLevel === 3 ? 2 : wantedLevel === 4 ? 3 : 4;
    this.interceptorSpawnTimer -= dt;
    if (this.interceptorSpawnTimer <= 0 && this.interceptors.length < maxCops) {
      this.spawnInterceptor(wantedLevel, player.x);
      this.interceptorSpawnTimer = Math.max(2.6, 6.2 - wantedLevel * 0.7);
    }

    const maxDrones = wantedLevel >= 5 ? 2 : wantedLevel >= 3 ? 1 : 0;
    this.droneSpawnTimer -= dt;
    if (this.droneSpawnTimer <= 0 && this.drones.length < maxDrones) {
      this.spawnDrone(callbacks.onDroneAlert);
      this.droneSpawnTimer = 9.0;
    }

    if (wantedLevel >= 4) {
      this.roadblockSpawnTimer -= dt;
      if (this.roadblockSpawnTimer <= 0) {
        this.spawnRoadblock(wantedLevel);
        this.roadblockSpawnTimer = wantedLevel === 5 ? randRange(5.8, 8.2) : randRange(7.8, 11.2);
      }
    }

    // --- Update Interceptors ---
    let closestCopDist = 999;
    for (let i = this.interceptors.length - 1; i >= 0; i--) {
      const cop = this.interceptors[i];
      cop.life -= dt;
      cop.hitCooldown = Math.max(0, cop.hitCooldown - dt);

      if (cop.disabledTimer > 0) {
        cop.disabledTimer -= dt;
        cop.z += 16 * dt; // fall behind rapidly while EMP-disabled
        cop.mesh.rotation.y += dt * 1.4;
      } else {
        cop.mesh.rotation.y = damp(cop.mesh.rotation.y, -cop.vx * 0.02, 8, dt);
        // Desired Z near player
        const desiredZ = cop.life < 2 ? 28 : cop.targetZ;
        cop.z = damp(cop.z, desiredZ, cop.isElite ? 1.6 : 1.2, dt);

        // Aggressive steering/ramming AI
        cop.ramCooldown -= dt;
        let targetX = player.x + (cop.x < player.x ? -3.4 : 3.4);
        if (Math.abs(cop.z) < 7.5 && cop.ramCooldown <= 0) {
          cop.ramming = true;
          targetX = player.x;
          if (cop.ramCooldown < -1.1) {
            cop.ramming = false;
            cop.ramCooldown = cop.isElite ? randRange(2.0, 3.2) : randRange(3.2, 5.2);
          }
        }
        targetX = clamp(targetX, -ROAD_HALF_BOUND, ROAD_HALF_BOUND);
        const speedMult = cop.isElite ? 9.6 : 6.8;
        const targetVx = clamp((targetX - cop.x) * (cop.ramming ? 3.2 : 1.8), -speedMult, speedMult);
        cop.vx = damp(cop.vx, targetVx, 6.5, dt);
        cop.x = clamp(cop.x + cop.vx * dt, -ROAD_HALF_BOUND, ROAD_HALF_BOUND);
      }

      cop.mesh.position.set(cop.x, 0, cop.z);

      // Siren lights flicker
      const u = cop.mesh.userData;
      const redBright = cop.disabledTimer <= 0 && flashOn;
      const blueBright = cop.disabledTimer <= 0 && !flashOn;
      u.redMat.color.setHex(redBright ? 0xff2040 : 0x26080f);
      u.blueMat.color.setHex(blueBright ? 0x00d5ff : 0x061b26);
      u.glowRed.visible = redBright;
      u.glowBlue.visible = blueBright;
      u.groundSiren.material.color.setHex(redBright ? 0xff2040 : 0x00c8ff);
      u.groundSiren.material.opacity = cop.disabledTimer > 0 ? 0.05 : 0.34;

      const d = Math.hypot(cop.x - player.x, cop.z);
      closestCopDist = Math.min(closestCopDist, d);

      if (cop.z > 24 && cop.life < 4) {
        this.scene.remove(cop.mesh);
        this.interceptors.splice(i, 1);
        this.unitsAvoided++;
      }
    }

    // --- Update Drones ---
    for (let i = this.drones.length - 1; i >= 0; i--) {
      const d = this.drones[i];
      d.life -= dt;
      d.mesh.userData.ring.rotation.z += dt * (d.disabledTimer > 0 ? 0.2 : 3.2);

      if (d.disabledTimer > 0) {
        d.disabledTimer -= dt;
        d.y = damp(d.y, 1.4, 2.5, dt);
        d.z += 12 * dt;
      } else {
        d.y = 5.6 + Math.sin(performance.now() * 0.004 + i) * 0.4;
        d.z = damp(d.z, -24, 1.4, dt);
        d.x = damp(d.x, player.x, 1.9, dt);

        // Charge and fire fictional energy pulse
        d.fireTimer -= dt;
        if (d.fireTimer < 0.7 && d.fireTimer > 0) {
          // Telegraph lock-on
          d.mesh.userData.beamMat.color.setHex(0xff304f);
          d.mesh.userData.beamMat.opacity = 0.34;
        } else {
          d.mesh.userData.beamMat.color.setHex(0x00e5ff);
          d.mesh.userData.beamMat.opacity = 0.14;
        }

        if (d.fireTimer <= 0 && d.life > 1.5) {
          this._fireDronePulse(d.x, d.y - 0.8, d.z);
          d.fireTimer = wantedLevel >= 5 ? 2.4 : 3.3;
        }
      }

      d.mesh.position.set(d.x, d.y, d.z);

      if (d.life <= 0 || d.z > 20) {
        this.scene.remove(d.mesh);
        this.drones.splice(i, 1);
        this.unitsAvoided++;
      }
    }

    // --- Update Drone Energy Pulses ---
    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const p = this.pulses[i];
      p.z += (player.speed * 0.65 + 22) * dt;
      p.y = damp(p.y, 0.85, 3.2, dt);
      p.mesh.position.set(p.x, p.y, p.z);

      if (p.z > 20) {
        this.scene.remove(p.mesh);
        this.pulses.splice(i, 1);
      }
    }

    // --- Update Roadblocks ---
    for (let i = this.roadblocks.length - 1; i >= 0; i--) {
      const rb = this.roadblocks[i];
      rb.hitCooldown = Math.max(0, rb.hitCooldown - dt);
      rb.z += player.speed * dt;
      rb.mesh.position.z = rb.z;
      rb.mesh.userData.beaconMat.color.setHex(flashOn ? 0xff304f : 0xffaa2b);

      if (rb.z > 22) {
        rb.mesh.visible = false;
        this.roadblockPool.push(rb.mesh);
        this.roadblocks.splice(i, 1);
        this.unitsAvoided++;
      }
    }

    // Return siren proximity (0..1)
    if (this.interceptors.length === 0) return 0;
    return clamp(1 - (closestCopDist - 4) / 36, 0.12, 1);
  }

  _fireDronePulse(x, y, z) {
    const mesh = new THREE.Mesh(this.pulseGeo, this.pulseMat);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    this.pulses.push({ mesh, x, y, z, radius: 0.55, hit: false });
  }

  reset() {
    for (const c of this.interceptors) this.scene.remove(c.mesh);
    for (const d of this.drones) this.scene.remove(d.mesh);
    for (const p of this.pulses) this.scene.remove(p.mesh);
    for (const rb of this.roadblocks) {
      rb.mesh.visible = false;
      this.roadblockPool.push(rb.mesh);
    }
    this.interceptors.length = 0;
    this.drones.length = 0;
    this.pulses.length = 0;
    this.roadblocks.length = 0;
    this.interceptorSpawnTimer = 2.6;
    this.droneSpawnTimer = 4.5;
    this.roadblockSpawnTimer = 7.5;
    this.unitsAvoided = 0;
  }
}
