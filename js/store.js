/* ============================================================
   存档（localStorage）
   单键；版本迁移；不可用时降级为内存档。
   ============================================================ */
window.YQ = window.YQ || {};

(function () {
  var KEY = "yiranqian.save.v2";
  var RANKS = [
    { min: 0, name: "学徒" },
    { min: 120, name: "熟手" },
    { min: 320, name: "染工" },
    { min: 640, name: "掌染" },
    { min: 1100, name: "名匠" }
  ];

  function todayKey() {
    var d = new Date();
    return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  }

  function blank() {
    return {
      version: 2,
      createdAt: todayKey(),
      seed: Math.floor(Math.random() * 90000) + 1000,
      exp: 0, coins: 160, fame: 0,
      album: [],          // 自己染出来并收录的
      achieved: [],       // 成就 key
      done: [],
      recent: [],
      stats: { orders: 0, exact: 0, gaps: 0, orderWrong: 0, similar: 0, norecipe: 0, noHintExact: 0 },
      hints: {},          // orderId -> 已问到第几级
      extra: {},          // 补货：材料名 -> 额外件数
      gacha: 0,           // 开匣次数
      puzzle: { claimed: [] },
      introSeen: false,
      introRead: [],      // 指南页读过的小节
      day: 1,             // 第几日
      reviews: [],        // 往来评语：{customerKey, customerName, verdict, note, at, day}
      returning: [],      // 回头客 customerKey
      orderSalt: 0,       // 日常单随机盐（换一批 / 次日开市都会轮换）
      lastDaily: [],      // 上一批日常单的配方，换一批时尽量错开
      sold: []            // 已裁卖的成衣 {key, name, color, recipeId, price, at}
    };
  }

  var mem = null, usable = true;

  try {
    var t = "__yq_test__";
    window.localStorage.setItem(t, "1");
    window.localStorage.removeItem(t);
  } catch (e) { usable = false; }

  function load() {
    if (!usable) return mem || (mem = blank());
    try {
      var raw = window.localStorage.getItem(KEY);
      if (!raw) return (mem = blank());
      var s = JSON.parse(raw);
      if (!s || s.version !== 2) return (mem = blank());
      var base = blank();
      Object.keys(base).forEach(function (k) { if (s[k] === undefined) s[k] = base[k]; });
      return (mem = s);
    } catch (e) {
      return (mem = blank());
    }
  }

  function persist() {
    if (!mem || !usable) return;
    try { window.localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { usable = false; }
  }

  function rank(exp) {
    var r = RANKS[0];
    RANKS.forEach(function (x) { if (exp >= x.min) r = x; });
    return r;
  }

  function rankIndex(exp) {
    var i = 0;
    RANKS.forEach(function (x, idx) { if (exp >= x.min) i = idx; });
    return i;
  }

  function nextRank(exp) {
    for (var i = 0; i < RANKS.length; i++) if (exp < RANKS[i].min) return RANKS[i];
    return null;
  }

  YQ.store = {
    get usable() { return usable; },
    get save() { return mem || load(); },
    load: load,
    persist: persist,
    todayKey: todayKey,
    rank: rank,
    rankIndex: rankIndex,
    nextRank: nextRank,
    ranks: RANKS,

    earn: function (o) {
      var s = this.save;
      s.exp += o.exp || 0;
      s.coins += o.coins || 0;
      s.fame += o.fame || 0;
      persist();
    },

    spend: function (n) {
      var s = this.save;
      if (s.coins < n) return false;
      s.coins -= n;
      persist();
      return true;
    },

    addAlbum: function (entry) {
      var s = this.save;
      var key = entry.name + "|" + (entry.recipeId || entry.materials.join("+"));
      if (s.album.some(function (a) { return a.key === key; })) return false;
      entry.key = key;
      entry.at = todayKey();
      s.album.unshift(entry);
      persist();
      return true;
    },

    recordOrder: function (order, verdict, hintsUsed) {
      var s = this.save;
      s.done.push(order.id);
      s.recent.unshift({ recipeId: order.recipeId, type: order.type, at: todayKey() });
      s.recent = s.recent.slice(0, 8);
      var st = s.stats;
      st.orders++;
      if (verdict === "exact") { st.exact++; if (!hintsUsed) st.noHintExact++; }
      else if (verdict === "material_gap") st.gaps++;
      else if (verdict === "step_order") st.orderWrong++;
      else if (verdict === "similar") st.similar++;
      else if (verdict === "norecipe") st.norecipe++;
      persist();
    },

    addReview: function (order, verdict, note) {
      var s = this.save;
      if (order.customerKey && s.returning.indexOf(order.customerKey) < 0) {
        s.returning.push(order.customerKey);
      }
      s.reviews.unshift({
        customerKey: order.customerKey,
        customerName: order.customerName || order.customerType || "主顾",
        verdict: verdict,
        note: note,
        at: todayKey(),
        day: s.day
      });
      s.reviews = s.reviews.slice(0, 12);
      persist();
    },

    /* 次日：材料次耗 + 声望按上一日口碑起落；返回一笔小结 */
    nextDay: function () {
      var s = this.save;
      var consumed = 0;
      YQ.MATERIALS.forEach(function (m) {
        var extra = s.extra[m.name] || 0;
        if (extra > 0) { s.extra[m.name] = extra - 1; consumed++; }
      });
      var yesterday = s.reviews.filter(function (r) { return r.day === s.day; });
      var good = yesterday.filter(function (r) { return ["exact", "material_gap", "step_order"].indexOf(r.verdict) >= 0; }).length;
      var bad = yesterday.filter(function (r) { return r.verdict === "divergent" || r.verdict === "norecipe"; }).length;
      var fameDelta = 0;
      if (good > bad) fameDelta = 1;
      else if (bad > good) fameDelta = -1;
      s.fame = Math.max(0, Math.min(20, s.fame + fameDelta));
      s.day += 1;
      s.orderSalt = (s.orderSalt || 0) + 1;   // 次日开市，日常单一并随机轮换
      persist();
      return { day: s.day, consumed: consumed, fameDelta: fameDelta, reviews: yesterday.length };
    },

    rerollOrders: function () {
      var s = this.save;
      s.orderSalt = (s.orderSalt || 0) + 1;
      persist();
      return s.orderSalt;
    },

    hintLevel: function (orderId) { return this.save.hints[orderId] || 0; },
    raiseHint: function (orderId) {
      var s = this.save;
      var lv = Math.min(3, (s.hints[orderId] || 0) + 1);
      s.hints[orderId] = lv;
      persist();
      return lv;
    },

    stockExtra: function (name) {
      return this.save.extra[name] || 0;
    },

    isDone: function (id) { return this.save.done.indexOf(id) >= 0; },

    recentRecipes: function () {
      return (this.save.recent || []).map(function (r) { return r.recipeId; }).filter(Boolean);
    },

    reset: function () {
      mem = blank();
      persist();
    },

    importSave: function (o) {
      if (!o || o.version !== 2) return false;
      var base = blank();
      Object.keys(base).forEach(function (k) { if (o[k] === undefined) o[k] = base[k]; });
      mem = o;
      persist();
      return true;
    },

    buyMaterial: function (name) {
      var m = YQ.getMaterial(name);
      if (!this.spend(m.cost)) return false;
      var s = this.save;
      s.extra[name] = (s.extra[name] || 0) + 1;
      persist();
      return true;
    },

    addSold: function (entry) {
      var s = this.save;
      var key = entry.key + "|" + (entry.recipeId || entry.name);
      if (s.sold.some(function (x) { return x.key === key; })) return false;
      entry.key = key;
      entry.at = todayKey();
      s.sold.unshift(entry);
      persist();
      return true;
    }
  };

  YQ.store.load();
})();
