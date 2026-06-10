import dayjs from 'dayjs';
import { useBookingStore } from '../stores/bookingStore';
import { useScriptStore } from '../stores/scriptStore';
import { useComplaintStore } from '../stores/complaintStore';
import { useGameStore } from '../stores/gameStore';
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
    if (notification.relatedType === 'booking') {
      const booking = useBookingStore.getState().bookings.find((b) => b.id === relatedId);
      if (booking) {
        const session = typeof booking.sessionId === 'object' ? booking.sessionId : null;
        const script = session ? useScriptStore.getState().scripts.find((s) => s.id === session.scriptId) : null;
        content += `【预约信息】
  预约ID：${booking.id}
  剧本名称：${script?.name || '未知'}
  场次ID：${session?.id || '未知'}
  日期时间：${session?.date || ''} ${session?.startTime || ''} - ${session?.endTime || ''}
  房间号：${session?.roomNumber || '未知'}
  主持人ID：${session?.hostId || '未知'}
  玩家ID：${booking.playerId}
  预约状态：${booking.status}
  候补位置：${booking.waitlistPosition || '无'}
  签到时间：${booking.checkedInAt ? dayjs(booking.checkedInAt).format('YYYY-MM-DD HH:mm:ss') : '未签到'}
  分配角色：${booking.characterName || '未分配'}
`;
        if (session) {
          content += `  价格：¥${session.price}
`;
        }
      }
    } else if (notification.relatedType === 'script') {
      const script = useScriptStore.getState().scripts.find((s) => s.id === relatedId);
      if (script) {
        content += `【剧本信息】
  剧本ID：${script.id}
  剧本名称：${script.name}
  难度等级：${script.difficulty}
  玩家人数：${script.minPlayers}-${script.maxPlayers}人
  标准时长：${script.standardDuration}分钟
  创作者ID：${script.createdBy}
  相似度：${(script.similarityScore * 100).toFixed(1)}%
  当前状态：${script.status === 'locked' ? '已锁定(重复>30%)' : script.status === 'pending' ? '待审核' : script.status === 'approved' ? '已通过' : '已拒绝'}
  创建时间：${dayjs(script.createdAt).format('YYYY-MM-DD HH:mm:ss')}
  基础价格：¥${script.basePrice}
  当前价格：¥${script.currentPrice}
  好评率：${(script.rating * 20).toFixed(0)}%
  热度指数：${script.popularity.toFixed(2)}
  标签：${script.tags.join('、') || '无'}
`;
      }
    } else if (notification.relatedType === 'complaint') {
      const complaint = useComplaintStore.getState().complaints.find((c) => c.id === relatedId);
      if (complaint) {
        content += `【投诉信息】
  投诉编号：${complaint.id}
  投诉类型：${complaint.type}
  投诉玩家：${complaint.playerName} (ID: ${complaint.playerId})
  关联场次：${complaint.sessionId}
  关联剧本：${complaint.scriptId}
  处理主持人：${complaint.hostId}
  当前状态：${complaint.status}
  提交时间：${dayjs(complaint.createdAt).format('YYYY-MM-DD HH:mm:ss')}
  分配时间：${complaint.assignedAt ? dayjs(complaint.assignedAt).format('YYYY-MM-DD HH:mm:ss') : '未分配'}
  处理完成：${complaint.resolvedAt ? dayjs(complaint.resolvedAt).format('YYYY-MM-DD HH:mm:ss') : '未完成'}
  关闭时间：${complaint.closedAt ? dayjs(complaint.closedAt).format('YYYY-MM-DD HH:mm:ss') : '未关闭'}
  玩家确认：${complaint.playerConfirmed ? '是' : '否'}

  投诉内容：
  ${complaint.description}
`;
        if (complaint.resolution) {
          content += `
  处理结果：
  ${complaint.resolution}
`;
        }
      }
    } else if (notification.relatedType === 'pricing') {
      content += `【定价信息】
  规则ID：${relatedId}
  通知内容：${notification.content}
`;
    } else if (notification.relatedType === 'report') {
      content += `【财务报表】
  报表ID：${relatedId}
  通知内容：${notification.content}
`;
    } else if (notification.relatedType === 'game') {
      const game = useGameStore.getState().gameProgress.find((g) => g.id === relatedId);
      if (game) {
        const script = useScriptStore.getState().scripts.find((s) => s.id === game.scriptId);
        content += `【游戏信息】
  游戏ID：${game.id}
  预约ID：${game.bookingId}
  场次ID：${game.sessionId}
  剧本名称：${script?.name || '未知'}
  玩家ID：${game.playerId}
  当前阶段：${game.currentPhase}
  游戏角色：${game.characterName}
  剩余时间：${game.remainingTime >= 0 ? `${Math.floor(game.remainingTime / 60)}分${game.remainingTime % 60}秒` : `超时${Math.abs(game.remainingTime) / 60}分钟`}
  总时长：${Math.floor(game.totalTime / 60)}分钟
  是否超时：${game.isOvertime ? '是' : '否'}
  超时分钟数：${game.overtimeMinutes}分钟
  是否已付费：${game.extendedPaid ? '是' : '否'}
  开始时间：${dayjs(game.startedAt).format('YYYY-MM-DD HH:mm:ss')}
  当前幕数：第${game.currentAct}幕
  已解锁区域：${game.unlockedAreas.join('、') || '无'}
  已发现线索：${game.cluesFound.length}条
`;
      }
    } else if (notification.relatedType === 'finance') {
      content += `【财务信息】
  通知内容：${notification.content}
`;
    }
  } catch {
    content += `【通知内容】${notification.content}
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
