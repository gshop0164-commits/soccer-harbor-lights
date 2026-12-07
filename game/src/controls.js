// Harbor Lights — controls: keys, charged shot, slide, mouse aim.
export class Controls {
  constructor(canvas) {
    this.down = new Set();
    this.edge = new Set();
    this.pointer = { x: 480, y: 320, clicked: false };
    this.spaceHeld = false;
    this.spaceCharge = 0; // 0..1 while Space is held
    this.spaceReleased = false;
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      const k = e.key.toLowerCase();
      if (!e.repeat) {
        this.edge.add(k);
        if (k === ' ') { this.spaceHeld = true; this.spaceCharge = 0; }
      }
      this.down.add(k);
    });
    window.addEventListener('keyup', (e) => {
      const k = e.key.toLowerCase();
      this.down.delete(k);
      if (k === ' ') { this.spaceHeld = false; this.spaceReleased = true; }
    });
    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.pointer.x = ((e.clientX - r.left) / r.width) * 960;
      this.pointer.y = ((e.clientY - r.top) / r.height) * 640;
    });
    canvas.addEventListener('mousedown', (e) => {
      if (e.button === 0) this.pointer.clicked = true;
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  tick(dt) {
    if (this.spaceHeld) this.spaceCharge = Math.min(1, this.spaceCharge + 0.022 * dt);
  }

  direction() {
    let x = 0;
    let y = 0;
    if (this.down.has('a') || this.down.has('arrowleft')) x -= 1;
    if (this.down.has('d') || this.down.has('arrowright')) x += 1;
    if (this.down.has('w') || this.down.has('arrowup')) y -= 1;
    if (this.down.has('s') || this.down.has('arrowdown')) y += 1;
    if (x && y) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
    return { x, y };
  }

  get running() { return this.down.has('shift'); }
  get passKey() { return this.take('x') || this.take('k'); }
  get slideKey() { return this.take('c') || this.take('j'); }
  get restartKey() { return this.take('r'); }
  get beginKey() { return this.take('enter'); }
  get click() { const c = this.pointer.clicked; this.pointer.clicked = false; return c; }

  // Fires once when Space is released after being held; charge is 0..1.
  takeShot() {
    if (!this.spaceReleased) return -1;
    this.spaceReleased = false;
    return this.spaceCharge;
  }

  take(k) {
    if (this.edge.has(k)) { this.edge.delete(k); return true; }
    return false;
  }

  flush() { this.edge.clear(); }
}
