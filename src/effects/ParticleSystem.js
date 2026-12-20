import * as THREE from 'three';
import { getGlowTexture } from '../utils/ProceduralTextures.js';

/**
 * Lightweight pooled 3D particle system for impact sparks, nitro trails,
 * damage smoke, pickup bursts, and expanding EMP shockwave rings.
 */
export class ParticleSystem {
  constructor(scene, quality = 'high') {
    this.scene = scene;
    this.maxParticles = quality === 'low' ? 120 : quality === 'medium' ? 220 : 320;
    this.particles = [];
    this.cursor = 0;

    this.positions = new Float32Array(this.maxParticles * 3);
    this.colors = new Float32Array(this.maxParticles * 3);

    for (let i = 0; i < this.maxParticles; i++) {
      this.particles.push({
        active: false,
        life: 0,
        maxLife: 1,
        vx: 0,
        vy: 0,
        vz: 0,
        gravity: 0,
      });
      this.positions[i * 3 + 1] = -999;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));

    this.material = new THREE.PointsMaterial({
      size: quality === 'low' ? 0.85 : 1.05,
      map: getGlowTexture(),
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });

    this.points = new THREE.Points(geo, this.material);
    this.points.frustumCulled = false;
    this.scene.add(this.points);

    // Expanding EMP shockwave ring
    this.empRing = new THREE.Mesh(
      new THREE.RingGeometry(0.8, 1.35, 36),
      new THREE.MeshBasicMaterial({
        color: 0x00e5ff,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.empRing.rotation.x = -Math.PI / 2;
    this.empRing.position.y = 0.25;
    this.empRing.visible = false;
    this.empLife = 0;
    this.scene.add(this.empRing);
  }

  emit(x, y, z, colorHex, count = 8, speed = 8, life = 0.45, gravity = 9, upBias = 2.5) {
    const col = new THREE.Color(colorHex);
    for (let i = 0; i < count; i++) {
      const idx = this.cursor;
      this.cursor = (this.cursor + 1) % this.maxParticles;
      const p = this.particles[idx];
      p.active = true;
      p.life = life * (0.7 + Math.random() * 0.55);
      p.maxLife = p.life;
      p.vx = (Math.random() - 0.5) * speed * 2;
      p.vy = Math.random() * speed * 0.8 + upBias;
      p.vz = (Math.random() - 0.5) * speed * 1.6;
      p.gravity = gravity;

      this.positions[idx * 3] = x + (Math.random() - 0.5) * 0.35;
      this.positions[idx * 3 + 1] = y + (Math.random() - 0.5) * 0.25;
      this.positions[idx * 3 + 2] = z + (Math.random() - 0.5) * 0.35;

      this.colors[idx * 3] = col.r;
      this.colors[idx * 3 + 1] = col.g;
      this.colors[idx * 3 + 2] = col.b;
    }
  }

  emitSparks(x, y, z, count = 18) {
    this.emit(x, y, z, 0xffd166, Math.ceil(count * 0.6), 11, 0.42, 16, 4.0);
    this.emit(x, y, z, 0xff304f, Math.ceil(count * 0.4), 9, 0.36, 12, 3.0);
  }

  emitExhaust(x, z, colorHex = 0x00e5ff, intensity = 1) {
    const n = intensity > 1 ? 3 : 1;
    for (const side of [-0.42, 0.42]) {
      this.emit(x + side, 0.38, z + 2.55, colorHex, n, 1.4, 0.22, -0.5, 0.2);
    }
  }

  emitSmoke(x, z) {
    this.emit(x + (Math.random() - 0.5) * 0.8, 0.72, z + 0.8, 0x8b93a8, 1, 1.8, 0.65, -2.8, 2.2);
  }

  emitPickup(x, y, z, colorHex) {
    this.emit(x, y, z, colorHex, 16, 8, 0.5, 2, 3.5);
  }

  triggerEMP(x, z) {
    this.empRing.visible = true;
    this.empRing.position.set(x, 0.35, z);
    this.empRing.scale.set(1, 1, 1);
    this.empRing.material.opacity = 0.95;
    this.empLife = 0.85;
    this.emit(x, 1.0, z, 0x00e5ff, 28, 16, 0.6, 0, 1.2);
  }

  update(dt, forwardSpeed) {
    for (let i = 0; i < this.maxParticles; i++) {
      const p = this.particles[i];
      if (!p.active) continue;

      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        this.positions[i * 3 + 1] = -999;
        continue;
      }

      p.vy -= p.gravity * dt;
      this.positions[i * 3] += p.vx * dt;
      this.positions[i * 3 + 1] = Math.max(0.08, this.positions[i * 3 + 1] + p.vy * dt);
      this.positions[i * 3 + 2] += (p.vz + forwardSpeed * 0.55) * dt;

      const fade = p.life / p.maxLife;
      this.colors[i * 3] *= 0.97 + fade * 0.025;
      this.colors[i * 3 + 1] *= 0.97 + fade * 0.025;
      this.colors[i * 3 + 2] *= 0.97 + fade * 0.025;
    }

    this.points.geometry.attributes.position.needsUpdate = true;
    this.points.geometry.attributes.color.needsUpdate = true;

    if (this.empLife > 0) {
      this.empLife -= dt;
      const t = 1 - Math.max(0, this.empLife / 0.85);
      const scale = 1 + t * 44;
      this.empRing.scale.set(scale, scale, 1);
      this.empRing.material.opacity = (1 - t) * 0.9;
      if (this.empLife <= 0) {
        this.empRing.visible = false;
      }
    }
  }

  reset() {
    for (let i = 0; i < this.maxParticles; i++) {
      this.particles[i].active = false;
      this.positions[i * 3 + 1] = -999;
    }
    this.points.geometry.attributes.position.needsUpdate = true;
    this.empRing.visible = false;
    this.empLife = 0;
  }

  dispose() {
    this.scene.remove(this.points);
    this.scene.remove(this.empRing);
    this.points.geometry.dispose();
    this.material.dispose();
  }
}
