/* Original educational schematics of folded polypeptide backbones.
 * Coordinates use arbitrary drawing units, not atomic or experimental PDB data.
 * Every chain is one continuous, ordered N-to-C path. Helical and extended
 * regions are connected by smooth loops; this is not a folding simulation.
 */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.ProteinFoldGeometry = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';
  const add = (a, b) => a.map((v, i) => v + b[i]);
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  const mul = (a, s) => a.map(v => v * s);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = a => mul(a, 1 / Math.hypot(...a));
  const mean = points => mul(points.reduce(add, [0, 0, 0]), 1 / points.length);

  function sample(count, at) {
    return Array.from({ length: count + 1 }, (_, i) => at(i / count));
  }
  function bezier(a, b, c, d, count) {
    return sample(count, t => {
      const u = 1 - t;
      return a.map((v, i) => u * u * u * v + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t * t * t * d[i]);
    });
  }
  function helix(x, z) {
    // Right-handed about +Y; the pitch and radius are schematic drawing choices.
    return sample(56, t => [x + .68 * Math.cos(6 * Math.PI * t), -2.6 + 5.2 * t, z - .68 * Math.sin(6 * Math.PI * t)]);
  }
  function strand(x, direction) {
    return sample(16, t => {
      const y = direction * (2.4 - 4.8 * t);
      return [x, y, -1.4 + .18 * Math.cos(5 * Math.PI * (y + 2.4) / 4.8)];
    });
  }

  function foldedBackbone() {
    const points = [], regions = [];
    function append(part, kind) {
      const start = points.length ? points.length - 1 : 0;
      points.push(...(points.length ? part.slice(1) : part));
      regions.push({ kind, from: start, to: points.length - 1 });
    }
    const left = helix(-2.5, .7), right = helix(2.45, 1.0);
    const s1 = strand(-1.0, 1), s2 = strand(.1, -1), s3 = strand(1.2, 1);
    const last = values => values[values.length - 1];

    append(bezier([-3.4, -2.8, 1.7], [-3.7, -3.6, 1.1], [-1.82, -3.1, 1.9], left[0], 10), 'loop');
    append(left, 'helix');
    append(bezier(last(left), [-1.82, 3.0, -.3], [-1.0, 3.35, -1.58], s1[0], 12), 'loop');
    append(s1, 'extended');
    append(bezier(last(s1), [-1.0, -3.35, -1.22], [.1, -3.35, -1.22], s2[0], 10), 'loop');
    append(s2, 'extended');
    append(bezier(last(s2), [.1, 3.35, -1.58], [1.2, 3.35, -1.58], s3[0], 10), 'loop');
    append(s3, 'extended');
    append(bezier(last(s3), [1.2, -3.6, -1.22], [3.13, -3.1, 2.2], right[0], 12), 'loop');
    append(right, 'helix');
    const front = [.6, 2.4, 2.1];
    append(bezier(last(right), [3.13, 3.1, -.2], [2.1, 4.0, 2.3], front, 12), 'loop');
    append(bezier(front, [-.15, 1.6, 2.0], [.15, -.5, 2.2], [-1.2, -1.0, 1.9], 12), 'loop');

    const center = mean(points);
    return { points: points.map(p => sub(p, center)), regions };
  }

  const COLORS = ['#2b9d82', '#d48663', '#6b9eca', '#9c7abb'];
  function build(kind) {
    if (kind !== 'tertiary' && kind !== 'quaternary') throw new TypeError('Unknown folded-structure model: ' + kind);
    const base = foldedBackbone();
    const model = { kind, chains: [], meta: {} };
    if (kind === 'tertiary') {
      model.chains.push({ id: 'A', label: '1本のポリペプチド鎖', points: base.points, center: [0, 0, 0], color: COLORS[0], regions: base.regions });
      model.meta = {
        title: '三次構造', description: '1本につながったポリペプチド鎖が、全体として折りたたまれた形です。',
        note: '一本の鎖をたどるための模式模型です。原子配置や、特定のタンパク質の形を再現したものではありません。'
      };
    } else {
      // A tetrahedral arrangement has depth in all directions. Each subunit's
      // short local Z axis faces outward, so the folded paths retain clear edges.
      const directions = [[-1, 1, 1], [1, 1, -1], [-1, -1, -1], [1, -1, 1]];
      const rolls = [.18, -.22, -.12, .25];
      directions.forEach((direction, index) => {
        const z = unit(direction), x = unit(cross([0, 1, 0], z)), y = cross(z, x);
        const angle = rolls[index], cos = Math.cos(angle), sin = Math.sin(angle);
        const center = mul(z, 4.5);
        const points = base.points.map(p => {
          const a = p[0] * cos - p[1] * sin, b = p[0] * sin + p[1] * cos;
          return add(center, add(add(mul(x, a), mul(y, b)), mul(z, p[2])));
        });
        const id = String.fromCharCode(65 + index);
        model.chains.push({ id, label: `鎖 ${id}`, points, center, color: COLORS[index], regions: base.regions.map(r => ({ ...r })) });
      });
      model.meta = {
        title: '四次構造', description: 'それぞれ立体構造をもつ複数のポリペプチド鎖が、サブユニットとして集まった構造です。',
        note: '4本の鎖が組み合わさる模式例です。「四次」は本数を表す言葉ではなく、2本などの組み合わせもあります。'
      };
    }
    Object.assign(model.meta, { schematic: true, units: 'drawing', direction: 'N末端側からC末端側へ', source: 'original-educational-model' });
    return model;
  }
  return Object.freeze({ build });
});
