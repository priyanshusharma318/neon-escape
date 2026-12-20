/**
 * 2D canvas overlay for cinematic screen effects:
 * radial nitro speed lines, damage flash, critical health pulse,
 * phase shift border shimmer, and EMP flash.
 */
export class ScreenEffects {
  constructor(canvas, saveManager) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.saveManager = saveManager;
    this.damageFlash = 0;
    this.empFlash = 0;
    this.nearMissFlash = 0;
    this.nearMissSide = 0;
    this.pickupFlash = 0;
    this.pickupColor = '#00e5ff';

    this.speedLines = [];
    for (let i = 0; i < 42; i++) {
      this.speedLines.push({
        angle: Math.random() * Math.PI * 2,
        dist: 0.25 + Math.random() * 0.55,
        len: 0.08 + Math.random() * 0.14,
        speed: 0.8 + Math.random() * 1.4,
      });
    }

    this.resize();
    this._onResize = this.resize.bind(this);
    window.addEventListener('resize', this._onResize);
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  triggerDamage(amount = 0.7) {
    this.damageFlash = Math.min(1, this.damageFlash + amount);
  }

  triggerEMP() {
    this.empFlash = 0.85;
  }

  triggerNearMiss(side = 0) {
    this.nearMissFlash = 0.7;
    this.nearMissSide = side;
  }

  triggerPickup(color = '#00e5ff') {
    this.pickupFlash = 0.42;
    this.pickupColor = color;
  }

  render(dt, state = {}) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    ctx.clearRect(0, 0, w, h);

    const reducedMotion = this.saveManager.data.settings.reducedMotion;
    const { active = false, speedRatio = 0, nitro = false, healthRatio = 1, phaseActive = false, overdriveActive = false } = state;

    // Decay flashes
    this.damageFlash = Math.max(0, this.damageFlash - dt * 2.4);
    this.empFlash = Math.max(0, this.empFlash - dt * 1.9);
    this.nearMissFlash = Math.max(0, this.nearMissFlash - dt * 2.5);
    this.pickupFlash = Math.max(0, this.pickupFlash - dt * 2.6);

    if (!active) return;

    // High-speed radial motion lines
    if (!reducedMotion && (nitro || overdriveActive || speedRatio > 0.78)) {
      const intensity = nitro || overdriveActive ? 0.58 : (speedRatio - 0.78) * 1.4;
      const cx = w * 0.5;
      const cy = h * 0.46;
      const maxR = Math.hypot(cx, cy);
      ctx.save();
      ctx.strokeStyle = overdriveActive
        ? `rgba(255, 46, 147, ${intensity * 0.7})`
        : `rgba(0, 229, 255, ${intensity * 0.65})`;
      ctx.lineWidth = nitro ? 2.1 : 1.4;

      for (const line of this.speedLines) {
        line.dist += dt * line.speed * (nitro ? 1.8 : 1.0);
        if (line.dist > 1.05) {
          line.dist = 0.28 + Math.random() * 0.16;
          line.angle = Math.random() * Math.PI * 2;
        }
        const r1 = line.dist * maxR;
        const r2 = (line.dist + line.len) * maxR;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(line.angle) * r1, cy + Math.sin(line.angle) * r1);
        ctx.lineTo(cx + Math.cos(line.angle) * r2, cy + Math.sin(line.angle) * r2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Critical health pulsing vignette
    if (healthRatio < 0.35) {
      const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.01);
      const alpha = ((0.35 - healthRatio) / 0.35) * (0.28 + pulse * 0.22);
      const grad = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.28, w / 2, h / 2, Math.max(w, h) * 0.72);
      grad.addColorStop(0, 'rgba(255, 30, 60, 0)');
      grad.addColorStop(1, `rgba(255, 30, 60, ${alpha})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    // Impact damage flash (subtle red edge + chromatic split bars)
    if (this.damageFlash > 0.01) {
      ctx.fillStyle = `rgba(255, 48, 79, ${this.damageFlash * 0.34})`;
      ctx.fillRect(0, 0, w, h);
      if (!reducedMotion) {
        ctx.strokeStyle = `rgba(0, 229, 255, ${this.damageFlash * 0.45})`;
        ctx.lineWidth = 6;
        ctx.strokeRect(4, 0, w - 8, h);
      }
    }

    // EMP burst flash
    if (this.empFlash > 0.01) {
      ctx.fillStyle = `rgba(0, 229, 255, ${this.empFlash * 0.25})`;
      ctx.fillRect(0, 0, w, h);
    }

    // Phase Shift holographic border
    if (phaseActive) {
      ctx.save();
      ctx.strokeStyle = 'rgba(157, 78, 221, 0.7)';
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.restore();
    }

    // Near miss side streak
    if (this.nearMissFlash > 0.01) {
      const gx = this.nearMissSide < 0 ? 0 : w;
      const g = ctx.createLinearGradient(gx, 0, this.nearMissSide < 0 ? w * 0.22 : w * 0.78, 0);
      g.addColorStop(0, `rgba(0, 229, 255, ${this.nearMissFlash * 0.38})`);
      g.addColorStop(1, 'rgba(0, 229, 255, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }

    // Pickup flash
    if (this.pickupFlash > 0.01) {
      ctx.save();
      ctx.strokeStyle = this.pickupColor;
      ctx.globalAlpha = this.pickupFlash * 0.55;
      ctx.lineWidth = 5;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      ctx.restore();
    }
  }

  dispose() {
    window.removeEventListener('resize', this._onResize);
  }
}
