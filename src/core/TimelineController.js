import gsap from 'gsap';

// Scene timing for the 26s cinematic — one castle, Doom palette, zoom-in.
export const SCENES = [
  { id: 1, name: 'The Void',        start: 0,  end: 4  },
  { id: 2, name: 'The Last Dawn',   start: 4,  end: 10 },
  { id: 3, name: 'The Corruption',  start: 10, end: 15 },
  { id: 4, name: 'The Fracture',    start: 15, end: 20 },
  { id: 5, name: 'The Emergence',   start: 20, end: 26 },
];

export class TimelineController {
  constructor({ onTick } = {}) {
    this.tl = gsap.timeline({ paused: true, onUpdate: () => onTick?.(this.tl.time()) });
    this._builders = [];
    this.audio = null;
  }

  addBuilder(fn) { this._builders.push(fn); }

  build(ctx) {
    this.tl.clear();
    for (const b of this._builders) b(this.tl, ctx);
  }

  play() { this.tl.play(); }
  pause() { this.tl.pause(); }
  resume() { this.tl.resume(); }
  restart() { this.tl.restart(true); }
  seek(t) { this.tl.seek(t); }
  get time() { return this.tl.time(); }
  get duration() { return this.tl.duration() || 26; }

  jumpToScene(id) {
    const s = SCENES.find((x) => x.id === id);
    if (s) this.tl.seek(s.start);
  }
}
