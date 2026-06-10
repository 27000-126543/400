import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Script, ScriptStatus, ClueCard, Character } from '../types';
import { checkScriptSimilarity } from '../utils/similarity';
import { useNotificationStore } from './notificationStore';

const mockClueCards: ClueCard[] = [
  { id: 'c1-1', scriptId: 's1', cardNumber: 1, title: '破碎的怀表', content: '一块停摆在凌晨2:20的怀表，表盖内侧刻有"E.M."字样', phase: 'search' },
  { id: 'c1-2', scriptId: 's1', cardNumber: 2, title: '船长的密信', content: '一封被烧毁部分的信件，提到"冰山警告已被忽视"', phase: 'reasoning' },
  { id: 'c1-3', scriptId: 's1', cardNumber: 3, title: '救生艇名单', content: '救生艇编号与实际登艇记录不符，多出三人', phase: 'confrontation' },
  { id: 'c1-4', scriptId: 's1', cardNumber: 4, title: '最后的真相', content: '船长室保险箱中的遗嘱揭示了一切', phase: 'final' },
  { id: 'c2-1', scriptId: 's2', cardNumber: 1, title: '消失的令牌', content: '靖安司令牌不翼而飞，最后一任持有人已死', phase: 'search' },
  { id: 'c2-2', scriptId: 's2', cardNumber: 2, title: '地下密道地图', content: '西市地下发现唐代遗留密道网络', phase: 'reasoning' },
  { id: 'c2-3', scriptId: 's2', cardNumber: 3, title: '狼卫密信', content: '突厥狼卫的密信中提到了内应代号', phase: 'confrontation' },
  { id: 'c2-4', scriptId: 's2', cardNumber: 4, title: '长安城防图', content: '城防图的薄弱点与暗杀计划完全吻合', phase: 'final' },
  { id: 'c3-1', scriptId: 's3', cardNumber: 1, title: '雾中的脚印', content: '泰晤士河畔发现往返孤儿院的特殊脚印', phase: 'search' },
  { id: 'c3-2', scriptId: 's3', cardNumber: 2, title: '教父的账本', content: '地下组织资金流向指向一个意想不到的人', phase: 'reasoning' },
  { id: 'c3-3', scriptId: 's3', cardNumber: 3, title: '双重身份', content: '某人拥有两套完整的身份文件', phase: 'confrontation' },
  { id: 'c3-4', scriptId: 's3', cardNumber: 4, title: '遗嘱的秘密', content: '遗产继承条件中隐藏着惊天秘密', phase: 'final' },
  { id: 'c4-1', scriptId: 's4', cardNumber: 1, title: '染红的婚纱', content: '婚纱上发现不属于新娘的血迹', phase: 'search' },
  { id: 'c4-2', scriptId: 's4', cardNumber: 2, title: '毒药瓶', content: '在新郎书房发现标记为"鹤顶红"的小瓶', phase: 'reasoning' },
  { id: 'c4-3', scriptId: 's4', cardNumber: 3, title: '宾客名单', content: '宾客中混入了三位使用假身份的人', phase: 'confrontation' },
  { id: 'c4-4', scriptId: 's4', cardNumber: 4, title: '家族徽章', content: '两家族徽章上的暗纹揭示百年恩怨', phase: 'final' },
  { id: 'c5-1', scriptId: 's5', cardNumber: 1, title: '航海日志', content: '最后一页记录着"它不是风暴"，之后便是空白', phase: 'search' },
  { id: 'c5-2', scriptId: 's5', cardNumber: 2, title: '船舱暗格', content: '船长室地板下发现隐藏的暗格，内有三封密信', phase: 'reasoning' },
  { id: 'c5-3', scriptId: 's5', cardNumber: 3, title: '幽灵乘客', content: '登船记录显示比实际乘客多出一人', phase: 'confrontation' },
  { id: 'c5-4', scriptId: 's5', cardNumber: 4, title: '沉船坐标', content: '坐标指向一百年前另一艘消失的船', phase: 'final' },
  { id: 'c6-1', scriptId: 's6', cardNumber: 1, title: '加密终端', content: '服务器室发现一台仍在运行的加密终端', phase: 'search' },
  { id: 'c6-2', scriptId: 's6', cardNumber: 2, title: '倒计时程序', content: '系统中发现48小时倒计时自毁程序', phase: 'reasoning' },
  { id: 'c6-3', scriptId: 's6', cardNumber: 3, title: '内鬼证据', content: '访问日志显示有人从内部关闭了安全协议', phase: 'confrontation' },
  { id: 'c6-4', scriptId: 's6', cardNumber: 4, title: '最终密钥', content: '密码创始人留下的后门密钥可以阻止一切', phase: 'final' },
];

