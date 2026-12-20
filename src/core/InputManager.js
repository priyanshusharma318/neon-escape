/**
 * Unified keyboard, touch button, and optional tilt steering input manager.
 */
export class InputManager {
  constructor(saveManager) {
    this.saveManager = saveManager;
    this.keys = new Set();
    this.touchState = {
      left: false,
      right: false,
      accelerate: false,
      brake: false,
      nitro: false,
      drift: false,
      ability: false,
    };
    this.tiltX = 0;
    this.gameplayActive = false;
    this.onPauseToggle = null;
    this.onAbilityTrigger = null;

    this._handleKeyDown = this._handleKeyDown.bind(this);
    this._handleKeyUp = this._handleKeyUp.bind(this);
    this._handleBlur = this._handleBlur.bind(this);
    this._handleOrientation = this._handleOrientation.bind(this);

    window.addEventListener('keydown', this._handleKeyDown, { passive: false });
    window.addEventListener('keyup', this._handleKeyUp);
    window.addEventListener('blur', this._handleBlur);
    window.addEventListener('deviceorientation', this._handleOrientation);
  }

  _handleKeyDown(e) {
    const code = e.code;
    const isInputFocused =
      document.activeElement &&
      (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA');

    if (
      this.gameplayActive &&
      ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)
    ) {
      e.preventDefault();
    }

    if (isInputFocused) return;

    if (code === 'Escape' && !e.repeat && this.onPauseToggle) {
      this.onPauseToggle();
      return;
    }

    if ((code === 'KeyE') && !e.repeat && this.gameplayActive && this.onAbilityTrigger) {
      this.onAbilityTrigger();
    }

    this.keys.add(code);
  }

  _handleKeyUp(e) {
    this.keys.delete(e.code);
  }

  _handleBlur() {
    this.keys.clear();
    this.clearTouch();
  }

  _handleOrientation(e) {
    if (!this.saveManager.data.settings.tiltSteering || !this.gameplayActive) {
      this.tiltX = 0;
      return;
    }
    const gamma = e.gamma;
    if (typeof gamma === 'number') {
      const normalized = Math.max(-1, Math.min(1, gamma / 22));
      this.tiltX = Math.abs(normalized) < 0.08 ? 0 : normalized;
    }
  }

  setTouch(control, active) {
    if (control in this.touchState) {
      this.touchState[control] = active;
      if (control === 'ability' && active && this.gameplayActive && this.onAbilityTrigger) {
        this.onAbilityTrigger();
      }
    }
  }

  clearTouch() {
    for (const k of Object.keys(this.touchState)) {
      this.touchState[k] = false;
    }
  }

  getState() {
    const left = this.keys.has('KeyA') || this.keys.has('ArrowLeft') || this.touchState.left;
    const right = this.keys.has('KeyD') || this.keys.has('ArrowRight') || this.touchState.right;
    const accelerate = this.keys.has('KeyW') || this.keys.has('ArrowUp') || this.touchState.accelerate;
    const brake = this.keys.has('KeyS') || this.keys.has('ArrowDown') || this.touchState.brake;
    const nitro = this.keys.has('Space') || this.touchState.nitro;
    const drift = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchState.drift;

    let steer = 0;
    if (left) steer -= 1;
    if (right) steer += 1;
    if (steer === 0 && this.saveManager.data.settings.tiltSteering) {
      steer = this.tiltX;
    }

    return { steer, accelerate, brake, nitro, drift };
  }

  dispose() {
    window.removeEventListener('keydown', this._handleKeyDown);
    window.removeEventListener('keyup', this._handleKeyUp);
    window.removeEventListener('blur', this._handleBlur);
    window.removeEventListener('deviceorientation', this._handleOrientation);
  }
}
