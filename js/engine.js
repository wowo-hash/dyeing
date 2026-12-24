/* ============================================================
   判定引擎（轨一）
   只看文本规则匹配：材料集合、工序序列、前置条件。
   颜色不参与判定。
   ============================================================ */
window.YQ = window.YQ || {};

(function () {
  function tokensByClass(names) {
    var out = { dye: [], liquor: [], aux: [] };
    (names || []).forEach(function (n) {
      var m = YQ.getMaterial(n);
      if (!out[m.cls]) out[m.cls] = [];
      out[m.cls].push(n);
    });
    return out;
  }

  function diffSets(a, b) {                       // a - b
    return a.filter(function (x) { return b.indexOf(x) < 0; });
  }

  /* combos 里的键是 dyes / liquors / aux；分类键是 dye / liquor / aux */
  var COMBO_KEY = { dye: "dyes", liquor: "liquors", aux: "aux" };

  function comboDeviation(combo, got) {
    var miss = [], extra = [];
    ["dye", "liquor", "aux"].forEach(function (cls) {
      var want = combo[COMBO_KEY[cls]] || [], have = got[cls] || [];
      diffSets(want, have).forEach(function (x) { miss.push({ cls: cls, name: x }); });
      diffSets(have, want).forEach(function (x) { extra.push({ cls: cls, name: x }); });
    });
    return { miss: miss, extra: extra, count: miss.length + extra.length };
  }

  function stepDeviation(recipe, attempt) {
    var want = recipe.steps.map(function (s) { return s.v; });
    var have = (attempt.steps || []).map(function (s) { return s.v; });
    var same = want.length === have.length;
    var bad = [];
    var len = Math.max(want.length, have.length);
    for (var i = 0; i < len; i++) {
      if (want[i] !== have[i]) bad.push({ index: i, want: want[i] || "（无）", got: have[i] || "（无）" });
    }
    return { ok: same && bad.length === 0, bad: bad, want: want, got: have };
  }

  function findSimilar(attempt) {
    var mats = attempt.materials || [];
    var best = null, bestScore = 0;
    YQ.RECIPES.forEach(function (r) {
      if (r.kind !== "playable" || !r.combos.length) return;
      var hit = {};
      r.combos.forEach(function (c) {
        [].concat(c.dyes, c.liquors, c.aux).forEach(function (t) {
          if (mats.indexOf(t) >= 0) hit[t] = 1;
        });
      });
      var s = Object.keys(hit).length;
      if (s > bestScore) { bestScore = s; best = r; }
    });
    return bestScore >= 2 ? best : null;
  }

  function judge(recipeId, attempt) {
    var recipe = YQ.RECIPE_BY_ID[recipeId];

    /* 色名有载、方子没有 */
    if (!recipe || recipe.kind === "norecipe" || !recipe.combos.length) {
      return {
        verdict: "norecipe",
        recipe: recipe || null,
        color: YQ.color.settle(attempt, null),
        diff: null,
        hit: { materials: [], steps: [] }
      };
    }

    var got = tokensByClass(attempt.materials);
    var best = null, bestCombo = recipe.combos[0];
    recipe.combos.forEach(function (combo) {
      var d = comboDeviation(combo, got);
      if (!best || d.count < best.count) { best = d; bestCombo = combo; }
    });

    var sd = stepDeviation(recipe, attempt);
    var substrateBad = recipe.substrate && attempt.substrate !== recipe.substrate;
    var missCount = best.count + (substrateBad ? 1 : 0);

    var verdict;
    if (missCount === 0 && sd.ok) verdict = "exact";
    else if (missCount === 0 && !sd.ok) verdict = "step_order";
    else if (sd.ok && missCount <= 2) verdict = "material_gap";
    else {
      var sim = findSimilar(attempt);
      verdict = sim ? "similar" : "divergent";
      if (sim) {
        return {
          verdict: "similar",
          recipe: recipe,
          similarRecipe: sim,
          combo: bestCombo,
          color: YQ.color.settle(attempt, sim),
          diff: { miss: best.miss, extra: best.extra, step: sd, substrate: substrateBad },
          hit: { materials: [], steps: [] }
        };
      }
    }

    return {
      verdict: verdict,
      recipe: recipe,
      combo: bestCombo,
      color: YQ.color.settle(attempt, recipe),
      diff: { miss: best.miss, extra: best.extra, step: sd, substrate: substrateBad },
      hit: {
        materials: [].concat(
          bestCombo.dyes, bestCombo.liquors, bestCombo.aux
        ).filter(function (t) { return (attempt.materials || []).indexOf(t) >= 0; }),
        steps: sd.ok ? recipe.steps.map(function (s) { return s.v; }) : []
      }
    };
  }

  /* ---------------- 评分 ---------------- */
  function cost(attempt) {
    return (attempt.materials || []).reduce(function (a, n) { return a + YQ.getMaterial(n).cost; }, 20);
  }

  function score(result, attempt, order) {
    var d = result.diff || { miss: [], extra: [], step: { bad: [], ok: false }, substrate: false };

    var craft = 100;
    if (d.step) {
      if (!d.step.ok) craft -= Math.min(60, d.step.bad.length * 20 + 15);
      craft -= d.miss.length * 10;
      craft -= d.extra.length * 6;
    }
    if (d.substrate) craft -= 25;
    craft = Math.max(0, Math.min(100, craft));

    var spent = cost(attempt);
    var budget = order.budget;
    var over = spent - budget;
    var costScore = over > 0
      ? Math.max(20, Math.round(100 - (over / budget) * 150))
      : Math.min(100, Math.round(92 + (1 - spent / budget) * 24));

    var dims = [
      { key: "craft", value: craft },
      { key: "cost", value: costScore },
      { key: "source", value: null }        // 由结算页的出处题决定
    ];

    return { dims: dims, spent: spent, budget: budget, over: over };
  }

  YQ.engine = {
    judge: judge,
    score: score,
    cost: cost,
    tokensByClass: tokensByClass,
    stepDeviation: stepDeviation
  };
})();
