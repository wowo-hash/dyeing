/* ============================================================
   颜色模拟（轨二）
   纪律：参数公开；结果永不用于证明配方正确；
        凡原文无支持的组合，一律标 simulated。
   ============================================================ */
window.YQ = window.YQ || {};

(function () {
  var CLOTH = { h: 44, s: 30, l: 91 };          // 素白布底
  var VERB_DEPTH = {                              // 每个动词的"上色深度"（游戏参数）
    "煎水染": 0.80, "薄染": 0.52, "微染": 0.32, "入缸": 1.00,
    "盖": 0.50, "澄": 0.18, "入": 0.30, "淋": 0.22, "漂": 0.18,
    "煎煮": 0.92, "漉起": 0.0
  };
  var AUX_SHIFT = {                               // 助剂对色相/饱和/明度的影响（游戏参数）
    "明矾": { h: 4, s: 3, l: 6 },
    "青矾": { h: -14, s: -4, l: -9 },
    "棓子": { h: 0, s: 5, l: -4 },
    "碱水": { h: -2, s: 2, l: 7 },
    "稻稿灰": { h: -2, s: 0, l: 5 },
    "麻稿灰": { h: 0, s: -1, l: 4 },
    "铁砂": { h: -6, s: -6, l: -12 },
    "皂矾": { h: -4, s: -3, l: -9 }
  };
  var LIQUOR_SHIFT = {
    "乌梅水": { h: 2, s: -3, l: -2 },
    "苏木水": { h: 4, s: 2, l: -3 },
    "青矾水": { h: -10, s: -4, l: -8 },
    "黄土": { h: -6, s: -8, l: 6 },
    "胶水": { h: 0, s: -6, l: 3 },
    "豆浆水": { h: 0, s: -6, l: 3 }
  };

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function hsl2hex(c) {
    var h = ((c.h % 360) + 360) % 360 / 360, s = clamp(c.s, 0, 100) / 100, l = clamp(c.l, 0, 100) / 100;
    var r, g, b;
    if (s === 0) { r = g = b = l; }
    else {
      var hue2 = function (p, q, t) {
        if (t < 0) t += 1; if (t > 1) t -= 1;
        if (t < 1 / 6) return p + (q - p) * 6 * t;
        if (t < 1 / 2) return q;
        if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
        return p;
      };
      var q = l < 0.5 ? l * (1 + s) : l + s - l * s;
      var p = 2 * l - q;
      r = hue2(p, q, h + 1 / 3); g = hue2(p, q, h); b = hue2(p, q, h - 1 / 3);
    }
    var to = function (x) { var v = Math.round(x * 255).toString(16); return v.length === 1 ? "0" + v : v; };
    return "#" + to(r) + to(g) + to(b);
  }

  function hex2hsl(hex) {
    hex = hex.replace("#", "");
    var r = parseInt(hex.substr(0, 2), 16) / 255,
        g = parseInt(hex.substr(2, 2), 16) / 255,
        b = parseInt(hex.substr(4, 2), 16) / 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b), h = 0, s = 0, l = (max + min) / 2;
    if (max !== min) {
      var d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
      else if (max === g) h = ((b - r) / d + 2) / 6;
      else h = ((r - g) / d + 4) / 6;
    }
    return { h: h * 360, s: s * 100, l: l * 100 };
  }

  /* 色相走最短弧，避免 350° 与 6° 被平均成绿色 */
  function hueLerp(a, b, t) {
    var d = ((b - a + 540) % 360) - 180;
    return ((a + d * t) % 360 + 360) % 360;
  }

  function mix(c1, c2, t) {
    return { h: hueLerp(c1.h, c2.h, t), s: c1.s + (c2.s - c1.s) * t, l: c1.l + (c2.l - c1.l) * t };
  }

  /* 多种材料的平均色：色相按单位向量求平均 */
  function avgColors(list) {
    if (!list.length) return null;
    var x = 0, y = 0, s = 0, l = 0;
    list.forEach(function (c) {
      var r = c.h * Math.PI / 180;
      x += Math.cos(r); y += Math.sin(r);
      s += c.s / list.length; l += c.l / list.length;
    });
    var h = Math.atan2(y, x) * 180 / Math.PI;
    return { h: (h + 360) % 360, s: s, l: l };
  }

  /* 一次染程 → 屏幕色与参数表 */
  function solve(attempt) {
    var mats = (attempt.materials || []).map(YQ.getMaterial);
    var dyes = mats.filter(function (m) { return m.cls === "dye"; });
    var liquors = mats.filter(function (m) { return m.cls === "liquor"; });
    var auxes = mats.filter(function (m) { return m.cls === "aux"; });
    var depth = 0;
    (attempt.steps || []).forEach(function (s) { depth += (VERB_DEPTH[s.v] != null ? VERB_DEPTH[s.v] : 0.4); });
    depth = clamp(depth, 0, 1.9);
    var strength = clamp(depth * 0.72, 0.06, 0.92);

    var dyeMix = dyes.length ? avgColors(dyes.map(function (m) { return hex2hsl(m.dot); })) : null;
    var liquorMix = liquors.length ? avgColors(liquors.map(function (m) { return hex2hsl(m.dot); })) : null;

    var target;
    if (dyeMix && liquorMix) target = mix(dyeMix, liquorMix, 0.30);
    else if (dyeMix) target = dyeMix;
    else if (liquorMix) target = liquorMix;
    else target = { h: CLOTH.h, s: CLOTH.s, l: CLOTH.l };

    /* 布是近中性的底：色相跟染料走，明度与饱和按浸染深度从素布移到染液 */
    var c = {
      h: target.h,
      s: CLOTH.s + (target.s - CLOTH.s) * strength,
      l: CLOTH.l + (target.l - CLOTH.l) * strength
    };

    auxes.forEach(function (m) {
      var sh = AUX_SHIFT[m.name];
      if (sh) { c.h += sh.h * 0.7; c.s += sh.s * 0.7; c.l += sh.l * 0.7; }
    });
    liquors.forEach(function (m) {
      var sh = LIQUOR_SHIFT[m.name];
      if (sh) { c.h += sh.h; c.s += sh.s; c.l += sh.l; }
    });

    c.s = clamp(c.s, 4, 92);
    c.l = clamp(c.l, 6, 96);

    return {
      hsl: c,
      hex: hsl2hex(c),
      params: {
        depth: +depth.toFixed(2),
        strength: +strength.toFixed(2),
        dyes: dyes.map(function (m) { return m.name; }),
        liquors: liquors.map(function (m) { return m.name; }),
        auxes: auxes.map(function (m) { return m.name; })
      }
    };
  }

  /* 结果色：若命中某条染方，向该条参考色对齐 76%，以便界面可读 */
  function settle(attempt, recipe) {
    var r = solve(attempt);
    if (recipe && (recipe.hex || recipe.sim)) {
      var anchor = recipe.hex ? hex2hsl(recipe.hex) : recipe.sim;
      r.hsl = mix(r.hsl, anchor, 0.85);
      r.hex = hsl2hex(r.hsl);
      r.aligned = true;
    } else {
      r.aligned = false;
    }
    return r;
  }

  /* 自由实验的预览色：材料能对上某条染方时，先向该方参考色靠拢，
     避免暖黄 + 蓝靛被平均成荧光绿；对不上再退回原始解 */
  function preview(attempt) {
    var mats = attempt.materials || [];
    var scored = [];
    YQ.RECIPES.forEach(function (r) {
      if (r.kind !== "playable" || !r.combos.length) return;
      var best = null;
      r.combos.forEach(function (c) {
        var cm = [].concat(c.dyes, c.liquors, c.aux);
        var hit = cm.filter(function (t) { return mats.indexOf(t) >= 0; }).length;
        var eq = cm.length === mats.length && hit === cm.length;
        var score = hit + (eq ? 5 : 0);
        if (!best || score > best.score) best = { score: score, n: cm.length };
      });
      if (best.score >= 2) scored.push({ r: r, s: best.score, n: best.n });
    });
    scored.sort(function (a, b) { return b.s - a.s || a.n - b.n; });
    var best = scored.length ? scored[0].r : null;
    return settle(attempt, best);
  }

  YQ.color = {
    hsl2hex: hsl2hex, hex2hsl: hex2hsl,
    solve: solve, settle: settle, preview: preview,
    cloth: hsl2hex(CLOTH),
    VERB_DEPTH: VERB_DEPTH, AUX_SHIFT: AUX_SHIFT
  };
})();
