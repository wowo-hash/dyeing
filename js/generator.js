/* ============================================================
   订单生成
   订单 = 配方引用（硬引用）× 题型 × 顾客原型 × 限制修饰 × 难度 × 叙事槽位
   叙事之外的字段全部来自数据；结构上无法"编造"配方。
   ============================================================ */
window.YQ = window.YQ || {};

(function () {
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  var TYPES = {
    recipe_match: { label: "配方还原", ask: "照书上这一方，把它染出来。" },
    step_ordering: { label: "步骤排序", ask: "料是齐的，难在先后——别把次序弄反。" },
    source_reading: { label: "原文定位", ask: "染之前，先说清这一方出自哪一段。" },
    compare: { label: "双配方比较", ask: "两匹一起要，同料不同路，差在哪要说得出。" },
    material_class: { label: "材料归类", ask: "把料分对筐，再动手。" },
    free: { label: "自由试染", ask: "没有单子，试一条路。" }
  };

  var RESTRICT = {
    none: null,
    short: { key: "short", label: "缺一味", text: "库房里那一味见底了" },
    tight: { key: "tight", label: "预算紧", text: "价钱压得死，超一文都不认" },
    tonight: { key: "tonight", label: "今夜交", text: "今夜就要，赶不出来就别接" },
    thin: { key: "thin", label: "指定动词", text: "书上有「薄染」二字，别染浓了" }
  };

  function baselineBudget(recipe) {
    var combo = recipe.combos[0] || { dyes: [], liquors: [], aux: [] };
    var sum = 20;
    [].concat(combo.dyes, combo.liquors, combo.aux).forEach(function (t) {
      sum += YQ.getMaterial(t).cost;
    });
    return Math.round(sum * 1.85 + 26);
  }

  /* 色名去修饰：去掉「（附染法）」这类括注，斜杠并列取其首 */
  function shortName(name) {
    return String(name).replace(/（[^）]*）/g, "").split("／")[0];
  }

  function makeOrder(cfg) {
    var r = YQ.RECIPE_BY_ID[cfg.recipeId];
    var c = YQ.CUSTOMER_BY_KEY[cfg.customerKey];
    var type = TYPES[cfg.type];
    var res = cfg.restriction && cfg.restriction !== "none" ? RESTRICT[cfg.restriction] : null;
    var budget = cfg.budget || Math.round(baselineBudget(r) * (c.budget[0] / 140));
    var shown = shortName(r.name);

    /* 用途跟着色走：红系归「嫁衣／喜帐」一类，其余归浅淡／常服一类，避免「月白做喜帐」这类错配 */
    var hue = r.hex ? YQ.color.hex2hsl(r.hex).h : (r.sim ? r.sim.h : 200);
    var warm = hue < 30 || hue > 330;
    var use = c.uses[warm ? 0 : c.uses.length - 1];

    var story = c.who + "递来单子：色名写的是「" + shown + "」，用度是" + use + "。";
    if (res) story += res.text + "。";
    story += type.ask;

    /* 缺一味：从这一方要用的材料里挑一味，本单断货，得自己掏钱补 */
    var stockout = null;
    if (res && res.key === "short") {
      var c0 = r.combos[0] || { dyes: [], liquors: [], aux: [] };
      var need = [].concat(c0.aux, c0.dyes, c0.liquors);
      stockout = need[need.length - 1] || null;
    }

    return {
      id: cfg.id,
      title: c.who + "要一匹" + shown,
      recipeId: r.id,
      target: shown,
      targetFull: r.name,
      type: cfg.type,
      typeLabel: type.label,
      customerKey: c.key,
      customerName: c.who,
      customerType: c.name,
      use: use,
      budget: budget,
      deadline: cfg.restriction === "tonight" ? "今夜" : (cfg.deadline || "三日内"),
      difficulty: cfg.difficulty,
      restriction: res ? res.key : null,
      restrictionLabel: res ? res.label : null,
      stockout: stockout,
      story: story,
      objective: cfg.objective || type.ask,
      weights: c.weights,
      tolerance: c.tolerance,
      card: c.card,
      fictional: true
    };
  }

  function tutorials() {
    return [
      makeOrder({
        id: "o_t1", recipeId: "r_muhong", type: "recipe_match", customerKey: "wife",
        difficulty: "初级", restriction: "none", budget: 150,
        objective: "苏木、明矾、棓子都在架上。先把料认对，再把「煎水染」与「入」的次序排好。"
      }),
      makeOrder({
        id: "o_t2", recipeId: "r_dahong", type: "step_ordering", customerKey: "merchant",
        difficulty: "初级", restriction: "none", budget: 140,
        objective: "这一方难在次序：先煎出，后澄。顺序错了，红就不正。"
      }),
      makeOrder({
        id: "o_t3", recipeId: "r_purple", type: "compare", customerKey: "peer",
        difficulty: "中级", restriction: "none", budget: 95,
        objective: "苏木为地，青矾尚之。隔壁那家用的是明矾——同一锅苏木，两条路。"
      })
    ];
  }

  var DAILY_POOL = [
    { recipeId: "r_youlu", type: "recipe_match", customerKey: "scholar", difficulty: "初级" },
    { recipeId: "r_tianqing", type: "recipe_match", customerKey: "merchant", difficulty: "中级", restriction: "tight" },
    { recipeId: "r_chahu", type: "recipe_match", customerKey: "monk", difficulty: "中级" },
    { recipeId: "r_ehuang", type: "recipe_match", customerKey: "troupe", difficulty: "中级" },
    { recipeId: "r_danqing", type: "step_ordering", customerKey: "scholar", difficulty: "中级" },
    { recipeId: "r_ouhe", type: "step_ordering", customerKey: "wife", difficulty: "高级", restriction: "tonight" },
    { recipeId: "r_jinhuang", type: "recipe_match", customerKey: "office", difficulty: "高级", restriction: "tonight" },
    { recipeId: "r_xiangya", type: "recipe_match", customerKey: "scholar", difficulty: "中级" },
    { recipeId: "r_xuan", type: "recipe_match", customerKey: "ritual", difficulty: "高级", restriction: "short" },
    { recipeId: "r_guanglv", type: "recipe_match", customerKey: "peer", difficulty: "中级" },
    { recipeId: "r_putaoqing", type: "compare", customerKey: "merchant", difficulty: "高级" },
    { recipeId: "r_yuebai", type: "recipe_match", customerKey: "wife", difficulty: "初级" },
    { recipeId: "r_cuilan", type: "recipe_match", customerKey: "troupe", difficulty: "初级" },
    { recipeId: "r_doulu", type: "recipe_match", customerKey: "monk", difficulty: "中级" },
    { recipeId: "r_baotou", type: "recipe_match", customerKey: "ritual", difficulty: "高级", restriction: "short" }
  ];

  /* 稳定生成：同一 seed + 同一 dayKey 得到同一批单；回头客优先再派；换一批时尽量不与上一批重复 */
  function daily(seed, dayKey, recentRecipes, returning, salt, prev) {
    var saltN = salt || 0;
    var rnd = mulberry32(seed + dayKey * 7919 + saltN * 131);
    var pool = DAILY_POOL.filter(function (p) {
      return (recentRecipes || []).indexOf(p.recipeId) < 0;
    });
    if (pool.length < 6) pool = DAILY_POOL.slice();
    var prevIds = prev || [];
    var fresh = pool.filter(function (p) { return prevIds.indexOf(p.recipeId) < 0; });
    var drawPool = fresh.length >= 6 ? fresh : pool;

    var picked = [], used = [];
    function takeGroup(group, n) {
      var g = group.filter(function (p) { return used.indexOf(p.recipeId) < 0; });
      while (n > 0 && g.length) {
        var i = Math.floor(rnd() * g.length);
        var p = g[i];
        used.push(p.recipeId); picked.push(p); g.splice(i, 1); n--;
      }
    }
    /* 按难度分层各取两条，保证高级／中级／初级都在册，换一批后各档都能看到新单 */
    takeGroup(drawPool.filter(function (p) { return p.difficulty === "高级"; }), 2);
    takeGroup(drawPool.filter(function (p) { return p.difficulty === "中级"; }), 2);
    takeGroup(drawPool.filter(function (p) { return p.difficulty === "初级"; }), 2);
    var rest = drawPool.filter(function (p) { return used.indexOf(p.recipeId) < 0; });
    while (picked.length < 6 && rest.length) {
      var ri = Math.floor(rnd() * rest.length);
      var rp = rest[ri];
      used.push(rp.recipeId); picked.push(rp); rest.splice(ri, 1);
    }

    return picked.map(function (p, idx) {
      return makeOrder({
        id: "o_d" + (idx + 1) + "_" + dayKey + "_s" + saltN,
        recipeId: p.recipeId,
        type: p.type,
        customerKey: p.customerKey,
        difficulty: p.difficulty,
        restriction: p.restriction || "none",
        useIndex: idx,
        askIndex: idx + dayKey
      });
    });
  }

  YQ.generator = {
    tutorials: tutorials,
    daily: daily,
    TYPES: TYPES,
    baselineBudget: baselineBudget
  };
})();
