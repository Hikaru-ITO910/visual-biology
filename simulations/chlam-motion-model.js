/* Paired Chlamydomonas flagellar strokes for the existing observation drawing. */
(function (global) {
  'use strict';

  const PERIOD = 2400;
  const ARC_LENGTH = 330;
  const SEGMENTS = 48;
  const LEFT_BASE = [349, 224];
  const RIGHT_BASE = [375, 224];
  const KNOTS = [0, .14, .32, .56, .8, 1];

  // Tangent angles, measured outwards from the anterior direction. The broad
  // effective stroke is followed by a bent recovery stroke, mirrored by the
  // second flagellum. These are slowed teaching poses, not measured beat data.
  const POSES = [
    {phase: 0, angles: [0, .16, 1.22, 1.25, 1.05, 1.38]},
    {phase: .42, angles: [0, .16, 1.45, 2.02, 2.14, 2.25]},
    {phase: .65, angles: [0, .16, 1.48, 2.57, 1.02, -.40]},
    {phase: .84, angles: [0, .16, 1.28, 1.72, .72, .43]}
  ];

  // Periodic, shape-preserving Hermite tangents. Individual bends turn at
  // different times, so the whole flagellum does not stop between poses.
  const SLOPES = POSES.map((pose, index) => {
    const previous = POSES[(index + POSES.length - 1) % POSES.length];
    const next = POSES[(index + 1) % POSES.length];
    const before = pose.phase - previous.phase + (index === 0 ? 1 : 0);
    const after = next.phase - pose.phase + (index === POSES.length - 1 ? 1 : 0);
    return pose.angles.map((angle, knot) => {
      const incoming = (angle - previous.angles[knot]) / before;
      const outgoing = (next.angles[knot] - angle) / after;
      if (incoming * outgoing <= 0) return 0;
      const w1 = 2 * after + before;
      const w2 = after + 2 * before;
      return (w1 + w2) / (w1 / incoming + w2 / outgoing);
    });
  });

  function anglesAt(phase) {
    let index = POSES.length - 1;
    while (index > 0 && phase < POSES[index].phase) index--;
    const nextIndex = (index + 1) % POSES.length;
    const start = POSES[index];
    const end = POSES[nextIndex];
    const duration = (nextIndex === 0 ? 1 : end.phase) - start.phase;
    const u = (phase - start.phase) / duration;
    const u2 = u * u;
    const u3 = u2 * u;
    return start.angles.map((angle, knot) =>
      (2 * u3 - 3 * u2 + 1) * angle +
      (u3 - 2 * u2 + u) * duration * SLOPES[index][knot] +
      (-2 * u3 + 3 * u2) * end.angles[knot] +
      (u3 - u2) * duration * SLOPES[nextIndex][knot]
    );
  }

  function pointsAt(phase) {
    const angles = anglesAt(phase);
    const points = [LEFT_BASE.slice()];
    const step = ARC_LENGTH / SEGMENTS;
    let knot = 0;
    for (let index = 0; index < SEGMENTS; index++) {
      const s = (index + .5) / SEGMENTS;
      while (knot < KNOTS.length - 2 && s > KNOTS[knot + 1]) knot++;
      const u = (s - KNOTS[knot]) / (KNOTS[knot + 1] - KNOTS[knot]);
      const blend = u * u * (3 - 2 * u);
      const angle = angles[knot] + (angles[knot + 1] - angles[knot]) * blend;
      const previous = points[points.length - 1];
      // Integrating equal-length segments prevents the flagellum stretching
      // or shrinking while it bends. The base is never transformed.
      points.push([
        previous[0] - step * Math.sin(angle),
        previous[1] - step * Math.cos(angle)
      ]);
    }
    return points;
  }

  function pathFromPoints(points) {
    const number = value => Number(value.toFixed(2));
    let path = `M${points[0][0]} ${points[0][1]}`;
    for (let index = 0; index < points.length - 1; index++) {
      const before = points[Math.max(0, index - 1)];
      const start = points[index];
      const end = points[index + 1];
      const after = points[Math.min(points.length - 1, index + 2)];
      const control1 = [start[0] + (end[0] - before[0]) / 6,
        start[1] + (end[1] - before[1]) / 6];
      const control2 = [end[0] - (after[0] - start[0]) / 6,
        end[1] - (after[1] - start[1]) / 6];
      path += `C${number(control1[0])} ${number(control1[1])} ` +
        `${number(control2[0])} ${number(control2[1])} ` +
        `${number(end[0])} ${number(end[1])}`;
    }
    return path;
  }

  function frame(timeMs) {
    const time = Number.isFinite(timeMs) ? timeMs : 0;
    const phase = ((time % PERIOD) + PERIOD) % PERIOD / PERIOD;
    const leftPoints = pointsAt(phase);
    const rightPoints = leftPoints.map(point => [724 - point[0], point[1]]);
    // Follow one material point, rather than allowing the leader to slide
    // along the flagellum. Other organelle anchors remain unchanged.
    const anchor = leftPoints[Math.round(SEGMENTS * .58)].slice();
    return {
      left: pathFromPoints(leftPoints),
      right: pathFromPoints(rightPoints),
      leftPoints,
      rightPoints,
      anchor
    };
  }

  function prepare(art, diagram, helpers) {
    const left = Array.from(art.querySelectorAll('[data-chl-flagellum="left"]'));
    const right = Array.from(art.querySelectorAll('[data-chl-flagellum="right"]'));
    if (left.length !== 2 || right.length !== 2) {
      throw new Error('The Chlamydomonas drawing is missing its flagellar paths.');
    }
    return {
      draw(timeMs) {
        const current = frame(timeMs);
        left.forEach(path => path.setAttribute('d', current.left));
        right.forEach(path => path.setAttribute('d', current.right));
        helpers.setAnchor(0, current.anchor[0], current.anchor[1]);
      }
    };
  }

  if (typeof module === 'object' && module.exports) {
    module.exports = {frame, PERIOD, ARC_LENGTH, LEFT_BASE, RIGHT_BASE};
  }
  if (global) {
    global.ProtistMotionModels = global.ProtistMotionModels || {};
    global.ProtistMotionModels.chl = {
      asset: 'chlProto',
      note: '2本の鞭毛の動きを、観察しやすい速さで表した模式アニメーションです。',
      prepare
    };
  }
})(typeof window === 'undefined' ? null : window);
