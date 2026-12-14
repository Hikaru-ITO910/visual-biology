/* Real experimental PDB structures, rendered locally with 3Dmol.js. */
(function () {
  'use strict';

  const scriptURL = document.currentScript && document.currentScript.src;
  const assetBase = new URL('.', scriptURL || location.href);
  const libraryURL = new URL('vendor/3Dmol-3.0.0-min.js', assetBase).href;
  const cache = new Map();
  let libraryPromise;
  let canvasLibraryPromise;
  let instanceCount = 0;

  const proteins = {
    hemoglobin: {
      pdb: '4HHB', title: 'ヘモグロビン', subtitle: 'ヒト・酸素を結合していない状態',
      description: 'α鎖2本とβ鎖2本が集まった四次構造。各鎖に、鉄を含むヘムが1個ずつあります。',
      feature: 'ヘムを強調', resolution: '1.74 Å', expectedResidues: 574,
      chains: [
        { id: 'A', label: 'α鎖 1', color: '#36c2b6', residues: 141 },
        { id: 'C', label: 'α鎖 2', color: '#8ae2ca', residues: 141 },
        { id: 'B', label: 'β鎖 1', color: '#f087a4', residues: 146 },
        { id: 'D', label: 'β鎖 2', color: '#f6c46c', residues: 146 }
      ],
      note: 'α鎖・β鎖は、サブユニットの種類の名前です。二次構造のαヘリックス・βシートとは別の分類です。',
      featureNote: '黄色の棒がヘム、橙色の球がその中心の鉄です。この構造には酸素分子は結合していません。',
      citation: 'Fermi G. et al. (1984), J. Mol. Biol. 175, 159–174.',
      doi: 'https://doi.org/10.1016/0022-2836(84)90472-8'
    },
    amylase: {
      pdb: '1SMD', title: '唾液のαアミラーゼ', subtitle: 'ヒト・1本のポリペプチド鎖',
      description: '496個のアミノ酸残基からなる1本の鎖。折りたたまれた立体構造のくぼみに、デンプンの分解に関わる部位があります。',
      feature: '触媒に関わる部位', resolution: '1.60 Å', expectedResidues: 496,
      chains: [{ id: 'A', label: 'アミラーゼの鎖', color: '#54c8cc', residues: 496 }],
      note: 'この構造は1本の鎖でできています。すべてのタンパク質が四次構造をもつわけではありません。',
      featureNote: '桃色の棒は触媒に関わるAsp197・Glu233・Asp300。青い球はカルシウム、緑の球は塩化物イオンです。基質のデンプンは含まれていません。',
      citation: 'Ramasubbu N. et al. (1996), Acta Crystallogr. D 52, 435–446.',
      doi: 'https://doi.org/10.1107/S0907444995014119'
    }
  };

  function library() {
    return window.$3Dmol || window['3Dmol'];
  }

  function ensureLibrary() {
    if (library()) return Promise.resolve(library());
    if (!libraryPromise) {
      libraryPromise = new Promise(function (resolve, reject) {
        const script = document.createElement('script');
        script.src = libraryURL;
        script.async = true;
        script.onload = function () {
          if (library()) resolve(library());
          else reject(new Error('3D表示ライブラリを初期化できませんでした。'));
        };
        script.onerror = function () {
          libraryPromise = null;
          reject(new Error('3D表示に必要なファイルを読み込めませんでした。'));
        };
        document.head.appendChild(script);
      });
    }
    return libraryPromise;
  }

  function polymerSelection(chain) {
    // 1SMD includes the modified first residue PCA as HETATM, not ATOM.
    const selection = { or: [{ hetflag: false }, { resn: 'PCA' }] };
    if (chain && chain !== 'all') selection.chain = chain;
    return selection;
  }

  function ensureCanvasLibrary() {
    if (window.ProteinCanvasViewer) return Promise.resolve(window.ProteinCanvasViewer);
    if (!canvasLibraryPromise) canvasLibraryPromise = new Promise(function (resolve, reject) {
      const script = document.createElement('script');
      script.src = new URL('canvas-viewer.js', assetBase).href;
      script.onload = function () {
        if (window.ProteinCanvasViewer) resolve(window.ProteinCanvasViewer);
        else reject(new Error('簡易3D表示を開始できませんでした。'));
      };
      script.onerror = function () { canvasLibraryPromise = null; reject(new Error('簡易3D表示を読み込めませんでした。')); };
      document.head.appendChild(script);
    });
    return canvasLibraryPromise;
  }

  function residueCount(atoms) {
    return new Set(atoms.map(function (a) { return a.chain + ':' + a.resi + ':' + (a.icode || ''); })).size;
  }

  function mount(container, options) {
    options = options || {};
    if (typeof container === 'string') container = document.querySelector(container);
    if (!container) throw new Error('ProteinExplorer needs a container.');
    if (container.proteinExplorer) return container.proteinExplorer;
    const uid = 'px-' + (++instanceCount);
    container.classList.add('px-explorer');
    container.dataset.ready = 'false';
    container.innerHTML = `
      <div class="px-selector" role="group" aria-label="観察するタンパク質">
        <button type="button" data-protein="hemoglobin" aria-pressed="true">ヘモグロビン</button>
        <button type="button" data-protein="amylase" aria-pressed="false">アミラーゼ</button>
      </div>
      <div class="px-summary">
        <div><p class="px-eyebrow" data-px="subtitle"></p><h3 data-px="title"></h3><p class="px-description" data-px="description"></p></div>
        <a class="px-pdb-link" data-px="source" target="_blank" rel="noopener">PDB</a>
      </div>
      <div class="px-toolbar" role="group" aria-label="立体構造の表示方法">
        <button type="button" data-style="cartoon" aria-pressed="true">リボン</button>
        <button type="button" data-style="atoms" aria-pressed="false">原子・結合</button>
        <button type="button" data-style="surface" aria-pressed="false">表面</button>
        <button type="button" class="px-feature" data-action="feature" aria-pressed="true">ヘムを強調</button>
      </div>
      <div class="px-stage">
        <div class="px-canvas" tabindex="0" role="group" aria-label="タンパク質の立体模型。矢印キーで回転、プラス・マイナスで拡大縮小、Homeキーで全体に戻します。" style="position:relative;width:100%;height:var(--protein-canvas-height,clamp(340px,52vw,500px));touch-action:none"></div>
        <p class="px-loading" data-px="loading">立体構造を読み込んでいます…</p>
      </div>
      <div class="px-canvas-bar">
        <p class="px-gesture">指でなぞると回転 · 2本指で拡大・縮小</p>
        <div class="px-view-actions"><button type="button" data-action="reset">全体に戻す</button><button type="button" data-action="spin" aria-pressed="false">自動回転</button></div>
      </div>
      <p class="px-renderer-note" data-px="renderer-note" hidden></p>
      <div class="px-legend" data-px="legend" aria-label="色の意味"></div>
      <p class="px-feature-note" data-px="feature-note"></p>
      <p class="px-note" data-px="note"></p>
      <details class="px-settings">
        <summary>鎖を選ぶ・操作のヒント</summary>
        <div class="px-settings-row"><label for="${uid}-chain">表示する鎖</label><select id="${uid}-chain" data-px="chain"><option value="all">すべての鎖</option></select>
        <button type="button" data-action="zoom-in" aria-label="立体模型を拡大">＋ 拡大</button><button type="button" data-action="zoom-out" aria-label="立体模型を縮小">− 縮小</button></div>
        <p>パソコンではドラッグで回転、ホイールで拡大・縮小。模型にキーボードのフォーカスを移すと、矢印キーで回転、＋・−で拡大・縮小、Homeで全体表示に戻せます。</p>
      </details>
      <p class="px-status" data-px="status" role="status" aria-live="polite"></p>
      <details class="px-data-details"><summary>この立体模型のデータ</summary><div data-px="data"></div></details>`;

    const node = function (name) { return container.querySelector('[data-px="' + name + '"]'); };
    const canvas = container.querySelector('.px-canvas');
    const loading = node('loading');
    const status = node('status');
    const chainSelect = node('chain');
    const featureButton = container.querySelector('[data-action="feature"]');
    const spinButton = container.querySelector('[data-action="spin"]');
    let viewer = null;
    let renderer = null;
    let model = null;
    let destroyed = false;
    let fetchController = null;
    let loadToken = 0;
    let styleToken = 0;
    let selected = options.protein in proteins ? options.protein : 'hemoglobin';
    let style = 'cartoon';
    let chain = 'all';
    let feature = true;
    let spinning = false;
    let initialView = null;
    let stats = null;
    let frame = 0;
    let resizeObserver;

    function setStatus(text, pending) {
      status.textContent = text;
      loading.hidden = !pending;
      if (pending) loading.textContent = text;
      container.setAttribute('aria-busy', pending ? 'true' : 'false');
    }

    function stopSpin() {
      spinning = false;
      if (viewer) viewer.spin(false);
      spinButton.setAttribute('aria-pressed', 'false');
      spinButton.textContent = '自動回転';
    }

    function resize() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(function () {
        if (!destroyed && viewer && canvas.clientWidth && canvas.clientHeight) {
          viewer.resize();
          viewer.render();
        }
      });
    }

    function legendItem(color, label) {
      return '<span class="px-legend-item"><i aria-hidden="true" style="--swatch:' + color + ';background:' + color + '"></i>' + label + '</span>';
    }

    function updateCopy() {
      const entry = proteins[selected];
      node('title').textContent = entry.title;
      node('subtitle').textContent = entry.subtitle;
      node('description').textContent = entry.description;
      node('note').textContent = entry.note;
      node('feature-note').textContent = feature ? entry.featureNote : '強調表示をオンにすると、機能に関わる部分を確認できます。';
      featureButton.textContent = entry.feature;
      featureButton.setAttribute('aria-pressed', String(feature));
      node('source').textContent = 'PDB: ' + entry.pdb + ' ↗';
      node('source').href = 'https://www.rcsb.org/structure/' + entry.pdb;
      if (style === 'atoms') {
        node('legend').innerHTML = legendItem('#909090', '炭素') + legendItem('#3050f8', '窒素') + legendItem('#ff0d0d', '酸素') + legendItem('#ffff30', '硫黄') + '<span class="px-legend-label">元素の種類で色分け</span>';
      } else {
        node('legend').innerHTML = entry.chains.filter(function (c) { return chain === 'all' || chain === c.id; }).map(function (c) { return legendItem(c.color, c.label + '（' + c.id + '）'); }).join('') + '<span class="px-legend-label">ポリペプチド鎖ごとの色</span>';
      }
      if (feature && selected === 'hemoglobin') node('legend').innerHTML += legendItem('#ffd65a', 'ヘム') + legendItem('#ff913d', '鉄');
      if (feature && selected === 'amylase') node('legend').innerHTML += legendItem('#ff80b5', '触媒に関わる残基');
      container.dataset.protein = selected;
      container.dataset.style = style;
      container.dataset.chain = chain;
      container.querySelectorAll('[data-protein]').forEach(function (button) { button.setAttribute('aria-pressed', String(button.dataset.protein === selected)); });
      container.querySelectorAll('[data-style]').forEach(function (button) { button.setAttribute('aria-pressed', String(button.dataset.style === style)); });
    }

    function showFeatures() {
      if (!feature) return;
      if (selected === 'hemoglobin') {
        const sel = { resn: 'HEM' };
        if (chain !== 'all') sel.chain = chain;
        viewer.addStyle(sel, { stick: { radius: 0.22, color: '#ffd65a' } });
        const iron = Object.assign({}, sel, { elem: 'Fe' });
        viewer.addStyle(iron, { sphere: { radius: 0.85, color: '#ff913d' } });
      } else {
        viewer.addStyle({ chain: 'A', resi: [197, 233, 300] }, { stick: { radius: 0.25, color: '#ff80b5' } });
        viewer.addStyle({ resn: 'CA', hetflag: true }, { sphere: { radius: 1.0, color: '#65b9ff' } });
        viewer.addStyle({ resn: 'CL', hetflag: true }, { sphere: { radius: 1.0, color: '#8deb88' } });
      }
    }

    async function applyStyle(reset) {
      if (!viewer || !model || destroyed) return;
      if (renderer === 'canvas') style = 'cartoon';
      const token = ++styleToken;
      container.dataset.ready = 'false';
      viewer.removeAllSurfaces();
      viewer.removeAllLabels();
      viewer.setStyle({}, {});
      updateCopy();
      const entry = proteins[selected];
      const selection = polymerSelection(chain);
      const chainColor = function (atom) {
        const item = entry.chains.find(function (c) { return c.id === atom.chain; });
        return item ? item.color : '#c3d2db';
      };
      if (style === 'atoms') {
        viewer.setStyle(selection, { stick: { radius: 0.12, colorscheme: 'Jmol' }, sphere: { scale: 0.22, colorscheme: 'Jmol' } });
      } else {
        viewer.setStyle(selection, { cartoon: { colorfunc: chainColor, arrows: true, opacity: style === 'surface' ? 0.7 : 1 } });
      }
      showFeatures();
      if (reset) {
        viewer.zoomTo(selection);
        viewer.zoom(0.9);
      }
      viewer.render();
      if (style === 'surface') {
        setStatus('原子の大きさから表面を計算しています…', true);
        try {
          await viewer.addSurface(library().SurfaceType.VDW, { opacity: feature ? 0.45 : 0.88, colorfunc: chainColor }, selection, selection);
        } catch (error) {
          if (token !== styleToken || destroyed) return;
          style = 'cartoon';
          await applyStyle(false);
          setStatus('表面を表示できなかったため、リボン表示に戻しました。', false);
          return;
        }
      }
      if (token !== styleToken || destroyed) return;
      viewer.render();
      resize();
      const count = residueCount(model.selectedAtoms(selection));
      const chainLabel = chain === 'all' ? entry.chains.length + '本の鎖' : '鎖' + chain;
      setStatus(entry.title + ' · ' + chainLabel + ' · ' + count + '残基を表示', false);
      container.dataset.ready = 'true';
      container.dataset.displayedResidues = String(count);
      if (reset && chain === 'all' && !initialView) initialView = viewer.getView().slice();
    }

    async function selectProtein(id) {
      if (!(id in proteins) || destroyed) return;
      const token = ++loadToken;
      ++styleToken;
      if (fetchController) fetchController.abort();
      fetchController = new AbortController();
      selected = id;
      chain = 'all';
      style = 'cartoon';
      feature = true;
      stats = null;
      model = null;
      initialView = null;
      container.dataset.ready = 'false';
      container.dataset.error = '';
      stopSpin();
      updateCopy();
      const entry = proteins[id];
      chainSelect.innerHTML = '<option value="all">すべての鎖</option>' + entry.chains.map(function (c) { return '<option value="' + c.id + '">' + c.label + '（鎖' + c.id + '・' + c.residues + '残基）</option>'; }).join('');
      chainSelect.disabled = entry.chains.length === 1;
      node('data').innerHTML = '<p>構造データ：<a href="https://www.rcsb.org/structure/' + entry.pdb + '" target="_blank" rel="noopener">RCSB PDB ' + entry.pdb + '</a>。X線結晶構造解析、分解能' + entry.resolution + '。</p><p><a href="' + entry.doi + '" target="_blank" rel="noopener">' + entry.citation + '</a></p><p>実験データに基づく原子座標から描画しています。色は見分けるために付けています。水分子や一部の小分子は省略し、原子表示にはデータに含まれない水素原子などは補っていません。表面は原子の大きさに基づく表現です。</p>';
      setStatus(entry.title + 'の立体構造を読み込んでいます…', true);
      try {
        const mol = await ensureLibrary();
        if (token !== loadToken || destroyed) return;
        if (!viewer) {
          // A one-panel grid uses an onscreen canvas. Unlike the library's
          // shared OffscreenCanvas path, this tries WebGL 1 if WebGL 2 is absent.
          try {
            viewer = mol.createViewerGrid(canvas, { rows: 1, cols: 1 }, { backgroundColor: '#0b1d27', antialias: true })[0][0];
            renderer = 'webgl';
          } catch (webglError) {
            const fallback = await ensureCanvasLibrary();
            if (token !== loadToken || destroyed) return;
            viewer = fallback.create(canvas, mol);
            renderer = 'canvas';
          }
          container.dataset.renderer = renderer;
          if (renderer === 'canvas') {
            container.querySelector('[data-style="cartoon"]').textContent = '主鎖';
            ['atoms', 'surface'].forEach(function (name) {
              const button = container.querySelector('[data-style="' + name + '"]');
              button.disabled = true;
              button.title = '簡易3D表示では主鎖を観察できます。';
            });
            node('renderer-note').hidden = false;
            node('renderer-note').textContent = '簡易3D表示：各アミノ酸のCαの位置を結んだ「主鎖の軌跡」です。線の1本1本が化学結合を示すわけではありません。';
          }
          viewer.setProjection('orthographic');
          const element = canvas.querySelector('canvas');
          if (!element) throw new Error('この端末で3D表示を開始できませんでした。');
          element.setAttribute('aria-hidden', 'true');
          element.addEventListener('webglcontextlost', function (event) {
            event.preventDefault();
            stopSpin();
            container.dataset.ready = 'false';
            container.dataset.error = 'context-lost';
            setStatus('3D表示が中断されました。ページを再読み込みすると再開できます。', false);
          });
        }
        viewer.removeAllSurfaces();
        viewer.removeAllModels();
        viewer.removeAllLabels();
        viewer.render();
        const fileURL = new URL('data/' + entry.pdb.toLowerCase() + '.pdb', assetBase).href;
        let pdb = cache.get(id);
        if (!pdb) {
          const response = await fetch(fileURL, { signal: fetchController.signal });
          if (!response.ok) throw new Error('構造データを読み込めませんでした（' + response.status + '）。');
          pdb = await response.text();
          if (!/^ATOM  /m.test(pdb)) throw new Error('構造データを確認できませんでした。');
          cache.set(id, pdb);
        }
        if (token !== loadToken || destroyed) return;
        model = viewer.addModel(pdb, 'pdb', { keepH: false });
        const atoms = model.selectedAtoms(polymerSelection());
        const residues = residueCount(atoms);
        if (residues !== entry.expectedResidues) throw new Error('構造データの読み込みが完了しませんでした。');
        stats = {
          pdb: entry.pdb, polymerAtoms: atoms.length, residues: residues,
          allAtoms: model.selectedAtoms({}).length,
          chains: entry.chains.map(function (c) { return { id: c.id, residues: residueCount(model.selectedAtoms(polymerSelection(c.id))) }; }),
          hemes: new Set(model.selectedAtoms({ resn: 'HEM' }).map(function (a) { return a.chain + ':' + a.resi; })).size
        };
        container.dataset.modelId = entry.pdb;
        container.dataset.modelResidues = String(stats.residues);
        container.dataset.modelAtoms = String(stats.allAtoms);
        await applyStyle(true);
      } catch (error) {
        if (token !== loadToken || destroyed || (error && error.name === 'AbortError')) return;
        container.dataset.ready = 'false';
        container.dataset.error = 'load-failed';
        const message = error && typeof error.message === 'string' ? error.message : 'この端末では3D表示を開始できませんでした。';
        setStatus(message + ' タンパク質名を押し直すか、PDBのリンクから構造をご覧ください。', false);
      }
    }

    function resetView() {
      stopSpin();
      chain = 'all';
      chainSelect.value = 'all';
      applyStyle(true);
      if (initialView) viewer.setView(initialView);
      viewer.render();
    }

    function onClick(event) {
      const button = event.target.closest('button');
      if (!button || !container.contains(button)) return;
      if (button.dataset.protein) { selectProtein(button.dataset.protein); return; }
      if (!viewer || !model) return;
      if (button.dataset.style) { style = button.dataset.style; applyStyle(false); return; }
      const action = button.dataset.action;
      if (action === 'feature') { feature = !feature; applyStyle(false); }
      if (action === 'reset') resetView();
      if (action === 'spin') {
        spinning = !spinning;
        viewer.spin(spinning ? 'y' : false, 0.5, true);
        spinButton.setAttribute('aria-pressed', String(spinning));
        spinButton.textContent = spinning ? '回転を止める' : '自動回転';
      }
      if (action === 'zoom-in' || action === 'zoom-out') { viewer.zoom(action === 'zoom-in' ? 1.2 : 1 / 1.2); viewer.render(); }
    }

    function onChain() {
      chain = chainSelect.value;
      applyStyle(true);
    }

    function onKey(event) {
      if (!viewer || !model) return;
      const key = event.key;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', '+', '=', '-', '_', 'Home'].indexOf(key) === -1) return;
      event.preventDefault();
      stopSpin();
      if (key === 'ArrowLeft' || key === 'ArrowRight') viewer.rotate(key === 'ArrowLeft' ? -12 : 12, 'y');
      if (key === 'ArrowUp' || key === 'ArrowDown') viewer.rotate(key === 'ArrowUp' ? -12 : 12, 'x');
      if (key === '+' || key === '=') viewer.zoom(1.2);
      if (key === '-' || key === '_') viewer.zoom(1 / 1.2);
      if (key === 'Home') resetView();
      viewer.render();
    }

    function onVisibility() {
      if (document.hidden) stopSpin();
      else resize();
    }

    container.addEventListener('click', onClick);
    chainSelect.addEventListener('change', onChain);
    canvas.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('resize', resize);
    if (window.ResizeObserver) {
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(canvas);
    }

    const api = {
      ready: null,
      resize: resize,
      pause: stopSpin,
      selectProtein: selectProtein,
      getState: function () { return { protein: selected, renderer: renderer, style: style, chain: chain, feature: feature, spinning: spinning, ready: container.dataset.ready === 'true', stats: stats, view: viewer ? viewer.getView().slice() : null }; },
      destroy: function () {
        destroyed = true;
        ++loadToken;
        ++styleToken;
        if (fetchController) fetchController.abort();
        stopSpin();
        cancelAnimationFrame(frame);
        if (resizeObserver) resizeObserver.disconnect();
        window.removeEventListener('resize', resize);
        document.removeEventListener('visibilitychange', onVisibility);
        container.removeEventListener('click', onClick);
        chainSelect.removeEventListener('change', onChain);
        canvas.removeEventListener('keydown', onKey);
        if (viewer) viewer.destroy();
        delete container.proteinExplorer;
      }
    };
    container.proteinExplorer = api;
    api.ready = selectProtein(selected);
    return api;
  }

  window.ProteinExplorer = { mount: mount };
}());