const mockCharacters: Character[] = [
  { id: 'ch1-1', scriptId: 's1', name: '爱德华·莫里森', description: '泰坦尼克号一等舱乘客，富有的钢铁大亨', skills: ['洞察', '威压'], isSecretRole: false, firstClueId: 'c1-1' },
  { id: 'ch1-2', scriptId: 's1', name: '玛格丽特·布朗', description: '人称"不沉的莫莉"，社交名媛', skills: ['交际', '直觉'], isSecretRole: false, firstClueId: 'c1-2' },
  { id: 'ch1-3', scriptId: 's1', name: '托马斯·安德鲁斯', description: '泰坦尼克号设计师，对船只构造了如指掌', skills: ['分析', '推理'], isSecretRole: true, firstClueId: 'c1-3' },
  { id: 'ch1-4', scriptId: 's1', name: '弗雷德里克·弗利特', description: '瞭望员，第一个发现冰山的人', skills: ['观察', '警觉'], isSecretRole: false, firstClueId: 'c1-1' },
  { id: 'ch1-5', scriptId: 's1', name: '本杰明·古根海姆', description: '矿业巨头，面对死亡选择体面地离去', skills: ['魅力', '冷静'], isSecretRole: false, firstClueId: 'c1-2' },
  { id: 'ch1-6', scriptId: 's1', name: '约瑟芬·贝克', description: '头等舱的神秘贵妇，身份存疑', skills: ['伪装', '欺骗'], isSecretRole: true, firstClueId: 'c1-4' },
  { id: 'ch2-1', scriptId: 's2', name: '张小敬', description: '不良帅，长安城中最熟悉黑暗面的人', skills: ['追踪', '格斗'], isSecretRole: false, firstClueId: 'c2-1' },
  { id: 'ch2-2', scriptId: 's2', name: '李必', description: '靖安司丞，年轻有为的朝廷官员', skills: ['谋略', '调度'], isSecretRole: false, firstClueId: 'c2-2' },
  { id: 'ch2-3', scriptId: 's2', name: '龙波', description: '蚍蜉首领，曾经的第八军团老兵', skills: ['潜伏', '爆破'], isSecretRole: true, firstClueId: 'c2-3' },
  { id: 'ch2-4', scriptId: 's2', name: '檀棋', description: '李必身边的侍女，聪慧过人', skills: ['情报', '伪装'], isSecretRole: false, firstClueId: 'c2-1' },
  { id: 'ch2-5', scriptId: 's2', name: '姚汝能', description: '靖安司旅贲军统领', skills: ['武力', '忠诚'], isSecretRole: false, firstClueId: 'c2-2' },
  { id: 'ch2-6', scriptId: 's2', name: '何执正', description: '靖安司令，表面忠正的老臣', skills: ['权谋', '隐忍'], isSecretRole: true, firstClueId: 'c2-4' },
  { id: 'ch3-1', scriptId: 's3', name: '奥利弗·特威斯特', description: '孤儿院出身的少年，善良却身处黑暗', skills: ['生存', '直觉'], isSecretRole: false, firstClueId: 'c3-1' },
  { id: 'ch3-2', scriptId: 's3', name: '费金', description: '掌控伦敦地下世界的老教父', skills: ['操控', '隐匿'], isSecretRole: true, firstClueId: 'c3-2' },
  { id: 'ch3-3', scriptId: 's3', name: '南希', description: '费金团伙中的善良女子，内心挣扎', skills: ['同情', '观察'], isSecretRole: false, firstClueId: 'c3-1' },
  { id: 'ch3-4', scriptId: 's3', name: '比尔·赛克斯', description: '残暴的盗贼，费金的左膀右臂', skills: ['暴力', '威胁'], isSecretRole: false, firstClueId: 'c3-2' },
  { id: 'ch3-5', scriptId: 's3', name: '布朗罗先生', description: '富有的老绅士，似乎与奥利弗有某种联系', skills: ['调查', '资源'], isSecretRole: false, firstClueId: 'c3-3' },
  { id: 'ch4-1', scriptId: 's4', name: '林婉清', description: '新娘，林家独女，温柔外表下藏着秘密', skills: ['演技', '谋略'], isSecretRole: true, firstClueId: 'c4-1' },
  { id: 'ch4-2', scriptId: 's4', name: '赵明轩', description: '新郎，赵家嫡长子，看似风光实则无奈', skills: ['隐忍', '观察'], isSecretRole: false, firstClueId: 'c4-2' },
  { id: 'ch4-3', scriptId: 's4', name: '林老爷', description: '林家族长，两家联姻的推动者', skills: ['权谋', '威压'], isSecretRole: false, firstClueId: 'c4-1' },
  { id: 'ch4-4', scriptId: 's4', name: '赵夫人', description: '赵家主母，对这场婚事态度暧昧', skills: ['洞察', '毒术'], isSecretRole: true, firstClueId: 'c4-2' },
  { id: 'ch4-5', scriptId: 's4', name: '神秘宾客', description: '不请自来的陌生人，声称是故人之子', skills: ['伪装', '推理'], isSecretRole: false, firstClueId: 'c4-3' },
  { id: 'ch4-6', scriptId: 's4', name: '丫鬟小翠', description: '新娘的贴身丫鬟，知道太多秘密', skills: ['窃听', '告密'], isSecretRole: false, firstClueId: 'c4-4' },
  { id: 'ch5-1', scriptId: 's5', name: '陈远航', description: '幽灵号船长，沉默寡言的退伍军人', skills: ['航海', '冷静'], isSecretRole: false, firstClueId: 'c5-1' },
  { id: 'ch5-2', scriptId: 's5', name: '苏婉容', description: '船上医生，温柔专业但身份可疑', skills: ['医术', '分析'], isSecretRole: true, firstClueId: 'c5-2' },
  { id: 'ch5-3', scriptId: 's5', name: '老王', description: '轮机长，在船上工作三十年的老水手', skills: ['机械', '经验'], isSecretRole: false, firstClueId: 'c5-1' },
  { id: 'ch5-4', scriptId: 's5', name: '张记者', description: '随船记者，调查幽灵船传闻而来', skills: ['调查', '拍照'], isSecretRole: false, firstClueId: 'c5-3' },
  { id: 'ch5-5', scriptId: 's5', name: '林富商', description: '神秘富商，包下整艘船的真正老板', skills: ['金钱', '操控'], isSecretRole: true, firstClueId: 'c5-4' },
  { id: 'ch6-1', scriptId: 's6', name: '陈博士', description: '密码学创始人，末日计划的发起人', skills: ['编程', '推理'], isSecretRole: false, firstClueId: 'c6-1' },
  { id: 'ch6-2', scriptId: 's6', name: '刘安全', description: '网络安全主管，掌握系统最高权限', skills: ['黑客', '防御'], isSecretRole: true, firstClueId: 'c6-3' },
  { id: 'ch6-3', scriptId: 's6', name: '赵助理', description: '陈博士的助手，了解大部分项目细节', skills: ['记忆', '观察'], isSecretRole: false, firstClueId: 'c6-2' },
  { id: 'ch6-4', scriptId: 's6', name: '王特工', description: '政府派来的特别行动人员', skills: ['格斗', '审讯'], isSecretRole: false, firstClueId: 'c6-1' },
  { id: 'ch6-5', scriptId: 's6', name: '李黑客', description: '被秘密雇佣的黑客，目的不明', skills: ['入侵', '破解'], isSecretRole: true, firstClueId: 'c6-4' },
];

