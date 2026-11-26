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
      '嘉靖三十七年，英桥王氏叔侄殉国后，族人倾囊历时十一月筑成永昌堡。东向环海门初悬铜镜灯台，南北双水门新凿通海。\n今夜薄雾初起，归航渔船与倭寇哨船同至湾口——掌铜镜以「望」破甲减速，调水门与连弩以「守」护民拒寇。',
    tacticalTip:
      '【本夜要诀】转动铜镜照定倭寇哨船即可施加「明灯破甲（+35% 暴伤 + 减速 15%）」并按 F / 左键齐射；连点两次罗山/宁村烽墩（E）可触发「烽火连城」大幅提速全堡火力！',
    victoryInscription:
      '「永昌初夜，铜镜破雾，归渔尽入双河，倭哨碎于环海门外。」\n——王氏守夜记·卷一',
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
    subtitle: '暗礁棋布 · 雾影潜航',
    historicalYear: '嘉靖三十八年春 · 瓯江东海口',
    durationSec: 84,
    minSaved: 5,
    fogDensity: 0.74,
    hasTides: false,
    hasStorm: false,
    endless: false,
    briefingText:
      '春汛水涨，温州湾东口双礁半隐于墨雾之下。盐商与渔户趁夜返航，而倭寇更遣黑篷「雾影艨艟」潜行暗雾——未入光锥前隐身免疫弩锁，唯有铜镜与双烽墩照出显形，方能以明灯破甲一弩贯沉！',
    tacticalTip:
      '【本夜要诀】雾影艨艟藏于暗雾无法盲锁！扫动铜镜光锥（Q 切广照）照出显形并挂上「明灯破甲」即可一轮暴击秒杀，同时切记照护民船安全绕过暗礁。',
    victoryInscription:
      '「双礁险恶，一镜明澈。雾影潜舟无所遁形，盐商安渡上下双河。」\n——永昌海防纪略·卷二',
    defeatInscription:
      '「礁暗雾深，潜舟突袭，城垛孤灯难支。」\n勤扫外海迷雾显形雾影艨艟，击沉敌船亦可回补薪火灯油！',
    reefs: [
      { id: 'r2-n', x: 690, y: 226, radius: 38 },
      { id: 'r2-s', x: 820, y: 492, radius: 40 },
      { id: 'r2-c', x: 520, y: 365, radius: 30 },
    ],
    spawns: [
      { atSec: 2, kind: 'merchant', lane: 'north' },
      { atSec: 8, kind: 'stealth', lane: 'south' },
      { atSec: 15, kind: 'fisher', lane: 'south' },
      { atSec: 21, kind: 'raider', lane: 'north' },
      { atSec: 28, kind: 'merchant', lane: 'north' },
      { atSec: 34, kind: 'stealth', lane: 'south', speedMul: 1.04 },
      { atSec: 41, kind: 'fisher', lane: 'south' },
      { atSec: 47, kind: 'raider', lane: 'north', speedMul: 1.08 },
      { atSec: 53, kind: 'merchant', lane: 'north' },
      { atSec: 59, kind: 'stealth', lane: 'north' },
      { atSec: 65, kind: 'fisher', lane: 'south' },
      { atSec: 70, kind: 'raider', lane: 'south' },
    ],
  },
  {
    id: 3,
    sealChar: '叁',
    title: '迷雾疑兵',
    subtitle: '伪灯诈港 · 烽火连城',
    historicalYear: '嘉靖三十九年秋 · 罗山烟墩联防',
    durationSec: 92,
    minSaved: 5,
    fogDensity: 0.82,
    hasTides: false,
    hasStorm: false,
    endless: false,
    briefingText:
      '秋雾锁湾，倭寇一面遣「伪灯疑兵」冒挂苍绿民灯诈开水门，一面以「雾影艨艟」掩护侧翼逼近！\n幸有洪武年间汤和公所立罗山、宁村双烽火台遥相呼应：双墩同燃可激起金色「烽火连城」光弧，尽破疑兵与隐身，全堡连弩射速倍增！',
    tacticalTip:
      '【本夜要诀】疑兵需铜镜凝照 1 秒、鸣警钟（R）或点烽火（E）验真；先点罗山再点宁村（连按 E 或点击两座烽墩）即可激活「烽火连城」金色传讯弧！',
    victoryInscription:
      '「贼悬伪灯欲诈水门，罗山宁村烽火连城，雾影疑兵尽显，一矢定湾。」\n——宁村所城联防录·卷三',
    defeatInscription:
      '「假灯乱目，水门误启，贼舟长驱入上河。」\n切记：凡入闸前必以铜镜细审，善用警钟与双墩烽火连城！',
    reefs: [
      { id: 'r3-1', x: 640, y: 245, radius: 34 },
      { id: 'r3-2', x: 760, y: 475, radius: 34 },
    ],
    spawns: [
      { atSec: 2, kind: 'merchant', lane: 'north' },
      { atSec: 9, kind: 'decoy', lane: 'south' },
      { atSec: 17, kind: 'fisher', lane: 'south' },
      { atSec: 23, kind: 'stealth', lane: 'north' },
      { atSec: 31, kind: 'decoy', lane: 'north' },
      { atSec: 38, kind: 'merchant', lane: 'south' },
      { atSec: 45, kind: 'decoy', lane: 'south', speedMul: 1.05 },
      { atSec: 52, kind: 'stealth', lane: 'north', speedMul: 1.06 },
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
    subtitle: '铁链断火 · 双闸攻坚',
    historicalYear: '嘉靖四十年夏 · 永昌堡水闸攻坚',
    durationSec: 98,
    minSaved: 6,
    fogDensity: 0.8,
    hasTides: true,
    hasStorm: false,
    endless: false,
    briefingText:
      '朔望大潮陡涨，东海涌流交替冲击南北水门！倭寇更放「焚城火船」拖炽红火尾疾驰撞城，配以双血「铁甲撞舟」强攻石闸。\n危急之际，果断按下 1 / 2 落下「潮汐铁链断闸」可将火船无伤绞灭于闸外，同时鸣警钟暂泊后方商船！',
    tacticalTip:
      '【本夜要诀】焚城火船冲城伤害极高，务必优先明灯破甲点杀，或在触闸前闭门触发「铁链断闸！」无伤拦截；遇铁甲撞舟需明灯破甲连射两轮！',
    victoryInscription:
      '「怒潮排空，铁链断火。鸣钟止民舟，连弩碎铁舸，永昌水门岿然不动。」\n——温州海防实录·卷四',
    defeatInscription:
      '「火船焚闸，大潮挟铁舸突进内河。」\n善用「明灯破甲 + 铁链断闸 + 鸣钟暂泊」三拍协同！',
    reefs: [
      { id: 'r4-1', x: 740, y: 228, radius: 34 },
      { id: 'r4-2', x: 610, y: 365, radius: 36 },
      { id: 'r4-3', x: 810, y: 496, radius: 34 },
    ],
    spawns: [
      { atSec: 2, kind: 'merchant', lane: 'north' },
      { atSec: 8, kind: 'fireship', lane: 'south' },
      { atSec: 15, kind: 'barge', lane: 'north' },
      { atSec: 22, kind: 'fisher', lane: 'south' },
      { atSec: 29, kind: 'fireship', lane: 'north' },
      { atSec: 36, kind: 'merchant', lane: 'north' },
      { atSec: 43, kind: 'stealth', lane: 'south' },
      { atSec: 50, kind: 'merchant', lane: 'south' },
      { atSec: 57, kind: 'fireship', lane: 'south', speedMul: 1.05 },
      { atSec: 60, kind: 'fisher', lane: 'north' },
      { atSec: 64, kind: 'barge', lane: 'south' },
      { atSec: 71, kind: 'fisher', lane: 'north' },
      { atSec: 76, kind: 'raider', lane: 'north', speedMul: 1.12 },
      { atSec: 82, kind: 'merchant', lane: 'north' },
      { atSec: 86, kind: 'merchant', lane: 'south' },
    ],
  },
  {
    id: 5,
    sealChar: '伍',
    title: '飓夜守望',
    subtitle: '黑漆楼船总帅 · 终局决战',
    historicalYear: '嘉靖四十一年七月十五 · 汤和巡海秋祭夜',
    durationSec: 112,
    minSaved: 7,
    fogDensity: 0.86,
    hasTides: true,
    hasStorm: true,
    endless: false,
    briefingText:
      '七月十五汤和秋祭夜，飓雨骤袭温州湾！倭寇旗舰《黑漆楼船总帅》率哨船、雾影艨艟、焚城火船与铁甲撞舟倾巢扑来，企图炮轰环海门谯楼！\n舰首双层黑漆护甲板坚逾铁石，且会蓄力发射赤红重炮——趁其炮击预警期以明灯照定齐射或燃烽打断蓄力，护七舟归港、斩灭总帅，守望黎明！',
    tacticalTip:
      '【终局总帅战】黑漆楼船总帅拥双阶段血条（护甲板 + 旗舰本体）！看到赤红炮击预警线时，立刻用铜镜照定齐射连弩或燃起烽火即可「截断蓄力！」并眩晕总帅；连点双墩触发「烽火连城」可极速倾泻火力！',
    victoryInscription:
      '「飓雨彻夜，黑漆楼船总帅沉没瓯江口！永昌烽火连城不熄，七舟归帆如林——汤公旧垒与王氏新堡，百代守望，永固瓯越！」\n——《永昌长明碑》终章',
    defeatInscription:
      '「总帅重炮震裂环海门，飓风卷墨浪而至。」\n紧盯赤红炮击预警线果断打断蓄力，再燃双墩烽火一战定湾！',
    reefs: [
      { id: 'r5-1', x: 660, y: 216, radius: 36 },
      { id: 'r5-2', x: 860, y: 360, radius: 40 },
      { id: 'r5-3', x: 685, y: 506, radius: 36 },
    ],
    spawns: [
      { atSec: 2, kind: 'merchant', lane: 'north' },
      { atSec: 6, kind: 'raider', lane: 'south', speedMul: 1.08 },
      { atSec: 12, kind: 'stealth', lane: 'north' },
      { atSec: 18, kind: 'fisher', lane: 'south' },
      { atSec: 24, kind: 'fireship', lane: 'south' },
      { atSec: 30, kind: 'merchant', lane: 'north' },
      { atSec: 36, kind: 'decoy', lane: 'south' },
      { atSec: 40, kind: 'boss', lane: 'north' },
      { atSec: 48, kind: 'merchant', lane: 'south' },
      { atSec: 56, kind: 'fireship', lane: 'north' },
      { atSec: 63, kind: 'fisher', lane: 'north' },
      { atSec: 70, kind: 'stealth', lane: 'south' },
      { atSec: 77, kind: 'merchant', lane: 'south' },
      { atSec: 84, kind: 'barge', lane: 'north' },
      { atSec: 91, kind: 'merchant', lane: 'north' },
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
    '海防无尽夜，灯火代代传。哨船、雾影艨艟、焚城火船、伪灯疑兵、铁甲撞舟乃至黑漆楼船总帅将逐波扑向环海门。\n以明灯破甲叠满连击倍率，守住永昌堡，铭刻最高石录！',
  tacticalTip:
    '【无尽规则】击沉敌舰与引渡商船均可叠加最高 3.0× 连击倍率并回补灯油，商船入港兼修城防 +3。城防归零即刻刻碑结榜。',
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
