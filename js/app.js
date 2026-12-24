/* ============================================================
   路由与交互（v2）
   #/home #/shop #/orders #/workshop #/lab/:id #/result #/album #/archive #/achievements
   ============================================================ */
window.YQ = window.YQ || {};

(function () {
  var U = YQ.ui;
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  };
  var viewEl, sheetEl, toastEl, navEl;

  var NAV = [
    ["orders", "订单簿"],
    ["shop", "染坊"],
    ["workshop", "成衣工坊"],
    ["market", "市肆"],
    ["album", "染谱"],
    ["archive", "工艺录"],
    ["achievements", "成就"]
  ];

  function route() {
    var h = location.hash.replace(/^#\/?/, "");
    var parts = h.split("?")[0].split("/");
    var name = parts[0] || "home";
    var arg = parts[1] ? decodeURIComponent(parts[1]) : null;
    var q = h.indexOf("?") >= 0 ? h.slice(h.indexOf("?") + 1) : "";

    if (name === "orders") {
      var m = /f=([a-z]+)/.exec(q);
      return { name: name, html: U.orders(m ? m[1] : null) };
    }
    if (name === "lab") return { name: name, html: U.lab(arg || "free") };
    if (name === "result") return { name: name, html: U.resultView() };
    if (name === "shop") return { name: name, html: U.shop() };
    if (name === "workshop") return { name: name, html: U.workshop() };
    if (name === "market") return { name: name, html: U.market() };
    if (name === "album") return { name: name, html: U.album() };
    if (name === "archive") return { name: name, html: U.archive() };
    if (name === "achievements") return { name: name, html: U.achievements() };
    if (name === "about") return { name: name, html: U.about() };
    if (name === "intro") return { name: name, html: U.intro() };
    return { name: "home", html: U.home() };
  }

  function topbar() {
    var s = YQ.store.save;
    var rk = YQ.store.rank(s.exp);
    return '<a class="brand" href="#/home"><span class="seal" aria-hidden="true"></span>' +
      '<span class="name">觀色</span></a>' +
      '<div class="stats">' +
        '<span class="stat">' + rk.name + "</span>" +
        '<span class="stat">铜钱 <b>' + s.coins + "</b></span>" +
        '<span class="stat">染谱 <b>' + s.album.length + "</b></span>" +
      "</div>";
  }

  function sidebar(name) {
    var items = NAV.map(function (n) {
      var on = name === n[0] || (name === "lab" && n[0] === "orders") || (name === "result" && n[0] === "shop");
      return '<a href="#/' + n[0] + '" class="' + (on ? "on" : "") + '">' + n[1] + "</a>";
    }).join("");
    var s = YQ.store.save;
    return '<div class="side-inner">' + items +
      '<div class="side-stats"><span>单 ' + s.done.length + "</span><span>成 " + s.achieved.length + "</span></div>" +
      '<div class="side-rule"></div>' +
      '<a class="side-extra" href="#/lab/free">染色实验室</a>' +
    "</div>";
  }

  var lastRoute = "";
  function render() {
    var r = route();
    viewEl.innerHTML = r.html;
    document.getElementById("topbar").innerHTML = topbar();
    navEl.innerHTML = sidebar(r.name);
    document.body.classList.toggle("is-home", r.name === "home");
    document.body.classList.remove("route-home", "route-shop", "route-orders", "route-market", "route-workshop", "route-album", "route-archive", "route-achievements", "route-lab", "route-result", "route-about", "route-intro");
    document.body.classList.add("route-" + r.name);
    /* 只在换页面时回顶；实验室里取料、问提示等原地刷新，保持当前滚动位置 */
    var routeKey = r.name + ":" + (location.hash || "");
    if (routeKey !== lastRoute) {
      lastRoute = routeKey;
      closeSheet();
      window.scrollTo(0, 0);
    }
  }

  /* ---------------- 弹层 / 提示 ---------------- */
  function sheet(title, body) {
    sheetEl.innerHTML = '<div class="sheet"><button class="close" data-close="1" aria-label="收起">×</button>' +
      "<h3>" + title + '</h3><div class="sheet-body">' + body + "</div></div>";
    sheetEl.classList.add("on");
  }
  function closeSheet() { sheetEl.classList.remove("on"); sheetEl.innerHTML = ""; }

  var toastTimer = null;
  function toast(html) {
    toastEl.innerHTML = html;
    toastEl.classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("on"); }, 3600);
  }
  YQ.app = YQ.app || {};
  YQ.app.toast = toast;

  /* ---------------- 实验室 ---------------- */
  function labState() { return U.labState(); }

  function persist() { U.persistDraft(); }

  function toggleMaterial(name) {
    var st = labState();
    var order = st.order;
    if (order && order.stockout === name && YQ.store.stockExtra(name) === 0) {
      var m = YQ.getMaterial(name);
      var price = m.cost * 3;
      sheet("这一味断货了",
        "<p>库房里「" + name + "」见底。要接这单，得先补一件。</p>" +
        '<p class="dim" style="font-size:13px">补货 ' + price + " 文。补了以后这一味就能用。</p>" +
        '<div style="display:flex;gap:10px;margin-top:14px">' +
          '<button class="btn" data-close="1">不补，换一味</button>' +
          '<button class="btn primary" data-buy="' + name + '" data-price="' + price + '">补货 · ' + price + " 文</button>" +
        "</div>");
      return;
    }
    var i = st.attempt.materials.indexOf(name);
    if (i >= 0) st.attempt.materials.splice(i, 1);
    else st.attempt.materials.push(name);
    persist();
  }

  function sample() {
    var a = labState().attempt;
    var c = YQ.color.preview(a);
    var dots = a.materials.map(function (n) { return n; }).join("、") || "空缸";
    sheet("小样",
      '<div style="display:flex;gap:18px;align-items:flex-start;flex-wrap:wrap">' +
        '<div style="width:120px;height:120px;border:1px solid var(--line);background:' + c.hex + '"></div>' +
        '<div style="flex:1;min-width:220px;font-size:14px;line-height:1.9">' +
          "<div>料：" + dots + "</div>" +
          "<div>浸染深度：<span class='mono'>" + c.params.depth + "</span>　上色：<span class='mono'>" + c.params.strength + "</span></div>" +
          "<div class='dim' style='font-size:12px'>小样只给方向：深浅、色偏可以看；这一方对不对，要等正染按原文核对。</div>" +
        "</div>" +
      "</div>");
  }

  function dye() {
    var L = labState(), a = L.attempt;
    if (!a.materials.length && !a.steps.length) {
      sheet("还差两头", "<p>料没取，工序也没排。缸里现在是清水。</p>");
      return;
    }
    if (!a.steps.length) {
      sheet("工序还空着", "<p>光把料丢进缸里不算一步。去下面点动词：原文用什么词，你就点什么词。</p>");
      return;
    }
    U.makeResult(L.order, a);
    location.hash = "#/result";
    render();
  }

  function importSave() {
    sheet("导入存档",
      '<p style="font-size:13px;color:var(--ink-soft)">粘贴之前导出的存档文本；版本不符会被退回。</p>' +
      '<textarea class="ta" id="importTa" placeholder="粘贴 JSON 存档"></textarea>' +
      '<div style="display:flex;gap:10px;margin-top:14px">' +
        '<button class="btn" data-close="1">取消</button>' +
        '<button class="btn primary" data-act="doImport">读入存档</button></div>');
  }

  function doImport() {
    var ta = document.getElementById("importTa");
    var txt = ta ? ta.value.trim() : "";
    if (!txt) { toast("存档是空的"); return; }
    var o;
    try { o = JSON.parse(txt); } catch (e) { toast("这段文本不是有效的存档"); return; }
    if (!YQ.store.importSave(o)) { toast("版本不符，读不进去"); return; }
    closeSheet();
    toast("存档已读入");
    render();
  }

  function gacha() {
    var s = YQ.store.save;
    if (s.coins < 40) { sheet("钱不够", "<p>开一匣要 40 文。先交一单。</p>"); return; }
    YQ.store.spend(40);
    s.gacha = (s.gacha || 0) + 1;
    var out = U.drawColor();
    if (out.dup) {
      YQ.store.earn({ coins: out.refund });
      YQ.store.persist();
      sheet("匣中是旧色",
        "<p>" + (out.all ? "能抽的颜色你都收齐了。" : "翻出来的是染谱里已有的颜色。") +
        "柜上退你 " + out.refund + " 文。</p>" +
        '<div style="display:flex;gap:10px;margin-top:14px">' +
        '<button class="btn" data-close="1">收着</button>' +
        '<button class="btn primary" data-act="gacha">再开一匣</button></div>');
      return;
    }
    var r = out.recipe;
    var combo = r.combos[0] || { dyes: [], liquors: [], aux: [] };
    YQ.store.addAlbum({
      name: r.name,
      recipeId: r.id,
      hex: r.hex || null,
      hue: YQ.color.hex2hsl(U.colorOfRecipe(r)).h,
      verdict: "gacha",
      verdictLabel: "开匣所得",
      materials: [].concat(combo.dyes || [], combo.liquors || [], combo.aux || []),
      steps: (r.steps || []).map(function (x) { return x.v; }),
      note: r.note
    });
    sheet("开匣 · 得一色",
      '<div class="shard-card"><span class="swatch-dot" style="background:' +
        U.colorOfRecipe(r) + '"></span>' +
        "<h4>" + esc(r.name) + "</h4>" +
        '<p class="src">' + esc(r.src) + "</p>" +
        '<p class="sidenote">' + esc(r.note) + "</p></div>" +
      '<div style="display:flex;gap:10px;margin-top:14px">' +
        '<a class="btn" href="#/album" data-close="1">去染谱看</a>' +
        '<button class="btn primary" data-act="gacha">再开一匣</button></div>');
    U.checkAchievements();
    render();
  }

  function buy(name, price) {
    if (!YQ.store.spend(price)) { sheet("钱不够", "<p>这一件要 " + price + " 文。</p>"); return; }
    var s = YQ.store.save;
    s.extra[name] = (s.extra[name] || 0) + 1;
    YQ.store.persist();
    closeSheet();
    toast("补到「" + name + "」一件");
    render();
  }

  function buyMaterial(name) {
    if (!YQ.store.buyMaterial(name)) { toast("钱不够，先交一单或去铺面寄卖"); return; }
    toast("买入「" + name + "」一件");
    render();
  }

  function sellGarment(t) {
    if (YQ.store.rankIndex(YQ.store.save.exp) < 2) { toast("升至「染工」后才可寄卖成衣"); return; }
    var g = U.garments()[+t.getAttribute("data-sell")];
    var a = YQ.store.save.album[+t.getAttribute("data-color")];
    var price = +t.getAttribute("data-price");
    if (!g || !a) return;
    var entry = { key: g.key, name: a.name, color: U.albumHex(a), recipeId: a.recipeId || null, price: price };
    if (!YQ.store.addSold(entry)) { toast("这一件已经裁过"); return; }
    YQ.store.earn({ coins: price });
    toast("成衣卖出 +" + price + " 文");
    render();
  }

  function introDone() {
    var s = YQ.store.save;
    if (s.introSeen) return;
    s.introSeen = true;
    YQ.store.earn({ coins: 30, exp: 20 });
    YQ.store.persist();
    toast("指南已收入史料说明　铜钱+30　经验+20");
    render();
  }

  function nextDay() {
    var r = YQ.store.nextDay();
    var lines = ["第 " + r.day + " 日开坊 · 新单已派到案上"];
    if (r.consumed) lines.push("次耗 " + r.consumed + " 件");
    if (r.fameDelta > 0) lines.push("声望 +1");
    else if (r.fameDelta < 0) lines.push("声望 -1");
    toast(lines.join("　·　"));
    render();
  }

  /* ---------------- 事件 ---------------- */
  function bind() {
    document.addEventListener("click", function (e) {
      if (e.target.closest && e.target.closest(".intro-sec summary")) return markRead(e.target);

      var t = e.target.closest("[data-mat],[data-verb],[data-del],[data-substrate],[data-act],[data-quiz],[data-order],[data-f],[data-close],[data-buy],[data-recipe],[data-nav],[data-garment],[data-color],[data-buy-mat],[data-sell]");
      if (!t) return;

      if (t.hasAttribute("data-close")) return closeSheet();

      if (t.hasAttribute("data-nav")) {
        var nav = t.getAttribute("data-nav");
        if (location.hash !== "#/" + nav) location.hash = "#/" + nav;
        else render();
        return;
      }

      if (t.hasAttribute("data-garment")) {
        if (t.getAttribute("data-locked") === "1") {
          var g = U.garments()[+t.getAttribute("data-garment")];
          return sheet("款式还没解锁", "<p>这一款要升到「" + YQ.store.ranks[g.tier].name + "」才在成衣坊开张；先去染坊交单攒经验。</p>");
        }
        U.wsSet("g", +t.getAttribute("data-garment")); return render();
      }
      if (t.hasAttribute("data-sell")) return sellGarment(t);
      if (t.hasAttribute("data-color")) { U.wsSet("c", +t.getAttribute("data-color")); return render(); }

      if (t.hasAttribute("data-recipe") && t.getAttribute("data-act") !== "prefill") {
        var r = YQ.RECIPE_BY_ID[t.getAttribute("data-recipe")];
        if (r) sheet(r.name, U.recipeBody(r));
        return;
      }

      if (t.hasAttribute("data-buy")) {
        return buy(t.getAttribute("data-buy"), +t.getAttribute("data-price"));
      }

      if (t.hasAttribute("data-buy-mat")) return buyMaterial(t.getAttribute("data-buy-mat"));

      if (t.hasAttribute("data-mat")) { toggleMaterial(t.getAttribute("data-mat")); return render(); }

      if (t.hasAttribute("data-verb")) {
        var L = labState();
        if (!L.order) return;
        L.attempt.steps.push({ v: t.getAttribute("data-verb"), o: "" });
        persist(); return render();
      }

      if (t.hasAttribute("data-del")) {
        labState().attempt.steps.splice(+t.getAttribute("data-del"), 1);
        persist(); return render();
      }

      if (t.hasAttribute("data-substrate")) {
        labState().attempt.substrate = t.getAttribute("data-substrate");
        persist(); return render();
      }

      if (t.hasAttribute("data-f")) {
        location.hash = "#/orders?f=" + t.getAttribute("data-f");
        return render();
      }

      if (t.hasAttribute("data-order")) {
        if (t.getAttribute("data-locked") === "1") {
          return sheet("这一单还不派给你",
            "<p>这一单要更高的等级才派得出：先把手上的单做顺、把经验攒上去，到了相应等次，掌染才会把它递到你手上。</p>" +
            '<p class="dim" style="font-size:12px">等级按经验提升，不是看声望。</p>');
        }
        location.hash = "#/lab/" + t.getAttribute("data-order");
        return;
      }

      if (t.hasAttribute("data-quiz")) {
        U.answerQuiz(+t.getAttribute("data-quiz"));
        return render();
      }

      var act = t.getAttribute("data-act");
      if (act === "sample") return sample();
      if (act === "undo") {
        var S = labState();
        if (S.attempt.steps.length) S.attempt.steps.pop();
        else S.attempt.materials.pop();
        persist(); return render();
      }
      if (act === "dye") return dye();
      if (act === "prefill") {
        U.prefillLab(t.getAttribute("data-recipe"));
        closeSheet();
        if (location.hash !== "#/lab/free") location.hash = "#/lab/free";
        else render();
        return;
      }
      if (act === "hint") {
        YQ.store.raiseHint(labState().order.id);
        return render();
      }
      if (act === "gacha") return gacha();
      if (act === "nextDay") return nextDay();
      if (act === "rerollOrders") { YQ.store.rerollOrders(); toast("日常单已重新派到案上"); return render(); }
      if (act === "import") return importSave();
      if (act === "doImport") return doImport();
      if (act === "introDone") return introDone();
      if (act === "keep") { U.keep(); return; }
      if (act === "export") {
        sheet("存档", '<p style="font-size:13px;color:var(--ink-soft)">复制下面这段，粘到文本文件里即可。</p>' +
          '<textarea class="ta" readonly>' + JSON.stringify(YQ.store.save, null, 2).replace(/</g, "&lt;") + "</textarea>");
        return;
      }
      if (act === "reset") {
        sheet("清空重来", "<p>染谱、成就、等级、已交的单子都会清掉，这一条不可退回。</p>" +
          '<div style="display:flex;gap:10px;margin-top:14px">' +
          '<button class="btn" data-close="1">算了</button>' +
          '<button class="btn primary" id="doReset">清空</button></div>');
        var b = document.getElementById("doReset");
        if (b) b.addEventListener("click", function () {
          YQ.store.reset();
          closeSheet();
          location.hash = "#/archive";
          render();
        });
      }
    });

    /* 指南页：用户点开一节，才算读过（程序渲染的展开不计入） */
    function markRead(el) {
      var d = el.closest(".intro-sec");
      if (!d) return;
      var key = d.getAttribute("data-sec");
      if (!key) return;
      var s = YQ.store.save;
      if (s.introRead.indexOf(key) < 0) {
        s.introRead.push(key);
        YQ.store.persist();
        var bar = document.querySelector(".readbar");
        if (bar) bar.innerHTML = U.readbar();
      }
    }

    sheetEl.addEventListener("click", function (e) {
      if (e.target === sheetEl) closeSheet();
    });

    window.addEventListener("hashchange", render);
    window.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeSheet();
    });
  }

  /* ---------------- 启动 ---------------- */
  function boot() {
    viewEl = document.getElementById("view");
    sheetEl = document.getElementById("sheet");
    toastEl = document.getElementById("toast");
    navEl = document.getElementById("side");
    YQ.store.load();
    bind();
    render();
    U.checkAchievements();
  }

  YQ.app = { render: render, boot: boot, toast: toast };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
