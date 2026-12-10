// Logo Hop Easter egg. Modes via data-mode on <logo-hop>:
//   "hop"    hover (mouse) or tap/press = one quick hop
//   "cursor" click = character jumps to the pointer, hangs, drops away
//   "both"   hover = hop; click/tap/Enter = cursor hitchhiker (site default)
(() => {
  if (customElements.get('logo-hop')) return;
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const mix = (a,b,t) => a+(b-a)*t;
  const ease = t => 1 - (1-t)**2;
  const pos = (e,x,y) => { e.style.transform = `translate3d(${x}px,${y}px,0)`; };
  class LogoHop extends HTMLElement {
    connectedCallback() {
      if (this.events) return;
      const button = this.querySelector('.lh-trigger');
      if (!button) return;
      this.events = new AbortController();
      const signal = this.events.signal;
      this.reduce = matchMedia('(prefers-reduced-motion: reduce)');
      this.reduce.addEventListener('change', e => { if (e.matches) this.cancel(); }, {signal});
      const mode = () => this.dataset.mode || 'hop';
      button.addEventListener('pointerenter', e => {
        if (mode() !== 'cursor' && e.pointerType === 'mouse') this.play(button, null, 'hop');
      }, {signal});
      button.addEventListener('click', e => {
        if (mode() === 'both') { this.cancel(); this.play(button, e, 'cursor'); }
        else this.play(button, e, mode());
      }, {signal});
    }
    disconnectedCallback() {
      this.events?.abort();
      this.events = null;
      this.cancel();
    }
    cancel() {
      if (!this.run) return;
      cancelAnimationFrame(this.run.raf);
      this.run.listeners.abort();
      this.run.sprite.remove();
      this.run.target?.remove();
      this.run = null;
    }
    play(button, event, mode) {
      if (this.run || this.reduce.matches) return;
      const cursor = mode === 'cursor';
      const pointer = Boolean(event?.detail);
      const follows = cursor && pointer && !['touch','pen'].includes(event.pointerType)
        && matchMedia('(any-pointer:fine)').matches;
      const b = button.getBoundingClientRect();
      const cx = b.left + b.width/2;
      const sprite = document.createElement('span');
      const style = getComputedStyle(this);
      for (const k of ['--hop-sheet','--hop-size','--hop-z']) sprite.style.setProperty(k, style.getPropertyValue(k));
      sprite.className = 'lh-sprite';
      sprite.setAttribute('aria-hidden', 'true');
      document.body.append(sprite);
      const D = sprite.offsetWidth;
      const startX = clamp(cx - D/2 + (cursor ? -D*.43 : D*.29), 0, Math.max(0,innerWidth-D));
      const startY = clamp(b.bottom - D*(cursor ? .35 : .72), 6, Math.max(6,innerHeight-D-4));
      let tx = pointer && cursor ? event.clientX : cx + (cursor ? D*.18 : 0);
      let ty = pointer && cursor ? event.clientY : Math.max(32,b.top-15);
      const listeners = new AbortController();
      const signal = listeners.signal;
      let target;
      if (cursor && this.hasAttribute('data-show-target')) {
        target = document.createElement('span');
        target.className = 'lh-target';
        target.style.setProperty('--hop-z', style.getPropertyValue('--hop-z'));
        target.setAttribute('aria-hidden', 'true');
        document.body.append(target);
      }
      if (follows) addEventListener('pointermove', e => {
        if (e.pointerType === 'mouse') { tx = e.clientX; ty = e.clientY; }
      }, {signal, passive:true});
      addEventListener('blur', () => this.cancel(), {signal,once:true});
      addEventListener('resize', () => this.cancel(), {signal,once:true});
      addEventListener('keydown', e => { if (e.key === 'Escape') this.cancel(); }, {signal});
      const run = this.run = {sprite,target,listeners,raf:0};
      let t0, release, holdStart;
      const grip = () => [
        clamp(tx - D*.746, -D*.16, innerWidth-D*.84),
        clamp(ty - D*.19, -D*.10, innerHeight-D*.48)
      ];
      const draw = now => {
        if (this.run !== run) return;
        t0 ??= now;
        const t = now-t0;
        let x = startX, y = startY, frame = 0, opacity = 1;
        if (cursor) {
          const [gx,gy] = grip();
          if (t < 130) {
            frame = t < 60 ? 0 : 2; x += 6*(t/130);
          } else if (t < 490) {
            const q = (t-130)/360;
            frame = 3; x = mix(startX+6,gx,ease(q)); y = mix(startY,gy,q) - Math.sin(Math.PI*q)*45;
          } else if (t < 1170) {
            holdStart ??= now;
            frame = 3; x = gx; y = gy + Math.sin((now-holdStart)/55)*1.4;
          } else if (t < 1530) {
            release ??= [gx,gy];
            const q = (t-1170)/360;
            frame = q < .63 ? 3 : 0; x = release[0]+q*17; y = release[1]+q*q*118;
            opacity = 1 - clamp((q-.40)/.60,0,1);
          } else { this.cancel(); return; }
          if (target) {
            pos(target,tx-8.5,ty-8.5);
            target.style.opacity = t < 1170 ? '1' : '0';
          }
        } else {
          if (t < 120) { frame = t < 55 ? 0 : 2; }
          else if (t < 525) {
            const q = (t-120)/405;
            frame = 3; y -= Math.sin(Math.PI*q)*Math.min(59,D*.49);
          } else if (t < 710) {
            frame = 0; opacity = 1 - clamp((t-570)/140,0,1);
          } else { this.cancel(); return; }
        }
        sprite.dataset.frame = frame;
        sprite.style.opacity = opacity;
        pos(sprite,x,y);
        run.raf = requestAnimationFrame(draw);
      };
      draw(performance.now());
    }
  }
  customElements.define('logo-hop',LogoHop);
})();
