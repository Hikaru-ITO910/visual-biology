/*
 * Idealised secondary-structure fragments, generated from internal coordinates.
 * These are teaching models, not experimental PDB coordinates or folding models.
 * Distances are in angstroms; torsions and bond angles below are in degrees.
 *
 * Backbone heavy-atom targets: Engh & Huber (1991),
 * https://doi.org/10.1107/S0108767391001071
 * https://it.iucr.org/Gb/ch4o11v0001/Cchem_link_bond.html
 *
 * The explicit amide H and C-alpha H are idealised; R is a side-chain placeholder
 * at the first side-chain-atom position, not a chemical element or a full group.
 * Each fragment is cropped from a longer chain, so its displayed ends are not
 * free amino/carboxyl termini. `continuations` retain their omitted neighbours.
 */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.ProteinSecondaryGeometry = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';

  const RAD = Math.PI / 180;
  const LENGTH = Object.freeze({ N_CA: 1.458, CA_C: 1.525, C_N: 1.329, C_O: 1.231, N_H: 1.008, CA_H: 1.09, CA_R: 1.53 });
  const ANGLE = Object.freeze({ N_CA_C: 111.2, CA_C_N: 116.2, C_N_CA: 121.7, CA_C_O: 120.8, N_CA_R: 110.4, C_CA_R: 110.5 });
  const add = (a, b) => a.map((v, i) => v + b[i]);
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  const mul = (a, s) => a.map(v => v * s);
  const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = a => mul(a, 1 / Math.hypot(...a));
  const mean = values => mul(values.reduce(add, [0, 0, 0]), 1 / values.length);

  // Place D using the C-D distance, B-C-D angle, and signed A-B-C-D dihedral.
  // The local frame is a proper rotation: negative phi/psi give an alpha-R helix.
  function place(a, b, c, length, angle, torsion) {
    const bc = unit(sub(c, b));
    const normal = unit(cross(sub(b, a), bc));
    const across = cross(normal, bc);
    const theta = angle * RAD, tau = torsion * RAD;
    const direction = add(mul(bc, -Math.cos(theta)), mul(add(mul(across, Math.cos(tau)), mul(normal, Math.sin(tau))), Math.sin(theta)));
    return add(c, mul(direction, length));
  }

  function makeFragment(count, phi, psi) {
    // An extra residue at either end defines realistic interior O and N-H planes.
    const n0 = [0, 0, 0], ca0 = [LENGTH.N_CA, 0, 0];
    const c0 = add(ca0, mul([-Math.cos(ANGLE.N_CA_C * RAD), Math.sin(ANGLE.N_CA_C * RAD), 0], LENGTH.CA_C));
    const chain = [{ N: n0, CA: ca0, C: c0 }];
    for (let i = 0; i < count + 1; i++) {
      const prev = chain[chain.length - 1];
      const N = place(prev.N, prev.CA, prev.C, LENGTH.C_N, ANGLE.CA_C_N, psi);
      const CA = place(prev.CA, prev.C, N, LENGTH.N_CA, ANGLE.C_N_CA, 180);
      const C = place(prev.C, N, CA, LENGTH.CA_C, ANGLE.N_CA_C, phi);
      chain.push({ N, CA, C });
    }
    for (let i = 1; i <= count; i++) {
      const r = chain[i];
      // Carbonyl O lies in the peptide plane, opposite the following N.
      r.O = place(r.N, r.CA, r.C, LENGTH.C_O, ANGLE.CA_C_O, psi + 180);
      // The planar amide H bisects the angle outside C(prev)-N-CA.
      r.H = sub(r.N, mul(unit(add(unit(sub(chain[i - 1].C, r.N)), unit(sub(r.CA, r.N)))), LENGTH.N_H));

      // Tetrahedral C-alpha: positive N,C,R triple product gives the L geometry.
      // All operations below and in the antiparallel copy preserve handedness.
      const n = unit(sub(r.N, r.CA)), c = unit(sub(r.C, r.CA));
      const nc = dot(n, c), nr = Math.cos(ANGLE.N_CA_R * RAD), cr = Math.cos(ANGLE.C_CA_R * RAD);
      const nWeight = (nr - nc * cr) / (1 - nc * nc);
      const cWeight = (cr - nc * nr) / (1 - nc * nc);
      const inPlane = add(mul(n, nWeight), mul(c, cWeight));
      const rDirection = add(inPlane, mul(unit(cross(n, c)), Math.sqrt(1 - dot(inPlane, inPlane))));
      r.R = add(r.CA, mul(rDirection, LENGTH.CA_R));
      r.HA = sub(r.CA, mul(unit(add(add(n, c), rDirection)), LENGTH.CA_H));
    }
    return { residues: chain.slice(1, count + 1), before: chain[0].C, after: chain[count + 1].N };
  }

  // Align the exact screw axis with +Y. For beta, face the peptide O/N-H groups
  // across X; the pleating and alternating R groups remain visible in Z.
  function orient(fragment, kind) {
    const rows = fragment.residues;
    const steps = [0, 1, 2].map(i => sub(rows[i + 1].CA, rows[i].CA));
    let y = unit(cross(sub(steps[1], steps[0]), sub(steps[2], steps[1])));
    if (dot(y, sub(rows[rows.length - 1].CA, rows[0].CA)) < 0) y = mul(y, -1);
    const center = mean(rows.map(r => r.CA));
    let x = kind === 'beta'
      ? rows.reduce((sum, r, i) => add(sum, mul(sub(r.O, r.C), i % 2 ? -1 : 1)), [0, 0, 0])
      : sub(rows[0].CA, center);
    x = unit(sub(x, mul(y, dot(x, y))));
    const z = cross(x, y);
    const transform = p => { const q = sub(p, center); return [dot(q, x), dot(q, y), dot(q, z)]; };
    return transformFragment(fragment, transform);
  }

  function transformFragment(fragment, transform) {
    return {
      residues: fragment.residues.map(r => Object.fromEntries(Object.entries(r).map(([name, pos]) => [name, transform(pos)]))),
      before: transform(fragment.before),
      after: transform(fragment.after)
    };
  }

  const atomInfo = {
    N: { element: 'N', label: 'N', kind: 'amide-nitrogen', description: '主鎖の窒素。Hと結合してN–Hをつくります。' },
    CA: { element: 'C', label: 'C', kind: 'alpha-carbon', description: 'α炭素（Cα）。Hと側鎖Rが結合しています。' },
    C: { element: 'C', label: 'C', kind: 'carbonyl-carbon', description: 'カルボニル炭素。酸素と二重結合してC=Oをつくります。' },
    O: { element: 'O', label: 'O', kind: 'carbonyl-oxygen', description: '主鎖のC=Oの酸素。水素結合の受け手になります。' },
    H: { element: 'H', label: 'H', kind: 'amide-hydrogen', description: '窒素に結合した水素。隣接するC=Oの酸素との水素結合に関わります。' },
    HA: { element: 'H', label: 'H', kind: 'alpha-hydrogen', description: 'α炭素に結合した水素。黄色い点線で示す水素結合のHとは区別します。' },
    R: { element: 'R', label: 'R', kind: 'sidechain', description: '側鎖をまとめた記号。Rは元素記号ではありません。' }
  };

  function appendFragment(model, fragment, id) {
    const chain = { id, label: model.kind === 'beta' ? `ストランド ${id}` : 'ポリペプチド鎖の一部分', residues: [] };
    fragment.residues.forEach((positions, i) => {
      const residue = { index: i + 1 };
      Object.keys(atomInfo).forEach(name => {
        const atomId = `${id}${i + 1}-${name}`;
        residue[name] = atomId;
        model.atoms.push({ id: atomId, ...atomInfo[name], name, residue: i + 1, chain: id, pos: positions[name].slice() });
      });
      chain.residues.push(residue);
      for (const [a, b, order, kind] of [['N', 'CA', 1, 'backbone'], ['CA', 'C', 1, 'backbone'], ['C', 'O', 2, 'carbonyl'], ['N', 'H', 1, 'amide'], ['CA', 'HA', 1, 'hydrogen'], ['CA', 'R', 1, 'sidechain']]) {
        model.bonds.push({ a: residue[a], b: residue[b], order, kind });
      }
      if (i) model.bonds.push({ a: chain.residues[i - 1].C, b: residue.N, order: 1, kind: 'peptide' });
    });
    model.chains.push(chain);
    model.continuations.push({ atom: chain.residues[0].N, towards: fragment.before.slice(), label: 'N末端側', chain: id });
    model.continuations.push({ atom: chain.residues[chain.residues.length - 1].C, towards: fragment.after.slice(), label: 'C末端側', chain: id });
    return chain;
  }

  function hydrogenBond(model, acceptor, donor, acceptorChain, donorChain) {
    model.hbonds.push({
      id: `hb-${acceptorChain}${acceptor.index}-${donorChain}${donor.index}`,
      a: acceptor.O, b: donor.H, donorN: donor.N, acceptorC: acceptor.C,
      acceptorResidue: acceptor.index, donorResidue: donor.index,
      acceptorChain, donorChain
    });
  }

  const sources = [
    { title: 'Engh & Huber (1991): main-chain bond geometry', url: 'https://doi.org/10.1107/S0108767391001071' },
    { title: 'IUCr: Engh–Huber peptide bond lengths', url: 'https://it.iucr.org/Gb/ch4o11v0001/Cchem_link_bond.html' },
    { title: 'EMBL-EBI: secondary structure', url: 'https://www.ebi.ac.uk/training/online/courses/biomacromolecular-structures/proteins/levels-of-protein-structure-primary/levels-of-protein-structure-secondary/' }
  ];

  function build(kind) {
    if (kind !== 'alpha' && kind !== 'beta') throw new TypeError('Unknown secondary-structure model: ' + kind);
    const model = { kind, atoms: [], bonds: [], hbonds: [], chains: [], continuations: [], meta: {} };
    if (kind === 'alpha') {
      const chain = appendFragment(model, orient(makeFragment(10, -57, -47), kind), 'A');
      for (let i = 0; i < chain.residues.length - 4; i++) hydrogenBond(model, chain.residues[i], chain.residues[i + 4], 'A', 'A');
      model.meta = {
        title: 'αヘリックス', description: '右巻きのらせん。ある残基のC=Oと、4残基先のN–Hの間に水素結合ができます。',
        phi: -57, psi: -47, omega: 180, residues: 10, strandCount: 1,
        hydrogenBondPattern: 'C=O(i) ··· H–N(i+4)',
        observation: '回して、主鎖のC=OとN–H、外側へ伸びる側鎖Rを探しましょう。'
      };
    } else {
      const fragment = orient(makeFragment(7, -135, 135), kind);
      // Opposite N-to-C directions via a 180-degree proper rotation about Z.
      // The 5 Å offset gives plausible inter-strand O···N distances near 2.95 Å.
      const a = appendFragment(model, transformFragment(fragment, p => [p[0] - 2.5, p[1], p[2]]), 'A');
      const b = appendFragment(model, transformFragment(fragment, p => [-p[0] + 2.5, -p[1], p[2]]), 'B');
      for (let i = 0; i < 7; i += 2) {
        const j = 6 - i;
        hydrogenBond(model, a.residues[i], b.residues[j], 'A', 'B');
        hydrogenBond(model, b.residues[j], a.residues[i], 'B', 'A');
      }
      model.meta = {
        title: 'βシート（逆平行）', description: '逆向きに並ぶβストランドの間で、主鎖のC=OとN–Hが水素結合をつくります。',
        phi: -135, psi: 135, omega: 180, residues: 14, strandCount: 2,
        hydrogenBondPattern: '隣り合うストランドの C=O ··· H–N',
        observation: '横から見てひだ状の主鎖を、回して面の両側へ交互に出る側鎖Rを確かめましょう。',
        strandNote: 'βストランドは鎖の一部分です。同じ鎖の離れた部分どうしでも、異なる鎖どうしでもβシートをつくります。'
      };
    }
    Object.assign(model.meta, {
      idealized: true, units: 'angstrom',
      note: '結合の長さ・角度をもとに作った理想化模型です。特定のタンパク質の実測構造ではありません。鎖の一部分を示し、側鎖はRでまとめています。',
      sidechainNote: 'Rは側鎖の略記で、元素記号ではありません。',
      sources: sources.map(s => ({ ...s }))
    });
    return model;
  }

  return Object.freeze({ build });
});
