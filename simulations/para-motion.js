(function () {
  'use strict';

  const assetURL = new URL('new-art/para.svg?v=motion1', document.currentScript?.src || document.baseURI).href;
  const noteText = '繊毛と収縮胞の動きを、観察しやすい速さで示しています。体の位置は固定した模式表現です。';
  const smooth = t => t * t * (3 - 2 * t);
  const number = n => Number(n).toFixed(2);
  let templatePromise = null;

  function template() {
    if (!templatePromise) {
      templatePromise = fetch(assetURL).then(response => {
        if (!response.ok) throw new Error('The paramecium artwork could not be loaded.');
        return response.text();
      }).then(text => {
        const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
        const art = doc.documentElement;
        if (doc.querySelector('parsererror') || art.localName !== 'svg' ||
            art.querySelectorAll('[data-para-reservoir]').length !== 2 ||
            art.querySelectorAll('[data-para-cilium]').length < 100) {
          throw new Error('The paramecium artwork is incomplete.');
        }
        return art;
      }).catch(error => {
        templatePromise = null;
        throw error;
      });
    }
    return templatePromise;
  }

  // The base stays on the body; a stiffer stroke and a more curved return
  // have different durations. Adjacent cilia have a small phase difference.
  function ciliumPath(time, index) {
    const phase = (time / 1380 + index * .047) % 1;
    const returning = phase >= .42;
    const t = returning ? (phase - .42) / .58 : phase / .42;
    const angle = returning ? .72 - 1.44 * smooth(t) : -.72 + 1.44 * smooth(t);
    const bend = returning ? Math.sin(Math.PI * t) : 0;
    const c1x = 11 * Math.cos(angle * .4) - 3 * bend;
    const c1y = 11 * Math.sin(angle * .4) + 5 * bend;
    const c2x = 23 * Math.cos(angle * .85) - 9 * bend;
    const c2y = 23 * Math.sin(angle * .85) + 10 * bend;
    const length = 33 - 3 * bend;
    return 'M-2 0C' + [c1x, c1y, c2x, c2y, length * Math.cos(angle), length * Math.sin(angle)].map(number).join(' ');
  }

  function oralPath(time, index) {
    const phase = 2 * Math.PI * (time / 1280 + index * .067);
    const bend = Math.sin(phase);
    return 'M0 -4Q' + number(1 + 3 * bend) + ' ' + number(1 + Math.cos(phase)) +
      ' ' + number(5 + 4 * bend) + ' ' + number(6 + 2 * Math.cos(phase));
  }

  // Only the central reservoir changes size. The radial collecting canals
  // remain separate structures. Timing is illustrative, not a measured rate.
  function reservoirRadius(time, rear) {
    const phase = (time / (rear ? 7400 : 6800) + (rear ? .59 : .08)) % 1;
    if (phase < .78) return 6.5 + 13.5 * smooth(phase / .78);
    if (phase < .90) return 20 - 13.5 * smooth((phase - .78) / .12);
    return 6.5;
  }

  function mount({diagram, button, note, state}) {
    if (!diagram || !button) throw new Error('An observation diagram and motion button are required.');
    diagram.paraMotion?.destroy();
    state = state || {running: null, time: 0};
    if (state.running == null) state.running = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    state.time = Number.isFinite(state.time) ? Math.max(0, state.time) : 0;

    let dead = false, ready = false, failed = false, visible = true;
    let raf = 0, lastDraw = null, art = null;
    let cilia = [], reservoirs = [];
    const fallback = [...diagram.children].find(element => element.localName === 'image');
    button.classList.add('para-motion-toggle');
    button.disabled = true;
    button.textContent = '動きを準備中…';
    button.setAttribute('aria-pressed', String(state.running));
    diagram.dataset.motionState = 'loading';
    if (note) note.textContent = noteText;

    function updateControls() {
      diagram.dataset.motionState = failed ? 'error' : ready ? (state.running ? 'running' : 'paused') : 'loading';
      if (!ready || failed) return;
      button.disabled = false;
      button.textContent = state.running ? '動きを止める' : '動きを再開';
      button.setAttribute('aria-pressed', String(state.running));
      button.title = state.running ? '繊毛と収縮胞の動きを一時停止します' : '止めた位置から動きを再開します';
      button.classList.toggle('is-running', Boolean(state.running));
    }

    function draw() {
      const time = state.time;
      for (const cilium of cilia) {
        const d = cilium.oral ? oralPath(time, cilium.index) : ciliumPath(time, cilium.index);
        for (const shaft of cilium.shafts) shaft.setAttribute('d', d);
      }
      for (const reservoir of reservoirs) {
        const radius = number(reservoirRadius(time, reservoir.dataset.paraReservoir === 'rear'));
        reservoir.setAttribute('rx', radius);
        reservoir.setAttribute('ry', radius);
      }
    }

    function active() {
      return !dead && ready && state.running && visible && !document.hidden && diagram.isConnected;
    }

    function tick(now) {
      raf = 0;
      if (!active()) { lastDraw = null; return; }
      if (lastDraw === null) lastDraw = now;
      if (now - lastDraw >= 32) {
        state.time += Math.min(150, now - lastDraw);
        lastDraw = now;
        draw();
      }
      raf = requestAnimationFrame(tick);
    }

    function synchronize() {
      if (!active()) {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        lastDraw = null;
      } else if (!raf) {
        lastDraw = null;
        raf = requestAnimationFrame(tick);
      }
    }

    function toggle() {
      if (!ready || dead || failed) return;
      // state.time always describes the last drawn frame. Do not add wall
      // time here, so pausing and rebuilding preserve precisely that frame.
      state.running = !state.running;
      updateControls();
      synchronize();
    }

    const observer = typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries => {
      visible = entries.some(entry => entry.isIntersecting);
      synchronize();
    }, {rootMargin: '100px'}) : null;
    observer?.observe(diagram);
    button.addEventListener('click', toggle);
    document.addEventListener('visibilitychange', synchronize);

    const api = {
      toggle,
      getState() { return {running: Boolean(state.running), time: state.time, ready, failed}; },
      destroy() {
        if (dead) return;
        dead = true;
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        observer?.disconnect();
        button.removeEventListener('click', toggle);
        document.removeEventListener('visibilitychange', synchronize);
        if (diagram.paraMotion === api) delete diagram.paraMotion;
      }
    };
    diagram.paraMotion = api;

    template().then(source => {
      if (dead) return;
      art = document.importNode(source, true);
      art.setAttribute('class', 'para-motion-art');
      art.setAttribute('x', '0');
      art.setAttribute('y', '0');
      art.setAttribute('width', '724');
      art.setAttribute('height', '724');
      art.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      art.setAttribute('aria-hidden', 'true');
      art.setAttribute('focusable', 'false');
      art.setAttribute('pointer-events', 'none');
      cilia = [...art.querySelectorAll('[data-para-cilium]')].map(element => ({
        oral: element.hasAttribute('data-para-oral'),
        index: Number(element.dataset.paraCilium.split('-').pop()),
        shafts: [...element.querySelectorAll('[data-para-shaft]')]
      }));
      reservoirs = [...art.querySelectorAll('[data-para-reservoir]')];
      draw();
      if (fallback?.parentNode === diagram) diagram.replaceChild(art, fallback);
      else diagram.insertBefore(art, diagram.firstChild);
      ready = true;
      updateControls();
      synchronize();
    }).catch(() => {
      if (dead) return;
      failed = true;
      diagram.dataset.motionState = 'error';
      button.disabled = true;
      button.textContent = '静止図を表示中';
      button.setAttribute('aria-pressed', 'false');
      if (note) note.textContent = '動きを読み込めなかったため、静止図を表示しています。ページを再読み込みすると、もう一度読み込めます。';
    });
    return api;
  }

  window.ParameciumMotion = {mount};
})();
