import type { StageConfig } from './types';

export const CAMPAIGN_STAGES: StageConfig[] = [
  {
    id: 1,
    sealChar: '壹',
    title: '初夜点烽',
    subtitle: '新手引导 · 环海门初成',
    historicalYear: '嘉靖三十七年秋 · 温州永嘉场',
    durationSec: 72,
    minSaved: 4,
    fogDensity: 0.64,
    hasTides: false,
    hasStorm: false,
    endless: false,
    briefingText:
      '嘉靖三十七年，英桥王氏叔侄殉国后，族人倾囊历时十一月筑成永昌堡。东向环海门初悬铜镜灯台，南北双水门新凿通海。\n今夜薄雾初起，归航渔船与探路倭寇小舟同至湾口——请掌灯台辨舟、开闸迎民、调弩拒寇。',
    tacticalTip:
      '【本夜要诀】移动鼠标或方向键照亮海面；绿灯帆影为归航民船（保水门开闸入港补灯油），赤旗快船为倭寇（灯光照定后按 F / 左键齐射连弩，或按 1/2 闭闸暂阻）。',
    victoryInscription:
      '「永昌初夜，铜镜破雾，归渔尽入双河，倭舸碎于环海门外。」\n——王氏守夜记·卷一',
    defeatInscription:
      '「海雾合而城灯黯，归舟迷津，倭影叩闸。」\n且重整灯油，再登环海门谯楼。',
    reefs: [{ id: 'r1-mid', x: 760, y: 362, radius: 34 }],
    spawns: [
      { atSec: 2, kind: 'fisher', lane: 'north' },
      { atSec: 9, kind: 'raider', lane: 'south', speedMul: 0.85 },
      { atSec: 17, kind: 'merchant', lane: 'south' },
      { atSec: 24, kind: 'raider', lane: 'north', speedMul: 0.9 },
      { atSec: 32, kind: 'fisher', lane: 'north' },
      { atSec: 39, kind: 'raider', lane: 'south' },
      { atSec: 46, kind: 'merchant', lane: 'south' },
      { atSec: 53, kind: 'raider', lane: 'north' },
      { atSec: 59, kind: 'fisher', lane: 'north' },
    ],
  },
  {
    id: 2,
    sealChar: '贰',
    title: '双礁引渡',
    subtitle: '暗礁棋布 · 双道分流',
    historicalYear: '嘉靖三十八年春 · 瓯江东海口',
    durationSec: 84,
    minSaved: 5,
    fogDensity: 0.72,
    hasTides: false,
    hasStorm: false,
    endless: false,
    briefingText:
      '春汛水涨，温州湾东口双礁半隐于墨雾之下。永嘉场盐商与渔户趁夜返航，若无环海门铜镜照亮礁石，舵手难辨航道；而倭寇快船正借暗礁阴影贴岸潜行。\n请善用「Q 键切换广照/聚光」，照护民船绕礁入港！',
    tacticalTip:
      '【本夜要诀】民船驶近暗礁时，务必用灯束照亮其船身，舵手方能稳妥绕礁；广照虽阔但耗灯油，每护送一艘商船入港即可补充灯油。',
    victoryInscription:
      '「双礁险恶，一镜明澈。盐商渔户安渡上下双河，堡内灯油充盈。」\n——永昌海防纪略·卷二',
    defeatInscription:
      '「礁暗雾深，商船折舵于外港，城垛孤灯难支。」\n调整灯束开合节奏，护民先于贪攻。',
    reefs: [
      { id: 'r2-n', x: 690, y: 226, radius: 38 },
      { id: 'r2-s', x: 820, y: 492, radius: 40 },
      { id: 'r2-c', x: 520, y: 365, radius: 30 },
    ],
    spawns: [
      { atSec: 2, kind: 'merchant', lane: 'north' },
      { atSec: 8, kind: 'raider', lane: 'south' },
      { atSec: 15, kind: 'fisher', lane: 'south' },
      { atSec: 21, kind: 'raider', lane: 'north' },
      { atSec: 28, kind: 'merchant', lane: 'north' },
      { atSec: 34, kind: 'raider', lane: 'south', speedMul: 1.05 },
      { atSec: 41, kind: 'fisher', lane: 'south' },
      { atSec: 47, kind: 'raider', lane: 'north', speedMul: 1.08 },
      { atSec: 53, kind: 'merchant', lane: 'north' },
      { atSec: 59, kind: 'raider', lane: 'south' },
      { atSec: 65, kind: 'fisher', lane: 'south' },
      { atSec: 70, kind: 'raider', lane: 'north' },
    ],
  },
  {
    id: 3,
    sealChar: '叁',
    title: '迷雾疑兵',
    subtitle: '伪灯诈港 · 烽火验真',
    historicalYear: '嘉靖三十九年秋 · 罗山烟墩联防',
    durationSec: 92,
    minSaved: 5,
    fogDensity: 0.82,
    hasTides: false,
    hasStorm: false,
    endless: false,
    briefingText:
      '秋雾锁湾，倭寇狡诈，竟仿温州苍山民船挂起苍绿假灯，欲混入开闸水门直袭堡内水田与宗祠！\n幸有洪武年间汤和公所立罗山、宁村烽火台遥相呼应：或以铜镜凝照细察，或鸣警钟、点罗山传烽，令疑兵原形毕露！',
    tacticalTip:
      '【本夜要诀】疑兵初看与民船无异！将铜镜光束持续锁定 1 秒以上、按 R 鸣响警钟、或按 E 点燃罗山烽火台，皆可当场识破其赤旗真面目。',
    victoryInscription:
      '「贼悬伪灯欲诈水门，罗山烽起、警钟震海，伪装尽破，一矢定湾。」\n——宁村所城联防录·卷三',
    defeatInscription:
      '「假灯乱目，水门误启，贼舟长驱入上河。」\n切记：凡入闸前必以铜镜细审，或鸣钟试探！',
    reefs: [
      { id: 'r3-1', x: 640, y: 245, radius: 34 },
      { id: 'r3-2', x: 760, y: 475, radius: 34 },
    ],
    spawns: [
      { atSec: 2, kind: 'merchant', lane: 'north' },
      { atSec: 9, kind: 'decoy', lane: 'south' },
      { atSec: 17, kind: 'fisher', lane: 'south' },
      { atSec: 24, kind: 'raider', lane: 'north' },
      { atSec: 31, kind: 'decoy', lane: 'north' },
      { atSec: 38, kind: 'merchant', lane: 'south' },
      { atSec: 45, kind: 'decoy', lane: 'south', speedMul: 1.05 },
      { atSec: 52, kind: 'raider', lane: 'north', speedMul: 1.08 },
      { atSec: 58, kind: 'merchant', lane: 'north' },
      { atSec: 64, kind: 'decoy', lane: 'north' },
      { atSec: 70, kind: 'fisher', lane: 'south' },
      { atSec: 75, kind: 'raider', lane: 'south', speedMul: 1.1 },
      { atSec: 80, kind: 'merchant', lane: 'north' },
    ],
  },
  {
    id: 4,
    sealChar: '肆',
    title: '潮汐断闸',
    subtitle: '大潮涌道 · 铁甲撞舟',
    historicalYear: '嘉靖四十年夏 · 永昌堡水闸攻坚',
    durationSec: 98,
    minSaved: 6,
    fogDensity: 0.8,
    hasTides: true,
    hasStorm: false,
    endless: false,
    briefingText:
      '朔望大潮陡涨，东海涌流交替冲击上河、下河水门，来船顺潮疾驰！倭寇更驱铁甲撞闸船逼近，一弩难破，需连发两轮城垛弩阵。\n民船与撞舟前后相衔而来：鸣警钟令民船暂泊城外，闭闸阻寇于门外，待敌舟尽沉再开闸迎民！',
    tacticalTip:
      '【本夜要诀】大潮所在航道船速暴增！遇铁甲撞舟（双格血量）务必先闭对应水门并连射两轮弩箭，同时按 R 鸣警钟让后方商船在外海暂泊，切莫误撞闭闸。',
    victoryInscription:
      '「怒潮排空，石闸如铁。鸣钟止民舟，连弩碎铁舸，永昌水门岿然不动。」\n——温州海防实录·卷四',
    defeatInscription:
      '「大潮挟铁舸撞裂水闸，内外失措。」\n善用「鸣钟暂泊 + 闭闸断流 + 连弩集火」三步协同！',
    reefs: [
      { id: 'r4-1', x: 740, y: 215, radius: 34 },
      { id: 'r4-2', x: 610, y: 365, radius: 36 },
      { id: 'r4-3', x: 810, y: 510, radius: 34 },
    ],
    spawns: [
      { atSec: 2, kind: 'merchant', lane: 'north' },
      { atSec: 8, kind: 'barge', lane: 'south' },
      { atSec: 16, kind: 'fisher', lane: 'south' },
      { atSec: 23, kind: 'decoy', lane: 'north' },
      { atSec: 30, kind: 'merchant', lane: 'north' },
      { atSec: 37, kind: 'barge', lane: 'north' },
      { atSec: 44, kind: 'raider', lane: 'south', speedMul: 1.12 },
      { atSec: 50, kind: 'merchant', lane: 'south' },
      { atSec: 57, kind: 'decoy', lane: 'south' },
      { atSec: 63, kind: 'barge', lane: 'south' },
      { atSec: 70, kind: 'fisher', lane: 'north' },
      { atSec: 76, kind: 'raider', lane: 'north', speedMul: 1.12 },
      { atSec: 82, kind: 'merchant', lane: 'north' },
      { atSec: 86, kind: 'merchant', lane: 'south' },
    ],
  },
  {
    id: 5,
    sealChar: '伍',
    title: '飓夜守望',
    subtitle: '中元汤和夜 · 终局风暴',
    historicalYear: '嘉靖四十一年七月十五 · 汤和巡海秋祭夜',
    durationSec: 108,
    minSaved: 7,
    fogDensity: 0.88,
    hasTides: true,
    hasStorm: true,
    endless: false,
    briefingText:
      '七月十五中元夜，原是龙湾百姓祭祀信国公汤和、点亮拼字龙灯祈海晏之辰。忽逢东海飓风夹骤雨袭城，浓雾如墨，大股倭寇趁暴风雨倾巢扑向环海门，而满载灯油与粮秣的七艘福船渔队亦正冒雨归港！\n举全堡烽火、双闸、警钟、连弩之力——守此长夜，直待天明！',
    tacticalTip:
      '【终局要诀】暴风雨中疑兵、快船、铁甲撞舟齐至。轮替使用罗山传烽（E）与警钟（R）抢出视野与空档，优先护住归航福船续命灯油，咬牙守至破晓！',
    victoryInscription:
      '「飓雨彻夜，永昌灯火未熄一刻。晨光破云，双河归帆如林，罗山烟墩长烟直上——汤公旧垒与王氏新堡，百代守望，永固瓯越！」\n——《永昌长明碑》终章',
    defeatInscription:
      '「飓风卷墨浪，环海门灯烬于黎明之前。」\n长夜漫漫，再燃灯油，守到曙光初现！',
    reefs: [
      { id: 'r5-1', x: 660, y: 216, radius: 36 },
      { id: 'r5-2', x: 860, y: 360, radius: 40 },
      { id: 'r5-3', x: 685, y: 506, radius: 36 },
    ],
    spawns: [
      { atSec: 2, kind: 'merchant', lane: 'north' },
      { atSec: 6, kind: 'raider', lane: 'south', speedMul: 1.1 },
      { atSec: 13, kind: 'decoy', lane: 'north' },
      { atSec: 19, kind: 'fisher', lane: 'south' },
      { atSec: 26, kind: 'barge', lane: 'south' },
      { atSec: 32, kind: 'merchant', lane: 'north' },
      { atSec: 39, kind: 'decoy', lane: 'south', speedMul: 1.08 },
      { atSec: 45, kind: 'raider', lane: 'north', speedMul: 1.14 },
      { atSec: 51, kind: 'merchant', lane: 'south' },
      { atSec: 58, kind: 'barge', lane: 'north' },
      { atSec: 64, kind: 'fisher', lane: 'north' },
      { atSec: 70, kind: 'decoy', lane: 'north', speedMul: 1.1 },
      { atSec: 76, kind: 'raider', lane: 'south', speedMul: 1.15 },
      { atSec: 81, kind: 'merchant', lane: 'south' },
      { atSec: 87, kind: 'barge', lane: 'south' },
      { atSec: 92, kind: 'merchant', lane: 'north' },
      { atSec: 96, kind: 'fisher', lane: 'south' },
    ],
  },
];

