/*
 * Animal cell motion, using the approved illustration as the only organelle art.
 * Logical drawing coordinates: 1536 × 1024. The caller draws assets.original
 * before invoking draw(), and controls the clock, viewport and play/pause state.
 * No DOM, frame scheduling, external dependency or mutation of the source image.
 */
(function () {
  'use strict';

  const TAU = Math.PI * 2;

  // Close-fitting outlines of the four orange mitochondria in the approved art.
  // A two-pixel margin retains their antialiasing; no nearby organelle is copied.
  const mitochondria = [
    {
      center: [399, 341], bounds: [331, 293, 137, 95],
      outline: [[419,295],[445,296],[462,308],[465,315],[465,329],
        [458,342],[440,354],[406,360],[373,383],[357,385],[343,379],
        [333,363],[334,350],[339,340],[354,326],[385,312],[405,299]],
      period: 15.5, dx: 6, dy: -3.5, angle: 0.009
    },
    {
      center: [749, 295], bounds: [649, 226, 198, 137],
      outline: [[792,229],[810,229],[827,235],[837,244],[844,259],
        [844,277],[837,297],[827,311],[809,328],[772,349],[746,357],
        [724,360],[706,359],[685,353],[673,346],[660,333],[653,318],
        [652,301],[656,290],[668,276],[688,266],[736,258],[769,237]],
      period: 18.0, dx: -8, dy: -4.5, angle: -0.011
    },
    {
      center: [1171, 748], bounds: [1047, 653, 248, 191],
      outline: [[1233,656],[1254,656],[1269,661],[1285,675],[1292,691],
        [1289,720],[1277,746],[1260,771],[1247,784],[1224,798],[1206,803],
        [1167,808],[1152,816],[1132,833],[1116,840],[1091,841],[1077,836],
        [1066,828],[1055,814],[1050,796],[1052,776],[1064,752],[1079,737],
        [1097,726],[1112,721],[1145,716],[1160,710],[1172,702],[1204,668],
        [1216,661]],
      period: 20.0, dx: -8, dy: 5.5, angle: 0.008
    },
    {
      center: [789, 866], bounds: [720, 823, 136, 85],
      outline: [[764,826],[798,828],[818,834],[836,844],[848,856],
        [852,865],[853,878],[848,891],[831,904],[813,905],[782,892],
        [748,892],[734,886],[723,872],[724,849],[738,834]],
      period: 16.5, dx: 7, dy: 4, angle: -0.013
    }
  ];

  const transportRoute = [
    { x: 937, y: 630 }, { x: 950, y: 611 },
    { x: 989, y: 595 }, { x: 1034, y: 605 }
  ];
  const secretionRoute = [
    { x: 1197, y: 463 }, { x: 1244, y: 450 },
    { x: 1304, y: 462 }, { x: 1346, y: 503 }
  ];

  let preparedLayers;
  let preparedOriginal;
  let preparedClean;

  // Work only on a small organelle crop. The largest orange region is retained;
  // the interior is filled so yellow cristae and pale highlights stay opaque.
  // The pale pink cytoplasm is never carried along with the moving sprite.
  function organelleMask(pixels, w, h) {
    const n = w * h;
    const candidate = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const j = i * 4;
      const r = pixels[j], g = pixels[j + 1], b = pixels[j + 2];
      candidate[i] = r > 160 && r - b > 23 && g - b > 5 ? 1 : 0;
    }
    const visited = new Uint8Array(n);
    const queue = new Int32Array(n);
    let largest = new Int32Array(0);
    for (let start = 0; start < n; start++) {
      if (!candidate[start] || visited[start]) continue;
      let head = 0, tail = 1;
      queue[0] = start; visited[start] = 1;
      while (head < tail) {
        const at = queue[head++], x = at % w, y = Math.floor(at / w);
        for (let yy = Math.max(0, y - 1); yy <= Math.min(h - 1, y + 1); yy++) {
          for (let xx = Math.max(0, x - 1); xx <= Math.min(w - 1, x + 1); xx++) {
            const next = yy * w + xx;
            if (candidate[next] && !visited[next]) {
              visited[next] = 1; queue[tail++] = next;
            }
          }
        }
      }
      if (tail > largest.length) largest = queue.slice(0, tail);
    }
    if (largest.length < 100) return null;
    const solid = new Uint8Array(n);
    for (let i = 0; i < largest.length; i++) solid[largest[i]] = 1;

    // Flood the outside; enclosed pale pixels belong to the organelle interior.
    const outside = new Uint8Array(n);
    let head = 0, tail = 0;
    function push(at) {
      if (!solid[at] && !outside[at]) {
        outside[at] = 1; queue[tail++] = at;
      }
    }
    for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
    for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
    while (head < tail) {
      const at = queue[head++], x = at % w, y = Math.floor(at / w);
      if (x) push(at - 1);
      if (x + 1 < w) push(at + 1);
      if (y) push(at - w);
      if (y + 1 < h) push(at + w);
    }
    for (let i = 0; i < n; i++) if (!outside[i]) solid[i] = 1;
    return solid;
  }

  function outerDistances(mask, w, h) {
    const d = new Float32Array(w * h);
    const diagonal = Math.SQRT2;
    for (let i = 0; i < d.length; i++) d[i] = mask[i] ? 0 : 1e5;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (x) d[i] = Math.min(d[i], d[i - 1] + 1);
        if (y) d[i] = Math.min(d[i], d[i - w] + 1);
        if (x && y) d[i] = Math.min(d[i], d[i - w - 1] + diagonal);
        if (x + 1 < w && y) d[i] = Math.min(d[i], d[i - w + 1] + diagonal);
      }
    }
    for (let y = h - 1; y >= 0; y--) {
      for (let x = w - 1; x >= 0; x--) {
        const i = y * w + x;
        if (x + 1 < w) d[i] = Math.min(d[i], d[i + 1] + 1);
        if (y + 1 < h) d[i] = Math.min(d[i], d[i + w] + 1);
        if (x && y + 1 < h) d[i] = Math.min(d[i], d[i + w - 1] + diagonal);
        if (x + 1 < w && y + 1 < h) d[i] = Math.min(d[i], d[i + w + 1] + diagonal);
      }
    }
    return d;
  }

  function getPreparedLayers(assets) {
    if (preparedLayers && preparedOriginal === assets.original &&
        preparedClean === assets.clean) return preparedLayers;
    if (typeof assets.maskCanvasFactory !== 'function') return null;
    const make = assets.maskCanvasFactory;
    const result = mitochondria.map(function (m) {
      const pad = 22;
      const b = m.bounds;
      const x = b[0] - pad, y = b[1] - pad;
      const w = b[2] + pad * 2, h = b[3] + pad * 2;
      const sprite = make(w, h), spriteCtx = sprite.getContext('2d');
      spriteCtx.drawImage(assets.original, x, y, w, h, 0, 0, w, h);
      const source = spriteCtx.getImageData(0, 0, w, h);
      const mask = organelleMask(source.data, w, h);
      if (!mask) return null;
      const distance = outerDistances(mask, w, h);

      const cleanup = make(w, h), cleanupCtx = cleanup.getContext('2d');
      cleanupCtx.drawImage(assets.clean, x, y, w, h, 0, 0, w, h);
      const fill = cleanupCtx.getImageData(0, 0, w, h);
      for (let i = 0; i < mask.length; i++) {
        const j = i * 4, r = source.data[j], g = source.data[j + 1], bl = source.data[j + 2];
        // Old organelle shadows are replaced fully for 8 px, then blended over
        // a further 10 px. There is no closed hard-edged pink patch boundary.
        let patchAlpha = 1 - smoothStep((distance[i] - 8) / 10);
        if (!mask[i]) {
          // Preserve nearby blue ER, purple nuclear envelope/ribosomes and any
          // separate golden structures, even when they enter the feather band.
          const background = r >= 225 && g >= 190 && bl >= 190 && bl - g < 18;
          if (!background && distance[i] > 1.1) patchAlpha = 0;
        }
        fill.data[j + 3] = Math.round(fill.data[j + 3] * patchAlpha);
        const alpha = mask[i] ? 1 : clamp01(1.35 - distance[i]);
        source.data[j + 3] = Math.round(source.data[j + 3] * alpha);
      }
      spriteCtx.putImageData(source, 0, 0);
      cleanupCtx.putImageData(fill, 0, 0);
      return { sprite: sprite, cleanup: cleanup, x: x, y: y };
    });
    if (result.some(function (entry) { return !entry; })) return null;
    preparedOriginal = assets.original;
    preparedClean = assets.clean;
    preparedLayers = result;
    return result;
  }

  function drawOrganelles(ctx, assets, t) {
    if (!assets.clean || !assets.clean.width || !assets.original) return;
    const layers = getPreparedLayers(assets);
    if (!layers) return;

    // Restrict the generated clean plate to the old mitochondrion footprints.
    // Original nucleus, ER, ribosomes, centrosome, Golgi and membrane are retained.
    mitochondria.forEach(function (m, i) {
      const layer = layers[i];
      ctx.save();
      ctx.drawImage(layer.cleanup, layer.x, layer.y);
      ctx.restore();
    });

    mitochondria.forEach(function (m, i) {
      const phase = TAU * t / m.period;
      const x = m.dx * Math.sin(phase);
      const y = m.dy * Math.sin(phase * 0.73);
      const angle = m.angle * Math.sin(phase * 0.59);
      const layer = layers[i];
      ctx.save();
      ctx.translate(m.center[0] + x, m.center[1] + y);
      ctx.rotate(angle);
      ctx.translate(-m.center[0], -m.center[1]);
      ctx.shadowColor = 'rgba(150,86,96,.14)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 3;
      ctx.drawImage(layer.sprite, layer.x, layer.y);
      ctx.restore();
    });
  }

  function clamp01(n) { return Math.max(0, Math.min(1, n)); }
  function smoothStep(n) { const v = clamp01(n); return v * v * (3 - 2 * v); }
  function cubic(route, u) {
    const v = 1 - u;
    return {
      x: v * v * v * route[0].x + 3 * v * v * u * route[1].x +
        3 * v * u * u * route[2].x + u * u * u * route[3].x,
      y: v * v * v * route[0].y + 3 * v * v * u * route[1].y +
        3 * v * u * u * route[2].y + u * u * u * route[3].y
    };
  }

  function vesicle(ctx, x, y, radius, opacity) {
    if (opacity <= 0.001) return;
    ctx.save();
    ctx.globalAlpha = opacity;
    const grad = ctx.createRadialGradient(x - radius * .32, y - radius * .38,
      radius * .05, x, y, radius);
    grad.addColorStop(0, '#fffbe3');
    grad.addColorStop(.48, '#ffe99a');
    grad.addColorStop(1, '#f6bc4e');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#d9a547';
    ctx.lineWidth = 1.25;
    ctx.beginPath(); ctx.arc(x, y, radius, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(203,139,47,.45)';
    ctx.beginPath(); ctx.arc(x + radius * .18, y + radius * .18, radius * .17, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(x - radius * .25, y + radius * .1, radius * .12, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function arrivalHalo(ctx, x, y, u, radius) {
    const alpha = Math.sin(Math.PI * clamp01(u)) * .25;
    if (alpha < .001) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = '#dba641';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, radius + u * 8, 0, TAU); ctx.stroke();
    ctx.restore();
  }

  function fuseAndRelease(ctx, u) {
    const target = secretionRoute[3];
    const progress = clamp01(u);
    const merge = 1 - smoothStep(progress * 2.8);
    vesicle(ctx, target.x, target.y, 10.5 * (1 - progress * .25), merge);
    arrivalHalo(ctx, target.x, target.y, progress, 9);

    // Cargo leaves on the outer side of the membrane. The next packet appears
    // through a fresh budding event; nothing visibly runs backwards to restart.
    const release = clamp01((progress - .2) / .8);
    if (release <= 0) return;
    const alpha = Math.sin(Math.PI * release);
    for (let i = 0; i < 3; i++) {
      const spread = i - 1;
      const travel = 10 + release * (30 + i * 4);
      const x = target.x + travel * .85 + spread * release * 4;
      const y = target.y - travel * .52 + spread * release * 8;
      ctx.save();
      ctx.globalAlpha = alpha * .85;
      ctx.fillStyle = '#e9b14b';
      ctx.beginPath(); ctx.arc(x, y, 2.5 + i * .35, 0, TAU); ctx.fill();
      ctx.restore();
    }
  }

  function drawTransport(ctx, t) {
    const cycle = 18;
    for (let i = 0; i < 3; i++) {
      const phase = ((t + i * 6) % cycle + cycle) % cycle;
      if (phase < 4.8) {
        const u = phase / 4.8;
        const point = cubic(transportRoute, smoothStep(u));
        const opacity = smoothStep(u * 9) * (1 - smoothStep((u - .88) / .12));
        vesicle(ctx, point.x, point.y, 9.8, opacity);
      } else if (phase < 6.1) {
        arrivalHalo(ctx, transportRoute[3].x, transportRoute[3].y,
          (phase - 4.8) / 1.3, 9);
      } else if (phase >= 7.2 && phase < 12.4) {
        const u = (phase - 7.2) / 5.2;
        const point = cubic(secretionRoute, smoothStep(u));
        vesicle(ctx, point.x, point.y, 10.5, smoothStep(u * 9));
      } else if (phase >= 12.4 && phase < 14) {
        fuseAndRelease(ctx, (phase - 12.4) / 1.6);
      }
    }
  }

  window.CellScenes = window.CellScenes || {};
  window.CellScenes.animal = {
    title: '動物細胞',
    subtitle: '小胞の輸送と小器官の移動',
    description: '小胞体からゴルジ体への輸送と、分泌小胞が細胞膜へ向かう動きを示します。ミトコンドリアもゆっくり位置を変えます。速さ・経路・大きさは観察しやすく模式化しています。',
    phenomena: [
      { id: 'transport', label: '小胞の輸送' },
      { id: 'organelles', label: '小器官の移動' }
    ],
    draw: function (ctx, assets, time, flags) {
      const t = Number.isFinite(time) ? time : 0;
      const enabled = flags || {};
      ctx.save();
      if (enabled.organelles !== false) drawOrganelles(ctx, assets, t);
      if (enabled.transport !== false) drawTransport(ctx, t);
      ctx.restore();
    }
  };
}());
