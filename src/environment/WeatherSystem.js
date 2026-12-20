import * as THREE from 'three';

/**
 * Lightweight GPU LineSegments rain & high-speed atmospheric streaks.
 */
export class WeatherSystem {
  constructor(scene, quality = 'high') {
    this.scene = scene;
    this.count = quality === 'low' ? 180 : quality === 'medium' ? 360 : 560;
    this.positions = new Float32Array(this.count * 6); // 2 vertices per rain streak

    for (let i = 0; i < this.count; i++) {
      this._resetDrop(i, Math.random() * 140 - 110);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));

    this.material = new THREE.LineBasicMaterial({
      color: 0x8be9ff,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.lines = new THREE.LineSegments(geo, this.material);
    this.lines.frustumCulled = false;
    this.scene.add(this.lines);
  }

  _resetDrop(i, zOverride = null) {
    const idx = i * 6;
    const x = (Math.random() - 0.5) * 44;
    const y = Math.random() * 26 + 1;
    const z = zOverride !== null ? zOverride : -115 + Math.random() * 18;
    const streakLen = 1.6 + Math.random() * 1.4;
    this.positions[idx] = x;
    this.positions[idx + 1] = y;
    this.positions[idx + 2] = z;
    this.positions[idx + 3] = x + 0.08;
    this.positions[idx + 4] = y - streakLen;
    this.positions[idx + 5] = z + 0.85;
  }

  setZoneStyle(accentColor, opacity) {
    this.material.opacity = opacity;
    this.material.color.setHex(accentColor);
  }

  update(dt, forwardSpeed) {
    const fallSpeed = 34;
    const driftZ = forwardSpeed * 0.65;
    for (let i = 0; i < this.count; i++) {
      const idx = i * 6;
      this.positions[idx + 1] -= fallSpeed * dt;
      this.positions[idx + 4] -= fallSpeed * dt;
      this.positions[idx + 2] += driftZ * dt;
      this.positions[idx + 5] += driftZ * dt;

      if (this.positions[idx + 1] < 0 || this.positions[idx + 2] > 24) {
        this._resetDrop(i);
      }
    }
    this.lines.geometry.attributes.position.needsUpdate = true;
  }

  dispose() {
    this.scene.remove(this.lines);
    this.lines.geometry.dispose();
    this.material.dispose();
  }
}
