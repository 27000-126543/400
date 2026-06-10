import dayjs from 'dayjs';
import { useBookingStore } from '../stores/bookingStore';
import { useScriptStore } from '../stores/scriptStore';
import { useComplaintStore } from '../stores/complaintStore';
import { useGameStore } from '../stores/gameStore';
import { useFinanceStore } from '../stores/financeStore';
import type { Notification, NotificationType } from '../types';

const typeLabelMap: Record<NotificationType, string> = {
  booking_success: '预约成功凭证',
  booking_waitlist: '候补排队凭证',
  check_in: '签到凭证',
  payment_extended: '延长付费凭证',
  script_review: '剧本审核凭证',
  script_locked: '剧本锁定凭证',
  script_approved: '剧本审核通过凭证',
  game_overtime: '游戏超时凭证',
  game_hint: '游戏提示',
  complaint_new: '投诉受理凭证',
  complaint_assigned: '投诉分配凭证',
  complaint_resolved: '投诉处理凭证',
  complaint_closed: '投诉关闭凭证',
  price_adjusted: '价格调整凭证',
  finance_report: '财务报表凭证',
};

const statusLabels: Record<string, string> = {
  confirmed: '已确认',
  waitlisted: '候补中',
  checked_in: '已签到',
  cancelled: '已取消',
  completed: '已完成',
  pending: '待审核',
  locked: '已锁定(重复＞30%)',
  approved: '已通过',
  rejected: '已拒绝',
  new: '新建',
  assigned: '已分配',
  processing: '处理中',
  resolved: '已解决',
  closed: '已关闭',
};

const storeNameMap: Record<string, string> = {
  store1: '沉浸馆·旗舰店',
  store2: '沉浸馆·城西店',
  store3: '沉浸馆·新区店',
};

function formatSeconds(sec: number): string {
  const absSec = Math.abs(sec);
  const h = Math.floor(absSec / 3600);
  const m = Math.floor((absSec % 3600) / 60);
  const s = absSec % 60;
  const prefix = sec < 0 ? '-' : '';
  if (h > 0) {
    return `${prefix}${h}小时${m}分${s}秒`;
  }
  return `${prefix}${m}分${s}秒`;
}

export function generateVoucherContent(notification: Notification): string {
  const typeLabel = typeLabelMap[notification.type] || '业务凭证';
  const now = dayjs().format('YYYY-MM-DD HH:mm:ss');
  const relatedId = notification.relatedId || notification.id;

  let content = `
=========================================
          剧本杀沉浸式体验馆
           ${typeLabel}
=========================================

【凭证编号】${notification.id}
【业务编号】${relatedId}
【通知类型】${typeLabel}
【生成时间】${now}
【通知时间】${dayjs(notification.createdAt).format('YYYY-MM-DD HH:mm:ss')}
【接收人ID】${notification.userId}

`;

  try {
    content += generateBusinessSection(notification, relatedId);
  } catch {
    content += `【业务信息】
  业务编号：${relatedId}
  通知类型：${typeLabel}
  接收人：${notification.userId}
  通知内容：${notification.content}
`;
  }

  content += `
【通知详情】
${notification.content}

=========================================
  本凭证由系统自动生成，具有法律效力
  如有疑问请联系客服：400-888-8888
=========================================
`;

  return content;
}

function generateBusinessSection(notification: Notification, relatedId: string): string {
  if (notification.relatedType === 'booking' || notification.type === 'booking_success' || notification.type === 'booking_waitlist' || notification.type === 'check_in') {
    return generateBookingSection(relatedId);
  }
  if (notification.relatedType === 'script' || notification.type === 'script_review' || notification.type === 'script_locked' || notification.type === 'script_approved') {
    return generateScriptSection(relatedId);
  }
  if (notification.relatedType === 'complaint' || notification.type === 'complaint_new' || notification.type === 'complaint_assigned' || notification.type === 'complaint_resolved' || notification.type === 'complaint_closed') {
    return generateComplaintSection(relatedId);
  }
  if (notification.relatedType === 'game' || notification.type === 'game_overtime' || notification.type === 'payment_extended') {
    return generateGameSection(relatedId);
  }
  if (notification.relatedType === 'report' || notification.relatedType === 'finance' || notification.type === 'finance_report') {
    return generateReportSection(relatedId);
  }
  if (notification.relatedType === 'pricing' || notification.type === 'price_adjusted') {
    return generatePricingSection(relatedId);
  }
  return `【业务信息】
  业务编号：${relatedId}
  通知内容：${notification.content}
`;
}

