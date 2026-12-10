(() => {
 if (customElements.get('logo-hop')) return;
 const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
 const mix = (a,b,t) => a+(b-a)*t;
 const ease = t => 1 - (1-t)**2;
 const all = new Set(); // every <logo-hop> on the page: only one character at a time
 const pos = (e,x,y) => { e.style.transform = `translate3d(${x}px,${y}px,0)`; };
 class LogoHop extends HTMLElement {
  connectedCallback() {
   if (this.events) return;
   all.add(this);
   const button = this.querySelector('.lh-trigger');
   if (!button) return;
   this.events = new AbortController();
   const signal = this.events.signal;
   this.reduce = matchMedia('(prefers-reduced-motion: reduce)');
   this.reduce.addEventListener('change', e => { if (e.matches) this.cancel(); }, {signal});
   button.addEventListener('pointerenter', e => {
    if (this.dataset.mode !== 'cursor' && e.pointerType === 'mouse') this.play(button, null);
   }, {signal});
   button.addEventListener('click', e => this.click(button, e), {signal});
  }
  disconnectedCallback() {
   all.delete(this);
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
   this.run.button?.setAttribute('aria-pressed', 'false');
   this.run = null;
  }
  // Click on a data-stay logo: let the character out to hang around; click again to send him away.
  click(button, e) {
   if (!this.hasAttribute('data-stay')) return this.play(button, e);
   if (this.run?.buddy) return this.dismiss();
   if (this.reduce.matches) return;
   this.cancel(); // end a hover hop that is still in the air
   this.buddy(button);
  }
  dismiss() {
   if (this.run?.buddy) this.run.leaving = true;
  }
  buddy(button) {
   for (const el of all) if (el !== this) el.cancel();
   const b = button.getBoundingClientRect();
   const sprite = document.createElement('span');
   const style = getComputedStyle(this);
   for (const k of ['--hop-sheet','--hop-size','--hop-z']) sprite.style.setProperty(k, style.getPropertyValue(k));
   sprite.className = 'lh-sprite';
   sprite.setAttribute('aria-hidden', 'true');
   document.body.append(sprite);
   const D = sprite.offsetWidth;
   const listeners = new AbortController();
   const signal = listeners.signal;
   const run = this.run = {sprite, listeners, raf:0, buddy:true, leaving:false, button};
   button.setAttribute('aria-pressed', 'true');
   const ptr = {x:0, t:-1e9};
   addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') { ptr.x = e.clientX; ptr.t = performance.now(); }
   }, {signal, passive:true});
   addEventListener('keydown', e => { if (e.key === 'Escape') this.cancel(); }, {signal});
   const rnd = (a,b) => a + Math.random()*(b-a);
   const pick = a => a[Math.floor(Math.random()*a.length)];
   const floor = () => Math.max(6, innerHeight - D - 6);
   const minX = () => -D*.1;
   const maxX = () => Math.max(0, innerWidth - D*.9);
   let x = clamp(b.left + b.width/2 - D/2 + D*.29, minX(), maxX());
   let y = clamp(b.bottom - D*.72, 6, floor());
   let face = 1, sx = 1, frame = 0, rot = 0, opacity = 1;
   // Actions are thunks, evaluated when they start, so they begin from wherever he is then.
   const timed = (dur, fn, end) => () => ({dur, fn, end});
   const arc = (dx, dur, apex, spin = 0) => () => {
    const x0 = x, y0 = y, y1 = floor(), x1 = clamp(x + dx, minX(), maxX());
    return {dur, fn: q => {
     frame = q < .88 ? 3 : 0; x = mix(x0,x1,ease(q)); y = mix(y0,y1,q) - Math.sin(Math.PI*q)*apex; rot = spin*q;
    }, end: () => { x = x1; y = y1; rot = 0; }};
   };
   const near = () => performance.now() - ptr.t < 3500;
   const idle = ms => timed(ms, () => { frame = 0; y = floor(); if (near()) face = ptr.x > x + D/2 ? 1 : -1; });
   const walk = target => () => {
    const x0 = x, tx = clamp(target(), minX(), maxX());
    if (Math.abs(tx - x0) > 1) face = tx > x0 ? 1 : -1;
    return {dur: Math.max(200, Math.abs(tx - x0)/130*1000), fn: (q,t) => {
     x = mix(x0,tx,q); y = floor(); frame = Math.floor(t/150) % 2 ? 2 : 1;
    }, end: () => { frame = 0; }};
   };
   const cheer = timed(1000, q => { frame = 3; y = floor() - Math.abs(Math.sin(q*Math.PI*3))*16; }, () => { y = floor(); });
   const spin = timed(850, q => { frame = 0; sx = Math.cos(q*Math.PI*4); y = floor() - Math.sin(q*Math.PI)*34; }, () => { sx = 1; y = floor(); });
   const dance = timed(1200, (q,t) => { frame = Math.floor(t/150) % 2 ? 0 : 3; y = floor() - (frame === 3 ? 8 : 0); }, () => { y = floor(); });
   const flip = () => arc(face*D*.5, 720, 96, 360)();
   const tricks = [[arc(0,480,62)], [arc(0,420,50), arc(0,420,66)], [flip], [cheer], [spin], [dance]];
   const refill = () => {
    if (near() && Math.abs(ptr.x - (x + D/2)) > D*.8 && Math.random() < .7) return [walk(() => ptr.x - D/2), ...pick(tricks)];
    const out = [idle(rnd(350,900))];
    if (Math.random() < .6) out.push(walk(() => rnd(minX(), maxX())));
    return out.concat(pick(tricks));
   };
   const queue = [arc(D*.35, 560, 40)]; // hop down out of the logo onto the "floor" (bottom of the viewport)
   let act = null, t0 = 0, leave = null;
   const draw = now => {
    if (this.run !== run) return;
    if (run.leaving) {
     leave ??= {t0: now, x0: x, y0: y};
     const q = clamp((now - leave.t0)/520, 0, 1);
     frame = q < .7 ? 3 : 0; rot = 0; sx = 1;
     x = leave.x0 + face*q*D*.35; y = leave.y0 - Math.sin(Math.PI*q)*60 + q*q*50;
     opacity = 1 - clamp((q - .3)/.7, 0, 1);
     if (q >= 1) { this.cancel(); return; }
    } else {
     x = clamp(x, minX(), maxX());
     if (!act) { if (!queue.length) queue.push(...refill()); act = queue.shift()(); t0 = now; }
     const t = now - t0, q = clamp(t/act.dur, 0, 1);
     act.fn(q, t);
     if (q >= 1) { act.end?.(); act = null; }
    }
    sprite.dataset.frame = frame;
    sprite.style.opacity = opacity;
    sprite.style.transform = `translate3d(${x}px,${y}px,0) scaleX(${face*sx}) rotate(${rot}deg)`;
    run.raf = requestAnimationFrame(draw);
   };
   draw(performance.now());
  }
  play(button, event) {
   if (this.run || this.reduce.matches) return;
   for (const el of all) if (el !== this) el.cancel();
   const cursor = this.dataset.mode === 'cursor';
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
