import { useState } from 'react';
import {
  Drawer,
  List,
  Badge,
  Button,
  Tag,
  Empty,
  Space,
  Typography,
  Divider,
  Modal,
} from 'antd';
import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  FileSearchOutlined,
  LockOutlined,
  WarningOutlined,
  BellOutlined as HintBellOutlined,
  CustomerServiceOutlined,
  DollarOutlined,
  DownloadOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import 'dayjs/locale/zh-cn';
import { useNotificationStore } from '../../stores/notificationStore';
import { useAuthStore } from '../../stores/authStore';
import type { NotificationType, Notification } from '../../types';

dayjs.extend(relativeTime);
dayjs.locale('zh-cn');

const { Text } = Typography;

const typeIconMap: Record<NotificationType, React.ReactNode> = {
  booking_success: <CheckCircleOutlined style={{ fontSize: 20, color: '#1890ff' }} />,
  booking_waitlist: <ClockCircleOutlined style={{ fontSize: 20, color: '#faad14' }} />,
  check_in: <CheckCircleOutlined style={{ fontSize: 20, color: '#1890ff' }} />,
  payment_extended: <CheckCircleOutlined style={{ fontSize: 20, color: '#1890ff' }} />,
  script_review: <FileSearchOutlined style={{ fontSize: 20, color: '#722ed1' }} />,
  script_locked: <LockOutlined style={{ fontSize: 20, color: '#722ed1' }} />,
  script_approved: <FileSearchOutlined style={{ fontSize: 20, color: '#722ed1' }} />,
  game_overtime: <WarningOutlined style={{ fontSize: 20, color: '#fa8c16' }} />,
  game_hint: <HintBellOutlined style={{ fontSize: 20, color: '#fa8c16' }} />,
  complaint_new: <CustomerServiceOutlined style={{ fontSize: 20, color: '#f5222d' }} />,
  complaint_assigned: <CustomerServiceOutlined style={{ fontSize: 20, color: '#f5222d' }} />,
  complaint_resolved: <CustomerServiceOutlined style={{ fontSize: 20, color: '#f5222d' }} />,
  complaint_closed: <CustomerServiceOutlined style={{ fontSize: 20, color: '#f5222d' }} />,
  price_adjusted: <DollarOutlined style={{ fontSize: 20, color: '#52c41a' }} />,
  finance_report: <DollarOutlined style={{ fontSize: 20, color: '#52c41a' }} />,
};

type NotificationCategory = 'booking' | 'script' | 'game' | 'complaint' | 'finance';

const categoryConfig: Record<NotificationCategory, { label: string; color: string }> = {
  booking: { label: '预约', color: 'blue' },
  script: { label: '剧本', color: 'purple' },
  game: { label: '游戏', color: 'orange' },
  complaint: { label: '投诉', color: 'red' },
  finance: { label: '财务', color: 'green' },
};

const typeCategoryMap: Record<NotificationType, NotificationCategory> = {
  booking_success: 'booking',
  booking_waitlist: 'booking',
  check_in: 'booking',
  payment_extended: 'booking',
  script_review: 'script',
  script_locked: 'script',
  script_approved: 'script',
  game_overtime: 'game',
  game_hint: 'game',
  complaint_new: 'complaint',
  complaint_assigned: 'complaint',
  complaint_resolved: 'complaint',
  complaint_closed: 'complaint',
  price_adjusted: 'finance',
  finance_report: 'finance',
};

interface NotificationPanelProps {
  open: boolean;
  onClose: () => void;
}

