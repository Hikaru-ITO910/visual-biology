/** A spatial, deliberately schematic bacterial cell. All forms are native meshes. */
export function buildBacteria(T) {
  const group = new T.Group();
  group.name = 'bacterial-cell-3d';
  const palette = {
    pg: '#a9be70', mem: '#b99bd2', cyto: '#f4d9e5', dna: '#83b4e7',
    plasmid: '#739dcf', rib: '#bd91d2', pili: '#91a86b', flag: '#7baed8'
  };
  const V = p => new T.Vector3(...p);
  const mat = (color, options = {}) => new T.MeshPhongMaterial({
    color, side: T.DoubleSide, shininess: 48, specular: 0x454545, ...options
  });
  const part = id => {
    const p = new T.Group();
    p.name = id; p.userData.partId = id; group.add(p); return p;
  };
  const partsById = Object.fromEntries(['pg','mem','cyto','dna','plasmid','rib','pili','flag'].map(id => [id, part(id)]));
  const addMesh = (parent, geometry, material) => {
    const mesh = new T.Mesh(geometry, material); parent.add(mesh); return mesh;
  };
  const tube = (parent, points, radius, material, closed = false, segments = 90, sides = 8) => {
    const curve = new T.CatmullRomCurve3(points.map(V), closed, 'centripetal');
    const mesh = addMesh(parent, new T.TubeGeometry(curve, segments, radius, sides, closed), material);
    return {mesh, curve};
  };

  // Both hemispherical ends and the cylindrical middle are one closed surface.
  // The half-cylinder length is measured from its center at x = -2.
  const bodyCenter = -2, halfCylinder = 1.35;
  function capsuleGeometry(radius, radialSegments = 32, capSegments = 12) {
    const rings = [], pos = [], indices = [];
    for (let j = 0; j <= capSegments; j++) {
      const a = -Math.PI / 2 + (Math.PI / 2) * j / capSegments;
      rings.push([-halfCylinder + radius * Math.sin(a), radius * Math.cos(a)]);
    }
    rings.push([halfCylinder, radius]);
    for (let j = 1; j <= capSegments; j++) {
      const a = (Math.PI / 2) * j / capSegments;
      rings.push([halfCylinder + radius * Math.sin(a), radius * Math.cos(a)]);
    }
    for (const [x, r] of rings) for (let j = 0; j <= radialSegments; j++) {
      const a = 2 * Math.PI * j / radialSegments;
      pos.push(bodyCenter + x, r * Math.cos(a), r * Math.sin(a));
    }
    const stride = radialSegments + 1;
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < radialSegments; j++) {
      const a = i * stride + j, b = a + stride;
      indices.push(a, a + 1, b, b, a + 1, b + 1);
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geometry.setIndex(indices); geometry.computeVertexNormals();
    geometry.computeBoundingSphere(); return geometry;
  }

  const wall = addMesh(partsById.pg, capsuleGeometry(1.65), mat(palette.pg));
  const membrane = addMesh(partsById.mem, capsuleGeometry(1.525), mat(palette.mem));
  wall.name = 'continuous-cell-wall'; membrane.name = 'continuous-cell-membrane';
  for (const mesh of [wall, membrane]) {
    mesh.userData.envelope = true;
    mesh.userData.shellCut = true;
  }
  // A faint internal volume gives the contents a common cell space, rather than a box of floating icons.
  const cytoplasm = addMesh(partsById.cyto, capsuleGeometry(1.475), mat(palette.cyto, {
    transparent: true, opacity: 0.075, depthWrite: false, shininess: 10
  }));
  cytoplasm.name = 'cytoplasm-volume';
  cytoplasm.userData.shellCut = true;
  cytoplasm.renderOrder = 2;

  // One continuous closed chromosome path folds through all three spatial axes.
  const chromosomePoints = [];
  for (let i = 0; i < 128; i++) {
    const t = 2 * Math.PI * i / 128;
    chromosomePoints.push([
      bodyCenter + 1.84 * Math.cos(t) + 0.25 * Math.cos(3 * t + 0.2),
      0.66 * Math.sin(2 * t + 0.12) + 0.13 * Math.sin(5 * t),
      0.62 * Math.sin(t) * Math.sin(3 * t + 0.45) - 0.08
    ]);
  }
  const chromosome = tube(partsById.dna, chromosomePoints, 0.066, mat(palette.dna), true, 320, 8);
  chromosome.mesh.name = 'closed-folded-chromosome';
  chromosome.mesh.userData.closedLoop = true;

  const plasmidMaterial = mat(palette.plasmid), plasmidAnchors = [];
  const plasmidSpecs = [
    {center: [-3.58, 0.64, 0.74], rx: 0.32, ry: 0.19, tilt: 0.58},
    {center: [-0.49, -0.55, 0.69], rx: 0.30, ry: 0.22, tilt: -0.46}
  ];
  plasmidSpecs.forEach((spec, index) => {
    const points = [];
    for (let i = 0; i < 40; i++) {
      const a = 2 * Math.PI * i / 40, y = spec.ry * Math.sin(a);
      points.push([
        spec.center[0] + spec.rx * Math.cos(a),
        spec.center[1] + y * Math.cos(spec.tilt),
        spec.center[2] + y * Math.sin(spec.tilt)
      ]);
    }
    const plasmid = tube(partsById.plasmid, points, 0.036, plasmidMaterial, true, 64, 7);
    plasmid.mesh.name = 'closed-plasmid-' + (index + 1);
    plasmid.mesh.userData.closedLoop = true;
    plasmidAnchors.push(points[6]);
  });

  // Separated ribosomes: each particle consists of a large and a small subunit.
  // Their positions are deterministic and avoid the chromosome and plasmid loops.
  const sphere = new T.SphereGeometry(1, 16, 10);
  const largeMat = mat(palette.rib), smallMat = mat('#d6b2e3');
  let seed = 80317;
  const random = () => {seed = (1664525 * seed + 1013904223) >>> 0; return seed / 4294967296;};
  const ribosomes = [];
  function inside(p, radius = 1.30) {
    const dx = Math.max(0, Math.abs(p[0] - bodyCenter) - halfCylinder);
    return dx * dx + p[1] * p[1] + p[2] * p[2] < radius * radius;
  }
  function distance(a, b) {return Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]);}
  for (let attempt = 0; attempt < 6000 && ribosomes.length < 34; attempt++) {
    const p = [-4.52 + random() * 5.05, -1.22 + random() * 2.44, -1.16 + random() * 2.32];
    if (!inside(p) || chromosomePoints.some(q => distance(p, q) < 0.25)) continue;
    if (ribosomes.some(r => distance(p, r.position) < 0.31)) continue;
    if (plasmidSpecs.some(s => distance(p, s.center) < 0.47)) continue;
    const rib = new T.Group(); rib.position.copy(V(p));
    rib.rotation.set((random() - .5) * 1.0, (random() - .5) * 1.0, (random() - .5) * .8);
    const size = 0.90 + random() * 0.22;
    const large = addMesh(rib, sphere, largeMat);
    large.scale.set(0.139 * size, 0.103 * size, 0.121 * size);
    large.position.y = 0.038 * size;
    const small = addMesh(rib, sphere, smallMat);
    small.scale.set(0.119 * size, 0.047 * size, 0.104 * size);
    small.position.y = -0.102 * size;
    rib.name = 'paired-ribosome-' + (ribosomes.length + 1);
    rib.userData.subunitCount = 2;
    partsById.rib.add(rib); ribosomes.push({position: p, group: rib});
  }

  // 32 attachment pili distributed over the complete surface, not a flat outline.
  const piliMaterial = mat(palette.pili, {shininess: 22}), piliBases = [];
  for (let ring = 0; ring < 5; ring++) for (let j = 0; j < 4; j++) {
    const a = j * Math.PI / 2 + ring * 0.31;
    piliBases.push({p: [-3.25 + ring * .60, 1.65 * Math.cos(a), 1.65 * Math.sin(a)], n: [0, Math.cos(a), Math.sin(a)]});
  }
  for (const side of [-1, 1]) for (let j = 0; j < 6; j++) {
    const nx = side * (0.43 + 0.40 * ((j % 3) / 2));
    const a = j * (Math.PI * 2 / 6) + (side > 0 ? .29 : -.15);
    const rr = Math.sqrt(1 - nx * nx), n = [nx, rr * Math.cos(a), rr * Math.sin(a)];
    const capCenter = bodyCenter + side * halfCylinder;
    piliBases.push({p: [capCenter + 1.65 * nx, 1.65 * n[1], 1.65 * n[2]], n});
  }
  const piliTips = [];
  piliBases.forEach(({p, n}, index) => {
    const length = .24 + .13 * ((index * 7 % 11) / 10);
    const tangent = [0.08 * Math.sin(index * 1.6), 0.035 * Math.cos(index), -0.04 * Math.sin(index * .7)];
    const end = p.map((v, j) => v + n[j] * length + tangent[j]);
    const middle = p.map((v, j) => v + n[j] * length * .52 + tangent[j] * .20);
    const pilus = tube(partsById.pili, [p, middle, end], .021, piliMaterial, false, 6, 6);
    pilus.mesh.name = 'pilus-' + (index + 1);
    // Match the observation opening: an appendage on a removed face is also removed.
    pilus.mesh.userData.shellCut = true;
    piliTips.push(end);
  });

  // The flagella are helical in space and remain still until the learner rotates the model.
  const flagellumMaterial = mat(palette.flag), flagella = [];
  const flagellumSpecs = [
    {y: .58, z: -.32, start: 1.42, end: 8.30, cy: .80, cz: -.22, turns: 3.65, radius: .27},
    {y: -.74, z: -.30, start: 1.40, end: 7.66, cy: -.74, cz: -.28, turns: 3.25, radius: .25}
  ];
  flagellumSpecs.forEach((s, index) => {
    const x = bodyCenter + halfCylinder + Math.sqrt(1.65 * 1.65 - s.y * s.y - s.z * s.z);
    const points = [[x, s.y, s.z], [x + .19, s.y * 1.10, s.z], [s.start - .18, s.cy - s.radius, s.cz]];
    for (let j = 0; j <= 140; j++) {
      const u = j / 140, a = -Math.PI / 2 + u * 2 * Math.PI * s.turns;
      points.push([s.start + u * (s.end - s.start), s.cy + s.radius * Math.sin(a), s.cz + s.radius * Math.cos(a)]);
    }
    const flagellum = tube(partsById.flag, points, .044, flagellumMaterial, false, 190, 8);
    flagellum.mesh.name = 'long-helical-flagellum-' + (index + 1);
    flagellum.mesh.userData.attachment = points[0].slice();
    flagella.push(flagellum);
  });

  const parts = [
    {id: 'pili', name: '線毛', color: palette.pili, anchor: piliTips[0], description: '細胞表面から出る短い構造です。ここでは付着に関わる線毛の例を示しています。', detailKey: 'pili'},
    {id: 'pg', name: '細胞壁', color: palette.pg, anchor: [-1.55, -1.65, 0], description: '細胞の形を支える外側の構造です。この全体模型では細胞表層を簡略化しています。', detailKey: 'pg'},
    {id: 'mem', name: '細胞膜', color: palette.mem, anchor: [-2.75, 1.525, 0], description: '細胞質を囲む膜です。物質の出入りや、エネルギー変換に関わります。', detailKey: 'mem'},
    {id: 'plasmid', name: 'プラスミド', color: palette.plasmid, anchor: plasmidAnchors[0], description: '染色体とは別に存在する小さなDNAの例です。図では環状のものを示しています。', detailKey: 'plasmid'},
    {id: 'flag', name: '鞭毛', color: palette.flag, anchor: flagella[0].curve.getPoint(.62).toArray(), description: '細菌の鞭毛は、基部の回転によって推進力を生む構造です。らせん状の形を回して観察できます。', detailKey: 'flag'},
    {id: 'rib', name: 'リボソーム', color: palette.rib, anchor: ribosomes[0].position, description: '大小2つのサブユニットからなる、タンパク質合成の場です。見分けやすく大きさを強調しています。', detailKey: 'rib'},
    {id: 'dna', name: '核様体', color: palette.dna, anchor: chromosome.curve.getPoint(.14).toArray(), description: '染色体DNAが折り畳まれて存在する領域です。核膜には囲まれていません。', detailKey: 'dna'},
    {id: 'cyto', name: '細胞質基質', color: palette.cyto, anchor: [-.15, .3, .65], description: '膜の内側で、さまざまな代謝反応が進む場です。核様体やリボソームのまわりにも広がっています。', detailKey: 'cyto'}
  ];
  let meshCount = 0, triangleCount = 0;
  group.traverse(o => {
    if (!o.isMesh) return;
    meshCount++;
    triangleCount += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
  });
  group.updateMatrixWorld(true);
  const box = new T.Box3().setFromObject(group), center = box.getCenter(new T.Vector3());
  const radius = box.getSize(new T.Vector3()).length() / 2;
  return {
    group, parts, radius, center: center.toArray(),
    note: '細胞表層を簡略化した細菌の模式例です。核膜で囲まれた核はありません。線毛・鞭毛・プラスミドの有無や本数は細菌によって異なります。色や大きさの比率は実際とは異なります。',
    metrics: {
      piliCount: piliBases.length, flagellaCount: flagella.length, chromosomeLoopCount: 1,
      plasmidLoopCount: plasmidSpecs.length, ribosomeCount: ribosomes.length,
      ribosomeSubunits: 2, meshCount, triangleCount,
      bounds: {min: box.min.toArray(), max: box.max.toArray()}
    }
  };
}
