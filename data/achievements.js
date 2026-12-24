/* ============================================================
   成就
   check(save) 返回是否达成；判定只看存档里的事实，不猜。
   ============================================================ */
window.YQ = window.YQ || {};

(function () {
  function handMade(a) { return a.verdict !== "gacha"; }
  function hasRecipe(save, id) {
    return save.album.some(function (a) { return a.recipeId === id && handMade(a); });
  }
  function countHue(save, pred) {
    return save.album.filter(function (a) {
      if (!handMade(a)) return false;
      var r = a.recipeId ? YQ.RECIPE_BY_ID[a.recipeId] : null;
      var h = a.hue;
      return pred(h, r);
    }).length;
  }

  YQ.ACHIEVEMENTS = [
    {
      key: "a_purple", name: "紫气东来", icon: "紫",
      desc: "把「紫色」从苏木与青矾里染出来，收进染谱。",
      reward: { coins: 60, exp: 30, fame: 1 },
      check: function (s) { return hasRecipe(s, "r_purple"); }
    },
    {
      key: "a_sky", name: "天水碧", icon: "青",
      desc: "收录天青或天蓝——同一缸靛，深浅在次第。",
      reward: { coins: 60, exp: 30, fame: 1 },
      check: function (s) { return hasRecipe(s, "r_tianqing") || hasRecipe(s, "r_putaoqing"); }
    },
    {
      key: "a_gold", name: "金玉其相", icon: "黄",
      desc: "金黄与象牙，一深一浅，都进染谱。",
      reward: { coins: 90, exp: 40, fame: 2 },
      check: function (s) { return hasRecipe(s, "r_jinhuang") && hasRecipe(s, "r_xiangya"); }
    },
    {
      key: "a_blue", name: "青出于蓝", icon: "蓝",
      desc: "三条蓝——翠蓝、天青、葡萄青——都自己染过。",
      reward: { coins: 120, exp: 50, fame: 2 },
      check: function (s) { return hasRecipe(s, "r_cuilan") && hasRecipe(s, "r_tianqing") && hasRecipe(s, "r_putaoqing"); }
    },
    {
      key: "a_red", name: "万紫千红", icon: "红",
      desc: "大红、莲红、木红、紫，四色齐备。",
      reward: { coins: 140, exp: 60, fame: 3 },
      check: function (s) {
        return hasRecipe(s, "r_dahong") && hasRecipe(s, "r_pink") &&
               hasRecipe(s, "r_muhong") && hasRecipe(s, "r_purple");
      }
    },
    {
      key: "a_first", name: "第一匹", icon: "初",
      desc: "交出手上第一单。",
      reward: { coins: 40, exp: 20, fame: 0 },
      check: function (s) { return s.stats.orders >= 1; }
    },
    {
      key: "a_exact", name: "一毫不差", icon: "准",
      desc: "第一次把材料与次序都对上原文。",
      reward: { coins: 50, exp: 30, fame: 1 },
      check: function (s) { return s.stats.exact >= 1; }
    },
    {
      key: "a_five", name: "染手成方", icon: "熟",
      desc: "五单相符。手熟了，眼睛才看得见差在哪一步。",
      reward: { coins: 120, exp: 60, fame: 2 },
      check: function (s) { return s.stats.exact >= 5; }
    },
    {
      key: "a_nohint", name: "不借他手", icon: "独",
      desc: "三单相符，且一次没问师傅。",
      reward: { coins: 100, exp: 50, fame: 2 },
      check: function (s) { return s.stats.noHintExact >= 3; }
    },
    {
      key: "a_seven", name: "七色成章", icon: "七",
      desc: "亲手染成满七条。",
      reward: { coins: 90, exp: 40, fame: 1 },
      check: function (s) { return s.album.filter(handMade).length >= 7; }
    },
    {
      key: "a_all", name: "觀色", icon: "满",
      desc: "十九条可染之色，全部亲手染出。",
      reward: { coins: 400, exp: 200, fame: 8 },
      check: function (s) {
        var ids = s.album.filter(handMade).map(function (a) { return a.recipeId; }).filter(Boolean);
        var n = YQ.RECIPES.filter(function (r) {
          return r.kind === "playable" && ids.indexOf(r.id) >= 0;
        }).length;
        return n >= 19;
      }
    },
    {
      key: "a_master", name: "青溪坊主", icon: "掌",
      desc: "做到掌染。",
      reward: { coins: 200, exp: 0, fame: 5 },
      check: function (s) { return s.exp >= 640; }
    },
    {
      key: "a_hint", name: "问到底", icon: "问",
      desc: "有一单，你连着问师傅问到第三级。问清楚，也是本事。",
      reward: { coins: 30, exp: 20, fame: 0 },
      check: function (s) {
        return Object.keys(s.hints || {}).some(function (k) { return s.hints[k] >= 3; });
      }
    }
  ];

  YQ.ACH_BY_KEY = {};
  YQ.ACHIEVEMENTS.forEach(function (a) { YQ.ACH_BY_KEY[a.key] = a; });
})();