const NotificationPanel = ({ open, onClose }: NotificationPanelProps) => {
  const { currentUser } = useAuthStore();
  const getNotificationsByUser = useNotificationStore((s) => s.getNotificationsByUser);
  const getUnreadCount = useNotificationStore((s) => s.getUnreadCount);
  const markAsRead = useNotificationStore((s) => s.markAsRead);
  const markAllAsRead = useNotificationStore((s) => s.markAllAsRead);
  const clearReadNotifications = useNotificationStore((s) => s.clearReadNotifications);

  const [detailNotification, setDetailNotification] = useState<Notification | null>(null);

  if (!currentUser) return null;

  const notifications = getNotificationsByUser(currentUser.id);
  const unreadCount = getUnreadCount(currentUser.id);

  const handleMarkAllRead = () => {
    markAllAsRead(currentUser.id);
  };

  const handleClearRead = () => {
    clearReadNotifications(currentUser.id);
  };

  const handleItemClick = (item: Notification) => {
    if (!item.isRead) {
      markAsRead(item.id);
    }
    setDetailNotification(item);
  };

  const handleDownload = (item: Notification, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const link = document.createElement('a');
    link.href = item.attachmentUrl || '#';
    link.download = `凭证_${item.id}`;
    link.click();
  };

  return (
    <>
      <Drawer
        title={null}
        placement="right"
        onClose={onClose}
        open={open}
        width={420}
        styles={{ body: { padding: 0 } }}
      >
        <div style={{ padding: '16px 24px', borderBottom: '1px solid #f0f0f0' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Space size={8}>
              <Text strong style={{ fontSize: 16 }}>消息通知</Text>
              {unreadCount > 0 && <Badge count={unreadCount} />}
            </Space>
            <Button type="link" size="small" onClick={handleMarkAllRead} disabled={unreadCount === 0}>
              全部标记已读
            </Button>
          </div>
        </div>
        {notifications.length === 0 ? (
          <Empty description="暂无通知" style={{ marginTop: 80 }} />
        ) : (
          <>
            <List
              dataSource={notifications}
              renderItem={(item) => {
                const category = typeCategoryMap[item.type];
                const tagConfig = categoryConfig[category];
                const icon = typeIconMap[item.type];
                return (
                  <List.Item
                    style={{
                      padding: '12px 24px',
                      cursor: 'pointer',
                      background: item.isRead ? 'transparent' : 'rgba(24,144,255,0.04)',
                      transition: 'background 0.2s',
                    }}
                    onClick={() => handleItemClick(item)}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', width: '100%', gap: 12 }}>
                      <div style={{ position: 'relative', flexShrink: 0, marginTop: 2 }}>
                        <div
                          style={{
                            width: 40,
                            height: 40,
                            borderRadius: '50%',
                            background: '#f5f5f5',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {icon}
                        </div>
                        {!item.isRead && (
                          <div
                            style={{
                              position: 'absolute',
                              top: 0,
                              right: 0,
                              width: 8,
                              height: 8,
                              borderRadius: '50%',
                              background: '#1890ff',
                              border: '1.5px solid #fff',
                            }}
                          />
                        )}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                          <Text strong={!item.isRead} ellipsis style={{ flex: 1 }}>
                            {item.title}
                          </Text>
                          <Tag color={tagConfig.color} style={{ margin: 0, flexShrink: 0 }}>
                            {tagConfig.label}
                          </Tag>
                        </div>
                        <Text type="secondary" style={{ fontSize: 13, display: 'block', marginBottom: 4 }}>
                          {item.content}
                        </Text>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            {dayjs(item.createdAt).fromNow()}
                          </Text>
                          {item.hasAttachment && (
                            <Button
                              type="link"
                              size="small"
                              icon={<DownloadOutlined />}
                              onClick={(e) => handleDownload(item, e)}
                            >
                              下载凭证
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </List.Item>
                );
              }}
            />
            <Divider style={{ margin: 0 }} />
            <div style={{ padding: 16, textAlign: 'center' }}>
              <Button type="text" onClick={handleClearRead}>清空已读</Button>
            </div>
          </>
        )}
      </Drawer>
      <Modal
        title={
          detailNotification ? (
            <Space>
              {typeIconMap[detailNotification.type]}
              <span>{detailNotification.title}</span>
              <Tag color={categoryConfig[typeCategoryMap[detailNotification.type]].color}>
                {categoryConfig[typeCategoryMap[detailNotification.type]].label}
              </Tag>
            </Space>
          ) : null
        }
        open={!!detailNotification}
        onCancel={() => setDetailNotification(null)}
        footer={
          detailNotification?.hasAttachment ? (
            <Space>
              <Button onClick={() => setDetailNotification(null)}>关闭</Button>
              <Button type="primary" icon={<DownloadOutlined />} onClick={() => handleDownload(detailNotification)}>
                下载凭证
              </Button>
            </Space>
          ) : null
        }
      >
        {detailNotification && (
          <div>
            <Text style={{ fontSize: 14 }}>{detailNotification.content}</Text>
            <div style={{ marginTop: 12 }}>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {dayjs(detailNotification.createdAt).format('YYYY-MM-DD HH:mm:ss')}
              </Text>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
};

export default NotificationPanel;