export const ENDLESS_STAGE: StageConfig = {
  id: 6,
  sealChar: '永',
  title: '无尽守潮',
  subtitle: '长夜无尽 · 永昌守夜录',
  historicalYear: '永昌堡常备巡海 · 无尽模式',
  durationSec: 99999,
  minSaved: 0,
  fogDensity: 0.78,
  hasTides: true,
  hasStorm: true,
  endless: true,
  briefingText:
    '海防无尽夜，灯火代代传。潮汐随更鼓翻涌，迷雾逐波加深，商渔归舟、倭寇快船、伪灯疑兵与铁甲撞舟将源源不绝自东海驶来。\n请守住环海门，记下属于你的永昌守夜最高碑录！',
  tacticalTip:
    '【无尽规则】每波攻势逐步提速；成功引渡商船可恢复灯油并小幅修补城防（+3）。城防归零即刻刻碑结榜。',
  victoryInscription: '「长夜守潮，烽火不绝。」',
  defeatInscription: '「更漏已尽，灯火长存史册。」\n你的守夜功绩已铭刻于永昌堡石录。',
  reefs: [
    { id: 're-1', x: 700, y: 224, radius: 34 },
    { id: 're-2', x: 840, y: 362, radius: 36 },
    { id: 're-3', x: 710, y: 498, radius: 34 },
  ],
  spawns: [],
};

export function getStageById(id: number): StageConfig {
  if (id === ENDLESS_STAGE.id) return ENDLESS_STAGE;
  return CAMPAIGN_STAGES.find((s) => s.id === id) ?? CAMPAIGN_STAGES[0];
}
