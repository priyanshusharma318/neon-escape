import * as THREE from 'three';
import { getBillboardTexture, getBuildingTexture } from '../utils/ProceduralTextures.js';
import { randRange } from '../utils/MathUtils.js';

export const ZONES = [
  {
    id: 0,
    name: 'NEON DISTRICT',
    sub: 'SECTOR 01 // RAINY DOWNTOWN',
    startDist: 0,
    fogColor: 0x090c1e,
    bgColor: 0x060711,
    fogDensity: 0.0068,
    hemiColor: 0x3b6bff,
    accentColor: 0x00e5ff,
    secondaryColor: 0x9d4edd,
    buildingVariant: 0,
    trafficMult: 1.0,
    rainOpacity: 0.34,
  },
  {
    id: 1,
    name: 'INDUSTRIAL SECTOR',
    sub: 'SECTOR 02 // FOUNDRY CORRIDOR',
    startDist: 900,
    fogColor: 0x19100b,
    bgColor: 0x0c0706,
    fogDensity: 0.0074,
    hemiColor: 0xff8c42,
    accentColor: 0xffaa2b,
    secondaryColor: 0xff5a2a,
    buildingVariant: 1,
    trafficMult: 1.15,
    rainOpacity: 0.18,
  },
  {
    id: 2,
    name: 'SKYLINE EXPRESSWAY',
    sub: 'SECTOR 03 // ELEVATED SKYWAY',
    startDist: 1900,
    fogColor: 0x081326,
    bgColor: 0x040914,
    fogDensity: 0.0054,
    hemiColor: 0x60d8ff,
    accentColor: 0x5ce1e6,
    secondaryColor: 0xffffff,
    buildingVariant: 2,
    trafficMult: 1.25,
    rainOpacity: 0.28,
  },
  {
    id: 3,
    name: 'REDLINE ZONE',
    sub: 'SECTOR 04 // LOCKDOWN PERIMETER',
    startDist: 3000,
    fogColor: 0x1b070e,
    bgColor: 0x0d0407,
    fogDensity: 0.0072,
    hemiColor: 0xff304f,
    accentColor: 0xff304f,
    secondaryColor: 0xff2e93,
    buildingVariant: 3,
    trafficMult: 1.32,
    rainOpacity: 0.38,
  },
  {
    id: 4,
    name: 'SENTINEL CORE',
    sub: 'SECTOR 05 // FINAL ESCAPE',
    startDist: 4200,
    fogColor: 0x100820,
    bgColor: 0x05030d,
    fogDensity: 0.0066,
    hemiColor: 0x9d4edd,
    accentColor: 0xff2e93,
    secondaryColor: 0x00e5ff,
    buildingVariant: 0,
    trafficMult: 1.4,
    rainOpacity: 0.42,
  },
];

export function getZoneForDistance(distance) {
  let zone = ZONES[0];
  for (let i = 0; i < ZONES.length; i++) {
    if (distance >= ZONES[i].startDist) {
      zone = ZONES[i];
    }
  }
  return zone;
}

/**
 * Generates endless procedural cyberpunk skyscrapers, billboards, streetlights,
 * and floating skyline accents on both sides of the highway.
 */
