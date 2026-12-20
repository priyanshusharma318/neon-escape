import * as THREE from 'three';
import { getRoadTextures } from '../utils/ProceduralTextures.js';

export const ROAD_WIDTH = 18;
export const LANE_WIDTH = 4.5;
export const LANE_CENTERS = [-6.75, -2.25, 2.25, 6.75];
export const ROAD_HALF_BOUND = 8.05; // Safe car center X bound
export const SEGMENT_LENGTH = 60;
const SEGMENT_COUNT = 8;

/**
 * Endless scrolling wet-asphalt highway with glowing guardrails,
 * neon overhead arches, and periodic cyberpunk tunnel sections.
 */
export class RoadManager {
  constructor(scene) {
    this.scene = scene;
    this.segments = [];
    this.arches = [];
    this.tunnels = [];
    this.scrollOffset = 0;

    const { map, roughnessMap } = getRoadTextures();
    this.roadMat = new THREE.MeshStandardMaterial({
      map,
      roughnessMap,
      roughness: 0.42,
      metalness: 0.42,
      emissive: 0x051428,
      emissiveIntensity: 0.25,
    });

    this.shoulderMat = new THREE.MeshStandardMaterial({
      color: 0x0a0d18,
      roughness: 0.85,
      metalness: 0.2,
    });

    this.railMat = new THREE.MeshStandardMaterial({
      color: 0x1c243b,
      metalness: 0.72,
      roughness: 0.3,
    });

    this.railGlowMat = new THREE.MeshBasicMaterial({
      color: 0x00e5ff,
    });

    this.archGlowMat = new THREE.MeshBasicMaterial({
      color: 0x9d4edd,
    });

    this.tunnelMat = new THREE.MeshStandardMaterial({
      color: 0x080c18,
      roughness: 0.6,
      metalness: 0.5,
      side: THREE.DoubleSide,
    });

    this.buildSegments();
  }

  buildSegments() {
    const roadGeo = new THREE.PlaneGeometry(ROAD_WIDTH, SEGMENT_LENGTH);
    const shoulderGeo = new THREE.BoxGeometry(36, 0.2, SEGMENT_LENGTH);
    const railGeo = new THREE.BoxGeometry(0.45, 0.82, SEGMENT_LENGTH);
    const railStripGeo = new THREE.BoxGeometry(0.52, 0.14, SEGMENT_LENGTH);
    const archLegGeo = new THREE.BoxGeometry(0.65, 11.5, 0.65);
    const archTopGeo = new THREE.BoxGeometry(ROAD_WIDTH + 3.2, 0.7, 0.9);
    const archStripGeo = new THREE.BoxGeometry(ROAD_WIDTH + 2.4, 0.18, 0.96);

    for (let i = 0; i < SEGMENT_COUNT; i++) {
      const seg = new THREE.Group();
      const zPos = 30 - i * SEGMENT_LENGTH;
      seg.position.z = zPos;

      const roadMesh = new THREE.Mesh(roadGeo, this.roadMat);
      roadMesh.rotation.x = -Math.PI / 2;
      seg.add(roadMesh);

      // Extended dark ground under shoulders
      const ground = new THREE.Mesh(shoulderGeo, this.shoulderMat);
      ground.position.y = -0.14;
      seg.add(ground);

      // Left & right guardrails + neon edge strip
      for (const side of [-1, 1]) {
        const rail = new THREE.Mesh(railGeo, this.railMat);
        rail.position.set(side * (ROAD_WIDTH / 2 + 0.55), 0.41, 0);
        const strip = new THREE.Mesh(railStripGeo, this.railGlowMat);
        strip.position.set(side * (ROAD_WIDTH / 2 + 0.52), 0.68, 0);
        seg.add(rail, strip);
      }

      // Overhead neon cyber gantry arch on every segment
      const arch = new THREE.Group();
      const legL = new THREE.Mesh(archLegGeo, this.railMat);
      legL.position.set(-(ROAD_WIDTH / 2 + 1.2), 5.6, 0);
      const legR = legL.clone();
      legR.position.x = ROAD_WIDTH / 2 + 1.2;
      const topBar = new THREE.Mesh(archTopGeo, this.railMat);
      topBar.position.set(0, 11.2, 0);
      const strip = new THREE.Mesh(archStripGeo, this.archGlowMat);
      strip.position.set(0, 10.82, 0);
      arch.add(legL, legR, topBar, strip);
      seg.add(arch);

      // Optional tunnel shell (toggled dynamically per zone / rhythm)
      const tunnel = new THREE.Group();
      const roof = new THREE.Mesh(new THREE.BoxGeometry(ROAD_WIDTH + 3.8, 0.9, SEGMENT_LENGTH), this.tunnelMat);
      roof.position.set(0, 9.8, 0);
      const wallGeo = new THREE.BoxGeometry(1.1, 10.2, SEGMENT_LENGTH);
      const wallL = new THREE.Mesh(wallGeo, this.tunnelMat);
      wallL.position.set(-(ROAD_WIDTH / 2 + 1.9), 4.9, 0);
      const wallR = wallL.clone();
      wallR.position.x = ROAD_WIDTH / 2 + 1.9;
      tunnel.add(roof, wallL, wallR);
      tunnel.visible = false;
      seg.add(tunnel);
      seg.userData = { tunnel, arch };

      this.scene.add(seg);
      this.segments.push(seg);
    }
  }

  setZoneColors(railColor, archColor) {
    this.railGlowMat.color.setHex(railColor);
    this.archGlowMat.color.setHex(archColor);
  }

  update(distanceDelta, zoneIndex = 0) {
    this.scrollOffset += distanceDelta;
    const minZ = 30 - (SEGMENT_COUNT - 1) * SEGMENT_LENGTH;
    const recycleLimit = 30 + SEGMENT_LENGTH;

    for (const seg of this.segments) {
      seg.position.z += distanceDelta;
      if (seg.position.z >= recycleLimit) {
        seg.position.z -= SEGMENT_COUNT * SEGMENT_LENGTH;
        // Occasional dramatic tunnel sections in Zone 1 / 4 / 5
        const tunnelChance = zoneIndex === 3 ? 0.28 : zoneIndex === 4 ? 0.35 : zoneIndex === 0 ? 0.12 : 0;
        const showTunnel = Math.random() < tunnelChance;
        seg.userData.tunnel.visible = showTunnel;
        seg.userData.arch.visible = !showTunnel;
      }
    }
    return minZ;
  }

  reset() {
    for (let i = 0; i < this.segments.length; i++) {
      this.segments[i].position.z = 30 - i * SEGMENT_LENGTH;
      this.segments[i].userData.tunnel.visible = false;
      this.segments[i].userData.arch.visible = true;
    }
    this.scrollOffset = 0;
  }
}
