(function () {
  'use strict';

  const scenes = window.CellScenes;
  const keys = ['animal', 'plant', 'bacteria'];
  const crops = {
    animal: {x: 100, y: 185, w: 1320, h: 825},
    plant: {x: 22, y: 94, w: 1492, h: 915},
    bacteria: {x: 0, y: 180, w: 2000, h: 760}
  };
  const points = {
    animal: [
      ['小胞の輸送', '金色の小胞が小胞体付近からゴルジ体へ移動し、ゴルジ体から細胞膜へ向かいます。膜に到達する場面で、内容物の放出を示します。'],
      ['小器官の移動', 'ミトコンドリアの形を保ち、細胞内で緩やかに位置が変わる様子を示します。']
    ],
    plant: [
      ['細胞質流動', '液胞の外側の細胞質を流れる小さな粒子に注目してください。核や液胞の中を通らない経路にしています。'],
      ['葉緑体の移動', '葉緑体の形と内部のグラナを保って動かしています。実際の葉緑体には、光などに応じて位置を変えるしくみもあります。']
    ],
    bacteria: [
      ['鞭毛の回転', 'らせん形の鞭毛が長軸のまわりを回転する様子です。回転を追えるように、観察用に遅く表示しています。'],
      ['短い線毛', '外周から伸びる短い突起は線毛です。ここでは、表面への付着に関わる線毛を固定して描いています。長い青い鞭毛との形の違いを観察してください。'],
      ['リボソームの動き', '大小2つのサブユニットの形を保ち、細胞質中で位置が細かく変わる様子を表しています。タンパク質合成の反応速度を示すものではありません。']
    ]
  };
  const $ = id => document.getElementById(id);
  const canvas = $('cell-canvas');
  const ctx = canvas.getContext('2d');
  const viewport = $('viewport');
  const panel = $('cell-panel');
  const play = $('play');
  const state = $('state');
  const loading = $('loading');
  const loadingMessage = $('loading-message');
  const retry = $('retry');
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const times = {animal: 0, plant: 0, bacteria: 0};
  const flags = {};
  const imageCache = new Map();
  const sceneCache = new Map();
  let selected = null;
  let activeAssets = null;
  let phase = 'loading';
  let running = !motionPreference.matches;
  let speed = 1;
  let zoom = 1;
  let originalOnly = false;
  let cssWidth = 800;
  let cssHeight = 500;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let requestVersion = 0;
  let raf = 0;
  let last = 0;
  let pageSuspended = false;

  if (!ctx || !scenes || keys.some(key => !scenes[key])) {
    state.textContent = '表示を準備できませんでした';
    loadingMessage.textContent = 'このブラウザでは図を表示できませんでした。ページを再読み込みするか、細胞図鑑をご利用ください。';
    loading.classList.add('error');
    panel.setAttribute('aria-busy', 'false');
    retry.hidden = false;
    retry.textContent = 'ページを再読み込み';
    retry.addEventListener('click', () => window.location.reload());
    return;
  }

  keys.forEach(key => {
    flags[key] = Object.fromEntries(scenes[key].phenomena.map(item => [item.id, true]));
  });

  // Image promises are shared across tab switches. A failed image is evicted so
  // retrying can fetch it again without discarding its successfully loaded pair.
  function loadImage(src) {
    if (imageCache.has(src)) return imageCache.get(src);
    const promise = new Promise((resolve, reject) => {
      const image = new Image();
      image.decoding = 'async';
      const timer = window.setTimeout(() => finish(new Error('Image request timed out')), 30000);
      let settled = false;
      function finish(error) {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        image.onload = null;
        image.onerror = null;
        if (error) {
          image.src = '';
          reject(error);
        } else {
          resolve(image);
        }
      }
      image.onload = () => finish();
      image.onerror = () => finish(new Error('Image request failed'));
      image.src = src;
    });
    imageCache.set(src, promise);
    promise.catch(() => {
      if (imageCache.get(src) === promise) imageCache.delete(src);
    });
    return promise;
  }

  function loadAssets(key) {
    if (sceneCache.has(key)) return sceneCache.get(key);
    const promise = Promise.all([
      loadImage('assets/' + key + '-original.webp'),
      loadImage('assets/' + key + '-clean.webp')
    ]).then(([original, clean]) => ({
      original,
      clean,
      maskCanvasFactory(width, height) {
        const mask = document.createElement('canvas');
        mask.width = width;
        mask.height = height;
        return mask;
      }
    }));
    sceneCache.set(key, promise);
    promise.catch(() => {
      if (sceneCache.get(key) === promise) sceneCache.delete(key);
    });
    return promise;
  }

  function hasVisibleMotion() {
    return selected && Object.values(flags[selected]).some(Boolean);
  }

  function shouldAnimate() {
    return phase === 'ready' && running && !originalOnly &&
      !document.hidden && !pageSuspended && hasVisibleMotion();
  }

  function stopFrames() {
    if (raf) window.cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
  }

  function syncFrames() {
    if (!shouldAnimate()) {
      stopFrames();
    } else if (!raf) {
      raf = window.requestAnimationFrame(frame);
    }
  }

  function frame(now) {
    raf = 0;
    if (!shouldAnimate()) {
      last = 0;
      return;
    }
    const dt = last ? Math.min((now - last) / 1000, 0.06) : 0;
    last = now;
    times[selected] += dt * speed;
    draw();
    syncFrames();
  }

  function updateState() {
    const available = phase === 'ready';
    const showingMotion = running && !originalOnly;
    play.textContent = showingMotion ? '一時停止' : '再生';
    play.setAttribute('aria-label', showingMotion ? 'アニメーションを一時停止' : 'アニメーションを再生');
    ['play', 'restart', 'speed', 'original'].forEach(id => { $(id).disabled = !available; });
    $('zoom-out').disabled = !available || zoom <= 1;
    $('zoom-in').disabled = !available || zoom >= 2.5;
    $('zoom-value').textContent = Math.round(zoom * 100) + '%';
    document.querySelectorAll('#phenomena input').forEach(input => { input.disabled = !available; });
    $('original').textContent = originalOnly ? 'アニメーションに戻る' : '静止画を見る';
    $('original').setAttribute('aria-pressed', String(originalOnly));
    canvas.setAttribute('aria-label', scenes[selected].title + (originalOnly ? 'の静止画' : 'のアニメーション'));
    if (phase === 'loading') state.textContent = '画像を読み込んでいます';
    else if (phase === 'error') state.textContent = '読み込みエラー';
    else if (originalOnly) state.textContent = '静止画';
    else if (!hasVisibleMotion()) state.textContent = '動きは非表示';
    else state.textContent = running ? '再生中' : '停止中';
  }

  function draw() {
    if (phase !== 'ready' || !activeAssets) return;
    const crop = crops[selected];
    const scale = cssWidth / crop.w;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssWidth, cssHeight);
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, cssWidth, cssHeight);
    ctx.save();
    ctx.scale(scale, scale);
    ctx.translate(-crop.x, -crop.y);
    ctx.drawImage(activeAssets.original, 0, 0, 1536, 1024);
    // The native long flagella extend beyond the original 1536 px plate.
    // Extend only its rightmost background strip, preserving cell geometry.
    if (crop.x + crop.w > 1536) {
      ctx.drawImage(activeAssets.original, 1535, 0, 1, 1024,
        1536, 0, crop.x + crop.w - 1536, 1024);
    }
    if (!originalOnly) {
      scenes[selected].draw(ctx, activeAssets, times[selected], flags[selected]);
    } else if (selected === 'bacteria') {
      // The published still also contains the approved long flagella.
      scenes.bacteria.draw(ctx, activeAssets, 0, {flagella: false, diffusion: false});
    }
    ctx.restore();
  }

  function resize() {
    if (phase !== 'ready') return;
    const crop = crops[selected];
    const width = Math.max(260, viewport.clientWidth) * zoom;
    const height = width * crop.h / crop.w;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    cssWidth = width;
    cssHeight = height;
    dpr = ratio;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    const pixelWidth = Math.round(width * ratio);
    const pixelHeight = Math.round(height * ratio);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    updateState();
    draw();
  }

  function renderSceneInfo(key) {
    keys.forEach(other => {
      const tab = $('tab-' + other);
      tab.setAttribute('aria-selected', String(other === key));
      tab.tabIndex = other === key ? 0 : -1;
    });
    panel.setAttribute('aria-labelledby', 'tab-' + key);
    $('scene-title').textContent = scenes[key].title;
    $('atlas-link').href = '../cell.html#' + key;
    $('atlas-link').textContent = scenes[key].title + 'の構造を図鑑で見る';
    $('bacteria-note').hidden = key !== 'bacteria';
    const phenomena = $('phenomena');
    phenomena.replaceChildren();
    scenes[key].phenomena.forEach(item => {
      const label = document.createElement('label');
      const input = document.createElement('input');
      const text = document.createElement('span');
      input.type = 'checkbox';
      input.checked = flags[key][item.id];
      input.id = 'phenomenon-' + item.id;
      text.textContent = item.label;
      input.addEventListener('change', () => {
        flags[key][item.id] = input.checked;
        updateState();
        draw();
        syncFrames();
      });
      label.append(input, text);
      phenomena.append(label);
    });
    const aside = $('observation');
    const heading = document.createElement('h2');
    heading.textContent = '観察のポイント';
    aside.replaceChildren(heading);
    points[key].forEach(([title, description]) => {
      const item = document.createElement('div');
      const h3 = document.createElement('h3');
      const text = document.createElement('p');
      item.className = 'observe-item';
      h3.textContent = title;
      text.textContent = description;
      item.append(h3, text);
      aside.append(item);
    });
  }

  async function loadCurrent() {
    const key = selected;
    const version = ++requestVersion;
    stopFrames();
    phase = 'loading';
    activeAssets = null;
    canvas.hidden = true;
    loading.hidden = false;
    loading.classList.remove('error');
    loadingMessage.textContent = scenes[key].title + 'の図を準備しています…';
    retry.hidden = true;
    panel.setAttribute('aria-busy', 'true');
    updateState();
    try {
      const assets = await loadAssets(key);
      // A slow request from an earlier tab must never replace the active one.
      if (version !== requestVersion || key !== selected) return;
      activeAssets = assets;
      phase = 'ready';
      loading.hidden = true;
      canvas.hidden = false;
      panel.setAttribute('aria-busy', 'false');
      resize();
      syncFrames();
    } catch (error) {
      if (version !== requestVersion || key !== selected) return;
      phase = 'error';
      activeAssets = null;
      canvas.hidden = true;
      loading.hidden = false;
      loading.classList.add('error');
      loadingMessage.textContent = '図を読み込めませんでした。通信状態を確認し、もう一度読み込んでください。別の細胞へ切り替えることもできます。';
      retry.hidden = false;
      panel.setAttribute('aria-busy', 'false');
      updateState();
      stopFrames();
    }
  }

  function select(key, focus) {
    selected = key;
    originalOnly = false;
    zoom = 1;
    viewport.scrollTo(0, 0);
    renderSceneInfo(key);
    if (focus) $('tab-' + key).focus();
    loadCurrent();
  }

  function keyFromURL() {
    const key = window.location.hash.slice(1);
    return keys.includes(key) ? key : 'animal';
  }

  function navigate(key, focus) {
    if (!keys.includes(key)) return;
    if (window.location.hash !== '#' + key) {
      window.history.pushState(null, '', '#' + key);
    }
    if (key !== selected) select(key, focus);
    else if (focus) $('tab-' + key).focus();
  }

  function syncFromURL() {
    const key = keyFromURL();
    if (window.location.hash !== '#' + key) window.history.replaceState(null, '', '#' + key);
    if (key !== selected) select(key, false);
  }

  document.querySelectorAll('[data-scene]').forEach(button => {
    button.addEventListener('click', () => navigate(button.dataset.scene, false));
  });
  document.querySelector('.tabs').addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const current = keys.indexOf(selected);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? keys.length - 1 :
      (current + (event.key === 'ArrowRight' ? 1 : keys.length - 1)) % keys.length;
    navigate(keys[next], true);
  });
  play.addEventListener('click', () => {
    if (phase !== 'ready') return;
    if (originalOnly) {
      originalOnly = false;
      running = true;
    } else {
      running = !running;
    }
    stopFrames();
    updateState();
    draw();
    syncFrames();
  });
  $('restart').addEventListener('click', () => {
    times[selected] = 0;
    originalOnly = false;
    stopFrames();
    updateState();
    draw();
    syncFrames();
  });
  $('speed').addEventListener('change', event => {
    const value = Number(event.target.value);
    if ([0.25, 0.5, 1, 1.5].includes(value)) speed = value;
    last = 0;
  });
  $('zoom-in').addEventListener('click', () => {
    zoom = Math.min(2.5, zoom + 0.5);
    resize();
  });
  $('zoom-out').addEventListener('click', () => {
    zoom = Math.max(1, zoom - 0.5);
    resize();
  });
  $('original').addEventListener('click', () => {
    originalOnly = !originalOnly;
    stopFrames();
    updateState();
    draw();
    syncFrames();
  });
  $('expand').addEventListener('click', event => {
    const full = document.body.classList.toggle('full');
    event.currentTarget.textContent = full ? '通常表示' : '大きく表示';
    event.currentTarget.setAttribute('aria-pressed', String(full));
    resize();
  });
  retry.addEventListener('click', loadCurrent);
  document.addEventListener('keydown', event => {
    if (event.code !== 'Space' || event.altKey || event.ctrlKey || event.metaKey) return;
    const element = document.activeElement;
    if (element && (element.matches('input,select,textarea,button,a') || element.isContentEditable)) return;
    if (phase !== 'ready') return;
    event.preventDefault();
    play.click();
  });
  document.addEventListener('visibilitychange', () => {
    stopFrames();
    if (!document.hidden) draw();
    syncFrames();
  });
  window.addEventListener('pagehide', () => {
    pageSuspended = true;
    stopFrames();
  });
  window.addEventListener('pageshow', () => {
    pageSuspended = false;
    last = 0;
    syncFrames();
  });
  const onMotionPreferenceChange = event => {
    if (event.matches) running = false;
    stopFrames();
    updateState();
    draw();
    syncFrames();
  };
  if (motionPreference.addEventListener) motionPreference.addEventListener('change', onMotionPreferenceChange);
  else motionPreference.addListener(onMotionPreferenceChange);
  window.addEventListener('hashchange', syncFromURL);
  window.addEventListener('popstate', syncFromURL);
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(viewport);
  else window.addEventListener('resize', resize);
  syncFromURL();
}());
