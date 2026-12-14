(function (global) {
  'use strict';

  // The body stays in place while different pseudopods extend and retract.
  // These slow, periodic displacements are schematic, not a measured cell trace.
  var CYCLE_MS = 18000;
  var TAU = Math.PI * 2;
  var CENTER = { x: 355, y: 355 };
  var ANCHORS = [{ index: 0, x: 453, y: 123 }, { index: 5, x: 99, y: 495 }];

  function phaseAt(timeMs) {
    var time = Number.isFinite(timeMs) ? timeMs : 0;
    return (((time % CYCLE_MS) + CYCLE_MS) % CYCLE_MS) / CYCLE_MS * TAU;
  }

  function smoothStep(value) {
    var t = Math.max(0, Math.min(1, value));
    return t * t * (3 - 2 * t);
  }

  function warpPointAtPhase(x, y, phase) {
    var dx = x - CENTER.x;
    var dy = y - CENTER.y;
    var radius = Math.hypot(dx, dy);
    if (radius <= 135) return { x: x, y: y };

    var angle = Math.atan2(dy, dx);
    var reach = smoothStep((radius - 135) / 180);
    // Angular harmonics give neighbouring lobes different rhythms. A quiet
    // centre preserves the nucleus and the bases of the pseudopods.
    var radial = reach * (-22 + 19 * Math.sin(phase + 2 * angle) +
      11 * Math.sin(2 * phase - 3 * angle));
    var tangent = reach * (5 * Math.sin(phase - angle) +
      3 * Math.sin(2 * phase + 2 * angle));
    return {
      x: x + (dx * radial - dy * tangent) / radius,
      y: y + (dy * radial + dx * tangent) / radius
    };
  }

  function warpPoint(x, y, timeMs) {
    return warpPointAtPhase(x, y, phaseAt(timeMs));
  }

  function parseContour(pathData) {
    // This artwork uses one absolute M, cubic C segments and Z. Retaining the
    // original controls preserves its rounded pseudopods and their joins.
    var tokens = pathData.match(/[MCZ]|[-+]?(?:\d*\.\d+|\d+\.?\d*)(?:[eE][-+]?\d+)?/g) || [];
    var segments = [];
    for (var i = 0; i < tokens.length;) {
      var command = tokens[i++];
      var count = command === 'M' ? 2 : command === 'C' ? 6 : command === 'Z' ? 0 : -1;
      if (count < 0 || i + count > tokens.length) throw new Error('Unexpected amoeba contour');
      var points = [];
      for (var j = 0; j < count; j += 2) {
        var x = Number(tokens[i++]);
        var y = Number(tokens[i++]);
        if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Error('Invalid amoeba contour point');
        points.push({ x: x, y: y });
      }
      segments.push({ command: command, points: points });
    }
    return segments;
  }

  function rounded(value) {
    return String(Number(value.toFixed(3)));
  }

  function contourAtPhase(segments, phase) {
    return segments.map(function (segment) {
      return segment.command + segment.points.map(function (point) {
        var moved = warpPointAtPhase(point.x, point.y, phase);
        return rounded(moved.x) + ' ' + rounded(moved.y);
      }).join(' ');
    }).join('');
  }

  function contourAtTime(pathData, timeMs) {
    return contourAtPhase(parseContour(pathData), phaseAt(timeMs));
  }

  function flowAtPhase(x, y, phase) {
    var moved = warpPointAtPhase(x, y, phase);
    // Small grains trace slow local currents; organelles remain readable.
    var seed = x * 0.013 + y * 0.019;
    moved.x += 2.2 * Math.sin(phase + seed) + 0.8 * Math.sin(2 * phase - seed);
    moved.y += 2.0 * Math.cos(phase + seed * 0.7);
    return moved;
  }

  function prepare(art, diagram, options) {
    var body = art.querySelector('[data-amo-body]');
    if (!body) throw new Error('Amoeba body artwork is missing');
    var segments = parseContour(body.getAttribute('d'));
    var contours = Array.prototype.slice.call(art.querySelectorAll('[data-amo-outline], [data-amo-clip]'));
    var grains = Array.prototype.map.call(art.querySelectorAll('[data-amo-flow]'), function (node) {
      return { node: node, x: Number(node.getAttribute('cx')), y: Number(node.getAttribute('cy')) };
    });
    var setAnchor = options && options.setAnchor;

    return {
      draw: function (timeMs) {
        var phase = phaseAt(timeMs);
        var path = contourAtPhase(segments, phase);
        contours.forEach(function (node) { node.setAttribute('d', path); });
        grains.forEach(function (grain) {
          var moved = flowAtPhase(grain.x, grain.y, phase);
          grain.node.setAttribute('cx', rounded(moved.x));
          grain.node.setAttribute('cy', rounded(moved.y));
        });
        if (typeof setAnchor === 'function') {
          ANCHORS.forEach(function (anchor) {
            var moved = warpPointAtPhase(anchor.x, anchor.y, phase);
            setAnchor(anchor.index, moved.x, moved.y);
          });
        }
      }
    };
  }

  var model = {
    asset: 'amo',
    note: '仮足の伸び縮みと細胞質の流れを、観察しやすい速さで表した模式図です。',
    prepare: prepare
  };

  if (global) {
    global.ProtistMotionModels = global.ProtistMotionModels || {};
    global.ProtistMotionModels.amo = model;
  }

  // Pure helpers also let the contour be checked without WebGL or a browser.
  if (typeof module === 'object' && module.exports) {
    module.exports = {
      cycleMs: CYCLE_MS,
      model: model,
      parseContour: parseContour,
      contourAtTime: contourAtTime,
      warpPoint: warpPoint,
      flowPoint: function (x, y, timeMs) { return flowAtPhase(x, y, phaseAt(timeMs)); }
    };
  }
})(typeof window !== 'undefined' ? window : null);
