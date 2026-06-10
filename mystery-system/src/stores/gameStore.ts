import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { GameProgress, GameHint, GamePhase } from '../types';

const mockGameProgress: GameProgress[] = [
  {
    id: 'gp1',
    bookingId: 'b1',
    sessionId: 'sess1',
    playerId: 'p1',
    scriptId: 's1',
    characterId: 'char1',
    characterName: '爱德华·史密斯',
    characterDescription: '泰坦尼克号船长，62岁，在船上服务了40年，此次航行是他退休前的最后一次。',
    firstClueId: 'c1-1',
    firstClueContent: '你注意到在开船前，有一个穿黑色风衣的人在码头徘徊了很久。',
    currentPhase: 'reasoning',
    unlockedAreas: ['一等舱', '甲板', '船长室'],
    remainingTime: 10800,
    totalTime: 18000,
    startedAt: '2025-07-01T14:00:00Z',
    currentAct: 2,
    cluesFound: ['c1-1', 'c1-2'],
    isOvertime: false,
    overtimeMinutes: 0,
    extendedPaid: false,
  },
  {
    id: 'gp2',
    bookingId: 'b2',
    sessionId: 'sess2',
    playerId: 'p1',
    scriptId: 's2',
    characterId: 'char1',
    characterName: '张小敬',
    characterDescription: '曾是万年县不良帅，因触犯刑律被关押在大理寺，此次被放出协助破案。',
    firstClueId: 'c2-1',
    firstClueContent: '你收到密信，得知今日西市将有大事发生。',
    currentPhase: 'search',
    unlockedAreas: ['西市', '靖安司'],
    remainingTime: 19200,
    totalTime: 21600,
    startedAt: '2025-07-01T19:30:00Z',
    currentAct: 1,
    cluesFound: ['c2-1'],
    isOvertime: false,
    overtimeMinutes: 0,
    extendedPaid: false,
  },
  {
    id: 'gp3',
    bookingId: 'b6',
    sessionId: 'sess3',
    playerId: 'p1',
    scriptId: 's3',
    characterId: 'char1',
    characterName: '奥利弗·特维斯特',
    characterDescription: '孤儿，在孤儿院长大，后来被费金带到伦敦贫民窟。',
    firstClueId: 'c3-1',
    firstClueContent: '你看到一个神秘的男人向你询问了奇怪的问题。',
    currentPhase: 'confrontation',
    unlockedAreas: ['孤儿院', '地下酒馆', '泰晤士河畔', '教父宅邸'],
    remainingTime: -900,
    totalTime: 14400,
    startedAt: '2025-07-02T10:00:00Z',
    currentAct: 3,
    cluesFound: ['c3-1', 'c3-2', 'c3-3'],
    isOvertime: true,
    overtimeMinutes: 15,
    extendedPaid: false,
  },
];

