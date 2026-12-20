/**
 * Fixed-safe requestAnimationFrame loop with delta clamping, tab visibility handling,
 * slow-motion timeScale support, and smoothed FPS tracking.
 */
export class GameLoop {
  constructor(onUpdate, onRender) {
    this.onUpdate = onUpdate;
    this.onRender = onRender;
    this.rafId = null;
    this.running = false;
    this.lastTime = 0;
    this.timeScale = 1.0;
    this.fps = 60;
    this._fpsFrames = 0;
    this._fpsAccum = 0;
    this._tick = this._tick.bind(this);
    this._onVisibility = this._onVisibility.bind(this);
    document.addEventListener('visibilitychange', this._onVisibility);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this._tick);
  }

  stop() {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _onVisibility() {
    this.lastTime = performance.now();
  }

  _tick(now) {
    if (!this.running) return;
    this.rafId = requestAnimationFrame(this._tick);

    // Pause heavy rendering when tab is hidden
    if (document.hidden) {
      this.lastTime = now;
      return;
    }

    const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    // Track smoothed FPS
    this._fpsFrames++;
    this._fpsAccum += rawDt;
    if (this._fpsAccum >= 0.4) {
      this.fps = Math.round(this._fpsFrames / this._fpsAccum);
      this._fpsFrames = 0;
      this._fpsAccum = 0;
    }

    const dt = rawDt * this.timeScale;
    this.onUpdate(dt, rawDt);
    this.onRender();
  }

  dispose() {
    this.stop();
    document.removeEventListener('visibilitychange', this._onVisibility);
  }
}
