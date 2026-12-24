/* ============================================================
   材料数据
   分类依据：原文中该材料出现的位置与作用，不按现代化学归类。
     dye        染料（植物/矿物色料本体）
     liquor     染液 / 覆盖液（煎出液、靛缸、澄清液等）
     aux        助剂 / 助染物（明矾、青矾、灰淋、碱等）
   成本与库存为游戏机制（simulated），不代表历史价格。
   ============================================================ */
window.YQ = window.YQ || {};

YQ.MATERIALS = [
  /* ---------- 染料 ---------- */
  { name: "红花饼", cls: "dye", dot: "#c0392b", cost: 26, stock: 3, note: "染家所用的红花加工饼，非原株红花；大红与莲红、桃红、银红、水红几条皆以它一味为本，深浅靠分两加减。" },
  { name: "苏木", cls: "dye", dot: "#8e3b2e", cost: 14, stock: 6, note: "木红煎水入明矾、棓子；紫以苏木为地、青矾入料（「尚之」字待核，工序暂系「盖」，不擅自改释）；藕褐以苏木水薄染；天青、蒲萄青另取煎出的苏木水作覆盖液。" },
  { name: "黄蘖", cls: "dye", dot: "#c9a227", cost: 12, stock: 5, note: "原文该段作「黄蘖」，旧籍亦见「黄檗」，保留原字；鹅黄、豆绿、蛋青几条皆以黄蘖煎水为底。" },
  { name: "槐花", cls: "dye", dot: "#cbb64a", cost: 10, stock: 4, note: "大红官绿以槐花煎水染、蓝淀盖；油绿则槐花薄染、青矾盖，「薄染」是该条关键词。" },
  { name: "芦木", cls: "dye", dot: "#a8762f", cost: 11, stock: 4, note: "金黄以芦木煎水染，象牙以芦木薄染；玄色另把芦木与杨梅皮等分煎水，作覆盖液。" },
  { name: "莲子壳", cls: "dye", dot: "#6b4a33", cost: 8, stock: 5, note: "茶褐煎水染、青矾水盖；藕褐入莲子壳同染；包头青附染法亦可取莲子壳煎煮一日，漉起再煮。" },
  { name: "栗壳", cls: "dye", dot: "#4e3626", cost: 8, stock: 3, note: "包头青附染法所用：栗壳或莲子壳煎煮一日，漉起，再入铁砂、皂矾锅煮一宵成深黑色。" },
  { name: "杨梅皮", cls: "dye", dot: "#7d3b32", cost: 9, stock: 2, note: "玄色覆盖液的配料之一，与芦木等分煎水；单独一味不构成一条染方。" },
  { name: "苋蓝", cls: "dye", dot: "#4a6d8c", cost: 15, stock: 2, note: "原文「小叶者，俗名苋蓝」；豆绿另法、月白草白今法，取其小叶煎水、半生半熟盖染。" },

  /* ---------- 染液 / 覆盖液 ---------- */
  { name: "乌梅水", cls: "liquor", dot: "#7a4a52", cost: 9, stock: 4, note: "大红一条中用来「煎出」红花饼的液体，原文载「其质红花饼一味，用乌梅水煎出」。" },
  { name: "靛水", cls: "liquor", dot: "#2f5f86", cost: 16, stock: 6, note: "蓝靛染液，归染液筐，不是助剂；鹅黄、豆绿、翠蓝天青、玄色、月白草白等条取用。" },
  { name: "靛缸", cls: "liquor", dot: "#22496b", cost: 20, stock: 3, note: "染缸本体，与「靛水盖」区分：天青、蒲萄青入缸分深浅浸染，盖是另取染液覆盖。" },
  { name: "苏木水", cls: "liquor", dot: "#6f2f36", cost: 10, stock: 4, note: "天青、蒲萄青的覆盖液，由苏木煎出；与染料「苏木」同源而用法不同。" },
  { name: "青矾水", cls: "liquor", dot: "#3f4a44", cost: 8, stock: 4, note: "茶褐、藕褐的覆盖液；与助剂「青矾」同源，一作煎水、一作入料，用法不同。" },
  { name: "蓝淀", cls: "liquor", dot: "#2b4f6e", cost: 14, stock: 3, note: "大红官绿色的覆盖液，原文「槐花煎水染，蓝淀盖」，浅深皆用明矾。" },
  { name: "苋蓝煎液", cls: "liquor", dot: "#5b7f9b", cost: 13, stock: 2, note: "整理者命名，指原文「小叶苋蓝煎水」所得的染液；豆绿另法、月白草白今法使用。" },
  { name: "芦木杨梅皮煎液", cls: "liquor", dot: "#5a4030", cost: 15, stock: 2, note: "整理者命名，指玄色中「芦木、杨梅皮等分煎水」所得的覆盖液，盖在靛水深青之上。" },
  { name: "黄土", cls: "liquor", dot: "#a8834f", cost: 4, stock: 6, note: "象牙色的另一种方法，原文「芦木煎水薄染，或用黄土」，两条路线并列。" },
  { name: "胶水", cls: "liquor", dot: "#b3a58c", cost: 5, stock: 3, note: "毛青布整理步骤所用，与豆浆水掺合一过，不复浆碾。" },
  { name: "豆浆水", cls: "liquor", dot: "#cfc3a4", cost: 3, stock: 3, note: "毛青布整理步骤所用，与胶水掺合；属布面整理，不是色料。" },

  /* ---------- 助剂 / 助染物 ---------- */
  { name: "明矾", cls: "aux", dot: "#d8d2c0", cost: 6, stock: 8, note: "木红与大红官绿所用；原文只记用法，未展开现代媒染机理，不作现代化学等同。" },
  { name: "青矾", cls: "aux", dot: "#4c5a52", cost: 7, stock: 6, note: "紫以青矾入料、油绿以青矾盖；紫方「尚之」字待核，工序暂系「盖」，不擅自改释；不可未经核验等同现代某一规格矾料。" },
  { name: "棓子", cls: "aux", dot: "#5a4436", cost: 12, stock: 1, note: "木红所用助剂，与明矾同入苏木煎水；旧注常释为五倍子，名物对应仍宜核。" },
  { name: "碱水", cls: "aux", dot: "#c9c2ae", cost: 3, stock: 6, note: "大红澄染（概称多次）、金黄漂洗所用；原文亦载「或稻稿灰代碱，功用亦同」。" },
  { name: "稻稿灰", cls: "aux", dot: "#9a9481", cost: 2, stock: 5, note: "可代碱水使用，原文「或稻稿灰代碱，功用亦同」，澄红花饼之色。" },
  { name: "麻稿灰", cls: "aux", dot: "#8d8775", cost: 2, stock: 4, note: "金黄一条所用：芦木煎水染，复用麻稿灰淋、碱水漂，三步不可缺。" },
  { name: "铁砂", cls: "aux", dot: "#4a4a4a", cost: 9, stock: 2, note: "包头青附染法所用，与皂矾同入锅，将壳煮水一宵，成深黑色。" },
  { name: "皂矾", cls: "aux", dot: "#3d4a45", cost: 8, stock: 3, note: "包头青附染法所用；与青矾名目相近，原文未作合并，此处不自动归并。" }
];

YQ.MATERIAL_CLASS = {
  dye: { label: "染料", hint: "色料本体" },
  liquor: { label: "染液 / 覆盖液", hint: "煎出液、靛缸、澄清液" },
  aux: { label: "助剂 / 助染物", hint: "矾、灰、碱等" }
};

YQ.MATERIAL_BY_NAME = {};
YQ.MATERIALS.forEach(function (m) { YQ.MATERIAL_BY_NAME[m.name] = m; });

YQ.getMaterial = function (name) {
  return YQ.MATERIAL_BY_NAME[name] || { name: name, cls: "aux", dot: "#b9ae98", cost: 0, stock: 0, note: "未登记材料。" };
};