const mockScripts: Script[] = [
  {
    id: 's1',
    name: '沉没的泰坦尼克号',
    description: '1912年，泰坦尼克号首航，一场精心策划的阴谋正在豪华客轮上展开。当冰山撞击的那一刻，你才发现真正的危险不在海上……',
    difficulty: 'hard',
    minPlayers: 5,
    maxPlayers: 7,
    standardDuration: 300,
    files: [],
    clueCards: mockClueCards.filter((c) => c.scriptId === 's1'),
    characters: mockCharacters.filter((c) => c.scriptId === 's1'),
    status: 'approved',
    similarityScore: 0,
    basePrice: 168,
    currentPrice: 168,
    createdBy: 'm1',
    createdAt: '2025-01-15T10:00:00Z',
    updatedAt: '2025-01-15T10:00:00Z',
    tags: ['民国', '航海', '推理', '阵营'],
    rating: 4.8,
    totalRatings: 156,
    popularity: 92,
    storeIds: ['store1', 'store2'],
  },
  {
    id: 's2',
    name: '长安十二时辰',
    description: '大唐天宝三载，上元节前夕，长安城陷入危机。突厥狼卫潜入城中，一场惊天阴谋即将引爆。十二个时辰，你能否拯救长安？',
    difficulty: 'expert',
    minPlayers: 6,
    maxPlayers: 8,
    standardDuration: 360,
    files: [],
    clueCards: mockClueCards.filter((c) => c.scriptId === 's2'),
    characters: mockCharacters.filter((c) => c.scriptId === 's2'),
    status: 'approved',
    similarityScore: 0,
    basePrice: 198,
    currentPrice: 198,
    createdBy: 'm1',
    createdAt: '2025-02-10T08:00:00Z',
    updatedAt: '2025-02-10T08:00:00Z',
    tags: ['古代', '权谋', '阵营', '推理'],
    rating: 4.9,
    totalRatings: 203,
    popularity: 98,
    storeIds: ['store1', 'store3'],
  },
  {
    id: 's3',
    name: '雾都孤儿',
    description: '维多利亚时代的伦敦，雾气笼罩下的暗巷中隐藏着不为人知的秘密。当孤儿院的孩子接连失踪，真相远比想象中更加黑暗……',
    difficulty: 'medium',
    minPlayers: 4,
    maxPlayers: 6,
    standardDuration: 240,
    files: [],
    clueCards: mockClueCards.filter((c) => c.scriptId === 's3'),
    characters: mockCharacters.filter((c) => c.scriptId === 's3'),
    status: 'approved',
    similarityScore: 0,
    basePrice: 128,
    currentPrice: 128,
    createdBy: 'm1',
    createdAt: '2025-03-05T14:00:00Z',
    updatedAt: '2025-03-05T14:00:00Z',
    tags: ['欧美', '悬疑', '情感', '推理'],
    rating: 4.5,
    totalRatings: 89,
    popularity: 75,
    storeIds: ['store2'],
  },
  {
    id: 's4',
    name: '血色婚礼',
    description: '民国年间，两大世家的联姻婚礼上，新郎离奇中毒身亡。喜堂变灵堂，每个人都是嫌疑人，每个人都有不可告人的秘密……',
    difficulty: 'hard',
    minPlayers: 5,
    maxPlayers: 7,
    standardDuration: 300,
    files: [],
    clueCards: mockClueCards.filter((c) => c.scriptId === 's4'),
    characters: mockCharacters.filter((c) => c.scriptId === 's4'),
    status: 'approved',
    similarityScore: 0,
    basePrice: 158,
    currentPrice: 158,
    createdBy: 'm1',
    createdAt: '2025-04-20T09:00:00Z',
    updatedAt: '2025-04-20T09:00:00Z',
    tags: ['民国', '家族', '情感', '阵营'],
    rating: 4.7,
    totalRatings: 132,
    popularity: 88,
    storeIds: ['store1', 'store2', 'store3'],
  },
  {
    id: 's5',
    name: '幽灵船',
    description: '一艘载着秘密的货轮在太平洋上航行，船员接连失踪，诡异事件不断发生。当浓雾散去，你发现这艘船的航向从未改变——它驶向的是一百年前的坐标……',
    difficulty: 'medium',
    minPlayers: 4,
    maxPlayers: 6,
    standardDuration: 240,
    files: [],
    clueCards: mockClueCards.filter((c) => c.scriptId === 's5'),
    characters: mockCharacters.filter((c) => c.scriptId === 's5'),
    status: 'approved',
    similarityScore: 0,
    basePrice: 138,
    currentPrice: 138,
    createdBy: 'm1',
    createdAt: '2025-05-12T11:00:00Z',
    updatedAt: '2025-05-12T11:00:00Z',
    tags: ['航海', '恐怖', '悬疑', '推理'],
    rating: 4.6,
    totalRatings: 97,
    popularity: 80,
    storeIds: ['store2', 'store3'],
  },
  {
    id: 's6',
    name: '末日密码',
    description: '2045年，全球最大科技公司内部启动了代号"末日"的秘密计划。当自毁程序开始倒计时，你必须在内鬼的阻挠下找到密钥，拯救数十亿人的数据……',
    difficulty: 'expert',
    minPlayers: 4,
    maxPlayers: 6,
    standardDuration: 270,
    files: [],
    clueCards: mockClueCards.filter((c) => c.scriptId === 's6'),
    characters: mockCharacters.filter((c) => c.scriptId === 's6'),
    status: 'approved',
    similarityScore: 0,
    basePrice: 188,
    currentPrice: 188,
    createdBy: 'm1',
    createdAt: '2025-06-01T16:00:00Z',
    updatedAt: '2025-06-01T16:00:00Z',
    tags: ['科幻', '黑客', '阵营', '推理'],
    rating: 4.4,
    totalRatings: 65,
    popularity: 70,
    storeIds: ['store1', 'store3'],
  },
];