function generateBookingSection(relatedId: string): string {
  const booking = useBookingStore.getState().bookings.find((b) => b.id === relatedId);
  if (!booking) {
    return `【预约信息】
  预约ID：${relatedId}
  (预约记录已归档，详细数据请联系客服查询)
`;
  }
  const session = typeof booking.sessionId === 'object' ? booking.sessionId : null;
  const script = session ? useScriptStore.getState().scripts.find((s) => s.id === session.scriptId) : null;
  let result = `【预约信息】
  预约ID：${booking.id}
  剧本名称：${script?.name || '未知'}
  场次ID：${session?.id || '未知'}
  日期时间：${session?.date || ''} ${session?.startTime || ''} - ${session?.endTime || ''}
  房间号：${session?.roomNumber || '未知'}
  门店：${session?.storeId ? storeNameMap[session.storeId] || session.storeId : '未知'}
  主持人ID：${session?.hostId || '未知'}
  玩家ID：${booking.playerId}
  预约状态：${statusLabels[booking.status] || booking.status}
  候补位置：${booking.waitlistPosition ? `第${booking.waitlistPosition}位` : '无'}
  签到时间：${booking.checkedInAt ? dayjs(booking.checkedInAt).format('YYYY-MM-DD HH:mm:ss') : '未签到'}
  分配角色：${booking.characterName || '未分配'}
`;
  if (session) {
    result += `  价格：¥${session.price}
`;
  }
  return result;
}

function generateScriptSection(relatedId: string): string {
  const script = useScriptStore.getState().scripts.find((s) => s.id === relatedId);
  if (!script) {
    return `【剧本信息】
  剧本ID：${relatedId}
  (剧本记录已归档，详细数据请联系客服查询)
`;
  }
  return `【剧本信息】
  剧本ID：${script.id}
  剧本名称：${script.name}
  难度等级：${script.difficulty}
  玩家人数：${script.minPlayers}-${script.maxPlayers}人
  标准时长：${script.standardDuration}分钟
  创作者ID：${script.createdBy}
  相似度：${(script.similarityScore * 100).toFixed(1)}%
  当前状态：${statusLabels[script.status] || script.status}
  创建时间：${dayjs(script.createdAt).format('YYYY-MM-DD HH:mm:ss')}
  基础价格：¥${script.basePrice}
  当前价格：¥${script.currentPrice}
  好评率：${(script.rating * 20).toFixed(0)}%
  热度指数：${script.popularity.toFixed(2)}
  标签：${script.tags.join('、') || '无'}
`;
}

function generateComplaintSection(relatedId: string): string {
  const complaint = useComplaintStore.getState().complaints.find((c) => c.id === relatedId);
  if (!complaint) {
    return `【投诉信息】
  投诉编号：${relatedId}
  (投诉记录已归档，详细数据请联系客服查询)
`;
  }
  let result = `【投诉信息】
  投诉编号：${complaint.id}
  投诉类型：${complaint.type}
  投诉玩家：${complaint.playerName} (ID: ${complaint.playerId})
  关联场次：${complaint.sessionId}
  关联剧本：${complaint.scriptId}
  处理主持人：${complaint.hostId}
  当前状态：${statusLabels[complaint.status] || complaint.status}
  提交时间：${dayjs(complaint.createdAt).format('YYYY-MM-DD HH:mm:ss')}
  分配时间：${complaint.assignedAt ? dayjs(complaint.assignedAt).format('YYYY-MM-DD HH:mm:ss') : '未分配'}
  处理完成：${complaint.resolvedAt ? dayjs(complaint.resolvedAt).format('YYYY-MM-DD HH:mm:ss') : '未完成'}
  关闭时间：${complaint.closedAt ? dayjs(complaint.closedAt).format('YYYY-MM-DD HH:mm:ss') : '未关闭'}
  玩家确认：${complaint.playerConfirmed ? '是' : '否'}

  投诉内容：
  ${complaint.description}
`;
  if (complaint.resolution) {
    result += `
  处理结果：
  ${complaint.resolution}
`;
  }
  return result;
}

function generateGameSection(relatedId: string): string {
  const game = useGameStore.getState().gameProgress.find((g) => g.id === relatedId);
  if (!game) {
    return `【游戏信息】
  游戏ID：${relatedId}
  (游戏记录已归档，详细数据请联系客服查询)
`;
  }
  const script = useScriptStore.getState().scripts.find((s) => s.id === game.scriptId);
  return `【游戏信息】
  游戏ID：${game.id}
  预约ID：${game.bookingId}
  场次ID：${game.sessionId}
  剧本名称：${script?.name || '未知'}
  玩家ID：${game.playerId}
  当前阶段：${game.currentPhase}
  游戏角色：${game.characterName || '未分配'}
  剩余时间：${formatSeconds(game.remainingTime)}
  标准总时长：${formatSeconds(game.totalTime)}
  是否超时：${game.isOvertime ? '是' : '否'}
  超时分钟数：${game.overtimeMinutes}分钟
  是否已付费延长：${game.extendedPaid ? '是' : '否'}
  开始时间：${dayjs(game.startedAt).format('YYYY-MM-DD HH:mm:ss')}
  当前幕数：第${game.currentAct}幕
  已解锁区域：${game.unlockedAreas.join('、') || '无'}
  已发现线索：${game.cluesFound.length}条
`;
}

