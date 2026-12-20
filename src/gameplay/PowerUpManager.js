import * as THREE from 'three';
import { LANE_CENTERS } from '../environment/RoadManager.js';
import { aabbOverlap, randRange } from '../utils/MathUtils.js';

const POWERUP_TYPES = [
  { id: 'credit', label: 'CREDIT CHIP', color: 0xffaa2b, weight: 46 },
  { id: 'nitro', label: 'NITRO CELL', color: 0x00e5ff, weight: 24 },
  { id: 'repair', label: 'REPAIR KIT', color: 0x26f0a5, weight: 12 },
  { id: 'shield', label: 'SHIELD', color: 0x9d4edd, weight: 10 },
  { id: 'overdrive', label: 'OVERDRIVE', color: 0xff2e93, weight: 8 },
];

function pickWeightedType() {
  const total = POWERUP_TYPES.reduce((sum, p) => sum + p.weight, 0);
  let r = Math.random() * total;
  for (const p of POWERUP_TYPES) {
    r -= p.weight;
    if (r <= 0) return p;
  }
  return POWERUP_TYPES[0];
}

/**
 * Generates glowing spinning collectibles on the highway.
 */
export class PowerUpManager {
  constructor(scene) {
    this.scene = scene;
    this.items = [];
    this.spawnTimer = 1.4;

    this.geos = {
      credit: new THREE.OctahedronGeometry(0.62, 0),
      nitro: new THREE.CylinderGeometry(0.32, 0.32, 1.15, 10),
      repair: new THREE.BoxGeometry(0.9, 0.9, 0.36),
      shield: new THREE.IcosahedronGeometry(0.64, 0),
      overdrive: new THREE.TorusKnotGeometry(0.42, 0.14, 36, 8),
    };
    this.ringGeo = new THREE.RingGeometry(0.75, 0.96, 20);
  }

  spawnOne(trafficActive = []) {
    const lane = Math.floor(Math.random() * 4);
    const x = LANE_CENTERS[lane];
    const z = -132;
    const blocked = trafficActive.some(
      (c) => Math.abs(c.x - x) < 2.2 && Math.abs(c.z - z) < 10
    );
    if (blocked) return;

    const def = pickWeightedType();
    const group = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: def.color });
    const core = new THREE.Mesh(this.geos[def.id], mat);
    core.position.y = 1.1;

    const ring = new THREE.Mesh(
      this.ringGeo,
      new THREE.MeshBasicMaterial({
        color: def.color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.72,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;

    group.add(core, ring);
    group.position.set(x, 0, z);
    this.scene.add(group);

    this.items.push({
      type: def.id,
      color: def.color,
      label: def.label,
      mesh: group,
      core,
      x,
      z,
    });
  }

  update(dt, player, trafficActive, onCollect) {
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = randRange(1.25, 2.3);
      this.spawnOne(trafficActive);
    }

    const now = performance.now() * 0.004;
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.z += player.speed * dt;
      it.mesh.position.z = it.z;
      it.core.rotation.y += dt * 3.1;
      it.core.position.y = 1.05 + Math.sin(now + i) * 0.22;

      if (aabbOverlap(player.x, 0, player.halfWidth + 0.35, player.halfDepth + 0.35, it.x, it.z, 0.85, 0.85)) {
        if (onCollect) onCollect(it);
        this.scene.remove(it.mesh);
        this.items.splice(i, 1);
        continue;
      }

      if (it.z > 20) {
        this.scene.remove(it.mesh);
        this.items.splice(i, 1);
      }
    }
  }

  reset() {
    for (const it of this.items) {
      this.scene.remove(it.mesh);
    }
    this.items.length = 0;
    this.spawnTimer = 1.1;
  }
}
