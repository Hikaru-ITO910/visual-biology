(function () {
  'use strict';

  const scriptURL = document.currentScript?.src || document.baseURI;
  const templates = new Map();

  function template(asset) {
    if (!templates.has(asset)) {
      const url = new URL('new-art/' + asset + '.svg?v=motion1', scriptURL).href;
      const promise = fetch(url).then(response => {
        if (!response.ok) throw new Error('The observation artwork could not be loaded.');
        return response.text();
      }).then(text => {
        const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
        const art = doc.documentElement;
        if (doc.querySelector('parsererror') || art.localName !== 'svg' ||
            art.getAttribute('viewBox') !== '0 0 724 724') {
          throw new Error('The observation artwork is incomplete.');
        }
        return art;
      }).catch(error => {
        templates.delete(asset);
        throw error;
      });
      templates.set(asset, promise);
    }
    return templates.get(asset);
  }

  function mount({kind, diagram, button, note, state}) {
    if (!diagram || !button) throw new Error('An observation diagram and motion button are required.');
    diagram.protistMotion?.destroy();
    const model = window.ProtistMotionModels?.[kind];
    state = state || {running: null, time: 0};
    if (state.running == null) state.running = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    state.time = Number.isFinite(state.time) ? Math.max(0, state.time) : 0;

    let dead = false, ready = false, failed = false, visible = true;
    let raf = 0, lastDraw = null, prepared = null;
    const fallback = [...diagram.children].find(element => element.localName === 'image');
    const markers = new Map();
    for (const target of diagram.querySelectorAll('.target[data-part]')) {
      const halo = target.querySelector('.halo');
      const dot = target.querySelector('circle[r="4"]');
      const leader = target.querySelector('.leader');
      const label = target.querySelector('.disc');
      if (halo && dot && leader && label) markers.set(Number(target.dataset.part), {
        halo, dot, leader,
        origin: [halo.getAttribute('cx'), halo.getAttribute('cy')],
        end: [label.getAttribute('cx'), label.getAttribute('cy')]
      });
    }

    // Follow the anatomical point while keeping the numbered label easy to tap.
    function setAnchor(index, x, y) {
      const marker = markers.get(index);
      if (!marker || !Number.isFinite(x) || !Number.isFinite(y)) return;
      const cx = x.toFixed(2), cy = y.toFixed(2);
      for (const element of [marker.halo, marker.dot]) {
        element.setAttribute('cx', cx);
        element.setAttribute('cy', cy);
      }
      marker.leader.setAttribute('d', 'M' + cx + ' ' + cy + 'L' + marker.end.join(' '));
    }

    button.classList.add('protist-motion-toggle');
    button.disabled = true;
    button.textContent = '動きを準備中…';
    button.setAttribute('aria-pressed', String(state.running));
    diagram.dataset.motionKind = kind;
    diagram.dataset.motionState = 'loading';
    if (note) note.textContent = model?.note || '動きを観察しやすい速さで示す模式表現です。';

    function updateControls() {
      diagram.dataset.motionState = failed ? 'error' : ready ? (state.running ? 'running' : 'paused') : 'loading';
      if (!ready || failed) return;
      button.disabled = false;
      button.textContent = state.running ? '動きを止める' : '動きを再開';
      button.setAttribute('aria-pressed', String(state.running));
      button.title = state.running ? '動きを一時停止して構造を観察します' : '止めた位置から動きを再開します';
      button.classList.toggle('is-running', Boolean(state.running));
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
        prepared.draw(state.time);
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
      // Keep the last rendered time, including through selection and remounts.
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
      destroy() {
        if (dead) return;
        dead = true;
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        observer?.disconnect();
        prepared?.destroy?.();
        button.removeEventListener('click', toggle);
        document.removeEventListener('visibilitychange', synchronize);
        if (diagram.protistMotion === api) delete diagram.protistMotion;
      }
    };
    diagram.protistMotion = api;

    Promise.resolve().then(() => {
      if (!model?.prepare || !model.asset) throw new Error('The motion model is unavailable.');
      return template(model.asset);
    }).then(source => {
      if (dead) return;
      const art = document.importNode(source, true);
      art.setAttribute('class', 'protist-motion-art');
      art.dataset.motionKind = kind;
      art.setAttribute('x', '0');
      art.setAttribute('y', '0');
      art.setAttribute('width', '724');
      art.setAttribute('height', '724');
      art.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      art.setAttribute('aria-hidden', 'true');
      art.setAttribute('focusable', 'false');
      art.setAttribute('pointer-events', 'none');
      prepared = model.prepare(art, diagram, {setAnchor});
      prepared.draw(state.time);
      if (fallback?.parentNode === diagram) diagram.replaceChild(art, fallback);
      else diagram.insertBefore(art, diagram.firstChild);
      ready = true;
      updateControls();
      synchronize();
    }).catch(() => {
      if (dead) return;
      failed = true;
      prepared?.destroy?.();
      for (const [index, marker] of markers) setAnchor(index, ...marker.origin.map(Number));
      diagram.dataset.motionState = 'error';
      button.disabled = true;
      button.textContent = '静止図を表示中';
      button.setAttribute('aria-pressed', 'false');
      if (note) note.textContent = '動きを読み込めなかったため、静止図を表示しています。ページを再読み込みすると、もう一度読み込めます。';
    });
    return api;
  }

  window.ProtistMotion = {mount};
})();
