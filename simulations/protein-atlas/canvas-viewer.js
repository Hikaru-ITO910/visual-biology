/* Canvas 2D projection of experimental PDB coordinates for devices without WebGL.
 * The polymer is a C-alpha trace, not a ribbon or molecular surface.
 * Parsing and atom/bond selection use the same vendored 3Dmol GLModel as WebGL.
 */
(function () {
  'use strict';

  function create(container, mol) {
    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:none;';
    canvas.setAttribute('aria-hidden', 'true');
    container.replaceChildren(canvas);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('この端末では立体模型を表示できませんでした。');
    let model = null;
    let styles = [];
    let geometry = [];
    let dirty = true;
    let center = [0, 0, 0];
    let radius = 30;
    let scale = 1;
    let quaternion = [0, 0, 0, 1];
    let width = 1;
    let height = 1;
    let dpr = 1;
    let destroyed = false;
    let spinFrame = 0;
    let spinSpeed = 0;
    let spinAxis = 'y';
    let lastTime = 0;
    const pointers = new Map();

    function multiply(a, b) {
      const q = [
        a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
        a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
        a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
        a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]
      ];
      const length = Math.hypot.apply(null, q) || 1;
      return q.map(function (v) { return v / length; });
    }

    function rotate(degrees, axis) {
      const half = degrees * Math.PI / 360;
      const s = Math.sin(half);
      const q = axis === 'x' || axis === 'vx' ? [s, 0, 0, Math.cos(half)] : axis === 'z' || axis === 'vz' ? [0, 0, s, Math.cos(half)] : [0, s, 0, Math.cos(half)];
      quaternion = multiply(q, quaternion);
      return api;
    }

    function rotatePoint(atom) {
      const x = atom.x - center[0], y = atom.y - center[1], z = atom.z - center[2];
      const qx = quaternion[0], qy = quaternion[1], qz = quaternion[2], qw = quaternion[3];
      const tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x);
      return { x: x + qw * tx + qy * tz - qz * ty, y: y + qw * ty + qz * tx - qx * tz, z: z + qw * tz + qx * ty - qy * tx };
    }

    function color(style, atom, fallback) {
      return typeof style.colorfunc === 'function' ? style.colorfunc(atom) : style.color || fallback;
    }

    function prepareGeometry() {
      if (!dirty) return;
      dirty = false;
      geometry = [];
      if (!model) return;
      styles.forEach(function (entry) {
        const atoms = model.selectedAtoms(entry.selection);
        if (entry.style.cartoon) {
          const previous = new Map();
          atoms.forEach(function (atom) {
            if (atom.atom !== 'CA' || (atom.hetflag && atom.resn !== 'PCA')) return;
            const prior = previous.get(atom.chain);
            if (prior) {
              const distance = Math.hypot(atom.x - prior.x, atom.y - prior.y, atom.z - prior.z);
              // Do not bridge missing segments or different polypeptide chains.
              if (distance > 0.1 && distance < 4.8) geometry.push({ a: prior, b: atom, color: color(entry.style.cartoon, atom, '#54c8cc'), radius: 0.36, trace: true });
            }
            previous.set(atom.chain, atom);
          });
        }
        if (entry.style.stick) {
          const selected = new Map(atoms.map(function (atom) { return [atom.index, atom]; }));
          atoms.forEach(function (atom) {
            (atom.bonds || []).forEach(function (index) {
              const other = selected.get(index);
              if (other && index > atom.index) geometry.push({ a: atom, b: other, color: color(entry.style.stick, atom, '#ffd65a'), radius: entry.style.stick.radius || 0.22 });
            });
          });
        }
        if (entry.style.sphere) atoms.forEach(function (atom) {
          geometry.push({ a: atom, color: color(entry.style.sphere, atom, '#ff913d'), radius: entry.style.sphere.radius || 0.85, sphere: true });
        });
      });
    }

    function render() {
      if (destroyed) return api;
      prepareGeometry();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#0b1d27';
      ctx.fillRect(0, 0, width, height);
      const pixels = Math.min(width, height) * 0.42 / Math.max(radius, 1) * scale;
      const drawables = geometry.map(function (item) {
        const a = rotatePoint(item.a), b = item.b ? rotatePoint(item.b) : a;
        return { item: item, a: a, b: b, z: (a.z + b.z) / 2 };
      }).sort(function (a, b) { return a.z - b.z; });
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      drawables.forEach(function (part) {
        const item = part.item;
        const ax = width / 2 + part.a.x * pixels, ay = height / 2 - part.a.y * pixels;
        const depth = Math.max(0.5, Math.min(1, 0.77 + part.z / Math.max(radius, 1) * 0.22));
        ctx.globalAlpha = depth;
        if (item.sphere) {
          const r = Math.max(3, item.radius * pixels);
          ctx.beginPath(); ctx.arc(ax, ay, r + 1.3, 0, Math.PI * 2); ctx.fillStyle = '#061219'; ctx.fill();
          ctx.beginPath(); ctx.arc(ax, ay, r, 0, Math.PI * 2); ctx.fillStyle = item.color; ctx.fill();
          ctx.beginPath(); ctx.arc(ax - r * 0.25, ay - r * 0.25, r * 0.28, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fill();
        } else {
          const bx = width / 2 + part.b.x * pixels, by = height / 2 - part.b.y * pixels;
          const thickness = Math.max(item.trace ? 2.1 : 1.5, item.radius * pixels * 2);
          ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.lineWidth = thickness + 1.8; ctx.strokeStyle = '#071720'; ctx.stroke();
          ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.lineWidth = thickness; ctx.strokeStyle = item.color; ctx.stroke();
        }
      });
      ctx.globalAlpha = 1;
      return api;
    }

    function resize() {
      if (destroyed) return api;
      width = Math.max(1, container.clientWidth);
      height = Math.max(1, container.clientHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      render();
      return api;
    }

    function zoomTo(selection) {
      if (!model) return api;
      const atoms = model.selectedAtoms(selection || {});
      if (!atoms.length) return api;
      const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
      atoms.forEach(function (a) { [a.x, a.y, a.z].forEach(function (v, i) { min[i] = Math.min(min[i], v); max[i] = Math.max(max[i], v); }); });
      center = min.map(function (v, i) { return (v + max[i]) / 2; });
      radius = 1;
      atoms.forEach(function (a) { radius = Math.max(radius, Math.hypot(a.x - center[0], a.y - center[1], a.z - center[2])); });
      scale = 1;
      return api;
    }

    function zoom(factor) {
      if (Number.isFinite(factor) && factor > 0) scale = Math.max(0.25, Math.min(8, scale * factor));
      return api;
    }

    function spin(axis, speed) {
      cancelAnimationFrame(spinFrame);
      spinFrame = 0;
      spinSpeed = axis === false ? 0 : (speed === undefined ? 1 : speed);
      spinAxis = typeof axis === 'string' ? axis : 'y';
      lastTime = 0;
      if (!spinSpeed || destroyed) return api;
      const tick = function (time) {
        if (destroyed || !spinSpeed) return;
        if (lastTime && !document.hidden && container.getClientRects().length) {
          rotate(Math.min(time - lastTime, 50) * 0.025 * spinSpeed, spinAxis);
          render();
        }
        lastTime = time;
        spinFrame = requestAnimationFrame(tick);
      };
      spinFrame = requestAnimationFrame(tick);
      return api;
    }

    function distance(points) {
      return points.length > 1 ? Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y) : 0;
    }

    function pointerDown(event) {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      event.preventDefault();
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      canvas.setPointerCapture(event.pointerId);
      container.focus({ preventScroll: true });
    }

    function pointerMove(event) {
      const previous = pointers.get(event.pointerId);
      if (!previous) return;
      event.preventDefault();
      const before = Array.from(pointers.values());
      const oldDistance = distance(before);
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.size === 1) {
        rotate((event.clientX - previous.x) * 0.42, 'y');
        rotate((event.clientY - previous.y) * 0.42, 'x');
      } else if (pointers.size === 2 && oldDistance > 0) {
        zoom(distance(Array.from(pointers.values())) / oldDistance);
      }
      render();
    }

    function pointerUp(event) { pointers.delete(event.pointerId); }
    function wheel(event) { event.preventDefault(); zoom(Math.exp(-event.deltaY * 0.0012)); render(); }
    canvas.addEventListener('pointerdown', pointerDown);
    canvas.addEventListener('pointermove', pointerMove);
    canvas.addEventListener('pointerup', pointerUp);
    canvas.addEventListener('pointercancel', pointerUp);
    canvas.addEventListener('lostpointercapture', pointerUp);
    canvas.addEventListener('wheel', wheel, { passive: false });

    const api = {
      setProjection: function () { return api; },
      addModel: function (data, format, options) {
        model = new mol.GLModel(0);
        model.addMolData(data, format, options || {});
        dirty = true;
        quaternion = [0, 0, 0, 1];
        return model;
      },
      removeAllModels: function () { model = null; styles = []; geometry = []; dirty = true; return api; },
      removeAllSurfaces: function () { return api; },
      removeAllLabels: function () { return api; },
      setStyle: function (selection, style) {
        if (!Object.keys(style).length) styles = [];
        else styles.push({ selection: selection, style: style });
        dirty = true;
        return api;
      },
      addStyle: function (selection, style) { styles.push({ selection: selection, style: style }); dirty = true; return api; },
      addSurface: function () { return Promise.reject(new Error('Surface rendering requires WebGL.')); },
      zoomTo: zoomTo,
      zoom: zoom,
      rotate: rotate,
      render: render,
      resize: resize,
      spin: spin,
      getView: function () { return center.concat([scale], quaternion); },
      setView: function (view) {
        if (Array.isArray(view) && view.length === 8 && view.every(Number.isFinite)) {
          center = view.slice(0, 3); scale = view[3]; quaternion = view.slice(4);
        }
        return api;
      },
      getCanvas: function () { return canvas; },
      destroy: function () {
        destroyed = true;
        spin(false);
        pointers.clear();
        canvas.removeEventListener('pointerdown', pointerDown);
        canvas.removeEventListener('pointermove', pointerMove);
        canvas.removeEventListener('pointerup', pointerUp);
        canvas.removeEventListener('pointercancel', pointerUp);
        canvas.removeEventListener('lostpointercapture', pointerUp);
        canvas.removeEventListener('wheel', wheel);
        canvas.remove();
        model = null; styles = []; geometry = [];
      }
    };
    resize();
    return api;
  }

  window.ProteinCanvasViewer = { create: create };
}());
