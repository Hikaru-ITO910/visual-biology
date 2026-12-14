(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const add = (a, b) => a.map((v, i) => v + b[i]);
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  const mul = (a, s) => a.map(v => v * s);
  const dot = (a, b) => a.reduce((v, x, i) => v + x * b[i], 0);
  const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
  const midpoint = (a, b) => mul(add(a, b), .5);
  const qmul = (a, b) => [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]
  ];
  const axis = (x, y, z, angle) => {
    const s = Math.sin(angle / 2);
    return [x * s, y * s, z * s, Math.cos(angle / 2)];
  };
  const normalizedQ = q => {
    const n = Math.hypot(...q) || 1;
    return q.map(v => v / n);
  };
  const rotate = (p, q) => {
    const [x, y, z] = p, [a, b, c, d] = q;
    const tx = 2 * (b * z - c * y);
    const ty = 2 * (c * x - a * z);
    const tz = 2 * (a * y - b * x);
    return [x + d * tx + b * tz - c * ty, y + d * ty + c * tx - a * tz, z + d * tz + a * ty - b * tx];
  };
  const escaped = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fixed = x => Number(x).toFixed(2);
  const palette = {
    C: {ink:'#294c42', fill:'#f1f7ee', stroke:'#8fa99a'},
    N: {ink:'#245f9c', fill:'#eaf3ff', stroke:'#89afd0'},
    O: {ink:'#a74336', fill:'#fff0e9', stroke:'#d29c8d'},
    H: {ink:'#6b7470', fill:'#ffffff', stroke:'#bfc9bf'},
    R: {ink:'#4b713f', fill:'#e3f0d7', stroke:'#94b382'}
  };
  const atomDescriptions = {
    N: '主鎖の窒素。N–HのHは、水素結合の相手になります。',
    CA: 'α炭素。主鎖のNとC、H、側鎖Rが結びつきます。',
    C: 'カルボニル基の炭素。Oとは二重結合（C=O）で結ばれています。',
    O: 'カルボニル基の酸素。空間的に近いN–HのHとの間に水素結合をつくります。',
    H: 'Nに結合した水素。C=OのOとの間に水素結合をつくります。',
    HN: 'Nに結合した水素。C=OのOとの間に水素結合をつくります。',
    HA: 'α炭素に結合した水素。黄色の点線で示す水素結合の相手は、Nに結合したHです。',
    R: '側鎖のまとまりを表す記号です。Rという元素があるわけではありません。'
  };

  function spline(p0, p1, p2, p3, t) {
    return p1.map((_, k) => .5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t +
      (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t +
      (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t * t * t));
  }

  function mount(container, options) {
    if (!container || !window.ProteinSecondaryGeometry) throw new Error('二次構造の模型を準備できませんでした。');
    if (container.secondaryViewer) container.secondaryViewer.destroy();
    const root = document.createElement('div');
    root.className = 'sx-viewer';
    root.innerHTML =
      '<div class="sx-topline"><div><p class="sx-kicker">TOUCH THE STRUCTURE</p><h3 class="sx-title"></h3></div>' +
      '<span class="sx-model-tag">原子を見られる立体模型</span></div>' +
      '<div class="sx-toolbar" aria-label="二次構造の表示">' +
      '<button type="button" data-sx-action="focus-bond" aria-pressed="false">水素結合を1つ追う</button>' +
      '<div class="sx-toggle-set"><button type="button" data-sx-action="ribbon" aria-pressed="true">帯を表示</button>' +
      '<button type="button" data-sx-action="labels" aria-pressed="true">原子の文字</button></div></div>' +
      '<div class="sx-stage"><svg class="sx-scene" xmlns="' + NS + '" role="img" tabindex="0" aria-label=""></svg>' +
      '<div class="sx-orbit-label" aria-hidden="true">指で、ぐるっと回す</div>' +
      '<div class="sx-zoom"><button type="button" data-sx-action="zoom-in" aria-label="二次構造を拡大">＋</button>' +
      '<button type="button" data-sx-action="zoom-out" aria-label="二次構造を縮小">−</button></div></div>' +
      '<div class="sx-under-stage"><p class="sx-gesture">1本指で回転 · 2本指で拡大 · 原子をタップ</p>' +
      '<button type="button" data-sx-action="reset">全体に戻す</button></div>' +
      '<div class="sx-views" role="group" aria-label="模型を見る方向"><span>見る方向</span>' +
      '<button type="button" data-sx-action="front">正面</button>' +
      '<button type="button" data-sx-action="side">横から</button>' +
      '<button type="button" data-sx-action="top">軸の方向から</button></div>' +
      '<div class="sx-insight" role="status" aria-live="polite"><span class="sx-insight-label"></span><p class="sx-insight-copy"></p></div>' +
      '<div class="sx-legend" aria-label="原子と結合の凡例">' +
      '<span><i class="sx-key sx-key-c">C</i>炭素</span><span><i class="sx-key sx-key-n">N</i>窒素</span>' +
      '<span><i class="sx-key sx-key-o">O</i>酸素</span><span><i class="sx-key sx-key-h">H</i>水素</span>' +
      '<span><i class="sx-key sx-key-r">R</i>側鎖</span><span class="sx-hbond-key">水素結合</span></div>' +
      '<p class="sx-model-note">構造の特徴を見やすくした理想模型です。Rは側鎖のまとまり、黄色の点線は水素結合を表します。</p>';
    container.replaceChildren(root);
    const svg = root.querySelector('.sx-scene');
    const $ = selector => root.querySelector(selector);
    let model, atoms, center = [0, 0, 0], initialBounds, ribbonSegments = [];
    let kind = 'alpha', q = [0, 0, 0, 1], zoom = 1, ribbon = true, labels = true;
    let hbondFocus = null, selectedAtom = null, target = null, width = 700, height = 560;
    let dead = false, pending = 0, moving = false, startHit = null, gestureStart = null;
    const pointers = new Map();
    const defaultRotation = () => kind === 'beta' ? qmul(axis(1, 0, 0, -.1), axis(0, 1, 0, .13)) : qmul(axis(1, 0, 0, .04), axis(0, 1, 0, -.25));
    function pointOf(id) {
      const a = atoms.get(id);
      return a ? a.pos : [0, 0, 0];
    }
    function requestRender() {
      if (!pending && !dead) pending = requestAnimationFrame(() => { pending = 0; render(); });
    }
    function resetView() {
      q = defaultRotation(); zoom = 1; target = null; hbondFocus = null; selectedAtom = null;
      updateInsight(); updateControls(); requestRender();
    }
    function updateControls() {
      $('[data-sx-action="focus-bond"]').setAttribute('aria-pressed', String(hbondFocus !== null));
      $('[data-sx-action="ribbon"]').setAttribute('aria-pressed', String(ribbon));
      $('[data-sx-action="labels"]').setAttribute('aria-pressed', String(labels));
      $('[data-sx-action="top"]').textContent = kind === 'alpha' ? '軸の方向から' : '端から';
      root.dataset.kind = kind;
      root.dataset.focus = hbondFocus === null ? '' : String(hbondFocus);
      root.dataset.labels = String(labels);
      root.dataset.ribbon = String(ribbon);
    }
    function updateInsight() {
      let title, copy;
      if (selectedAtom && atoms.has(selectedAtom)) {
        const atom = atoms.get(selectedAtom);
        const name = atom.name === 'CA' ? 'Cα（α炭素）' : atom.label;
        title = name + ' · 残基 ' + atom.residue + (kind === 'beta' ? ' / ストランド ' + atom.chain : '');
        copy = atomDescriptions[atom.name] || atomDescriptions[atom.element] || '主鎖をつくる原子です。';
      } else if (hbondFocus !== null && model.hbonds[hbondFocus]) {
        const bond = model.hbonds[hbondFocus];
        title = 'C=O ··· H–N をたどる';
        copy = kind === 'alpha'
          ? '残基 ' + bond.acceptorResidue + ' のC=Oと、4残基先の残基 ' + bond.donorResidue + ' のN–Hの間に水素結合があります。黄色の点線を追ってみましょう。'
          : '隣り合うストランドのC=OとN–Hが、水素結合で結ばれます。黄色の点線の両端にあるOとHに注目しましょう。';
      } else {
        title = kind === 'alpha' ? 'らせんを、横から・上から' : 'シートを、正面から・端から';
        copy = kind === 'alpha'
          ? '主鎖のC=OとN–Hが水素結合で結ばれ、右巻きのらせんをつくります。回して、らせんの内側と外側を見てみましょう。'
          : '伸びた主鎖の部分が並び、水素結合で結ばれます。この例ではN→Cの向きが逆です。端から見ると、主鎖の折れ曲がりも分かります。';
      }
      $('.sx-insight-label').textContent = title;
      $('.sx-insight-copy').textContent = copy;
    }
    function makeRibbons() {
      ribbonSegments = [];
      for (const chain of model.chains) {
        const points = chain.residues.map(r => pointOf(r.CA));
        const samples = [];
        for (let i = 0; i < points.length - 1; i++) {
          const p0 = points[Math.max(0, i - 1)], p1 = points[i], p2 = points[i + 1], p3 = points[Math.min(points.length - 1, i + 2)];
          for (let j = 0; j < 7; j++) samples.push(spline(p0, p1, p2, p3, j / 7));
        }
        samples.push(points[points.length - 1]);
        const edges = samples.map((p, i) => {
          const tangent = unit(sub(samples[Math.min(samples.length - 1, i + 1)], samples[Math.max(0, i - 1)]));
          const guide = kind === 'alpha' ? [0, 1, 0] : [1, 0, 0];
          const side = unit(sub(guide, mul(tangent, dot(guide, tangent))));
          let halfWidth = kind === 'alpha' ? .9 : .9;
          if (kind === 'beta' && i > samples.length - 13) {
            const tail = (samples.length - 1 - i) / 12;
            halfWidth = tail > .9 ? .9 : 1.65 * tail / .9;
          }
          return [add(p, mul(side, halfWidth)), sub(p, mul(side, halfWidth))];
        });
        for (let i = 0; i < edges.length - 1; i++) ribbonSegments.push([edges[i][0], edges[i][1], edges[i + 1][1], edges[i + 1][0]]);
      }
    }
    function setKind(next) {
      kind = next === 'beta' ? 'beta' : 'alpha';
      model = window.ProteinSecondaryGeometry.build(kind);
      atoms = new Map(model.atoms.map(a => [a.id, a]));
      const mins = [0,1,2].map(k => Math.min(...model.atoms.map(a => a.pos[k])));
      const maxs = [0,1,2].map(k => Math.max(...model.atoms.map(a => a.pos[k])));
      center = midpoint(mins, maxs);
      q = defaultRotation();
      const rotated = model.atoms.map(a => rotate(sub(a.pos, center), q));
      initialBounds = {
        x: Math.max(...rotated.map(p => p[0])) - Math.min(...rotated.map(p => p[0])),
        y: Math.max(...rotated.map(p => p[1])) - Math.min(...rotated.map(p => p[1]))
      };
      $('.sx-title').textContent = kind === 'alpha' ? 'αヘリックス' : 'βシート（逆平行）';
      $('.sx-model-note').textContent = '構造の特徴を見やすくした理想模型です。Rは側鎖のまとまり、黄色の点線は水素結合を表します。' +
        (kind === 'beta' ? ' ストランドは鎖の一部分で、同じ鎖の離れた部分が並ぶ場合もあります。' : ' 奥に重なる原子は、回転すると見えるようになります。');
      svg.setAttribute('aria-label', (kind === 'alpha' ? 'αヘリックス' : '逆平行βシート') + 'の操作できる立体模型。C、N、O、H、側鎖R、黄色の点線の水素結合を表示。ドラッグまたは矢印キーで回転、プラスとマイナスで拡大縮小、Homeで全体に戻す。');
      makeRibbons(); resetView(); resize(); render();
      root.dataset.ready = 'true';
      container.dataset.secondaryKind = kind;
    }
    function resize() {
      if (dead) return;
      const rect = svg.getBoundingClientRect();
      width = Math.max(240, rect.width || container.clientWidth || 700);
      height = Math.max(360, rect.height || 560);
      svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
      requestRender();
    }
    function focusBond(index) {
      hbondFocus = clamp(index, 0, model.hbonds.length - 1);
      selectedAtom = null;
      const bond = model.hbonds[hbondFocus];
      if (!bond) return;
      target = midpoint(pointOf(bond.a), pointOf(bond.b));
      zoom = width < 500 ? 1.65 : 1.85;
      updateInsight(); updateControls(); requestRender();
    }
    function render() {
      if (dead || !model) return;
      const baseScale = Math.min((width - 90) / Math.max(initialBounds.x, 1), (height - 110) / Math.max(initialBounds.y, 1));
      const scale = Math.max(4, baseScale) * zoom;
      const origin = target || center;
      const project = pos => {
        const p = rotate(sub(pos, origin), q);
        return {x: width * .5 + p[0] * scale, y: height * .5 - p[1] * scale, z: p[2]};
      };
      const screen = new Map(model.atoms.map(a => [a.id, project(a.pos)]));
      const extent = Math.max(1, ...Array.from(screen.values(), p => Math.abs(p.z)));
      const items = [];
      const chosenBond = hbondFocus !== null ? model.hbonds[hbondFocus] : null;
      const litAtoms = new Set();
      if (chosenBond) {
        [chosenBond.a, chosenBond.b, chosenBond.donorN].forEach(id => litAtoms.add(id));
        for (const bond of model.bonds) {
          if (bond.a === chosenBond.a) litAtoms.add(bond.b);
          if (bond.b === chosenBond.a) litAtoms.add(bond.a);
        }
      }
      // A front atom hides an overlapping rear label, just as a molecular model
      // hides its rear atoms. The rear position and its bonds remain visible;
      // rotating the model reveals the label without moving it off its atom.
      const obscuredLabels = new Set(), frontLabels = [];
      const orderedAtoms = model.atoms.slice().sort((a, b) => screen.get(b.id).z - screen.get(a.id).z);
      for (const atom of orderedAtoms) {
        const p = screen.get(atom.id);
        const hidden = !litAtoms.has(atom.id) && selectedAtom !== atom.id && frontLabels.some(other => {
          const v = screen.get(other.id);
          return v.z - p.z > .28 && Math.hypot(v.x - p.x, v.y - p.y) < 17.5;
        });
        if (hidden) obscuredLabels.add(atom.id);
        else frontLabels.push(atom);
      }
      if (ribbon) {
        ribbonSegments.forEach(points => {
          const p = points.map(project);
          items.push({z: p.reduce((a, x) => a + x.z, 0) / p.length - .03, markup:
            '<polygon class="sx-ribbon-piece" points="' + p.map(v => fixed(v.x) + ',' + fixed(v.y)).join(' ') + '" fill="#91bc7c" fill-opacity=".28" stroke="#729a62" stroke-opacity=".19" stroke-width=".6"/>'});
        });
      }
      for (const bond of model.bonds) {
        const a = screen.get(bond.a), b = screen.get(bond.b);
        if (!a || !b) continue;
        const dx = b.x - a.x, dy = b.y - a.y, length = Math.hypot(dx, dy);
        if (length < 1) continue;
        const nx = -dy / length, ny = dx / length;
        const opacity = chosenBond && !(litAtoms.has(bond.a) && litAtoms.has(bond.b)) ? .34 : .64 + .28 * ((a.z + b.z) / 2 + extent) / (2 * extent);
        const off = bond.order === 2 ? 2.4 : 0;
        const line = side => '<line x1="' + fixed(a.x + nx * side) + '" y1="' + fixed(a.y + ny * side) + '" x2="' + fixed(b.x + nx * side) + '" y2="' + fixed(b.y + ny * side) + '" stroke="#456253" stroke-width="' + (bond.order === 2 ? '1.8' : '2.2') + '" stroke-linecap="round"/>';
        items.push({z:(a.z+b.z)/2, markup:'<g data-bond-order="' + bond.order + '" opacity="' + opacity + '">' + (off ? line(-off) + line(off) : line(0)) + '</g>'});
      }
      model.hbonds.forEach((bond, i) => {
        const a = screen.get(bond.a), b = screen.get(bond.b);
        if (!a || !b) return;
        const active = hbondFocus === i, opacity = hbondFocus !== null && !active ? .19 : .95;
        items.push({z:(a.z+b.z)/2+.05, markup:
          '<g data-hbond="' + i + '" class="sx-hbond" opacity="' + opacity + '"><title>C=OのOとN–HのHの間の水素結合</title>' +
          '<line x1="' + fixed(a.x) + '" y1="' + fixed(a.y) + '" x2="' + fixed(b.x) + '" y2="' + fixed(b.y) + '" stroke="transparent" stroke-width="16"/>' +
          '<line x1="' + fixed(a.x) + '" y1="' + fixed(a.y) + '" x2="' + fixed(b.x) + '" y2="' + fixed(b.y) + '" stroke="' + (active ? '#bc8619' : '#c39b35') + '" stroke-width="' + (active ? '3.1' : '2.3') + '" stroke-dasharray="4 5" stroke-linecap="round"/></g>'});
      });
      for (const atom of model.atoms) {
        const p = screen.get(atom.id), color = palette[atom.element] || palette.C;
        const isH = atom.element === 'H', selected = selectedAtom === atom.id;
        const obscured = labels && obscuredLabels.has(atom.id);
        const showLetter = labels && !obscured;
        const radius = showLetter ? (isH ? 8.5 : atom.element === 'R' ? 10.2 : 9.1) : (isH ? 3.2 : 4.2);
        const font = isH ? 14 : 15;
        let opacity = .69 + .31 * (p.z + extent) / (2 * extent);
        if (chosenBond && !litAtoms.has(atom.id)) opacity *= .36;
        if (obscured) opacity *= .36;
        if (selected) opacity = 1;
        const highlight = litAtoms.has(atom.id) || selected;
        items.push({z:p.z+.07, markup:
          '<g class="sx-atom" data-atom-id="' + escaped(atom.id) + '" data-element="' + escaped(atom.element) + '" data-obscured="' + obscured + '" transform="translate(' + fixed(p.x) + ' ' + fixed(p.y) + ')" opacity="' + opacity + '">' +
          '<title>' + escaped(atom.label + ' / 残基 ' + atom.residue + ' / ' + atom.name) + '</title>' +
          (highlight ? '<circle r="' + (radius + 4) + '" fill="#f7d674" fill-opacity=".35" stroke="#b68a21" stroke-width="1.3"/>' : '') +
          '<circle r="' + radius + '" fill="' + color.fill + '" stroke="' + color.stroke + '" stroke-width=".8"/>' +
          (showLetter ? '<text class="sx-atom-letter" text-anchor="middle" dominant-baseline="central" fill="' + color.ink + '" style="font-size:' + font + 'px">' + escaped(atom.label) + '</text>' : '') +
          '</g>'});
      }
      const termini = [];
      for (const chain of model.chains) {
        const first = chain.residues[0], last = chain.residues[chain.residues.length - 1];
        [[first.N, 'N側'], [last.C, 'C側']].forEach(([id, title]) => {
          const p = screen.get(id);
          const dx = p.x < width / 2 ? -30 : 30;
          if (p && p.x + dx > 28 && p.x + dx < width - 28 && p.y > 35 && p.y < height - 35) {
            termini.push('<text class="sx-terminal-label" x="' + fixed(p.x + dx) + '" y="' + fixed(p.y - 16) + '" text-anchor="middle">' + title + '</text>');
          }
        });
      }
      items.sort((a, b) => a.z - b.z);
      svg.innerHTML = '<title>' + (kind === 'alpha' ? 'αヘリックス' : '逆平行βシート') + 'の立体模型</title>' +
        '<desc>文字は主鎖の原子と側鎖R。実線は共有結合、二重線はC=O、黄色の点線は水素結合。</desc>' +
        '<rect width="' + width + '" height="' + height + '" fill="#f7faf3"/>' +
        '<ellipse cx="' + (width / 2) + '" cy="' + (height / 2) + '" rx="' + (width * .42) + '" ry="' + (height * .4) + '" fill="#eef4e7" opacity=".5"/>' +
        items.map(item => item.markup).join('') + (hbondFocus === null ? termini.join('') : '');
    }
    function action(name) {
      if (name === 'reset') resetView();
      if (name === 'zoom-in' || name === 'zoom-out') { zoom = clamp(zoom * (name === 'zoom-in' ? 1.2 : 1 / 1.2), .55, 4); requestRender(); }
      if (name === 'ribbon') { ribbon = !ribbon; updateControls(); requestRender(); }
      if (name === 'labels') { labels = !labels; updateControls(); requestRender(); }
      if (name === 'focus-bond') {
        if (hbondFocus === null) focusBond(Math.floor(model.hbonds.length / 2));
        else resetView();
      }
      if (['front', 'side', 'top'].includes(name)) {
        q = name === 'front' ? defaultRotation() : name === 'side' ? qmul(axis(0, 1, 0, Math.PI / 2), defaultRotation()) : axis(1, 0, 0, Math.PI / 2);
        requestRender();
      }
    }
    root.addEventListener('click', event => {
      const button = event.target.closest('[data-sx-action]');
      if (button) action(button.dataset.sxAction);
    });
    function startGesture() {
      const points = [...pointers.values()];
      gestureStart = {points:points.map(p=>({...p})), q:q.slice(), zoom};
    }
    svg.addEventListener('pointerdown', event => {
      if (event.button !== 0 && event.pointerType === 'mouse') return;
      event.preventDefault();
      svg.focus({preventScroll:true});
      pointers.set(event.pointerId, {x:event.clientX, y:event.clientY});
      svg.setPointerCapture(event.pointerId);
      moving = false;
      startHit = event.target.closest('[data-atom-id], [data-hbond]');
      if (startHit) startHit = {atom:startHit.dataset.atomId, hbond:startHit.dataset.hbond};
      startGesture();
      root.classList.add('sx-dragging');
    });
    svg.addEventListener('pointermove', event => {
      if (!pointers.has(event.pointerId) || !gestureStart) return;
      const points = [...pointers.values()];
      pointers.set(event.pointerId, {x:event.clientX, y:event.clientY});
      const current = [...pointers.values()], original = gestureStart.points;
      if (current.length >= 2 && original.length >= 2) {
        const startDistance = Math.hypot(original[0].x - original[1].x, original[0].y - original[1].y) || 1;
        const distance = Math.hypot(current[0].x - current[1].x, current[0].y - current[1].y);
        zoom = clamp(gestureStart.zoom * distance / startDistance, .55, 4);
        moving = true;
      } else if (current.length && original.length) {
        const dx = current[0].x - original[0].x, dy = current[0].y - original[0].y;
        if (Math.hypot(dx, dy) > 3) moving = true;
        q = normalizedQ(qmul(qmul(axis(0, 1, 0, dx * .009), axis(1, 0, 0, dy * .009)), gestureStart.q));
      }
      event.preventDefault();
      requestRender();
    });
    function release(event) {
      if (!pointers.has(event.pointerId)) return;
      const hit = startHit, tap = !moving && pointers.size === 1;
      pointers.delete(event.pointerId);
      if (svg.hasPointerCapture(event.pointerId)) svg.releasePointerCapture(event.pointerId);
      if (pointers.size) startGesture();
      else { gestureStart = null; root.classList.remove('sx-dragging'); }
      if (tap && hit && event.type !== 'pointercancel') {
        if (hit.hbond !== undefined) focusBond(Number(hit.hbond));
        else if (hit.atom) { selectedAtom = hit.atom; updateInsight(); requestRender(); }
      }
    }
    svg.addEventListener('pointerup', release);
    svg.addEventListener('pointercancel', release);
    svg.addEventListener('wheel', event => {
      event.preventDefault();
      zoom = clamp(zoom * Math.exp(-event.deltaY * .0015), .55, 4);
      requestRender();
    }, {passive:false});
    svg.addEventListener('keydown', event => {
      if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-','_','Home'].includes(event.key)) return;
      event.preventDefault();
      if (event.key === 'Home') return resetView();
      if (['+','='].includes(event.key)) return action('zoom-in');
      if (['-','_'].includes(event.key)) return action('zoom-out');
      const horizontal = event.key === 'ArrowLeft' || event.key === 'ArrowRight';
      const angle = (event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1) * .16;
      q = normalizedQ(qmul(axis(horizontal ? 0 : 1, horizontal ? 1 : 0, 0, angle), q));
      requestRender();
    });
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    observer?.observe(svg);
    const api = {
      setKind, resize,
      pause() { pointers.clear(); gestureStart = null; root.classList.remove('sx-dragging'); },
      getState() {
        return {kind, rotation:q.slice(), zoom, ribbon, labels, hbondFocus, selectedAtom,
          counts:{atoms:model.atoms.length,bonds:model.bonds.length,hbonds:model.hbonds.length,residues:model.chains.reduce((n,c)=>n+c.residues.length,0)}};
      },
      destroy() {
        dead = true; observer?.disconnect(); if (pending) cancelAnimationFrame(pending);
        root.remove(); if (container.secondaryViewer === api) delete container.secondaryViewer;
        delete container.dataset.secondaryKind;
      }
    };
    container.secondaryViewer = api;
    setKind(options && options.kind);
    return api;
  }
  window.ProteinSecondaryViewer = {mount};
})();
