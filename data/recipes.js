/* ============================================================
   配方数据（21 条）
   来源：宋应星《天工开物》卷中〈诸色质料〉（1637）
   说明：所有条目均为网络转录本，尚未与指定版本逐字校核，
        故核验状态统一为「转录待校」，界面以 direct + 待校 提示。
   字段：
     combos  原文并列的若干可行材料组合（如「或稻稿灰代碱」）
     steps   工序序列，v 为原文动词（尽量保留原文用词）
     sim     屏幕色的模拟参数（h 色相 / s 饱和 / l 明度），标 simulated
   ============================================================ */
window.YQ = window.YQ || {};

YQ.RECIPES = [
  {
    id: "r_dahong",
    name: "大红色",
    kind: "playable",
    src: "大红色、（其质红花饼一味，用乌梅水煎出。又用碱水澄数次，或稻稿灰代碱，功用亦同。澄得多次，色则鲜甚。）",
    loc: "《天工开物》〈诸色质料〉",
    ev: "direct",
    hex: "#C23B22",
    sim: { h: 8, s: 72, l: 44 },
    combos: [{ dyes: ["红花饼"], liquors: ["乌梅水"], aux: ["碱水"] },
             { dyes: ["红花饼"], liquors: ["乌梅水"], aux: ["稻稿灰"] }],
    steps: [{ v: "煎水染", o: "红花饼·乌梅水" }, { v: "澄", o: "碱水" }],
    culture: "红为吉服婚嫁之色；历代条令对品官、士庶所用红深有别，此条仅作染方记录，不作服色示范。",
    note: "原文「澄数次」「澄得多次」是概数，未给遍数与深浅；本坊以一道「澄」代表该工序，不模拟重复遍数。"
  },
  {
    id: "r_pink",
    name: "莲红／桃红／银红／水红",
    alias: ["莲红", "桃红", "银红", "水红"],
    kind: "playable",
    src: "莲红、桃红色，银红、水红色、（以上质亦红花饼一味，浅深分两加减而成。是四色皆非黄茧丝所可为，必用白丝方现。）",
    loc: "《天工开物》〈诸色质料〉",
    ev: "direct",
    hex: null,
    sim: { h: 355, s: 58, l: 64 },
    combos: [{ dyes: ["红花饼"], liquors: [], aux: [] }],
    steps: [{ v: "煎水染", o: "红花饼" }],
    substrate: "白丝",
    culture: "桃红、水红一类浅红，多用于妇人常服与年节；服色条文随身份、场合有别，此条仅作染方记录。",
    note: "原文只说明「分两加减」与「必用白丝方现」，未给每色剂量。底材为前置条件。"
  },
  {
    id: "r_muhong",
    name: "木红色",
    kind: "playable",
    src: "木红色、（用苏木煎水，入明矾、棓子。）",
    loc: "《天工开物》〈诸色质料〉",
    ev: "direct",
    hex: "#A63A2E",
    sim: { h: 8, s: 55, l: 41 },
    combos: [{ dyes: ["苏木"], liquors: [], aux: ["明矾", "棓子"] }],
    steps: [{ v: "煎水染", o: "苏木" }, { v: "入", o: "明矾、棓子" }],
    culture: "木红偏深，介于常服与吉服之间；所用身份、场合历代条令不同，此条仅作染方记录，不作服色示范。",
    note: "棓子为助剂；缺一味只算材料偏差。"
  },
  {
    id: "r_purple",
    name: "紫色",
    kind: "playable",
    src: "紫色、（苏木为地，青矾尚之。）",
    loc: "《天工开物》〈诸色质料〉",
    ev: "direct",
    hex: "#4A2B4D",
    sim: { h: 291, s: 28, l: 24 },
    combos: [{ dyes: ["苏木"], liquors: [], aux: ["青矾"] }],
    steps: [{ v: "煎水染", o: "苏木为地" }, { v: "盖", o: "青矾" }],
    culture: "紫在古籍中常与贵近、道冠服饰相系，历代条令有出入；此条仅作染方记录，不作服色示范。"
  },
  {
    id: "r_zhehuang",
    name: "赭黄色",
    kind: "norecipe",
    src: "赭黄色、（制未详。）",
    loc: "《天工开物》〈诸色质料〉",
    ev: "direct",
    hex: null,
    sim: { h: 28, s: 36, l: 44 },
    combos: [],
    steps: [],
    note: "色名有载、制法未详。保留条目，不进配方匹配池。"
  },
  {
    id: "r_ehuang",
    name: "鹅黄色",
    kind: "playable",
    src: "鹅黄色、（黄蘖煎水染，靛水盖上。）",
    loc: "《天工开物》〈诸色质料〉",
    ev: "direct",
    hex: "#E8D5A3",
    sim: { h: 44, s: 57, l: 77 },
    combos: [{ dyes: ["黄蘖"], liquors: ["靛水"], aux: [] }],
    steps: [{ v: "煎水染", o: "黄蘖" }, { v: "盖", o: "靛水" }],
    culture: "黄色近尊，明黄一类为服制所限；鹅黄浅淡，仍属黄系，此条仅作染方记录，不作服色示范。",
    note: "黄蘖煎水为底，靛水盖上，先后为序。"
  },
  {
    id: "r_jinhuang",
    name: "金黄色",
    kind: "playable",
    src: "金黄色、（芦木煎水染，复用麻稿灰淋，碱水漂。）",
    loc: "《天工开物》〈诸色质料〉",
    ev: "direct",
    hex: "#C99A2E",
    sim: { h: 42, s: 63, l: 48 },
    combos: [{ dyes: ["芦木"], liquors: [], aux: ["麻稿灰", "碱水"] }],
    steps: [{ v: "煎水染", o: "芦木" }, { v: "淋", o: "麻稿灰" }, { v: "漂", o: "碱水" }],
    culture: "明黄一类为服色所限，民间裳服不得僭用；此条仅作染方记录，不作服色示范。",
    note: "芦木煎水为底，麻稿灰淋、碱水漂，三步不可缺。"
  },
  {
    id: "r_chahu",
    name: "茶褐色",
    kind: "playable",
    src: "茶褐色、（莲子壳煎水染，复用青矾水盖。）",
    loc: "《天工开物》〈诸色质料〉",
    ev: "direct",
    hex: "#5C3A21",
    sim: { h: 25, s: 47, l: 24 },
    combos: [{ dyes: ["莲子壳"], liquors: ["青矾水"], aux: [] }],
    steps: [{ v: "煎水染", o: "莲子壳" }, { v: "盖", o: "青矾水" }]
  },
  {
    id: "r_guanglv",
    name: "大红官绿色",
    kind: "playable",
    src: "大红官绿色、（槐花煎水染，蓝淀盖，浅深皆用明矾。）",
    loc: "《天工开物》〈诸色质料〉",
    ev: "direct",
    hex: null,
    sim: { h: 104, s: 25, l: 36 },
    combos: [{ dyes: ["槐花"], liquors: ["蓝淀"], aux: ["明矾"] }],
    steps: [{ v: "煎水染", o: "槐花" }, { v: "盖", o: "蓝淀" }, { v: "入", o: "明矾" }],
    note: "原文连写为一名，不擅拆作两个配方。"
  },
  {
    id: "r_doulu",
    name: "豆绿色",
    kind: "playable",
    src: "豆绿色、（黄蘖水染，靛水盖。今用小叶苋蓝煎水盖者，名草豆绿，色甚鲜。）",
    loc: "《天工开物》〈诸色质料〉",
    ev: "direct",
    hex: "#7A8B5C",
    sim: { h: 78, s: 21, l: 45 },
    combos: [{ dyes: ["黄蘖"], liquors: ["靛水"], aux: [] },
             { dyes: ["黄蘖"], liquors: ["苋蓝煎液"], aux: [] }],
    steps: [{ v: "煎水染", o: "黄蘖" }, { v: "盖", o: "靛水／苋蓝煎液" }],
    note: "另记「草豆绿」为小叶苋蓝煎水盖，作为并列路线保留。"
  },
  {
    id: "r_youlu",
    name: "油绿色",
    kind: "playable",
    src: "油绿色、（槐花薄染，青矾盖。）",
    loc: "《天工开物》〈诸色质料〉",
    ev: "direct",
    hex: "#5A6B3B",
    sim: { h: 84, s: 29, l: 32 },
    combos: [{ dyes: ["槐花"], liquors: [], aux: ["青矾"] }],
    steps: [{ v: "薄染", o: "槐花" }, { v: "盖", o: "青矾" }],
    note: "「薄染」是原文关键词，不可改成浓染；此为本题的考点。"
  },
  {
    id: "r_tianqing",
    name: "天青色",
    kind: "playable",
    src: "天青色、（入靛缸浅染，苏木水盖。）",
    loc: "《天工开物》〈诸色质料〉",
    ev: "direct",
    hex: "#7BA7BC",
    sim: { h: 197, s: 32, l: 61 },
    combos: [{ dyes: [], liquors: ["靛缸"], aux: [] }],
    steps: [{ v: "入缸", o: "靛缸浅染" }, { v: "盖", o: "苏木水" }],
    note: "靛缸浅染为底，苏木水盖上，先后为序。"
  },
  {
    id: "r_putaoqing",
    name: "蒲萄青色",
    kind: "playable",
    src: "蒲(葡)萄青色、（入靛缸深染，苏木水深盖。）",
    loc: "《天工开物》〈诸色质料〉",
    ev: "direct",
    hex: null,
    sim: { h: 232, s: 24, l: 34 },
    combos: [{ dyes: [], liquors: ["靛缸"], aux: [] }],
    steps: [{ v: "入缸", o: "靛缸深染" }, { v: "盖", o: "苏木水深盖" }],
    note: "与天青形成深浅对照；原文色名作「蒲(葡)萄青」，不擅改为翠蓝。"
  },
  {
    id: "r_danqing",
    name: "蛋青色",
    kind: "playable",
    src: "蛋青色、（黄蘖水染，然后入靛缸。）",
    loc: "《天工开物》〈诸色质料〉",
    ev: "direct",
    hex: "#8FA89B",
    sim: { h: 155, s: 13, l: 61 },
    combos: [{ dyes: ["黄蘖"], liquors: ["靛缸"], aux: [] }],
    steps: [{ v: "煎水染", o: "黄蘖" }, { v: "入缸", o: "靛缸" }],
    note: "不设定「浸缸时长—色相」的固定关系，时长属游戏机制。"
  },
  {
    id: "r_cuilan",
    name: "翠蓝／天蓝",
    alias: ["翠蓝", "天蓝"],
    kind: "playable",
    src: "翠蓝、天蓝（二色俱靛水分深浅。）",
    loc: "《天工开物》〈诸色质料〉",
    ev: "direct",
    hex: "#2E6B8A",
    sim: { h: 198, s: 50, l: 36 },
    combos: [{ dyes: [], liquors: ["靛水"], aux: [] }],
    steps: [{ v: "煎水染", o: "靛水分深浅" }],
    note: "原文未给色度数值或配比阈值。"
  },
  {
    id: "r_xuan",
    name: "玄色",
    kind: "playable",
    src: "玄色、（靛水染深青，芦木、杨梅皮等分煎水盖。）",
    loc: "《天工开物》〈诸色质料〉",
    ev: "direct",
    hex: "#2B2523",
    sim: { h: 20, s: 8, l: 16 },
    combos: [{ dyes: [], liquors: ["靛水", "芦木杨梅皮煎液"], aux: [] }],
    steps: [{ v: "煎水染", o: "靛水染深青" }, { v: "盖", o: "芦木、杨梅皮等分煎水" }],
    note: "另一路「青矾、棓子同浸」原文注明「令布帛易朽」，仅作风险史料，不入常规玩法。"
  },
  {
    id: "r_yuebai",
    name: "月白／草白",
    alias: ["月白", "草白"],
    kind: "playable",
    src: "月白草白二色、（俱靛水微染，今法用苋蓝煎水，半生半熟染。）",
    loc: "《天工开物》〈诸色质料〉",
    ev: "direct",
    hex: null,
    sim: { h: 192, s: 15, l: 86 },
    combos: [{ dyes: [], liquors: ["靛水"], aux: [] },
             { dyes: [], liquors: ["苋蓝煎液"], aux: [] }],
    steps: [{ v: "微染", o: "靛水" }],
    note: "原文并列「旧法微染」与「今法苋蓝半生半熟染」，界面保留这一区别。"
  },
  {
    id: "r_xiangya",
    name: "象牙色",
    kind: "playable",
    src: "象牙色、（芦木煎水薄染，或用黄土。）",
    loc: "《天工开物》〈诸色质料〉",
    ev: "direct",
    hex: "#EDE3C8",
    sim: { h: 44, s: 44, l: 86 },
    combos: [{ dyes: ["芦木"], liquors: [], aux: [] },
             { dyes: [], liquors: ["黄土"], aux: [] }],
    steps: [{ v: "薄染", o: "芦木（或黄土）" }],
    culture: "象牙一类浅米黄，多为日常常服色，不涉尊色；此条仅作染方记录。",
    note: "芦木薄染，或用黄土。"
  },
  {
    id: "r_ouhe",
    name: "藕褐色",
    kind: "playable",
    src: "藕褐色。（苏木水薄染，入莲子壳，青矾水薄盖。）",
    loc: "《天工开物》〈诸色质料〉",
    ev: "direct",
    hex: "#8B6F5E",
    sim: { h: 24, s: 20, l: 46 },
    combos: [{ dyes: ["苏木", "莲子壳"], liquors: ["青矾水"], aux: [] }],
    steps: [{ v: "薄染", o: "苏木水" }, { v: "入", o: "莲子壳" }, { v: "盖", o: "青矾水薄盖" }],
    note: "苏木水薄染，入莲子壳，青矾水薄盖，三步不可缺。"
  },
  {
    id: "r_baotou",
    name: "包头青色（附染法）",
    kind: "playable",
    src: "附：染包头青色。（此黑不出蓝靛，用栗壳或莲子壳煎煮一日，漉起，然后入铁砂、皂矾锅内，再煮一宵即成深黑色。）",
    loc: "《天工开物》〈诸色质料〉",
    ev: "direct",
    hex: null,
    sim: { h: 228, s: 7, l: 15 },
    combos: [{ dyes: ["栗壳"], liquors: [], aux: ["铁砂", "皂矾"] },
             { dyes: ["莲子壳"], liquors: [], aux: ["铁砂", "皂矾"] }],
    steps: [{ v: "煎煮", o: "栗壳或莲子壳，一日" }, { v: "漉起" }, { v: "煎煮", o: "入铁砂、皂矾，一宵" }],
    note: "附载染法，原文称「此黑不出蓝靛」，与玄色主路线不同。"
  },
  {
    id: "r_maoqing",
    name: "毛青布色法（附）",
    kind: "archive",
    src: "附：染毛青布色法。（……取松江美布染成深青，不复浆碾，吹干，用胶水参豆浆水一过。先蓄好靛，名曰标缸。入内薄染即起……）",
    loc: "《天工开物》〈诸色质料〉",
    ev: "direct",
    hex: null,
    sim: { h: 208, s: 18, l: 24 },
    combos: [],
    steps: [{ v: "煎水染", o: "染成深青" }, { v: "漉起", o: "胶水掺豆浆水一过" }, { v: "入缸", o: "标缸薄染即起" }],
    note: "织物整理／加工流程，不是普通色名配方；作为工艺档案，不进匹配池。"
  }
];

YQ.RECIPE_BY_ID = {};
YQ.RECIPES.forEach(function (r) { YQ.RECIPE_BY_ID[r.id] = r; });
