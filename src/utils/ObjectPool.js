export class ObjectPool {
  constructor(factory, resetFn = null, initialSize = 0) {
    this.factory = factory;
    this.resetFn = resetFn;
    this.free = [];
    this.active = [];
    for (let i = 0; i < initialSize; i++) {
      const obj = this.factory();
      if (obj && typeof obj === 'object' && 'visible' in obj) {
        obj.visible = false;
      }
      this.free.push(obj);
    }
  }

  acquire() {
    const obj = this.free.length > 0 ? this.free.pop() : this.factory();
    if (this.resetFn) this.resetFn(obj);
    if (obj && typeof obj === 'object' && 'visible' in obj) {
      obj.visible = true;
    }
    this.active.push(obj);
    return obj;
  }

  release(obj) {
    const idx = this.active.indexOf(obj);
    if (idx !== -1) {
      this.active.splice(idx, 1);
    }
    if (obj && typeof obj === 'object' && 'visible' in obj) {
      obj.visible = false;
    }
    this.free.push(obj);
  }

  releaseAt(activeIndex) {
    const obj = this.active[activeIndex];
    const last = this.active.pop();
    if (activeIndex < this.active.length) {
      this.active[activeIndex] = last;
    }
    if (obj && typeof obj === 'object' && 'visible' in obj) {
      obj.visible = false;
    }
    this.free.push(obj);
    return obj;
  }

  releaseAll() {
    while (this.active.length > 0) {
      const obj = this.active.pop();
      if (obj && typeof obj === 'object' && 'visible' in obj) {
        obj.visible = false;
      }
      this.free.push(obj);
    }
  }
}
