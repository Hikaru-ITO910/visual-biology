(function () {
  'use strict';

  // Every outline below follows the approved 1536 × 1024 illustration.
  // We translate the original painted organelles instead of redrawing them.
  const TAU = Math.PI * 2;
  const spriteCache = new WeakMap();
  const organelles = [
    {
      kind: 'chloroplast', cx: 303, cy: 241, box: [194, 160, 225, 166],
      outline: 'M 200 267 C 198 230 242 190 294 176 C 339 163 384 166 402 188 C 424 216 393 255 346 282 C 300 310 243 326 216 307 C 202 298 196 283 200 267 Z',
      ax: 10, ay: 6, period: 19.4, phase: 0.15
    },
    {
      kind: 'chloroplast', cx: 842, cy: 225, box: [692, 150, 304, 153],
      outline: 'M 704 229 C 721 198 769 183 821 170 C 869 157 926 154 963 170 C 989 182 990 206 976 229 C 956 261 909 282 855 290 C 805 300 745 290 718 273 C 701 261 695 245 704 229 Z',
      ax: 13, ay: 3.5, period: 21.2, phase: 1.3
    },
    {
      kind: 'chloroplast', cx: 1221, cy: 225, box: [1116, 146, 210, 160],
      outline: 'M 1129 180 C 1145 149 1184 150 1224 170 C 1265 190 1305 220 1315 249 C 1330 280 1306 300 1275 298 C 1237 295 1193 269 1161 241 C 1135 221 1117 198 1129 180 Z',
      ax: 9, ay: 7, period: 18.3, phase: 2.3
    },
    {
      kind: 'chloroplast', cx: 245, cy: 851, box: [124, 758, 246, 187],
      outline: 'M 139 783 C 156 756 199 765 239 783 C 280 801 326 831 348 863 C 367 888 369 914 347 929 C 323 948 283 938 245 922 C 203 904 163 876 143 844 C 127 820 125 800 139 783 Z',
      ax: 10, ay: 6, period: 20.6, phase: 3.6
    },
    {
      kind: 'chloroplast', cx: 1224, cy: 859, box: [1080, 779, 289, 159],
      outline: 'M 1095 868 C 1112 844 1156 831 1199 815 C 1241 799 1284 782 1321 789 C 1348 792 1367 811 1361 836 C 1354 865 1327 889 1289 907 C 1250 926 1194 937 1146 931 C 1113 929 1085 912 1088 890 C 1088 881 1091 874 1095 868 Z',
      ax: 12, ay: 3.5, period: 22.5, phase: 4.7
    },
    {
      kind: 'mitochondrion', cx: 557, cy: 224, box: [470, 159, 176, 132],
      outline: 'M 481 230 C 489 208 520 197 543 180 C 568 163 594 161 615 172 C 639 184 646 206 631 228 C 619 248 589 264 562 276 C 533 289 505 287 488 269 C 478 258 475 244 481 230 Z',
      ax: 4.5, ay: 3.5, period: 17.8, phase: 0.9
    },
    {
      kind: 'mitochondrion', cx: 1354, cy: 421, box: [1298, 338, 108, 165],
      outline: 'M 1315 354 C 1334 339 1357 346 1373 365 C 1389 384 1397 410 1401 436 C 1406 463 1393 491 1375 495 C 1356 500 1339 483 1333 459 C 1327 436 1324 413 1311 395 C 1301 378 1300 364 1315 354 Z',
      ax: 3.5, ay: 5, period: 19.6, phase: 2.4
    },
    {
      kind: 'mitochondrion', cx: 846, cy: 906, box: [773, 857, 150, 101],
      outline: 'M 786 876 C 800 859 826 864 849 872 C 872 880 897 894 907 912 C 920 935 906 952 887 951 C 863 948 849 934 827 930 C 806 927 785 922 781 904 C 777 894 779 885 786 876 Z',
      ax: 5.5, ay: 2.5, period: 18.7, phase: 4.4
    }
  ];

  // These short routes stay in the peripheral cytoplasm. They never enter
  // the central vacuole, nucleus or ER; organelles occlude them naturally.
  const streams = [
    { points: [[423, 189], [610, 165], [929, 165], [1104, 253]], seconds: 23, count: 10, phase: 0.2 },
    { points: [[1369, 337], [1437, 442], [1450, 701], [1358, 889]], seconds: 26, count: 9, phase: 0.7 },
    { points: [[1072, 941], [868, 963], [576, 944], [403, 930]], seconds: 28, count: 10, phase: 0.4 },
    { points: [[118, 736], [103, 621], [117, 425], [173, 330]], seconds: 23, count: 8, phase: 0.9 }
  ];

  function imageReady(image) {
    return !!image && (typeof image.complete !== 'boolean' || image.complete) &&
      (image.naturalWidth === undefined || image.naturalWidth > 0);
  }

  function ensurePaths() {
    if (typeof Path2D === 'undefined') return false;
    for (const item of organelles) {
      if (!item.path) item.path = new Path2D(item.outline);
    }
    return true;
  }

  function smoothstep(low, high, value) {
    const u = Math.max(0, Math.min(1, (value - low) / (high - low)));
    return u * u * (3 - 2 * u);
  }

  function blurAlpha(input, width, height, radius, horizontal) {
    const output = new Float32Array(input.length);
    const lines = horizontal ? height : width;
    const length = horizontal ? width : height;
    const stride = horizontal ? 1 : width;
    const count = radius * 2 + 1;
    for (let line = 0; line < lines; line++) {
      const start = horizontal ? line * width : line;
      let total = 0;
      for (let j = 0; j <= radius; j++) total += input[start + j * stride] || 0;
      for (let pos = 0; pos < length; pos++) {
        output[start + pos * stride] = total / count;
        const remove = pos - radius;
        const add = pos + radius + 1;
        if (remove >= 0) total -= input[start + remove * stride];
        if (add < length) total += input[start + add * stride];
      }
    }
    return output;
  }

  function makeFeatheredPatch(assets, item) {
    const [x, y, w, h] = item.box;
    const pad = 18;
    const width = w + pad * 2;
    const height = h + pad * 2;
    const canvas = assets.maskCanvasFactory(width, height);
    const c = canvas.getContext('2d');
    c.save();
    c.translate(item.cx - x + pad, item.cy - y + pad);
    c.scale((w + 12) / w, (h + 12) / h);
    c.translate(-item.cx, -item.cy);
    c.fillStyle = '#fff';
    c.fill(item.path);
    c.restore();
    const outline = c.getImageData(0, 0, width, height);
    let alpha = new Float32Array(width * height);
    for (let i = 0; i < alpha.length; i++) alpha[i] = outline.data[i * 4 + 3];
    // Two separable passes make an eight-pixel soft perimeter. This works
    // equally in a browser canvas and the server-side video renderer.
    for (let pass = 0; pass < 2; pass++) {
      alpha = blurAlpha(alpha, width, height, 4, true);
      alpha = blurAlpha(alpha, width, height, 4, false);
    }
    c.clearRect(0, 0, width, height);
    c.drawImage(assets.clean, x - pad, y - pad, width, height, 0, 0, width, height);
    const fill = c.getImageData(0, 0, width, height);
    for (let i = 0; i < alpha.length; i++) fill.data[i * 4 + 3] = Math.round(alpha[i]);
    c.putImageData(fill, 0, 0);
    return { canvas: canvas, x: x - pad, y: y - pad };
  }

  function prepareSprites(assets) {
    if (!assets || !imageReady(assets.original) || !imageReady(assets.clean) ||
        typeof assets.maskCanvasFactory !== 'function') return null;
    const old = spriteCache.get(assets.original);
    if (old && old.clean === assets.clean) return old.sprites;
    try {
      const sprites = organelles.map(function (item) {
        const [x, y, w, h] = item.box;
        const canvas = assets.maskCanvasFactory(w, h);
        const c = canvas.getContext('2d');
        const background = assets.maskCanvasFactory(w, h);
        const b = background.getContext('2d');
        c.drawImage(assets.original, x, y, w, h, 0, 0, w, h);
        b.drawImage(assets.clean, x, y, w, h, 0, 0, w, h);
        const foreground = c.getImageData(0, 0, w, h);
        const back = b.getImageData(0, 0, w, h);
        // Clip loosely to the organelle outline before distinguishing the
        // painted green/orange organelle from the pale cytoplasm around it.
        c.clearRect(0, 0, w, h);
        c.save();
        c.translate(item.cx - x, item.cy - y);
        c.scale((w + 10) / w, (h + 10) / h);
        c.translate(-item.cx, -item.cy);
        c.fillStyle = '#fff';
        c.fill(item.path);
        c.restore();
        const outline = c.getImageData(0, 0, w, h);
        for (let i = 0; i < foreground.data.length; i += 4) {
          const f = foreground.data;
          const difference = Math.max(
            Math.abs(f[i] - back.data[i]),
            Math.abs(f[i + 1] - back.data[i + 1]),
            Math.abs(f[i + 2] - back.data[i + 2])
          );
          const chroma = item.kind === 'chloroplast' ? f[i + 1] - f[i + 2] : f[i] - f[i + 2];
          const alpha = smoothstep(10, 30, difference) * smoothstep(42, 64, chroma);
          f[i + 3] = Math.round(outline.data[i + 3] * alpha);
        }
        c.putImageData(foreground, 0, 0);
        return { image: canvas, patch: makeFeatheredPatch(assets, item) };
      });
      spriteCache.set(assets.original, { clean: assets.clean, sprites: sprites });
      return sprites;
    } catch (error) {
      // The ordinary Path2D clips remain usable if a renderer does not expose
      // pixel readback. No DOM or browser-only API is required for the scene.
      spriteCache.set(assets.original, { clean: assets.clean, sprites: null });
      return null;
    }
  }

  function patchOldPosition(ctx, image, item, prepared) {
    if (prepared && prepared.patch) {
      ctx.drawImage(prepared.patch.canvas, prepared.patch.x, prepared.patch.y);
      return;
    }
    const [x, y, w, h] = item.box;
    // A little extra room removes the painted edge and its soft shadow.
    const sx = (w + 10) / w;
    const sy = (h + 10) / h;
    ctx.save();
    ctx.translate(item.cx, item.cy);
    ctx.scale(sx, sy);
    ctx.translate(-item.cx, -item.cy);
    ctx.clip(item.path);
    ctx.translate(item.cx, item.cy);
    ctx.scale(1 / sx, 1 / sy);
    ctx.translate(-item.cx, -item.cy);
    ctx.drawImage(image, x - 8, y - 8, w + 16, h + 16, x - 8, y - 8, w + 16, h + 16);
    ctx.restore();
  }

  function drawOriginalOrganelle(ctx, image, item, dx, dy, sprite) {
    const [x, y, w, h] = item.box;
    if (sprite) {
      ctx.drawImage(sprite, x + dx, y + dy);
      return;
    }
    ctx.save();
    ctx.translate(dx, dy);
    ctx.clip(item.path);
    ctx.drawImage(image, x, y, w, h, x, y, w, h);
    ctx.restore();
  }

  function pointAt(points, u) {
    const v = 1 - u;
    const [a, b, c, d] = points;
    return {
      x: v * v * v * a[0] + 3 * v * v * u * b[0] + 3 * v * u * u * c[0] + u * u * u * d[0],
      y: v * v * v * a[1] + 3 * v * v * u * b[1] + 3 * v * u * u * c[1] + u * u * u * d[1]
    };
  }

  function drawStreaming(ctx, time) {
    ctx.save();
    ctx.lineCap = 'round';
    for (const stream of streams) {
      for (let i = 0; i < stream.count; i++) {
        const u = ((time / stream.seconds + i / stream.count + stream.phase) % 1 + 1) % 1;
        const p = pointAt(stream.points, u);
        const back = pointAt(stream.points, Math.max(0, u - 0.015));
        const fade = Math.min(1, u / 0.08, (1 - u) / 0.08);
        ctx.strokeStyle = 'rgba(66, 128, 107, ' + (0.20 * fade) + ')';
        ctx.lineWidth = 3.1;
        ctx.beginPath();
        ctx.moveTo(back.x, back.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        ctx.fillStyle = 'rgba(57, 116, 97, ' + (0.53 * fade) + ')';
        ctx.beginPath();
        ctx.arc(p.x, p.y, i % 3 === 0 ? 3.5 : 2.7, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  window.CellScenes = window.CellScenes || {};
  window.CellScenes.plant = {
    title: '植物細胞',
    subtitle: '細胞質流動と、葉緑体の緩やかな移動',
    description: '液胞の外側で起こる細胞質流動と、葉緑体の緩やかな移動を模式化しています。速度や経路は観察しやすいように調整しています。',
    phenomena: [
      { id: 'streaming', label: '細胞質流動' },
      { id: 'organelles', label: '葉緑体の移動' }
    ],
    draw: function (ctx, assets, t, flags) {
      const settings = flags || {};
      const streaming = settings.streaming !== false;
      const requestedMotion = settings.organelles !== false;
      const time = Number.isFinite(t) ? t : 0;
      const havePaths = ensurePaths();
      const haveOriginal = imageReady(assets && assets.original);
      const moving = havePaths && haveOriginal && requestedMotion && imageReady(assets && assets.clean);
      const prepared = moving ? prepareSprites(assets) : null;

      ctx.save();
      if (moving) {
        for (let index = 0; index < organelles.length; index++) {
          patchOldPosition(ctx, assets.clean, organelles[index], prepared && prepared[index]);
        }
      }
      if (streaming) drawStreaming(ctx, time);

      if (havePaths && haveOriginal && (streaming || moving)) {
        for (let index = 0; index < organelles.length; index++) {
          const item = organelles[index];
          let dx = 0;
          let dy = 0;
          if (moving) {
            const theta = TAU * time / item.period + item.phase;
            dx = item.ax * Math.sin(theta);
            dy = item.ay * Math.sin(theta * 0.85 + 0.6);
          }
          drawOriginalOrganelle(ctx, assets.original, item, dx, dy, prepared && prepared[index] && prepared[index].image);
        }
      }
      ctx.restore();
    }
  };
}());