const mockGameHints: GameHint[] = [
  { id: 'hint1', scriptId: 's1', phase: 'search', triggerAt: 60, title: '初始线索指引', content: '注意观察一等舱中每位乘客的随身物品，怀表的时间并非巧合', targetRole: 'host' },
  { id: 'hint2', scriptId: 's1', phase: 'search', triggerAt: 30, title: '搜索阶段提示', content: '甲板上发现的脚印方向与船员证词矛盾', targetRole: 'player' },
  { id: 'hint3', scriptId: 's1', phase: 'reasoning', triggerAt: 45, title: '推理阶段引导', content: '将三封密信的落款时间与乘客活动时间对比', targetRole: 'host' },
  { id: 'hint4', scriptId: 's1', phase: 'reasoning', triggerAt: 20, title: '关键推理提示', content: '谁在2:20分不在自己的舱室？', targetRole: 'player' },
  { id: 'hint5', scriptId: 's1', phase: 'confrontation', triggerAt: 30, title: '对峙阶段提醒', content: '现在是揭露身份的最佳时机，注意观察谁在说谎', targetRole: 'host' },
  { id: 'hint6', scriptId: 's1', phase: 'confrontation', triggerAt: 15, title: '对峙关键线索', content: '救生艇名单上多出的三人分别是谁？', targetRole: 'player' },
  { id: 'hint7', scriptId: 's1', phase: 'final', triggerAt: 20, title: '终局提示', content: '保险箱密码与船长怀表上的数字有关', targetRole: 'host' },
  { id: 'hint8', scriptId: 's2', phase: 'search', triggerAt: 60, title: '长安搜索指引', content: '西市中有一个摊位是狼卫的联络点', targetRole: 'host' },
  { id: 'hint9', scriptId: 's2', phase: 'search', triggerAt: 30, title: '西市线索提示', content: '注意每个摊位的营业时间，有人不在场证明是假的', targetRole: 'player' },
  { id: 'hint10', scriptId: 's2', phase: 'reasoning', triggerAt: 45, title: '推理引导', content: '地下密道的入口隐藏在一家胡商的店铺中', targetRole: 'host' },
  { id: 'hint11', scriptId: 's2', phase: 'reasoning', triggerAt: 20, title: '关键推理', content: '狼卫密信中的内应代号对应的是某人的字号', targetRole: 'player' },
  { id: 'hint12', scriptId: 's2', phase: 'confrontation', triggerAt: 30, title: '对峙提醒', content: '令牌的消失与内应的身份密不可分', targetRole: 'host' },
  { id: 'hint13', scriptId: 's2', phase: 'final', triggerAt: 20, title: '终局提示', content: '城防图的薄弱点需要从历史地图中找到对照', targetRole: 'host' },
  { id: 'hint14', scriptId: 's3', phase: 'search', triggerAt: 60, title: '雾都搜索指引', content: '泰晤士河畔的脚印有两组，一组大一组小', targetRole: 'host' },
  { id: 'hint15', scriptId: 's3', phase: 'reasoning', triggerAt: 45, title: '推理引导', content: '教父账本中的资金流向与某位绅士的支出吻合', targetRole: 'host' },
  { id: 'hint16', scriptId: 's3', phase: 'confrontation', triggerAt: 30, title: '对峙提示', content: '双重身份的人今天就在你们中间', targetRole: 'player' },
  { id: 'hint17', scriptId: 's3', phase: 'final', triggerAt: 20, title: '终局提示', content: '遗嘱中隐藏的条件与血缘有关', targetRole: 'host' },
  { id: 'hint18', scriptId: 's4', phase: 'search', triggerAt: 60, title: '婚礼搜索指引', content: '婚纱上的血迹属于第三个人', targetRole: 'host' },
  { id: 'hint19', scriptId: 's4', phase: 'reasoning', triggerAt: 45, title: '推理引导', content: '毒药瓶上的指纹与在场某位女性吻合', targetRole: 'host' },
  { id: 'hint20', scriptId: 's4', phase: 'confrontation', triggerAt: 30, title: '对峙提示', content: '三位假身份宾客中有一位是来复仇的', targetRole: 'player' },
  { id: 'hint21', scriptId: 's4', phase: 'final', triggerAt: 20, title: '终局提示', content: '家族徽章上的暗纹需要用烛光透视', targetRole: 'host' },
  { id: 'hint22', scriptId: 's5', phase: 'search', triggerAt: 60, title: '幽灵船搜索指引', content: '航海日志被撕去的页面藏在天花板夹层中', targetRole: 'host' },
  { id: 'hint23', scriptId: 's5', phase: 'reasoning', triggerAt: 45, title: '推理引导', content: '船长室暗格中的三封密信来自不同年代', targetRole: 'host' },
  { id: 'hint24', scriptId: 's5', phase: 'confrontation', triggerAt: 30, title: '对峙提示', content: '多出的那名乘客从未出现在任何港口的登船记录中', targetRole: 'player' },
  { id: 'hint25', scriptId: 's5', phase: 'final', triggerAt: 20, title: '终局提示', content: '百年前的沉船坐标就是你们现在的位置', targetRole: 'host' },
  { id: 'hint26', scriptId: 's6', phase: 'search', triggerAt: 60, title: '末日搜索指引', content: '加密终端的屏幕上闪烁着某种规律', targetRole: 'host' },
  { id: 'hint27', scriptId: 's6', phase: 'reasoning', triggerAt: 45, title: '推理引导', content: '倒计时程序的设计风格与某位工程师的编码习惯一致', targetRole: 'host' },
  { id: 'hint28', scriptId: 's6', phase: 'confrontation', triggerAt: 30, title: '对峙提示', content: '关闭安全协议的IP地址来自内部网络', targetRole: 'player' },
  { id: 'hint29', scriptId: 's6', phase: 'final', triggerAt: 20, title: '终局提示', content: '后门密钥的线索隐藏在陈博士的论文中', targetRole: 'host' },
];

interface GameState {
  gameProgress: GameProgress[];
  gameHints: GameHint[];
}

