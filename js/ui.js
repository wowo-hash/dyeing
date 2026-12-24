/* ============================================================
   视图层（v2）
   结构：顶栏只有名号与账目；导航在左侧菜单；
        实验室把「原文依据」放在左栏固定，翻页也在眼前。
   ============================================================ */
window.YQ = window.YQ || {};

(function () {
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  };

  YQ.ui = {};
  var U = YQ.ui;

  /* ---------------- 公共片段 ---------------- */
  function swatch(name, size) {
    var m = YQ.getMaterial(name);
    return '<i class="dot" style="width:' + (size || 9) + 'px;height:' + (size || 9) +
      'px;border-radius:50%;background:' + m.dot + '"></i>';
  }

  /* 材料图：约定 assets/img/materials/<材料名>.jpg，缺图回落色点 */
  function matThumb(name, cls) {
    var m = YQ.getMaterial(name);
    return '<span class="thumb ' + (cls || "") + '">' +
      swatch(name, 10) +
      '<img src="assets/img/materials/' + encodeURIComponent(name) + '.jpg" alt="" ' +
      'onload="this.parentNode.classList.add(\'has\')" ' +
      'onerror="this.style.display=\'none\'">' +
      "</span>";
  }
  U.matThumb = matThumb;

  /* 材料缩略图 + 名称的小条，用于方子详情等材料罗列处 */
  function matChips(arr) {
    return arr.map(function (n) {
      return '<span class="mat-chip">' + matThumb(n) + "<span>" + esc(n) + "</span></span>";
    }).join("");
  }

  function colorOfRecipe(r) {
    if (r.hex) return r.hex;
    if (r.sim) return YQ.color.hsl2hex(r.sim);
    return "#cfc0a2";
  }
  /* 已收染谱：有方子的一律回到方子锚点色，避免旧存档里发绿的偏色 */
  function albumHex(a) {
    if (a.recipeId && YQ.RECIPE_BY_ID[a.recipeId]) return colorOfRecipe(YQ.RECIPE_BY_ID[a.recipeId]);
    return a.hex;
  }
  U.albumHex = albumHex;
  U.colorOfRecipe = colorOfRecipe;

  /* 当日日常单：同一份 day + orderSalt 只摇一批，换一批 / 次日开市后自动重摇；
     染坊首页、订单簿、实验室取单共用这一批，避免三处方子对不上 */
  var cachedDaily = [];
  var cachedDailyKey = "";
  function currentDaily() {
    var s = YQ.store.save;
    var key = s.day + ":" + s.orderSalt;
    if (cachedDaily.length && cachedDailyKey === key) return cachedDaily;
    var daily = YQ.generator.daily(s.seed, s.day, YQ.store.recentRecipes(), s.returning, s.orderSalt, s.lastDaily);
    cachedDaily = daily;
    cachedDailyKey = key;
    s.lastDaily = daily.map(function (o) { return o.recipeId; });
    YQ.store.persist();
    return daily;
  }

  function orderTier(o) {
    return o.difficulty === "中级" ? 1 : o.difficulty === "高级" ? 2 : 0;
  }

  /* 染坊今日栏的一行单子：已交 / 锁定 / 开工 三态 */
  function shopRow(o) {
    var r = YQ.RECIPE_BY_ID[o.recipeId];
    var done = YQ.store.isDone(o.id);
    var myTier = YQ.store.rankIndex(YQ.store.save.exp);
    var reqTier = orderTier(o);
    var locked = reqTier > myTier;
    var action = done
      ? '<span class="pill">已交</span>'
      : locked
        ? '<span class="tag lock">需 ' + YQ.store.ranks[reqTier].name + "</span>"
        : '<a class="btn sm" href="#/lab/' + o.id + '">开工</a>';
    return '<div class="today-item">' +
      '<span class="swatch-dot" style="background:' + colorOfRecipe(r) + '"></span>' +
      '<div class="t">' + esc(o.title) + "<small>" + o.typeLabel + " · " + o.difficulty +
        " · 预算 " + o.budget + " 文 · " + o.deadline + "</small></div>" + action +
    "</div>";
  }

  function diffDots(n) {
    var out = '<span class="diff">';
    for (var i = 0; i < 3; i++) out += "<i" + (i < n ? "" : ' class="off"') + "></i>";
    return out + "</span>";
  }

  function stockOf(name) {
    return YQ.getMaterial(name).stock + YQ.store.stockExtra(name);
  }
  U.stockOf = stockOf;

  /* 浅色底上用深字 */
  function isLight(hex) {
    var h = String(hex).replace("#", "");
    var r = parseInt(h.substr(0, 2), 16), g = parseInt(h.substr(2, 2), 16), b = parseInt(h.substr(4, 2), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) > 165;
  }

  function shortName(n) {
    return String(n).replace(/（.*?）/g, "").split("/")[0];
  }

  /* 反查：哪些方子用到某味材料 */
  function recipesUsingMaterial(name) {
    return YQ.RECIPES.filter(function (r) {
      if (!r.combos || !r.combos.length) return false;
      return r.combos.some(function (c) {
        return [].concat(c.dyes || [], c.liquors || [], c.aux || []).indexOf(name) >= 0;
      });
    });
  }

  /* 相近色：同一 broad 色族 */
  function familyKey(recipe) {
    var hex = recipe.hex || (recipe.sim ? YQ.color.hsl2hex(recipe.sim) : null);
    var h = hex ? YQ.color.hex2hsl(hex).h : 200;
    if (h < 30 || h > 330) return "red";
    if (h < 70) return "yellow";
    if (h < 160) return "green";
    if (h < 260) return "blue";
    return "black";
  }

  /* ---------------- 首页 ---------------- */
  U.home = function () {
    var c = YQ.COPY.home;
    var swatches = ["#A63A2E", "#8B6F5E", "#EDE3C8", "#E8D5A3", "#7A8B5C", "#7BA7BC", "#4F6D7A", "#2B2523"]
      .map(function (hex) { return '<span class="hero-sw" style="background:' + hex + '"></span>'; }).join("");
    return '' +
      '<section class="view home">' +
        '<div class="hero">' +
          '<div class="hero-bg"></div>' +
          '<div class="hero-frame" aria-hidden="true"></div>' +
          '<p class="hero-colophon">天工开物 · 诸色质料</p>' +
          '<div class="hero-inner">' +
            '<div class="hero-card">' +
              '<p class="hero-eyebrow">《天工开物》· 诸色质料</p>' +
              '<div class="hero-title"><span class="seal-big" aria-hidden="true"></span>' +
                '<div class="hero-titles"><h1>' + esc(c.eyebrow) + "</h1></div></div>" +
              '<div class="hero-rule" aria-hidden="true"></div>' +
              '<p class="hero-lede">' + esc(c.tagline) + "</p>" +
              '<div class="hero-actions">' +
                '<a class="btn primary" href="#/shop" data-nav="shop">' + esc(c.ctaPrimary) + "</a>" +
                '<a class="hero-link" href="#/archive" data-nav="archive">' + esc(c.ctaSecondary) + "</a>" +
              "</div>" +
              '<div class="hero-swatches">' + swatches + "</div>" +
              '<p class="hero-meta">' + esc(c.meta[0]) + "</p>" +
            "</div>" +
          "</div>" +
        "</div>" +
      "</section>";
  };

  /* ---------------- 染坊 ---------------- */
  U.shop = function () {
    var s = YQ.store.save;
    var rk = YQ.store.rank(s.exp);
    var nx = YQ.store.nextRank(s.exp);
    var tutorials = YQ.generator.tutorials();
    var daily = currentDaily();
    var unfinished = tutorials.filter(function (o) { return !YQ.store.isDone(o.id); });
    var greet = unfinished.length ? YQ.COPY.master.lines.shop : "入门单都交了。染谱里那几条，趁热再看一眼。";

    var tutRows = tutorials.map(shopRow).join("");
    var dailyRows = daily.map(shopRow).join("");

    var album = s.album.slice(0, 4).map(function (a) {
      return '<div class="today-item">' +
        '<span class="swatch-dot" style="background:' + albumHex(a) + '"></span>' +
        '<div class="t">' + esc(a.name) + "<small>" + esc(a.verdictLabel) + " · " + (a.recipeId ? esc((YQ.RECIPE_BY_ID[a.recipeId] || {}).name || "") : "自试") + "</small></div>" +
      "</div>";
    }).join("") || '<p class="dim" style="font-size:14px">染谱还空着。第一单交出去，它就有一条了。</p>';

    var low = YQ.MATERIALS.filter(function (m) { return stockOf(m.name) <= 1; });
    var shelf = low.map(function (m) {
      var price = m.cost * 3;
      return '<div class="today-item">' +
        matThumb(m.name) +
        '<div class="t">' + esc(m.name) + "<small>存 " + stockOf(m.name) + " 件 · 补一件 " + price + " 文</small></div>" +
        '<button class="btn sm" data-buy="' + esc(m.name) + '" data-price="' + price + '"' +
          (s.coins < price ? " disabled" : "") + ">补货</button>" +
      "</div>";
    }).join("") || '<p class="dim" style="font-size:14px">架子满着，不必补。</p>';

    var achCount = s.achieved.length;

    var reviewRows = s.reviews.slice(0, 6).map(function (rv) {
      var vc = YQ.COPY.verdict[rv.verdict] || { label: "" };
      return '<div class="today-item">' +
        '<div class="t">' + esc(rv.customerName) + "<small>" + esc(rv.note) + "</small></div>" +
        '<span class="pill">' + esc(vc.label) + "</span>" +
      "</div>";
    }).join("") || '<p class="dim" style="font-size:13px">交过单，主顾的说法就记在这里。</p>';

    return '' +
      '<section class="view wrap" style="padding-top:26px">' +
        '<p class="eyebrow">染 坊 · 第 ' + s.day + " 日</p>" +
        '<h1 class="title" style="font-size:36px">青溪坊' +
          '<button class="btn sm next-day" data-act="nextDay">次日开市</button></h1>' +
        '<div class="shop-grid">' +
          "<div>" +
            '<div class="panel"><div class="panel-title"><h3>今日案上</h3><span class="hint">' + s.done.length + " 单已交</span></div>" +
              '<div class="today">' +
                '<div class="today-group">入门单</div>' + tutRows +
                '<div class="today-group">今日日常单 · 次日开市轮换</div>' + dailyRows +
              "</div></div>" +
            '<div class="panel"><div class="master">' +
              '<div class="avatar"></div>' +
              '<div><div class="who">沈师傅 · ' + rk.name + "</div><p>" + esc(greet) + "</p></div>" +
            "</div></div>" +
            '<div class="panel"><div class="today-item">' +
              '<div class="t"><b>染色实验室</b><small>挑一条方子预填，推演颜色、对比工艺，可收进染谱</small></div>' +
              '<a class="btn sm" href="#/lab/free">入缸</a>' +
            "</div></div>" +
            '<div class="panel"><div class="panel-title"><h3>开匣</h3><span class="hint">40 文一匣</span></div>' +
              '<p style="font-size:14px;color:var(--ink-soft);margin:0 0 14px">' +
                "匣中收着别家染坊留下来的色样。开一匣得一个颜色，直接收进染谱，也能拿去成衣坊裁衣；收齐的色样再出，柜上退回钱来。</p>" +
              '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">' +
                '<button class="btn primary" data-act="gacha"' + (s.coins < 40 ? " disabled" : "") + ">开一匣 · 40 文</button>" +
                '<span class="dim" style="font-size:12px">已成 ' + s.gacha + " 匣 · 染谱 " + s.album.length + " 色</span>" +
              "</div></div>" +
          "</div>" +
          "<div>" +
            '<div class="panel"><div class="panel-title"><h3>账目</h3><span class="hint">等级</span></div>' +
              '<div class="basis"><div class="rows">' +
                '<div class="row"><span class="k">身份</span><span class="v">' + rk.name +
                  (nx ? '　<span class="dim">距 ' + nx.name + " 差 " + (nx.min - s.exp) + " 经验</span>" : "") + "</span></div>" +
                '<div class="row"><span class="k">经验</span><span class="v">' + s.exp + "</span></div>" +
                '<div class="row"><span class="k">铜钱</span><span class="v">' + s.coins + " 文</span></div>" +
                '<div class="row"><span class="k">声望</span><span class="v">' + s.fame + "</span></div>" +
                '<div class="row"><span class="k">染谱</span><span class="v">' + s.album.length + " 条 · 成就 " + achCount + " 项</span></div>" +
              "</div></div>" +
            "</div>" +
            '<div class="panel"><div class="panel-title"><h3>料架</h3><span class="hint">只列见底的</span></div>' +
              '<div class="today">' + shelf + "</div></div>" +
            '<div class="panel"><div class="panel-title"><h3>最近收录</h3><a class="hint" href="#/album">全部</a></div>' +
              '<div class="today">' + album + "</div></div>" +
            '<div class="panel"><div class="panel-title"><h3>往来口碑</h3><span class="hint">最近 12 条</span></div>' +
              '<div class="today">' + reviewRows + "</div></div>" +
          "</div>" +
        "</div>" +
      "</section>";
  };

  /* ---------------- 订单簿 ---------------- */
  var orderFilter = "all";

  U.orders = function (filter) {
    if (filter) orderFilter = filter;
    var s = YQ.store.save;
    var daily = currentDaily();
    var list = YQ.generator.tutorials().concat(daily);

    var shown = list.filter(function (o) {
      if (orderFilter === "all") return true;
      if (orderFilter === "tutorial") return o.id.indexOf("o_t") === 0;
      if (orderFilter === "daily") return o.id.indexOf("o_d") === 0;
      if (orderFilter === "special") return o.difficulty === "高级";
      return true;
    });

    var myTier = YQ.store.rankIndex(s.exp);
    var cards = shown.map(function (o) {
      var r = YQ.RECIPE_BY_ID[o.recipeId];
      var done = YQ.store.isDone(o.id);
      var reqTier = o.difficulty === "中级" ? 1 : o.difficulty === "高级" ? 2 : 0;
      var locked = reqTier > myTier;
      var lockRank = locked ? YQ.store.ranks[reqTier].name : "";
      var diffN = o.difficulty === "初级" ? 1 : o.difficulty === "中级" ? 2 : 3;
      var color = r ? colorOfRecipe(r) : "#cfc0a2";
      var returning = s.returning.indexOf(o.customerKey) >= 0;
      return '<article class="order' + (locked ? " locked" : "") + '" data-order="' + o.id + '"' +
        (locked ? ' data-locked="1"' : "") + ">" +
        '<span class="stripe" style="background:' + color + '"></span>' +
        '<div class="body">' +
          '<span class="tag">' + (done ? "已交" : o.typeLabel) + "</span>" +
          (locked ? '<span class="tag lock">需 ' + esc(lockRank) + "</span>" : "") +
          (returning ? '<span class="tag back">回头客</span>' : "") +
          "<h4>" + esc(o.title) + "</h4>" +
          '<div class="meta">' +
            "<span>目标 " + esc(o.target) + "</span>" +
            (o.budget ? "<span>预算 " + o.budget + " 文</span>" : "") +
            "<span>" + o.deadline + "</span>" +
            "<span>" + diffDots(diffN) + "</span>" +
            (o.restrictionLabel ? "<span>" + o.restrictionLabel + "</span>" : "") +
          "</div>" +
          '<p class="story">' + esc(o.story) + "</p>" +
        "</div>" +
      "</article>";
    }).join("");

    var fbtn = [["all", "全部"], ["tutorial", "新手"], ["daily", "日常"], ["special", "高难"]]
      .map(function (f) {
        return '<button class="chip' + (orderFilter === f[0] ? " on" : "") + '" data-f="' + f[0] + '">' + f[1] + "</button>";
      }).join("");

    return '' +
      '<section class="view wrap" style="padding-top:26px">' +
        '<p class="eyebrow">订 单 簿</p>' +
        '<h1 class="title" style="font-size:36px">案上的单子' +
          '<button class="btn sm next-day" data-act="rerollOrders">换一批日常单</button></h1>' +
        '<p class="lead" style="max-width:640px">每张单子写清了色名、主顾、预算与期限；料有断货的，得自己掏钱补上。挑一单开工即可。</p>' +
        '<div class="filters">' + fbtn + "</div>" +
        '<div class="order-list">' + cards + "</div>" +
        '<p class="dim" style="margin-top:26px;font-size:12px">日常单一批六条，可手动换一批重新派；新手单固定在册，未到等级的单子挂锁暂不可接。</p>' +
      "</section>";
  };

  /* ---------------- 实验室 ---------------- */
  var lab = { order: null, attempt: null };

  U.labState = function () { return lab; };

  U.wsSet = function (part, idx) {
    if (part === "g") ws.g = idx; else ws.c = idx;
  };
  U.ws = function () { return { g: ws.g, c: ws.c }; };
  U.garments = function () { return GARMENTS; };

  U.prefillLab = function (recipeId) {
    var r = YQ.RECIPE_BY_ID[recipeId];
    if (!r) return;
    if (!lab.order) {
      lab.order = { id: "o_free", title: "染色实验室", recipeId: null, target: "自定", type: "free" };
    }
    if (!lab.attempt) lab.attempt = { materials: [], steps: [], substrate: "白布" };
    var c = r.combos[0] || { dyes: [], liquors: [], aux: [] };
    lab.attempt.materials = [].concat(c.dyes || [], c.liquors || [], c.aux || []);
    lab.attempt.steps = (r.steps || []).map(function (s) { return { v: s.v, o: s.o || "" }; });
    lab.attempt.substrate = r.substrate || "白布";
    persistDraft();
  };

  U.loadLab = function (orderId) {
    if (orderId === "free") {
      lab.order = {
        id: "o_free", title: "染色实验室", recipeId: null, target: "自定",
        type: "free", typeLabel: "自由实验", budget: 200, deadline: "不限",
        difficulty: "—", story: "没有单子。缸里是清水，料在架上，可挑一条方子预填，再自己推演颜色、对比工艺。",
        fictional: true, weights: { craft: 0, cost: 0, source: 0 }
      };
    } else {
      var dailyNow = currentDaily();
      var all = YQ.generator.tutorials().concat(dailyNow);
      lab.order = all.filter(function (o) { return o.id === orderId; })[0] || YQ.generator.tutorials()[0];
    }
    var draft = null;
    try { draft = JSON.parse(window.localStorage.getItem("yiranqian.draft." + lab.order.id) || "null"); } catch (e) {}
    lab.attempt = draft || { materials: [], steps: [], substrate: "白布" };
    return lab.order;
  };

  function persistDraft() {
    try {
      if (lab.order) window.localStorage.setItem("yiranqian.draft." + lab.order.id, JSON.stringify(lab.attempt));
    } catch (e) {}
  }
  U.persistDraft = persistDraft;

  function peek(recipe, attempt) {
    if (!recipe || !recipe.combos || !recipe.combos.length) return { mat: "—", step: "—", cls: "" };
    var got = YQ.engine.tokensByClass(attempt.materials);
    var CK = { dye: "dyes", liquor: "liquors", aux: "aux" };
    var best = null;
    recipe.combos.forEach(function (c) {
      var missList = [], extraList = [];
      ["dye", "liquor", "aux"].forEach(function (cls) {
        var want = c[CK[cls]] || [], have = got[cls] || [];
        want.forEach(function (t) { if (have.indexOf(t) < 0) missList.push(t); });
        have.forEach(function (t) { if (want.indexOf(t) < 0) extraList.push(t); });
      });
      var n = missList.length + extraList.length;
      if (!best || n < best.miss) best = { miss: n, miss2: missList, extra2: extraList };
    });
    var want = recipe.steps.map(function (x) { return x.v; });
    var have = attempt.steps.map(function (x) { return x.v; });
    var stepOk = want.length === have.length && want.every(function (v, i) { return v === have[i]; });
    var prefixOk = have.length > 0 && have.every(function (v, i) { return v === want[i]; });
    var matTxt;
    if (!attempt.materials.length) matTxt = "未取料";
    else if (best.miss === 0) matTxt = "与原文齐";
    else {
      var parts = [];
      if (best.miss2.length) parts.push("缺 " + best.miss2.length);
      if (best.extra2.length) parts.push("多 " + best.extra2.length);
      matTxt = parts.join("，");
    }
    return {
      mat: matTxt,
      matCls: best.miss === 0 && attempt.materials.length ? "ok" : (attempt.materials.length ? "bad" : "dim"),
      step: have.length === 0 ? "未排" : stepOk ? "与原文一致" : prefixOk ? "次序未走完" : "与原文不一致",
      stepCls: stepOk ? "ok" : have.length ? "bad" : "dim"
    };
  }

  function vatSVG(color) {
    return '' +
      '<svg class="vat-svg" viewBox="0 0 460 372" preserveAspectRatio="xMidYMid meet" aria-hidden="true">' +
        "<defs>" +
          '<linearGradient id="clothDip" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0%" stop-color="#f6efdd"/><stop offset="18%" stop-color="#f3ead6"/>' +
            '<stop offset="44%" stop-color="' + color + '"/><stop offset="100%" stop-color="' + color + '"/>' +
          "</linearGradient>" +
          '<radialGradient id="liqGrad" cx="50%" cy="42%" r="62%">' +
            '<stop offset="0%" stop-color="' + color + '" stop-opacity="0.96"/>' +
            '<stop offset="100%" stop-color="' + color + '" stop-opacity="0.72"/>' +
          "</radialGradient>" +
        "</defs>" +
        '<line x1="118" y1="52" x2="342" y2="52" stroke="#7a6247" stroke-width="3"/>' +
        '<path d="M156 56 h58 v190 l-29 16 -29 -16 Z" fill="url(#clothDip)" opacity="0.95"/>' +
        '<path d="M248 56 h58 v190 l-29 16 -29 -16 Z" fill="url(#clothDip)" opacity="0.95"/>' +
        '<text x="230" y="34" text-anchor="middle" fill="#c9b79a" font-size="12" font-family="serif" letter-spacing="3">出 染</text>' +
        '<path d="M78 190 C78 306 108 344 230 344 C352 344 382 306 382 190 Z" fill="#3b2a20"/>' +
        '<g stroke="#6a5240" stroke-width="1.4" opacity="0.8">' +
          '<path d="M116 200 C116 290 138 330 176 340"/><path d="M160 202 C160 296 172 334 200 342"/>' +
          '<path d="M230 204 V344"/><path d="M300 202 C300 296 288 334 260 342"/>' +
          '<path d="M344 200 C344 290 322 330 284 340"/>' +
        "</g>" +
        '<ellipse cx="230" cy="190" rx="152" ry="40" fill="#241a14"/>' +
        '<ellipse cx="230" cy="190" rx="144" ry="35" fill="url(#liqGrad)"/>' +
        '<ellipse cx="230" cy="190" rx="144" ry="35" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="1"/>' +
        '<ellipse cx="230" cy="188" rx="152" ry="40" fill="none" stroke="#5c4433" stroke-width="3"/>' +
      "</svg>";
  }

  function matBtn(name, on, opts) {
    var m = YQ.getMaterial(name);
    var empty = (m.stock || 0) <= 0;
    var soldOut = (opts.stockout === name) && YQ.store.stockExtra(name) === 0;
    return '<button class="mat' + (on ? " on" : "") + (soldOut ? " soldout" : "") + '" ' +
      'data-mat="' + esc(name) + '"' + (soldOut && !on ? ' data-stockout="1"' : "") + ">" +
      matThumb(name) + '<span class="nm">' + esc(name) + "</span>" +
      (soldOut ? '<span class="flag">断货</span>' : (empty && !on ? '<span class="flag">缺</span>' : "")) +
      "</button>";
  }

  function hintBlock(order, recipe) {
    var saved = YQ.store.hintLevel(order.id);
    var lv = saved;
    var a = lab.attempt;
    var head = '<div class="panel"><div class="panel-title"><h3>问师傅</h3><span class="hint">' +
      (lv ? "已问到第 " + lv + " 级" : "点一级，师傅说一句") + "</span></div>";

    if (!recipe || !recipe.combos.length) {
      return head + '<div class="hintbox"><p style="margin:0;font-size:13.5px;line-height:1.9">' +
        "这一单，书上只留了色名，没有方子。师傅也只能教你一句话：说不清来路的颜色，别记成古法。</p></div></div>";
    }

    var CK = { dye: "dyes", liquor: "liquors", aux: "aux" };
    var c = recipe.combos[0];
    var dyes = c.dyes || [], liquors = c.liquors || [], aux = c.aux || [];
    var got = YQ.engine.tokensByClass(a.materials);
    var miss = [], extra = [];
    ["dye", "liquor", "aux"].forEach(function (cls) {
      var want = c[CK[cls]] || [];
      want.forEach(function (t) { if (got[cls].indexOf(t) < 0) miss.push(t); });
      got[cls].forEach(function (t) { if (want.indexOf(t) < 0) extra.push(t); });
    });
    var matMatch = a.materials.length > 0 && miss.length === 0 && extra.length === 0;

    var countLine = '<div class="hint-line"><b>一</b>' +
      "这一单要 " + dyes.length + " 味染料、" + liquors.length + " 味染液、" + aux.length + " 味助剂" +
      (recipe.substrate ? "，底材要用" + recipe.substrate : "") + "。</div>";
    var materialLine = '<div class="hint-line"><b>二</b>' +
      "染料：" + (dyes.join("、") || "无") + "；染液：" + (liquors.join("、") || "无") +
      "；助剂：" + (aux.join("、") || "无") + "。</div>";
    var stepLine = '<div class="hint-line"><b>三</b>次序是：' +
      recipe.steps.map(function (s, i) { return (i + 1) + ". " + s.v; }).join("　") + "。</div>";

    var body = "";
    if (lv >= 1) body += matMatch ? stepLine : countLine;
    if (lv >= 2) body += materialLine;
    if (lv >= 3) body += stepLine;

    return head +
      (body ? '<div class="hintbox">' + body + "</div>" :
        '<div class="hintbox empty"><p style="margin:0;font-size:13.5px;color:var(--ink-soft)">' +
        "先自己看一眼原文。实在卡住，再问。</p></div>") +
      '<div class="hint-actions">' +
        (lv < 3
          ? '<button class="btn sm" data-act="hint">' + (matMatch && lv === 0 ? "问工序" : lv === 0 ? "问一句" : "再问一句") + "</button>"
          : '<span class="dim" style="font-size:12px">师傅能说的都说了。</span>') +
      "</div></div>";
  }

  U.lab = function (orderId) {
    var order = U.loadLab(orderId);
    var a = lab.attempt;
    var recipe = order.recipeId ? YQ.RECIPE_BY_ID[order.recipeId] : null;
    var p = peek(recipe, a);
    var solved = recipe ? YQ.color.settle(a, recipe) : YQ.color.preview(a);
    var color = a.materials.length ? solved.hex : "#6f8480";
    var params = solved.params;

    var phases = YQ.PHASES.map(function (ph, i) {
      var doneFlag, now;
      if (i === 0) { doneFlag = a.materials.length > 0; now = a.materials.length === 0; }
      else if (i === 1) { doneFlag = a.steps.length >= 1; now = a.materials.length > 0 && a.steps.length === 0; }
      else if (i === 2) { doneFlag = a.steps.length >= (recipe ? recipe.steps.length : 2); now = a.steps.length >= 1 && !doneFlag; }
      else { doneFlag = false; now = a.steps.length >= 1 && (recipe ? a.steps.length >= recipe.steps.length : a.steps.length >= 2); }
      return '<div class="step' + (now ? " now" : doneFlag ? " done" : "") + '">' +
        '<div class="sn">' + "一二三四"[i] + "</div>" +
        '<div class="st">' + ph.label + "</div>" +
        '<div class="sd">' + ph.hint + "</div>" +
      "</div>";
    }).join("");

    var trays = ["dye", "liquor", "aux"].map(function (cls) {
      var info = YQ.MATERIAL_CLASS[cls];
      var items = YQ.MATERIALS.filter(function (m) { return m.cls === cls; })
        .map(function (m) { return matBtn(m.name, a.materials.indexOf(m.name) >= 0, order); }).join("");
      return '<div class="tray"><div class="tray-head"><h4>' + info.label + '</h4><span class="cls">' + info.hint + "</span></div>" +
        '<div class="mats">' + items + "</div></div>";
    }).join("");

    var verbs = YQ.PROCESSES.filter(function (x) {
      return ["煎水染", "薄染", "微染", "入缸", "盖", "澄", "入", "淋", "漂", "煎煮", "漉起"].indexOf(x.v) >= 0;
    }).map(function (x) {
      return '<button class="verb" data-verb="' + esc(x.v) + '" aria-label="' + esc(x.v) + '" title="' + esc(x.def) + '">' + esc(x.v) + "</button>";
    }).join("");

    var seq = a.steps.length ? a.steps.map(function (s, i) {
      return '<div class="seq-item"><span class="idx">' + (i + 1) + "</span><span>" + esc(s.v) +
        (s.o ? '　<span class="dim">' + esc(s.o) + "</span>" : "") + "</span>" +
        '<button class="btn ghost sm" data-del="' + i + '" style="margin-left:auto;height:22px;padding:0 8px">删</button></div>';
    }).join("") : '<div class="seq-empty">还没有排工序。先选料，再点动词——次序就是原文的次序。</div>';

    var related = [];
    (a.materials || []).forEach(function (n) {
      recipesUsingMaterial(n).forEach(function (r) {
        if (related.indexOf(r) < 0) related.push(r);
      });
    });
    var relatedRow = related.length
      ? '<div class="row"><span class="k">相关方子</span><span class="v">' +
        related.map(function (r) {
          return '<button class="btn ghost sm" data-recipe="' + r.id + '" style="height:24px;padding:0 8px">' + esc(shortName(r.name)) + "</button>";
        }).join("　") + "</span></div>"
      : "";

    var srcBlock = recipe
      ? '<p class="src">' + esc(recipe.src) + "</p>" +
        '<div class="rows">' +
          '<div class="row"><span class="k">出处</span><span class="v">' + esc(recipe.loc) + "</span></div>" +
          '<div class="row"><span class="k">材料</span><span class="v ' + p.matCls + '">' + p.mat + "</span></div>" +
          '<div class="row"><span class="k">工序</span><span class="v ' + p.stepCls + '">' + p.step + "</span></div>" +
          (recipe.substrate ? '<div class="row"><span class="k">底材</span><span class="v">原文要求「必用' +
            esc(recipe.substrate) + "方现」</span></div>" : "") +
          relatedRow +
        "</div>" +
        (recipe.note ? '<p class="sidenote">' + esc(recipe.note) + "</p>" : "")
      : '<p class="src">没有单子，也就没有「原文」可对。你试出来的颜色，只能记作自试。</p>';

    return '' +
      '<section class="view wrap" style="padding-top:18px">' +
        '<div class="orderbar">' +
          '<a class="btn ghost sm" href="#/orders">← 退出（自动存档）</a>' +
          '<span class="ob-title">' + esc(order.title) + "</span>" +
          '<span class="ob-meta">' +
            '<span class="pill">目标 ' + esc(order.target) + "</span>" +
            (order.budget ? '<span class="pill">预算 ' + order.budget + " 文</span>" : "") +
            '<span class="pill">' + esc(order.deadline) + "</span>" +
            '<span class="pill red">' + esc(order.difficulty) + "</span>" +
          "</span>" +
        "</div>" +

        '<div class="lab">' +
          /* 左：原文依据，固定 */
          '<div class="col-src">' +
            '<div class="panel"><div class="panel-title"><h3>本次依据</h3>' +
              '<a class="hint" href="#/archive">工艺录</a></div>' +
              '<div class="basis">' + srcBlock + "</div></div>" +
            '<div class="panel"><div class="panel-title"><h3>工序</h3></div>' +
              '<div class="steps">' + phases + "</div></div>" +
          "</div>" +

          /* 中：缸与料 */
          '<div class="col-main">' +
            '<div class="vat-stage">' + vatSVG(color) +
              '<div class="vat-caption"><span>' + (recipe ? "缸里的色" : "清水") +
                "</span><span>浸染深度 " + params.depth + " · 上色 " + params.strength + "</span></div>" +
            "</div>" +
            trays +
            '<div class="tray"><div class="tray-head"><h4>工序动词</h4><span class="cls">只能从原文用语里选</span></div>' +
              '<div class="verbs">' + verbs + "</div></div>" +
            '<div class="tray"><div class="tray-head"><h4>染程</h4><span class="cls">' + a.steps.length + " 步</span></div>" +
              '<div class="sequence">' + seq + "</div></div>" +
            '<div class="tray"><div class="tray-head"><h4>底材</h4><span class="cls">前置条件</span></div>' +
              '<div class="verbs">' +
                ["白布", "白丝"].map(function (sb) {
                  return '<button class="verb' + (a.substrate === sb ? " on" : "") + '" data-substrate="' + sb + '">' + sb + "</button>";
                }).join("") +
              "</div></div>" +
            '<div class="lab-actions">' +
              '<button class="btn" data-act="sample">小样试染</button>' +
              '<button class="btn" data-act="undo">回退一步</button>' +
              '<span class="spacer"></span>' +
              '<span class="dim" style="font-size:12px">每一步都会存档</span>' +
              '<button class="btn primary" data-act="dye">正染</button>' +
            "</div>" +
          "</div>" +

          /* 右：单与账，师傅 */
          '<div class="col-side">' +
            hintBlock(order, recipe) +
            '<div class="panel"><div class="panel-title"><h3>单子</h3></div>' +
              '<div class="basis"><p style="margin:0;font-size:13px;line-height:1.85">' + esc(order.story) + "</p></div></div>" +
            '<div class="panel"><div class="panel-title"><h3>料钱</h3></div>' +
              '<div class="basis"><div class="rows">' +
                '<div class="row"><span class="k">已用</span><span class="v">' +
                  (a.materials.length ? YQ.engine.cost(a) + " 文" : "— 未取料") + "</span></div>" +
                '<div class="row"><span class="k">预算</span><span class="v">' + (order.budget || "—") + " 文</span></div>" +
              "</div></div>" +
            "</div>" +
          "</div>" +
        "</div>" +
      "</section>";
  };

  /* ---------------- 结算 ---------------- */
  U.result = null;

  function familyOf(recipe) {
    var hex = recipe.hex || (recipe.sim ? YQ.color.hsl2hex(recipe.sim) : null);
    var h = hex ? YQ.color.hex2hsl(hex).h : 200;
    if (h < 30 || h > 330) return "红暖一带";
    if (h < 70) return "黄褐一带";
    if (h < 160) return "青绿一带";
    if (h < 260) return "青蓝一带";
    return "玄黑一带";
  }

  function distractExcept(name, cls) {
    var out = [];
    YQ.MATERIALS.forEach(function (m) {
      if (m.name !== name && m.cls !== cls && out.length < 2) out.push(m.name);
    });
    return out;
  }

  function rotate(arr, correct, rid) {
    var idx = YQ.RECIPES.indexOf(YQ.RECIPE_BY_ID[rid]);
    var rot = (idx < 0 ? 0 : idx) % arr.length;
    var o = arr.slice(rot).concat(arr.slice(0, rot));
    return { opts: o, right: o.indexOf(correct) };
  }

  function quizFor(verdict, recipe) {
    if (verdict === "norecipe") {
      return {
        q: "这一条该怎么记？",
        opts: ["还原古法——色名既有记载", "待考条目——注明「制未详」，不补方", "自试——随手补一个方子"],
        right: 1
      };
    }
    if (!recipe) return null;
    var c = recipe.combos[0] || { dyes: [], liquors: [], aux: [] };
    var qs = [];

    if (c.dyes && c.dyes.length) {
      var dye = c.dyes[0];
      var dq = rotate([dye].concat(distractExcept(dye, "dye")), dye, recipe.id);
      qs.push({ q: "这一方以哪一味为染料？", opts: dq.opts, right: dq.right });
    }
    if (c.aux && c.aux.length) {
      var aux = c.aux[0];
      var aq = rotate([aux].concat(distractExcept(aux, "aux")), aux, recipe.id);
      qs.push({ q: "下面哪一味是这一方的助剂？", opts: aq.opts, right: aq.right });
    }
    recipe.steps.forEach(function (st) {
      var p = YQ.PROCESS_BY_V[st.v];
      if (!p) return;
      var others = YQ.PROCESSES.filter(function (x) { return x.v !== st.v; }).slice(0, 2);
      if (others.length < 2) return;
      var vq = rotate([p.def, others[0].def, others[1].def], p.def, recipe.id);
      qs.push({ q: "原文「" + st.v + "」这一步指的是什么？", opts: vq.opts, right: vq.right });
    });
    var fam = familyOf(recipe);
    var famOthers = ["红暖一带", "青绿一带", "青蓝一带", "玄黑一带"].filter(function (x) { return x !== fam; });
    var fq = rotate([fam, famOthers[0], famOthers[1]], fam, recipe.id);
    qs.push({ q: "这一色偏近哪一类？", opts: fq.opts, right: fq.right });

    var idx = Math.max(0, YQ.RECIPES.indexOf(recipe));
    return qs[idx % qs.length];
  }

  U.makeResult = function (order, attempt) {
    var verdict = YQ.engine.judge(order.recipeId, attempt);
    var sc = YQ.engine.score(verdict, attempt, order);
    U.result = {
      order: order,
      attempt: JSON.parse(JSON.stringify(attempt)),
      verdict: verdict,
      scores: sc,
      quiz: quizFor(verdict.verdict, verdict.recipe || YQ.RECIPE_BY_ID[order.recipeId]),
      answered: false,
      granted: false,
      saved: false
    };
    return U.result;
  };

  function dimBar(d) {
    var val = d.value == null ? 0 : d.value;
    var cls = val >= 80 ? "" : val >= 55 ? "mid" : "low";
    var label = d.value == null ? "待作答" : val;
    return '<div class="score-row"><span class="k">' + YQ.COPY.dims[d.key].name + "</span>" +
      '<span class="bar"><i class="' + cls + '" style="width:' + val + '%"></i></span>' +
      '<span class="note">' + (d.value == null ? "待作答" : label + " · " + (val >= 80 ? "对得上" : val >= 55 ? "差一步" : YQ.COPY.dims[d.key].low)) + "</span></div>";
  }

  U.resultView = function () {
    var R = U.result;
    if (!R) return '<section class="view wrap" style="padding:60px 30px"><p class="lead">这一单已经收起。去订单簿再挑一单。</p>' +
      '<a class="btn" href="#/orders">回订单簿</a></section>';

    var o = R.order, v = R.verdict, vc = YQ.COPY.verdict[v.verdict];
    var recipe = v.recipe || YQ.RECIPE_BY_ID[o.recipeId];
    var color = v.color.hex;
    var d = v.diff || { miss: [], extra: [], step: { want: [], got: [], bad: [] }, substrate: false };
    var a = R.attempt;

    var regNote = "";
    if (recipe && recipe.culture) regNote = recipe.culture;
    else {
      var rh = YQ.color.hex2hsl(color).h;
      if (rh < 30 || rh > 330) regNote = "此色属红系：服色条令随身份、场合有别，这里只作染方记录，不作服色示范。";
      else if (rh < 70) regNote = "此色属黄系：明黄一类为服制所限，这里只作染方记录，不作服色示范。";
    }

    var myMats = a.materials.length ? a.materials.join("、") : "（未取料）";
    var mySteps = a.steps.length ? a.steps.map(function (s) { return s.v; }).join(" → ") : "（未排工序）";
    var combo = v.combo || (recipe && recipe.combos[0]) || { dyes: [], liquors: [], aux: [] };
    var wantMats = [].concat(combo.dyes, combo.liquors, combo.aux).join("、") || "—";
    var wantSteps = recipe ? recipe.steps.map(function (s) { return s.v; }).join(" → ") : "—";

    var missLines = d.miss.map(function (m) {
      return '<div class="ln bad">缺：' + esc(m.name) + "</div>";
    }).join("") + d.extra.map(function (m) {
      return '<div class="ln bad">多：' + esc(m.name) + "</div>";
    }).join("");
    if (d.substrate) missLines += '<div class="ln bad">底材不是原文所要求的' + esc(recipe.substrate) + "</div>";

    var masterLine = YQ.COPY.master.lines[
      v.verdict === "exact" ? "exact" :
      v.verdict === "material_gap" ? "missing" :
      v.verdict === "step_order" ? "orderWrong" :
      v.verdict === "similar" || v.verdict === "divergent" ? "divergent" : "norecipe"
    ];

    var quiz = R.quiz
      ? (R.answered
        ? '<div class="panel" style="margin-top:18px"><div class="panel-title"><h3>染方一问</h3><span class="hint">' +
            (R.quizRight ? "答对了 · 经验 +10" : "未答对") + "</span></div>" +
          '<div class="basis"><p style="font-size:14.5px;margin:0 0 8px">' + esc(R.quiz.q) + "</p>" +
          '<p class="' + (R.quizRight ? "ok" : "bad") + '" style="margin:0;font-size:14px">' +
          "正解：" + esc(R.quiz.opts[R.quiz.right]) + "</p></div></div>"
        : '<div class="panel" style="margin-top:18px"><div class="panel-title"><h3>染方一问</h3><span class="hint">答对送经验</span></div>' +
          '<div class="basis"><p style="font-size:14.5px;margin:0 0 12px">' + esc(R.quiz.q) + "</p>" +
          '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
            R.quiz.opts.map(function (t, i) {
              return '<button class="btn sm" data-quiz="' + i + '">' + esc(t) + "</button>";
            }).join("") +
          "</div></div></div>")
      : "";

    var rewards = R.granted
      ? '<div class="rewards">' +
          '<span class="reward">经验 +' + R.gain.exp + "</span>" +
          '<span class="reward">铜钱 +' + R.gain.coins + "</span>" +
          '<span class="reward">声望 +' + R.gain.fame + "</span>" +
          (R.saved ? '<span class="reward">已收进染谱</span>' : "") +
        "</div>" : "";

    return '' +
      '<section class="view wrap" style="padding-top:22px">' +
        '<div class="orderbar"><a class="btn ghost sm" href="#/shop">← 回染坊</a>' +
          '<span class="ob-title">交付 · ' + esc(o.target) + "</span>" +
          '<span class="ob-meta"><span class="pill">' + esc(o.customerName) + "</span>" +
            '<span class="pill">' + esc(o.typeLabel) + "</span>" +
            '<span class="pill">' + esc(o.difficulty) + "</span></span></div>" +

        '<div class="result-grid">' +
          '<div class="panel"><div class="color-block" style="background:' + color + '"></div>' +
            '<div class="verdict-name">' + esc(recipe ? recipe.name : o.target) + "</div>" +
            (regNote
              ? '<p class="dim" style="margin:8px 0 0;font-size:12.5px;line-height:1.7;border-left:2px solid var(--gold);padding-left:10px">' + esc(regNote) + "</p>"
              : "") +
            '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">' +
              '<span class="ev ' + (v.verdict === "exact" ? "direct" : "unverified") + '">' + vc.label + "</span>" +
            "</div>" +
            '<p style="font-size:13.5px;color:var(--ink-soft);margin:12px 0 0;line-height:1.8">' + vc.note + "</p>" +
          "</div>" +

          '<div class="panel"><div class="panel-title"><h3>掌柜评这一单</h3>' +
            '<span class="hint">' + (o.budget ? "料钱 " + R.scores.spent + " / " + o.budget + " 文" : "") + "</span></div>" +
            R.scores.dims.map(dimBar).join("") +
            '<p style="margin:16px 0 0;font-size:14.5px;line-height:1.85">「' + esc(masterLine) + "」</p>" +
            rewards +
          "</div>" +
        "</div>" +

        '<div class="compare" style="margin-top:20px">' +
          "<div><h5>原文（本单所引）</h5>" +
            '<div class="ln" style="font-family:KaiTi,STKaiti,serif;font-size:15px;line-height:1.9">' + esc(recipe ? recipe.src : "—") + "</div>" +
            '<div class="ln dim" style="font-size:12.5px;margin-top:8px">材料：' + esc(wantMats) + "<br>工序：" + esc(wantSteps) + "</div>" +
          "</div>" +
          "<div><h5>你的操作</h5>" +
            '<div class="ln ' + (v.verdict === "exact" ? "ok" : "bad") + '">材料：' + esc(myMats) + "</div>" +
            '<div class="ln ' + (v.verdict === "step_order" ? "bad" : "ok") + '">工序：' + esc(mySteps) + "</div>" +
            missLines +
            (d.step && d.step.bad.length
              ? d.step.bad.map(function (b) {
                  return '<div class="ln bad">第 ' + (b.index + 1) + " 步：原文「" + esc(b.want) + "」，你用了「" + esc(b.got) + "」</div>";
                }).join("")
              : "") +
          "</div>" +
        "</div>" +

        quiz +

        '<div class="lab-actions" style="margin-top:20px">' +
          '<button class="btn primary" data-act="keep"' + (R.saved ? " disabled" : "") + ">" + (R.saved ? "已收进染谱" : "收进染谱") + "</button>" +
          '<a class="btn" href="#/orders">再来一单</a>' +
          '<a class="btn ghost" href="#/archive">看工艺录</a>' +
        "</div>" +
      "</section>";
  };

  U.answerQuiz = function (idx) {
    var R = U.result;
    if (!R || R.answered) return;
    R.answered = true;
    R.quizRight = idx === R.quiz.right;
    R.scores.dims.forEach(function (d) {
      if (d.key === "source") d.value = R.quizRight ? 100 : 50;
    });
    if (R.quizRight) YQ.store.earn({ exp: 10 });
    U.grant();
  };

  U.grant = function () {
    var R = U.result;
    if (!R || R.granted) return;
    var vals = R.scores.dims.map(function (d) { return d.value == null ? 0 : d.value; });
    var avg = vals.reduce(function (a, b) { return a + b; }, 0) / vals.length;
    var g = {
      exp: Math.round(avg * 0.42) + 8,
      coins: Math.round(avg * 0.5 + (R.order.budget || 80) * 0.2),
      fame: R.verdict.verdict === "exact" ? 2 : R.verdict.verdict === "material_gap" ? 1 : 0
    };
    R.gain = g;
    R.granted = true;
    YQ.store.earn(g);
    YQ.store.recordOrder(R.order, R.verdict.verdict, YQ.store.hintLevel(R.order.id) > 0);
    var REVIEW_NOTE = {
      exact: "这一色对得上原文，下回还找你。",
      material_gap: "料差一味，色还差一截；回去再翻翻书。",
      step_order: "次序弄反了，重走一道再来。",
      similar: "像，却不是那一方。",
      divergent: "这一匹，实在拿不出手。",
      norecipe: "只留下色名，不敢称古法——话说得稳。"
    };
    YQ.store.addReview(R.order, R.verdict.verdict, REVIEW_NOTE[R.verdict.verdict] || "");
    U.checkAchievements();
  };

  U.keep = function () {
    var R = U.result;
    if (!R || R.saved) return;
    U.grant();
    var recipe = R.verdict.recipe;
    var hue = YQ.color.hex2hsl(R.verdict.color.hex).h;
    YQ.store.addAlbum({
      name: recipe ? recipe.name : R.order.target,
      recipeId: recipe ? recipe.id : null,
      hex: recipe && recipe.hex ? recipe.hex : R.verdict.color.hex,
      hue: hue,
      verdict: R.verdict.verdict,
      verdictLabel: YQ.COPY.verdict[R.verdict.verdict].label,
      materials: R.attempt.materials.slice(),
      steps: R.attempt.steps.map(function (s) { return s.v; }),
      note: recipe ? recipe.note : "无原文可对"
    });
    R.saved = true;
    U.checkAchievements();
    YQ.app.render();
  };

  /* ---------------- 成就 ---------------- */
  U.checkAchievements = function () {
    var s = YQ.store.save, fresh = [];
    YQ.ACHIEVEMENTS.forEach(function (a) {
      if (s.achieved.indexOf(a.key) >= 0) return;
      var ok = false;
      try { ok = a.check(s); } catch (e) { ok = false; }
      if (ok) {
        s.achieved.push(a.key);
        YQ.store.earn(a.reward);
        fresh.push(a);
      }
    });
    if (fresh.length) {
      YQ.store.persist();
      YQ.app.toast(fresh.map(function (a) {
        return "成就「" + a.name + "」　铜钱+" + (a.reward.coins || 0) + "　经验+" + (a.reward.exp || 0);
      }).join("<br>"));
    }

    /* 色谱墙里程碑：5 / 10 / 15 / 19 色各补一笔 */
    var playable = YQ.RECIPES.filter(function (r) { return r.kind === "playable"; });
    var gotN = playable.filter(function (r) {
      return s.album.some(function (a) { return a.recipeId === r.id; });
    }).length;
    [5, 10, 15, 19].forEach(function (n) {
      if (gotN >= n && s.puzzle.claimed.indexOf(n) < 0) {
        s.puzzle.claimed.push(n);
        YQ.store.earn({ coins: n * 15 });
        YQ.store.persist();
        YQ.app.toast("色谱墙 " + n + " 色　柜上补了 " + n * 15 + " 文");
      }
    });

    return fresh;
  };

  /* ---------------- 成衣工坊 ---------------- */
  var GARMENTS = [
    { key: "嫁衣", tier: 1, img: "assets/img/garments/jiayi.png", fit: "吉服嫁娶", note: "婚俗所穿之衣，红暖色调多见；服色制度各代有别，此只作形制与配色记录。" },
    { key: "常服", tier: 1, img: "assets/img/garments/changfu.png", fit: "日常劳作", note: "平日所穿，取青蓝深稳、耐脏耐看。" },
    { key: "巾帕", tier: 1, img: "assets/img/garments/jinpa.png", fit: "随身佩饰", note: "轻浅配色，月白、藕褐一类相宜。" },
    { key: "帐帷", tier: 1, img: "assets/img/garments/zhangwei.png", fit: "室内帷幔", note: "深色玄皂、深青一类压得住场面。" },
    { key: "交领袍", tier: 2, img: "assets/img/garments/paolingpao.png", fit: "士庶常服", note: "交领右衽长身袍，明代士庶日常常服的基本形制；领缘、腰带为装饰重点。" },
    { key: "褙子", tier: 2, img: "assets/img/garments/beizi.png", fit: "女子长外衣", note: "对襟长身外衣，宋明相沿，常服多长及膝下。" },
    { key: "比甲", tier: 3, img: "assets/img/garments/bijia.png", fit: "无袖背心", note: "对襟长背心，明清女装套在袍衫之外，便于劳作。" },
    { key: "裙装", tier: 3, img: "assets/img/garments/qunzhuang.png", fit: "下裳褶裙", note: "与上衫相配的褶裙一类；此只记褶裙大略，不指某一特定后世裙式。" },
    { key: "披帛", tier: 4, img: "assets/img/garments/pibo.png", fit: "礼服配饰", note: "长幅帛带绕肩臂，多为礼服或歌舞配饰，非常服。" }
  ];
  var ws = { g: 0, c: null };
  var SOLD_PRICE = { exact: 28, material_gap: 18, step_order: 16, similar: 10, divergent: 6, norecipe: 6 };

  /* 红／黄系提示：只作注释，不进玩法规则 */
  function regulatedNote(albumEntry) {
    if (albumEntry && albumEntry.recipeId) {
      var r = YQ.RECIPE_BY_ID[albumEntry.recipeId];
      if (r && r.culture) return r.culture;
    }
    var h = YQ.color.hex2hsl(albumHex(albumEntry)).h;
    if (h < 30 || h > 330) return "此色属红系：服色条令随身份、场合有别，这里只作染方记录，不作服色示范。";
    if (h < 70) return "此色属黄系：明黄一类为服制所限，这里只作染方记录，不作服色示范。";
    return "";
  }

  U.workshop = function () {
    var s = YQ.store.save;
    var album = s.album;
    var myTier = YQ.store.rankIndex(s.exp);
    /* 成衣只用对得上记载染方的颜色；自试、不符的结果不进可选之列 */
    var recordedIdx = album.map(function (a, i) {
      return (a.recipeId && YQ.RECIPE_BY_ID[a.recipeId]) ? i : -1;
    }).filter(function (i) { return i >= 0; });
    if (ws.c == null || !album[ws.c] || !album[ws.c].recipeId || !YQ.RECIPE_BY_ID[album[ws.c].recipeId]) {
      ws.c = recordedIdx.length ? recordedIdx[0] : null;
    }
    var unlocked = GARMENTS.map(function (x, i) { return myTier >= x.tier ? i : -1; }).filter(function (i) { return i >= 0; });
    if (unlocked.indexOf(ws.g) < 0) ws.g = unlocked.length ? unlocked[0] : -1;
    var g = ws.g >= 0 ? GARMENTS[ws.g] : null;
    var cur = ws.c != null ? album[ws.c] : null;

    var tabs = GARMENTS.map(function (x, i) {
      var open = myTier >= x.tier;
      var cls = "chip" + (i === ws.g ? " on" : "") + (open ? "" : " lock");
      return '<button class="' + cls + '" data-garment="' + i + '"' + (open ? "" : ' data-locked="1"') + ">" +
        x.key + (open ? "" : " · " + YQ.store.ranks[x.tier].name) + "</button>";
    }).join("");

    var chips = recordedIdx.map(function (i) {
      var a = album[i];
      var on = cur && cur.recipeId === a.recipeId;
      return '<button class="wc-chip' + (on ? " on" : "") + '" data-color="' + i + '">' +
        '<span class="sw" style="background:' + albumHex(a) + '"></span>' + esc(shortName(a.name)) + "</button>";
    }).join("");

    var body = "";
    if (!g) {
      body = '<div class="panel" style="margin-top:18px"><p class="dim" style="margin:0 0 10px">成衣坊的款式要升到「' +
        YQ.store.ranks[1].name + "」才开张：先去染坊交单、攒经验。</p>" +
        '<a class="btn sm" href="#/shop">去染坊</a></div>';
    } else if (cur) {
      var hex = albumHex(cur);
      var soldKey = g.key + "|" + (cur.recipeId || cur.name);
      var sold = s.sold.some(function (x) { return x.key === soldKey; });
      var sellLocked = myTier < 2;
      var price = SOLD_PRICE[cur.verdict] || 10;
      var lineImg = g.img.replace("/garments/", "/garments/lines/");
      var stem = g.img.split("/").pop().replace(".png", "");
      var bodySrc = cur.recipeId
        ? "assets/img/garments/bodies/" + stem + "__" + cur.recipeId + ".png"
        : g.img;
      var reg = regulatedNote(cur);
      body = '<div class="workshop-grid">' +
        '<div class="garment-preview">' +
          '<div class="garment-sil">' +
            '<img class="gbody" src="' + bodySrc + '" onerror="this.onerror=null;this.src=\'' + g.img + '\'" alt="">' +
            '<img class="gline" src="' + lineImg + '" alt="' + esc(g.key) + '">' +
          "</div>" +
          '<div class="gp"><b>' + esc(cur.name) + "</b><small>" + esc(g.fit) + "</small>" +
          '<p class="gnote">' + esc(g.note) + "</p>" +
          (reg ? '<p class="gnote reg">' + esc(reg) + "</p>" : "") + "</div>" +
        "</div>" +
        '<div class="panel"><div class="panel-title"><h3>可用之色</h3><span class="hint">' + recordedIdx.length + " 条</span></div>" +
          '<div class="wc-list">' + chips + "</div>" +
          '<div class="sell-row">' +
            (sold
              ? '<span class="dim">这一件已裁卖出</span>'
              : sellLocked
                ? '<span class="dim">升至「' + YQ.store.ranks[2].name + "」后可寄卖成衣</span>"
                : '<button class="btn primary" data-sell="' + ws.g + '" data-color="' + (ws.c != null ? ws.c : 0) + '" data-price="' + price + '">裁成衣卖出 · ' + price + " 文</button>") +
          "</div></div>" +
      "</div>";
    } else {
      body = '<div class="panel" style="margin-top:18px"><p class="dim" style="margin:0">还没有对得上记载染方的颜色，暂不能裁衣；自试、不符的结果不作衣色。先去染坊交一单相符的染方。</p>' +
        '<a class="btn sm" href="#/shop" style="margin-top:12px">去染坊</a></div>';
    }

    return '' +
      '<section class="view wrap" style="padding-top:26px">' +
        '<p class="eyebrow">成 衣 工 坊</p>' +
        '<h1 class="title" style="font-size:36px">把染出的颜色用起来</h1>' +
        '<p class="lead" style="max-width:660px">只有对得上记载染方的颜色才能在这里匹一件衣裳，自试、不符的结果不作衣色；裁成成衣还可卖出换料钱。色只作染方记录，服色制度另见工艺录注释。</p>' +
        '<div class="filters">' + tabs + "</div>" +
        body +
      "</section>";
  };

  /* ---------------- 市肆（材料 / 成衣买卖） ---------------- */
  U.market = function () {
    var s = YQ.store.save;
    var myTier = YQ.store.rankIndex(s.exp);
    var soldLocked = myTier < 2;
    var matRows = YQ.MATERIALS.map(function (m) {
      var stock = stockOf(m.name);
      var afford = s.coins >= m.cost;
      return '<div class="today-item">' +
        matThumb(m.name) +
        '<div class="t">' + esc(m.name) + "<small>" + YQ.MATERIAL_CLASS[m.cls].label + " · 现价 " + m.cost + " 文 · 库存 " + stock + "</small></div>" +
        '<button class="btn sm" data-buy-mat="' + esc(m.name) + '"' + (afford ? "" : " disabled") + ">买入一件</button>" +
      "</div>";
    }).join("");

    var soldTotal = s.sold.reduce(function (a, x) { return a + x.price; }, 0);
    var soldRows = s.sold.length ? s.sold.map(function (x) {
      var gn = (x.key || "").split("|")[0];
      return '<div class="today-item"><span class="swatch-dot" style="background:' + (x.color || "#cfc0a2") + '"></span>' +
        '<div class="t">' + esc(gn) + " · " + esc(x.name) + "<small>售出 +" + x.price + " 文</small></div></div>";
    }).join("") : '<div class="empty">还没有裁成衣。去成衣工坊裁一件。</div>';

    var soldPanel = soldLocked
      ? '<div class="panel" style="margin-top:22px"><div class="panel-title"><h3>成衣铺面</h3><span class="hint">成衣寄卖</span></div>' +
        '<p class="lock-note">升至「' + YQ.store.ranks[2].name + "」（" + YQ.store.ranks[2].min + " 经验）后开放成衣寄卖。</p></div>"
      : '<div class="panel" style="margin-top:22px"><div class="panel-title"><h3>成衣铺面</h3><span class="hint">已售 ' + s.sold.length + " 件 · 共得 " + soldTotal + " 文</span></div>" +
        '<div class="today mkt-grid">' + soldRows + "</div></div>";

    return '' +
      '<section class="view wrap" style="padding-top:26px">' +
        '<p class="eyebrow">市 肆</p>' +
        '<h1 class="title" style="font-size:36px">材料与成衣</h1>' +
        '<p class="lead" style="max-width:660px">料钱在这里进出：买入染料、染液、助剂，裁好的成衣也在铺面寄卖。</p>' +
        '<div class="panel"><div class="panel-title"><h3>材料市肆</h3><span class="hint">现价 = 材料本值 · 买入一件入备料</span></div>' +
          '<div class="today mkt-grid">' + matRows + "</div></div>" +
        soldPanel +
      "</section>";
  };

  /* ---------------- 工艺录（彰施数字档案） ---------------- */
  U.archive = function () {
    var cards = YQ.RECIPES.filter(function (r) { return r.kind !== "norecipe"; }).map(function (r) {
      var ev = { direct: "原文", inferred: "整理者释", unverified: "待核" }[r.ev || "direct"];
      return '<article class="arch-card" data-recipe="' + r.id + '">' +
        '<span class="swatch-dot" style="background:' + colorOfRecipe(r) + '"></span>' +
        "<h4>" + esc(shortName(r.name)) + "</h4>" +
        '<span class="ev ' + (r.ev || "direct") + '">' + ev + "</span>" +
        '<p class="src">' + esc(r.src.slice(0, 40)) + (r.src.length > 40 ? "…" : "") + "</p>" +
      "</article>";
    }).join("");

    var secs = YQ.INTRO.sections.map(function (sec) { return introSection(sec, false); }).join("");

    return '' +
      '<section class="view wrap" style="padding-top:26px">' +
        '<p class="eyebrow">天 工 开 物 · 彰 施 工 艺 录</p>' +
        '<h1 class="title" style="font-size:36px">一条方子，一页档案</h1>' +
        '<p class="lead" style="max-width:680px">目录里每条都连着原文、材料、助剂、工序与相近色。点开一条，可「亲自试染」直接进实验室；实验室里选中一味材料，也能回看它的古籍依据。</p>' +
        '<div class="archive-strip">' + cards + "</div>" +
        '<h3 class="sub">附　新手指南</h3>' + secs +
      "</section>";
  };

  U.achievements = function () {
    var s = YQ.store.save;
    var grid = YQ.ACHIEVEMENTS.map(function (a) {
      var got = s.achieved.indexOf(a.key) >= 0;
      return '<div class="ach' + (got ? " got" : "") + '">' +
        '<div class="seal-sq">' + a.icon + "</div>" +
        "<h4>" + a.name + "</h4>" +
        '<p>' + a.desc + "</p>" +
        '<div class="aw">' + (got ? "已得" : "未得") +
          "　铜钱 " + a.reward.coins + " · 经验 " + a.reward.exp + "</div>" +
      "</div>";
    }).join("");

    return '' +
      '<section class="view wrap" style="padding-top:26px">' +
        '<p class="eyebrow">成 就</p>' +
        '<h1 class="title" style="font-size:36px">' + s.achieved.length + " / " + YQ.ACHIEVEMENTS.length + "</h1>" +
        '<p class="lead" style="max-width:620px">每一项都对应你手上的事实：染过哪一色、交过几单、有没有问师傅。还没拿到的成就，下面都写着达成条件。</p>' +
        '<div class="ach-grid">' + grid + "</div>" +
      "</section>";
  };

  /* ---------------- 染谱 ---------------- */
  U.album = function () {
    var s = YQ.store.save;
    var rk = YQ.store.rank(s.exp), nx = YQ.store.nextRank(s.exp);

    /* 色谱墙：只列可染记载色；「制未详」与工艺档案条目不进色谱墙，原文仍见工艺录备查 */
    var tiles = YQ.RECIPES.filter(function (r) { return r.kind === "playable"; }).map(function (r) {
      var got = s.album.some(function (a) { return a.recipeId === r.id; });
      var hex = colorOfRecipe(r);
      if (got) {
        return '<figure class="tile got" data-recipe="' + r.id + '"><div class="frame"><span class="sw" style="background:' +
          hex + '"></span></div><figcaption class="nm">' + esc(shortName(r.name)) + "</figcaption></figure>";
      }
      return '<figure class="tile ghost" data-recipe="' + r.id + '"><div class="frame"><span class="sw empty"></span></div>' +
        '<figcaption class="nm">？</figcaption><span class="st">未染</span></figure>';
    }).join("");

    var playable = YQ.RECIPES.filter(function (r) { return r.kind === "playable"; });
    function handMade(a) { return a.verdict !== "gacha"; }
    var gotCount = playable.filter(function (r) {
      return s.album.some(function (a) { return a.recipeId === r.id && handMade(a); });
    }).length;
    var collectedCount = playable.filter(function (r) {
      return s.album.some(function (a) { return a.recipeId === r.id; });
    }).length;

    var marks = [5, 10, 15, 19].map(function (n) {
      return '<span class="milestone' + (gotCount >= n ? " on" : "") + '">' + n + " 色</span>";
    }).join("");

    function card(a) {
      return '<div class="album-card"><div class="sw" style="background:' + albumHex(a) + '"></div>' +
        '<div class="meta"><h4>' + esc(shortName(a.name)) + "</h4>" +
        '<div class="sm">' + esc(a.verdictLabel) + " · " + esc(a.steps.join("→") || "未排工序") + "<br>" +
          esc(a.materials.slice(0, 4).join("、")) + "</div></div></div>";
    }
    var handCards = s.album.filter(handMade).map(card).join("");
    var gachaCards = s.album.filter(function (a) { return !handMade(a); }).map(card).join("");
    var handBlock = handCards
      ? '<h3 class="sub">亲手染成</h3><div class="album-grid">' + handCards + "</div>"
      : '<h3 class="sub">亲手染成</h3><div class="empty">还没有收录。交一单相符的染方，这里就有一条。</div>';
    var gachaBlock = gachaCards
      ? '<h3 class="sub">开匣所得</h3><div class="album-grid">' + gachaCards + "</div>"
      : "";

    return '' +
      '<section class="view wrap" style="padding-top:26px">' +
        '<p class="eyebrow">我 的 染 谱</p>' +
        '<h1 class="title" style="font-size:36px">色谱墙</h1>' +
        '<p class="lead" style="max-width:660px">' + rk.name + "（经验 " + s.exp + "）· 染谱收录 " + collectedCount + " / " + playable.length +
          " 色 · 亲手染成 " + gotCount + " 色 · 成就 " + s.achieved.length + " / " + YQ.ACHIEVEMENTS.length +
          (nx ? "　距 " + nx.name + " 差 " + (nx.min - s.exp) + " 经验" : "") + "</p>" +
        '<div class="puzzle">' + tiles + "</div>" +
        '<div class="puzzle-meta"><span>每凑齐 5 / 10 / 15 / 19 色，柜上补一笔钱。</span>' + marks + "</div>" +

        handBlock + gachaBlock +

        '<div class="panel" style="margin-top:26px"><div class="panel-title"><h3>存档</h3><span class="hint">' +
          (YQ.store.usable ? "本机" : "未启用") + "</span></div>" +
          '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
            '<button class="btn sm" data-act="export">导出存档</button>' +
            '<button class="btn sm" data-act="import">导入存档</button>' +
            '<button class="btn sm" data-act="reset">清空重来</button>' +
          "</div></div>" +
      "</section>";
  };

  /* ---------------- 入门 / 史料说明 ---------------- */
  function introSection(sec, open) {
    var body = "";
    if (sec.key === "text") {
      body = '<div class="src-list">' + YQ.RECIPES.map(function (r) {
        return '<details class="src-row"><summary><span class="swatch-dot" style="background:' +
          colorOfRecipe(r) + '"></span>' + esc(r.name) + "</summary>" +
          '<p class="src">' + esc(r.src) + "</p>" +
          '<p class="sidenote">' + esc(r.note) + "</p></details>";
      }).join("") + "</div>";
    } else if (sec.key === "material") {
      body = ["dye", "liquor", "aux"].map(function (cls) {
        var info = YQ.MATERIAL_CLASS[cls];
        return '<div class="matgroup"><h4>' + info.label + '　<span class="cls">' + info.hint + "</span></h4>" +
          '<div class="matlist">' + YQ.MATERIALS.filter(function (m) { return m.cls === cls; }).map(function (m) {
            return '<div class="matrow">' + matThumb(m.name) + "<div><b>" + esc(m.name) + "</b>" +
              "<span>" + esc(m.note) + "</span></div></div>";
          }).join("") + "</div></div>";
      }).join("");
    } else if (sec.key === "mix") {
      body = '<div class="mixlist">' + YQ.RECIPES.filter(function (r) { return r.kind === "playable"; }).map(function (r) {
        var c = r.combos[0] || { dyes: [], liquors: [], aux: [] };
        var chain = [].concat(c.dyes, c.liquors, c.aux).join(" + ");
        return '<div class="mixrow"><span class="chipc" style="background:' + colorOfRecipe(r) + '"></span>' +
          "<div><b>" + esc(r.name) + "</b><span>" + esc(chain) + "　→　" +
          r.steps.map(function (s) { return s.v; }).join(" · ") + "</span></div></div>";
      }).join("") + "</div>";
    } else if (sec.key === "process") {
      body = '<div class="verblist">' + YQ.PROCESSES.map(function (p) {
        return '<div class="verbrow"><b>' + esc(p.v) + "</b><span>" + esc(p.def) + "</span>" +
          '<i class="dim">' + esc(p.note) + "</i></div>";
      }).join("") + "</div>";
    } else if (sec.key === "meaning") {
      body = '<div class="cardlist">' + (sec.cards || []).map(function (cd) {
        return '<div class="notecard"><h4>' + esc(cd.title) + "</h4><p>" + esc(cd.text) + "</p></div>";
      }).join("") + "</div>";
    }
    return '<details class="intro-sec" data-sec="' + sec.key + '" ' + (open ? "open" : "") + '><summary>' +
      '<span class="no">' + sec.no + '</span><span class="nm">' + sec.name + "</span>" +
      '<span class="hint">' + sec.hint + "</span></summary>" +
      '<div class="intro-body"><p class="lead2">' + sec.lead + "</p>" + body +
      '<p class="sidenote">' + sec.closing + "</p></div></details>";
  }

  U.readbar = function () {
    var s = YQ.store.save;
    var read = s.introRead || [];
    var total = YQ.INTRO.sections.length;
    var done = YQ.INTRO.sections.filter(function (x) { return read.indexOf(x.key) >= 0; }).length;
    return '<span>已读 ' + done + " / " + total + "</span>" +
      '<span class="readdots">' + YQ.INTRO.sections.map(function (x) {
        return '<i class="' + (read.indexOf(x.key) >= 0 ? "on" : "") + '"></i>';
      }).join("") + "</span>" +
      '<button class="btn sm primary" data-act="introDone"' +
      (s.introSeen || done < total ? " disabled" : "") + ">" +
      (s.introSeen ? "已收入史料说明" : done < total ? "读完指南即可收入" : "收入史料说明") + "</button>";
  };

  U.intro = function () {
    var s = YQ.store.save;
    var read = s.introRead || [];
    var secs = YQ.INTRO.sections.map(function (sec) {
      var open = read.indexOf(sec.key) < 0;
      return introSection(sec, open);
    }).join("");

    return '' +
      '<section class="view wrap" style="padding-top:26px">' +
        '<p class="eyebrow">指 南</p>' +
        '<h1 class="title" style="font-size:36px">' + YQ.INTRO.title + "</h1>" +
        '<p class="lead" style="max-width:660px">' + YQ.INTRO.lead + "</p>" +
        '<div class="readbar">' + U.readbar() + "</div>" +
        '<div class="intro-strip">' + secs + "</div>" +
      "</section>";
  };

  U.about = function () {
    var ab = YQ.COPY.about;
    var blocks = ab.blocks.map(function (b) {
      return '<h3 class="sub">' + b.h + '</h3><p style="font-size:15px;color:var(--ink-soft)">' + b.p + "</p>";
    }).join("");
    var secs = YQ.INTRO.sections.map(function (sec, i) { return introSection(sec, i === 0); }).join("");
    var s = YQ.store.save;
    var appendix = s.introSeen
      ? '<h3 class="sub">附　新手指南（原样收录）</h3>' +
        '<p class="sidenote" style="margin:0 0 10px">指南已收入本页。原文、材料、配色、工艺、色义，与「新手指南」页同一份文本。</p>' +
        secs
      : '<h3 class="sub">附　新手指南</h3>' +
        '<p style="font-size:14px;color:var(--ink-soft)">指南还留在指南页上，没有收进这里。读一遍，在指南页点「收入史料说明」。</p>' +
        '<a class="btn sm" href="#/intro">去新手指南</a>';

    return '' +
      '<section class="view wrap" style="padding-top:26px">' +
        '<p class="eyebrow">方 法 页</p>' +
        '<h1 class="title" style="font-size:36px">史料说明</h1>' +
        '<p class="lead" style="max-width:680px">' + ab.lead + "</p>" +
        blocks +
        appendix +
      "</section>";
  };

  /* ---------------- 开匣 / 补料 ---------------- */
  /* 档案 / 待考条目详情（染谱里点开） */
  U.recipeBody = function (r) {
    var EV = { direct: "", inferred: "整理者释", unverified: "待核" };
    var evCls = r.ev || "direct";
    var c = (r.combos && r.combos[0]) || { dyes: [], liquors: [], aux: [] };
    var dyes = c.dyes || [], liquors = c.liquors || [], aux = c.aux || [];
    var steps = (r.steps || []).length
      ? '<div class="basis"><div class="rows">' + r.steps.map(function (s, i) {
          return '<div class="row"><span class="k">第' + (i + 1) + "步</span><span class=\"v\">" +
            esc(s.v) + (s.o ? "　·　" + esc(s.o) : "") + "</span></div>";
        }).join("") + "</div></div>"
      : "";

    var noteRow = r.note
      ? '<div class="basis"><div class="rows"><div class="row"><span class="k">按语</span><span class="v">' + esc(r.note) + "</span></div></div></div>"
      : "";

    var close = YQ.RECIPES.filter(function (x) {
      return x.id !== r.id && x.kind === "playable" && familyKey(x) === familyKey(r);
    }).slice(0, 4);
    var closeRow = close.length
      ? '<div class="row"><span class="k">相近色</span><span class="v">' +
        close.map(function (x) { return esc(shortName(x.name)); }).join("、") + "</span></div>"
      : "";
    var plantRow = dyes.length
      ? '<div class="row"><span class="k">相关植物</span><span class="v">' + matChips(dyes) + "</span></div>"
      : "";
    var cultureRow = r.culture
      ? '<div class="row"><span class="k">服饰文化</span><span class="v">' + esc(r.culture) + "</span></div>"
      : "";

    var evBadge = EV[evCls] ? '<div class="ev ' + evCls + '">' + EV[evCls] + "</div>" : "";
    return evBadge +
      '<p class="src">“' + esc(r.src) + "”</p>" +
      '<p class="dim" style="font-size:12px">' + esc(r.loc || "") + "</p>" +
      '<div class="basis"><div class="rows">' +
        '<div class="row"><span class="k">染料</span><span class="v">' + (dyes.length ? matChips(dyes) : "—") + "</span></div>" +
        '<div class="row"><span class="k">染液</span><span class="v">' + (liquors.length ? matChips(liquors) : "—") + "</span></div>" +
        '<div class="row"><span class="k">助剂</span><span class="v">' + (aux.length ? matChips(aux) : "—") + "</span></div>" +
        closeRow + plantRow + cultureRow +
      "</div></div>" +
      steps +
      noteRow +
      (r.kind === "playable"
        ? '<div class="hint-actions"><button class="btn sm primary" data-act="prefill" data-recipe="' + r.id + '">亲自试染</button></div>'
        : "");
  };

  /* 开匣：从染谱尚未收录的可染之色里摇一色；已齐池或摇到重复，柜上退钱 */
  U.drawColor = function () {
    var s = YQ.store.save;
    var pool = YQ.RECIPES.filter(function (r) {
      return r.kind === "playable" && !s.album.some(function (a) { return a.recipeId === r.id; });
    });
    if (!pool.length) return { dup: true, refund: 20, all: true };
    if (Math.random() < 0.18) return { dup: true, refund: 20 };
    var r = pool[Math.floor(Math.random() * pool.length)];
    return { recipe: r };
  };
})();