function generateReportSection(relatedId: string): string {
  const report = useFinanceStore.getState().monthlyReports.find((r) => r.id === relatedId);
  if (!report) {
    const monthMatch = relatedId.match(/mr_(\d{4}-\d{2})/);
    const month = monthMatch ? monthMatch[1] : '未知';
    const storeMatch = relatedId.match(/mr_\d{4}-\d{2}_(store\d+)/);
    const storeId = storeMatch ? storeMatch[1] : '未知';
    const records = useFinanceStore.getState().financialRecords.filter(
      (r) => r.month === month && (storeId === '未知' || r.storeId === storeId)
    );
    const totalRevenue = records.reduce((s, r) => s + r.revenue, 0);
    const totalAttendance = records.reduce((s, r) => s + r.totalBookings, 0);
    const avgRate = records.length > 0
      ? (records.reduce((s, r) => s + r.attendanceRate, 0) / records.length * 100).toFixed(1)
      : '0.0';
    const avgRating = records.length > 0
      ? (records.reduce((s, r) => s + r.avgRating, 0) / records.length).toFixed(1)
      : '0.0';

    let result = `【财务报表】
  报表编号：${relatedId}
  报表月份：${month}
  门店：${storeNameMap[storeId] || storeId}
  生成状态：已生成
  接收人：运营经理

  【汇总数据】
  剧本数量：${records.length}个
  总营收：¥${totalRevenue.toLocaleString()}
  总预约数：${totalAttendance}人次
  平均上座率：${avgRate}%
  平均好评率：${avgRating}分/5分
`;
    if (records.length > 0) {
      result += `
  【各剧本明细】
`;
      const sorted = [...records].sort((a, b) => b.revenue - a.revenue);
      for (const r of sorted) {
        result += `  ${r.ranking}. ${r.scriptName}
     场次数：${r.totalSessions}  预约数：${r.totalBookings}  上座率：${(r.attendanceRate * 100).toFixed(1)}%
     营收：¥${r.revenue.toLocaleString()}  评分：${r.avgRating}/5  评价数：${r.totalRatings}
`;
      }
    }
    return result;
  }

  let result = `【财务报表】
  报表编号：${report.id}
  报表月份：${report.month}
  门店：${storeNameMap[report.storeId] || report.storeId}
  门店ID：${report.storeId}
  生成状态：已生成
  生成时间：${dayjs(report.generatedAt).format('YYYY-MM-DD HH:mm:ss')}
  已推送管理层：${report.pushedToManagement ? '是' : '否'}
  接收人：运营经理

  【汇总数据】
  总营收：¥${report.totalRevenue.toLocaleString()}
  总预约数：${report.totalAttendance}人次
  平均上座率：${(report.avgAttendanceRate * 100).toFixed(1)}%
  剧本数量：${report.records.length}个
`;
  if (report.records.length > 0) {
    const avgRating = (report.records.reduce((s, r) => s + r.avgRating, 0) / report.records.length).toFixed(1);
    result += `  平均好评率：${avgRating}分/5分

  【各剧本明细】
`;
    const sorted = [...report.records].sort((a, b) => b.revenue - a.revenue);
    for (const r of sorted) {
      result += `  ${r.ranking}. ${r.scriptName}
     场次数：${r.totalSessions}  预约数：${r.totalBookings}  上座率：${(r.attendanceRate * 100).toFixed(1)}%
     营收：¥${r.revenue.toLocaleString()}  评分：${r.avgRating}/5  评价数：${r.totalRatings}
`;
    }
  }
  return result;
}

function generatePricingSection(relatedId: string): string {
  return `【定价调整信息】
  规则ID：${relatedId}
  调整类型：动态调价
  调整时间：${dayjs().format('YYYY-MM-DD HH:mm:ss')}
  操作人员：运营经理
`;
}

export function downloadVoucher(notification: Notification): void {
  const content = generateVoucherContent(notification);
  const typeLabel = typeLabelMap[notification.type] || '凭证';
  const fileName = `${typeLabel}_${notification.id}_${dayjs().format('YYYYMMDD')}.txt`;

  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
