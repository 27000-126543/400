import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Notification } from '../types';

const mockNotifications: Notification[] = [
  {
    id: 'n1',
    userId: 'p1',
    type: 'booking_success',
    title: '预约成功',
    content: '您已成功预约《孤城闭》2025-07-01 14:00场次',
    isRead: false,
    createdAt: '2025-06-20T10:00:00Z',
    relatedId: 'b1',
    relatedType: 'booking',
    hasAttachment: false,
  },
  {
    id: 'n2',
    userId: 'p1',
    type: 'booking_waitlist',
    title: '候补排队',
    content: '《雾中花》2025-07-02场次已满，您已进入候补队列，当前位置：第1位',
    isRead: false,
    createdAt: '2025-06-22T09:00:00Z',
    relatedId: 'b3',
    relatedType: 'booking',
    hasAttachment: false,
  },
  {
    id: 'n3',
    userId: 'p2',
    type: 'script_review',
    title: '剧本审核通知',
    content: '新剧本《暗夜追踪》已提交审核，请尽快审核',
    isRead: true,
    createdAt: '2025-06-18T11:00:00Z',
    relatedId: 's7',
    relatedType: 'script',
    hasAttachment: true,
    attachmentUrl: '/files/review_s7.pdf',
  },
  {
    id: 'n4',
    userId: 'h1',
    type: 'complaint_new',
    title: '新投诉待处理',
    content: '收到新的服务投诉，请及时处理',
    isRead: false,
    createdAt: '2025-06-01T10:00:00Z',
    relatedId: 'c1',
    relatedType: 'complaint',
    hasAttachment: false,
  },
  {
    id: 'n5',
    userId: 'p3',
    type: 'complaint_resolved',
    title: '投诉已处理',
    content: '您的设施投诉已处理完毕，请确认是否满意',
    isRead: true,
    createdAt: '2025-06-16T09:00:00Z',
    relatedId: 'c4',
    relatedType: 'complaint',
    hasAttachment: false,
  },
  {
    id: 'n6',
    userId: 'h1',
    type: 'game_overtime',
    title: '游戏超时提醒',
    content: '当前场次《孤城闭》已超时15分钟，请注意控场',
    isRead: false,
    createdAt: '2025-06-25T16:15:00Z',
    relatedId: 'gp1',
    relatedType: 'game',
    hasAttachment: false,
  },
  {
    id: 'n7',
    userId: 'h1',
    type: 'price_adjusted',
    title: '价格调整通知',
    content: '《雾中花》动态价格已调整，当前价格：158元',
    isRead: true,
    createdAt: '2025-06-28T08:00:00Z',
    relatedId: 'pr2',
    relatedType: 'pricing',
    hasAttachment: false,
  },
  {
    id: 'n8',
    userId: 'm1',
    type: 'finance_report',
    title: '月度财务报告',
    content: '2025年5月财务报告已生成，总营收：¥128,500，请查阅',
    isRead: false,
    createdAt: '2025-06-01T09:00:00Z',
    relatedId: 'mr_2025-05',
    relatedType: 'report',
    hasAttachment: true,
    attachmentUrl: '/reports/2025-05.pdf',
  },
];

interface NotificationState {
  notifications: Notification[];
}

interface NotificationActions {
  addNotification: (notification: Omit<Notification, 'id' | 'createdAt' | 'isRead'>) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: (userId: string) => void;
  updateNotification: (id: string, partial: Partial<Notification>) => void;
  getNotificationsByUser: (userId: string) => Notification[];
  getUnreadCount: (userId: string) => number;
  clearNotifications: (userId: string) => void;
  clearReadNotifications: (userId: string) => void;
}

export const useNotificationStore = create<NotificationState & NotificationActions>()(
  persist(
    (set, get) => ({
      notifications: mockNotifications,
      addNotification: (notification) => {
        const newNotification: Notification = {
          ...notification,
          id: `n${Date.now()}`,
          createdAt: new Date().toISOString(),
          isRead: false,
        };
        set((state) => ({ notifications: [newNotification, ...state.notifications] }));
      },
      markAsRead: (id) => {
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.id === id ? { ...n, isRead: true } : n
          ),
        }));
      },
      markAllAsRead: (userId) => {
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.userId === userId ? { ...n, isRead: true } : n
          ),
        }));
      },
      updateNotification: (id, partial) => {
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.id === id ? { ...n, ...partial } : n
          ),
        }));
      },
      getNotificationsByUser: (userId) => get().notifications.filter((n) => n.userId === userId),
      getUnreadCount: (userId) => get().notifications.filter((n) => n.userId === userId && !n.isRead).length,
      clearNotifications: (userId) => {
        set((state) => ({
          notifications: state.notifications.filter((n) => n.userId !== userId),
        }));
      },
      clearReadNotifications: (userId) => {
        set((state) => ({
          notifications: state.notifications.filter((n) => n.userId !== userId || !n.isRead),
        }));
      },
    }),
    {
      name: 'mystery-notifications',
    }
  )
);