interface GameActions {
  startGame: (bookingId: string, sessionId: string, playerId: string, scriptId: string, totalTime: number, character: { id: string; name: string; description: string }, firstClue?: { id: string; content: string }) => void;
  updateProgress: (id: string, partial: Partial<GameProgress>) => void;
  checkOvertime: (id: string, standardDuration: number) => void;
  triggerExtensionPayment: (id: string) => void;
  getProgressBySession: (sessionId: string) => GameProgress[];
  getProgressByPlayer: (playerId: string) => GameProgress[];
  advancePhase: (id: string) => void;
  unlockArea: (id: string, areaName: string) => void;
  findClue: (id: string, clueId: string) => void;
}

const phaseOrder: GamePhase[] = ['search', 'reasoning', 'confrontation', 'final'];

export const useGameStore = create<GameState & GameActions>()(
  persist(
    (set, get) => ({
      gameProgress: mockGameProgress,
      gameHints: mockGameHints,
      startGame: (bookingId, sessionId, playerId, scriptId, totalTime, character, firstClue) => {
        const existingProgress = get().gameProgress.find((gp) => gp.bookingId === bookingId);
        if (existingProgress) return;
        const progress: GameProgress = {
          id: `gp${Date.now()}`,
          bookingId,
          sessionId,
          playerId,
          scriptId,
          characterId: character.id,
          characterName: character.name,
          characterDescription: character.description,
          firstClueId: firstClue?.id,
          firstClueContent: firstClue?.content,
          currentPhase: 'search',
          unlockedAreas: [],
          remainingTime: totalTime,
          totalTime,
          startedAt: new Date().toISOString(),
          currentAct: 1,
          cluesFound: firstClue ? [firstClue.id] : [],
          isOvertime: false,
          overtimeMinutes: 0,
          extendedPaid: false,
        };
        set((state) => ({ gameProgress: [...state.gameProgress, progress] }));
      },
      updateProgress: (id, partial) => {
        set((state) => ({
          gameProgress: state.gameProgress.map((gp) =>
            gp.id === id ? { ...gp, ...partial } : gp
          ),
        }));
      },
      checkOvertime: (id, standardDuration) => {
        const progress = get().gameProgress.find((gp) => gp.id === id);
        if (!progress) return;
        const elapsed = progress.totalTime - progress.remainingTime;
        if (elapsed > standardDuration) {
          const overtimeMinutes = Math.ceil((elapsed - standardDuration) / 60);
          set((state) => ({
            gameProgress: state.gameProgress.map((gp) =>
              gp.id === id ? { ...gp, isOvertime: true, overtimeMinutes } : gp
            ),
          }));
        }
      },
      triggerExtensionPayment: (id) => {
        set((state) => ({
          gameProgress: state.gameProgress.map((gp) =>
            gp.id === id ? { ...gp, extendedPaid: true } : gp
          ),
        }));
      },
      getProgressBySession: (sessionId) => get().gameProgress.filter((gp) => gp.sessionId === sessionId),
      getProgressByPlayer: (playerId) => get().gameProgress.filter((gp) => gp.playerId === playerId),
      advancePhase: (id) => {
        const progress = get().gameProgress.find((gp) => gp.id === id);
        if (!progress) return;
        const currentIndex = phaseOrder.indexOf(progress.currentPhase);
        if (currentIndex < phaseOrder.length - 1) {
          set((state) => ({
            gameProgress: state.gameProgress.map((gp) =>
              gp.id === id
                ? { ...gp, currentPhase: phaseOrder[currentIndex + 1], currentAct: gp.currentAct + 1 }
                : gp
            ),
          }));
        }
      },
      unlockArea: (id, areaName) => {
        const progress = get().gameProgress.find((gp) => gp.id === id);
        if (!progress) return;
        if (!progress.unlockedAreas.includes(areaName)) {
          set((state) => ({
            gameProgress: state.gameProgress.map((gp) =>
              gp.id === id ? { ...gp, unlockedAreas: [...gp.unlockedAreas, areaName] } : gp
            ),
          }));
        }
      },
      findClue: (id, clueId) => {
        const progress = get().gameProgress.find((gp) => gp.id === id);
        if (!progress) return;
        if (!progress.cluesFound.includes(clueId)) {
          set((state) => ({
            gameProgress: state.gameProgress.map((gp) =>
              gp.id === id ? { ...gp, cluesFound: [...gp.cluesFound, clueId] } : gp
            ),
          }));
        }
      },
    }),
    {
      name: 'mystery-game',
    }
  )
);