export class CityGenerator {
  constructor(scene, quality = 'high') {
    this.scene = scene;
    this.quality = quality;
    this.items = [];
    this.rowCount = quality === 'low' ? 14 : 20;
    this.rowSpacing = 22;
    this.totalDepth = this.rowCount * this.rowSpacing;

    this.buildingMaterials = [0, 1, 2, 3].map((v) => {
      const tex = getBuildingTexture(v);
      return new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.85,
        roughness: 0.52,
        metalness: 0.38,
      });
    });

    this.billboardMaterials = [0, 1, 2, 3, 4, 5].map(
      (i) =>
        new THREE.MeshBasicMaterial({
          map: getBillboardTexture(i),
          side: THREE.DoubleSide,
        })
    );

    this.poleMat = new THREE.MeshStandardMaterial({ color: 0x1d2538, metalness: 0.7, roughness: 0.4 });
    this.lampMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff });
    this.roofTrimMat = new THREE.MeshBasicMaterial({ color: 0xff2e93 });
    this.sharedBoxGeo = new THREE.BoxGeometry(1, 1, 1);
    this.sharedPoleGeo = new THREE.BoxGeometry(0.28, 7.2, 0.28);
    this.sharedArmGeo = new THREE.BoxGeometry(2.6, 0.2, 0.25);
    this.sharedLampGeo = new THREE.BoxGeometry(1.5, 0.14, 0.42);
    this.sharedSignGeo = new THREE.PlaneGeometry(7.2, 3.6);

    this.buildCity();
  }

  buildCity() {
    for (let i = 0; i < this.rowCount; i++) {
      const z = 40 - i * this.rowSpacing;
      const row = new THREE.Group();
      row.position.z = z;

      const rowMeshes = [];
      for (const side of [-1, 1]) {
        // Near-road streetlight
        if (i % 2 === 0) {
          const pole = new THREE.Mesh(this.sharedPoleGeo, this.poleMat);
          pole.position.set(side * 10.6, 3.6, 0);
          const arm = new THREE.Mesh(this.sharedArmGeo, this.poleMat);
          arm.position.set(side * 9.3, 7.1, 0);
          const lamp = new THREE.Mesh(this.sharedLampGeo, this.lampMat);
          lamp.position.set(side * 8.4, 6.95, 0);
          row.add(pole, arm, lamp);
        }

        // Front skyscraper tower
        const bHeight = randRange(18, 62);
        const bWidth = randRange(9, 16);
        const bDepth = randRange(12, 18);
        const mat = this.buildingMaterials[Math.floor(Math.random() * this.buildingMaterials.length)];
        const bldg = new THREE.Mesh(this.sharedBoxGeo, mat);
        bldg.scale.set(bWidth, bHeight, bDepth);
        bldg.position.set(side * randRange(19, 24), bHeight / 2 - 0.5, randRange(-2, 2));
        row.add(bldg);
        rowMeshes.push(bldg);

        // Glowing roof beacon cap
        const trim = new THREE.Mesh(this.sharedBoxGeo, this.roofTrimMat);
        trim.scale.set(bWidth * 0.96, 0.45, bDepth * 0.96);
        trim.position.set(bldg.position.x, bHeight - 0.4, bldg.position.z);
        row.add(trim);

        // Background tall megastructure
        if (this.quality !== 'low') {
          const bgH = randRange(42, 108);
          const bgW = randRange(14, 24);
          const bgD = randRange(14, 22);
          const bgBldg = new THREE.Mesh(this.sharedBoxGeo, mat);
          bgBldg.scale.set(bgW, bgH, bgD);
          bgBldg.position.set(side * randRange(36, 52), bgH / 2 - 2, randRange(-5, 5));
          row.add(bgBldg);
          rowMeshes.push(bgBldg);
        }

        // Occasional neon billboard facing the road
        if (Math.random() < 0.42) {
          const signMat = this.billboardMaterials[Math.floor(Math.random() * this.billboardMaterials.length)];
          const sign = new THREE.Mesh(this.sharedSignGeo, signMat);
          sign.position.set(side * 12.6, randRange(8.5, 16.5), randRange(-4, 4));
          sign.rotation.y = side === -1 ? Math.PI * 0.22 : -Math.PI * 0.22;
          row.add(sign);
        }
      }

      row.userData = { buildings: rowMeshes };
      this.scene.add(row);
      this.items.push(row);
    }
  }

  setZoneTheme(zone) {
    this.lampMat.color.setHex(zone.accentColor);
    this.roofTrimMat.color.setHex(zone.secondaryColor);
    this.currentVariant = zone.buildingVariant;
  }

  update(distanceDelta) {
    const recycleZ = 40 + this.rowSpacing * 1.5;
    for (const row of this.items) {
      row.position.z += distanceDelta;
      if (row.position.z > recycleZ) {
        row.position.z -= this.totalDepth;
        // Re-skin recycled buildings to the active zone palette!
        if (typeof this.currentVariant === 'number') {
          const mat = this.buildingMaterials[this.currentVariant];
          for (const b of row.userData.buildings) {
            b.material = mat;
          }
        }
      }
    }
  }

  reset() {
    for (let i = 0; i < this.items.length; i++) {
      this.items[i].position.z = 40 - i * this.rowSpacing;
    }
  }
}