interface ScriptState {
  scripts: Script[];
  reviewQueue: Script[];
}

interface ScriptActions {
  addScript: (script: Omit<Script, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'similarityScore'>) => { script: Script; similarity: { isDuplicate: boolean; similarityScore: number; matchedScripts: Array<{ id: string; name: string; score: number }> } };
  approveScript: (id: string) => void;
  rejectScript: (id: string) => void;
  updateScript: (id: string, partial: Partial<Script>) => void;
  getScriptById: (id: string) => Script | undefined;
  getScriptsByStatus: (status: ScriptStatus) => Script[];
}

export const useScriptStore = create<ScriptState & ScriptActions>()(
  persist(
    (set, get) => ({
      scripts: mockScripts,
      reviewQueue: [],
      addScript: (scriptData) => {
        const id = `s${Date.now()}`;
        const now = new Date().toISOString();
        const content = `${scriptData.name} ${scriptData.description}`;
        const existing = get().scripts.map((s) => ({
          id: s.id,
          name: s.name,
          content: `${s.name} ${s.description}`,
        }));
        const similarity = checkScriptSimilarity(content, existing);
        const newScript: Script = {
          ...scriptData,
          id,
          createdAt: now,
          updatedAt: now,
          status: similarity.similarityScore > 0.3 ? 'locked' : 'pending',
          similarityScore: similarity.similarityScore,
        };
        set((state) => {
          const newScripts = [...state.scripts, newScript];
          const newReviewQueue =
            similarity.similarityScore > 0.3
              ? [...state.reviewQueue, newScript]
              : state.reviewQueue;
          return { scripts: newScripts, reviewQueue: newReviewQueue };
        });
        if (similarity.isDuplicate) {
          useNotificationStore.getState().addNotification({
            userId: 'm1',
            type: 'script_locked',
            title: '剧本重复警告',
            content: `新剧本「${scriptData.name}」与现有剧本相似度达 ${(similarity.similarityScore * 100).toFixed(1)}%，已锁定待人工审核`,
            relatedId: id,
            relatedType: 'script',
            hasAttachment: true,
          });
        } else {
          useNotificationStore.getState().addNotification({
            userId: 'm1',
            type: 'script_review',
            title: '新剧本待审核',
            content: `新剧本「${scriptData.name}」已提交，等待审核`,
            relatedId: id,
            relatedType: 'script',
            hasAttachment: false,
          });
        }
        return { script: newScript, similarity };
      },
      approveScript: (id) => {
        set((state) => ({
          scripts: state.scripts.map((s) =>
            s.id === id
              ? { ...s, status: 'approved' as ScriptStatus, updatedAt: new Date().toISOString() }
              : s
          ),
          reviewQueue: state.reviewQueue.filter((s) => s.id !== id),
        }));
      },
      rejectScript: (id) => {
        set((state) => ({
          scripts: state.scripts.map((s) =>
            s.id === id
              ? { ...s, status: 'rejected' as ScriptStatus, updatedAt: new Date().toISOString() }
              : s
          ),
          reviewQueue: state.reviewQueue.filter((s) => s.id !== id),
        }));
      },
      updateScript: (id, partial) => {
        set((state) => ({
          scripts: state.scripts.map((s) =>
            s.id === id ? { ...s, ...partial, updatedAt: new Date().toISOString() } : s
          ),
        }));
      },
      getScriptById: (id) => get().scripts.find((s) => s.id === id),
      getScriptsByStatus: (status) => get().scripts.filter((s) => s.status === status),
    }),
    {
      name: 'mystery-scripts',
    }
  )
);
