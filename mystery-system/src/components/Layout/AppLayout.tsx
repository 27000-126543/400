import { useState } from 'react';
import { Layout, Menu, Avatar, Dropdown, Badge, Tag } from 'antd';
import {
  BookOutlined,
  CalendarOutlined,
  DashboardOutlined,
  MessageOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  BellOutlined,
  UserOutlined,
  LogoutOutlined,
  VideoCameraOutlined,
  AuditOutlined,
  DollarOutlined,
  BarChartOutlined,
  FileTextOutlined,
  LineChartOutlined,
  FundOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';
import { useNotificationStore } from '../../stores/notificationStore';
import NotificationPanel from '../../pages/Common/NotificationPanel';
import type { UserRole } from '../../types';

const { Header, Sider, Content, Footer } = Layout;

const roleMenuConfig: Record<UserRole, { key: string; label: string; icon: React.ReactNode }[]> = {
  player: [
    { key: '/player/scripts', label: '剧本大厅', icon: <BookOutlined /> },
    { key: '/player/bookings', label: '我的预约', icon: <CalendarOutlined /> },
    { key: '/player/game-progress', label: '游戏进度', icon: <VideoCameraOutlined /> },
    { key: '/player/complaints', label: '投诉反馈', icon: <MessageOutlined /> },
  ],
  host: [
    { key: '/host/sessions', label: '我的场次', icon: <CalendarOutlined /> },
    { key: '/host/scripts', label: '剧本管理', icon: <BookOutlined /> },
    { key: '/host/game-monitor', label: '游戏监控', icon: <VideoCameraOutlined /> },
    { key: '/host/complaints', label: '投诉处理', icon: <MessageOutlined /> },
  ],
  manager: [
    { key: '/manager/reviews', label: '剧本审核', icon: <AuditOutlined /> },
    { key: '/manager/pricing', label: '定价管理', icon: <DollarOutlined /> },
    { key: '/manager/complaints', label: '投诉总览', icon: <MessageOutlined /> },
    { key: '/manager/waitlist-monitor', label: '候补监控', icon: <TeamOutlined /> },
    { key: '/manager/dashboard', label: '数据看板', icon: <DashboardOutlined /> },
  ],
  finance: [
    { key: '/finance/reports', label: '财务报表', icon: <FileTextOutlined /> },
    { key: '/finance/script-revenue', label: '剧本收入', icon: <BarChartOutlined /> },
    { key: '/finance/monthly', label: '月度统计', icon: <LineChartOutlined /> },
    { key: '/finance/performance', label: '绩效对比', icon: <FundOutlined /> },
  ],
};

const roleLabelMap: Record<UserRole, { label: string; color: string }> = {
  player: { label: '玩家', color: 'blue' },
  host: { label: '主持人', color: 'green' },
  manager: { label: '经理', color: 'orange' },
  finance: { label: '财务', color: 'purple' },
};

const AppLayout = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser, logout } = useAuthStore();
  const getUnreadCount = useNotificationStore((s) => s.getUnreadCount);

  if (!currentUser) return null;

  const menuItems = roleMenuConfig[currentUser.role];
  const unreadCount = getUnreadCount(currentUser.id);
  const roleInfo = roleLabelMap[currentUser.role];

  const dropdownItems = {
    items: [
      { key: 'profile', icon: <UserOutlined />, label: '个人信息' },
      { type: 'divider' as const },
      { key: 'logout', icon: <LogoutOutlined />, label: '退出登录', danger: true },
    ],
    onClick: ({ key }: { key: string }) => {
      if (key === 'logout') {
        logout();
        navigate('/login');
      }
    },
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        trigger={null}
        style={{
          overflow: 'auto',
          height: '100vh',
          position: 'fixed',
          left: 0,
          top: 0,
          bottom: 0,
        }}
      >
        <div
          style={{
            height: 64,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            fontSize: collapsed ? 18 : 20,
            fontWeight: 700,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
          }}
        >
          {collapsed ? '剧' : '剧本杀体验馆'}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[location.pathname]}
          items={menuItems.map((item) => ({
            key: item.key,
            icon: item.icon,
            label: item.label,
            onClick: () => navigate(item.key),
          }))}
        />
      </Sider>
      <Layout style={{ marginLeft: collapsed ? 80 : 200, transition: 'margin-left 0.2s' }}>
        <Header
          style={{
            padding: '0 24px',
            background: 'rgba(255,255,255,0.04)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backdropFilter: 'blur(8px)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center' }}>
            {collapsed ? (
              <MenuUnfoldOutlined
                style={{ fontSize: 18, cursor: 'pointer', color: '#fff' }}
                onClick={() => setCollapsed(false)}
              />
            ) : (
              <MenuFoldOutlined
                style={{ fontSize: 18, cursor: 'pointer', color: '#fff' }}
                onClick={() => setCollapsed(true)}
              />
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            <Badge count={unreadCount} size="small">
              <BellOutlined style={{ fontSize: 18, color: '#fff', cursor: 'pointer' }} onClick={() => setNotifOpen(true)} />
            </Badge>
            <Dropdown menu={dropdownItems} placement="bottomRight">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                <Avatar icon={<UserOutlined />} style={{ backgroundColor: '#722ed1' }} />
                <span style={{ color: '#fff' }}>{currentUser.name}</span>
                <Tag color={roleInfo.color} style={{ margin: 0 }}>
                  {roleInfo.label}
                </Tag>
              </div>
            </Dropdown>
          </div>
        </Header>
        <Content style={{ margin: 24, padding: 24, minHeight: 280 }}>
          <Outlet />
        </Content>
        <Footer style={{ textAlign: 'center', color: 'rgba(255,255,255,0.45)' }}>
          剧本杀沉浸式体验馆 ©{new Date().getFullYear()} 版权所有
        </Footer>
      </Layout>
      <NotificationPanel open={notifOpen} onClose={() => setNotifOpen(false)} />
    </Layout>
  );
};

export default AppLayout;
