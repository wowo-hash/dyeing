/* ============================================================
   顾客原型（8 类）
   全部为虚构画像，用于产生「怎么提要求」的差异；
   不出现真实历史人物姓名，也不代表任何身份等级制度。
   ============================================================ */
window.YQ = window.YQ || {};

YQ.CUSTOMERS = [
  {
    key: "wife",
    name: "市井主妇",
    who: "城南李娘子",
    tolerance: 3,
    budget: [110, 150],
    weights: { craft: 70, cost: 15, source: 15 },
    uses: ["嫁衣", "年节新衣", "见客的衫子"],
    asks: ["女儿下月出门子，要一匹红，别太扎眼", "年下要换一身，颜色要正，别发闷"],
    card: "《明史·舆服志》载洪武五年民间妇人袍衫可用紫、绿、桃红及诸浅淡颜色。此条限于特定时期、特定身份与特定服装，不可概括为「所有人大红一律禁」。"
  },
  {
    key: "merchant",
    name: "布商",
    who: "西街绸缎庄王掌柜",
    tolerance: 1,
    budget: [70, 95],
    weights: { craft: 60, cost: 30, source: 10 },
    uses: ["五十匹走货", "铺面常备货"],
    asks: ["五十匹，月末交货，价压到八成", "这批要得急，色差不能大，你自己算划不划得来"],
    card: null
  },
  {
    key: "peer",
    name: "染坊同业",
    who: "隔壁染坊的老师傅",
    tolerance: 1,
    budget: [55, 75],
    weights: { craft: 70, cost: 15, source: 15 },
    uses: ["比样", "试手"],
    asks: ["听说你家的木红走得稳，拿一方来比一比", "同样一锅苏木，你走哪条路，我倒想看看"],
    card: null
  },
  {
    key: "scholar",
    name: "书斋士人",
    who: "城北书斋的陆先生",
    tolerance: 4,
    budget: [140, 190],
    weights: { craft: 65, cost: 15, source: 20 },
    uses: ["书斋帘幕", "常服直身"],
    asks: ["要素净的，最好近白，不要火气", "帐子要浅，挂在书房里，别冲了纸色"],
    card: "士庶妻冠服相关条款须逐条核对对象与场合；本条暂不引具体条文。"
  },
  {
    key: "monk",
    name: "寺院知客",
    who: "城外寺里的知客僧",
    tolerance: 2,
    budget: [95, 130],
    weights: { craft: 75, cost: 15, source: 10 },
    uses: ["常服僧衣"],
    asks: ["茶褐，做常服。量不大，但颜色不要飘", "僧衣要素，不要见光就变"],
    card: "《明史·舆服志》记洪武十四年禅僧常服茶褐。此为特定宗教身份的服色记载，不是所有人的普遍规则。"
  },
  {
    key: "troupe",
    name: "戏班班主",
    who: "河埠头戏班的班主",
    tolerance: 3,
    budget: [150, 210],
    weights: { craft: 70, cost: 20, source: 10 },
    uses: ["行头", "台口的新衣"],
    asks: ["行头要艳，台上灯一照得亮起来", "这颜色是台上穿的，不比日常衣色，你放开些"],
    card: "演剧服饰与常服不同，须标「场合」；本条只作叙事设定，不引条文。"
  },
  {
    key: "ritual",
    name: "婚丧礼俗主持",
    who: "替人操办红白的陈老爹",
    tolerance: 2,
    budget: [100, 135],
    weights: { craft: 70, cost: 15, source: 15 },
    uses: ["喜帐", "素帐"],
    asks: ["喜事要用红，可这红不能犯忌讳", "白事用的，要素，不能带一点喜气"],
    card: "礼俗属叙事设定，不作制度引用。"
  },
  {
    key: "office",
    name: "织造委办",
    who: "织造委办的差人",
    tolerance: 0,
    budget: [130, 165],
    weights: { craft: 75, cost: 15, source: 10 },
    uses: ["解送的官用织物"],
    asks: ["色如旧样，深浅不许走样，文书要附上", "限今夜，一匹也不许出差池"],
    card: "只写「委办文书要求」这一层，不虚构官署条文。"
  }
];

YQ.CUSTOMER_BY_KEY = {};
YQ.CUSTOMERS.forEach(function (c) { YQ.CUSTOMER_BY_KEY[c.key] = c; });
