export class Input {
  constructor(onPress) {
    this.held = new Set();
    addEventListener('keydown', e => {
      if (e.code === 'Space') e.preventDefault();
      this.held.add(e.code);
      if (!e.repeat) onPress(e.code);
    });
    addEventListener('keyup', e => this.held.delete(e.code));
    addEventListener('blur', () => this.held.clear());
  }
  get state() {
    const k = c => this.held.has(c) ? 1 : 0;
    return { throttle: k('KeyW'), brake: k('KeyS'), steer: k('KeyA') - k('KeyD') || this.tilt || 0, handbrake: k('Space') };
  }
}
