import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider, Spin } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import { useAuthStore } from './stores/authStore';
import AppLayout from './components/Layout/AppLayout';
import Login from './pages/Login';

const LazyPage = ({ title }: { title: string }) => (
  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
    <Spin size="large" tip={`加载${title}中...`}>
      <div />
    </Spin>
  </div>
);

const PlayerScripts = lazy(() => import('./pages/Player/Scripts'));
const PlayerBookings = lazy(() => import('./pages/Player/Bookings'));
const PlayerGameProgress = lazy(() => import('./pages/Player/GameProgress'));
const PlayerComplaints = lazy(() => import('./pages/Player/Complaints'));

const HostSessions = lazy(() => import('./pages/Host/Sessions'));
const HostScripts = lazy(() => import('./pages/Host/Scripts'));
const HostGameMonitor = lazy(() => import('./pages/Host/GameMonitor'));
const HostComplaints = lazy(() => import('./pages/Host/Complaints'));

const ManagerReviews = lazy(() => import('./pages/Manager/Reviews'));
const ManagerPricing = lazy(() => import('./pages/Manager/Pricing'));
const ManagerComplaints = lazy(() => import('./pages/Manager/Complaints'));
const ManagerDashboard = lazy(() => import('./pages/Manager/Dashboard'));
const ManagerWaitlistMonitor = lazy(() => import('./pages/Manager/WaitlistMonitor'));

const FinanceReports = lazy(() => import('./pages/Finance/Reports'));
const FinanceScriptRevenue = lazy(() => import('./pages/Finance/ScriptRevenue'));
const FinanceMonthly = lazy(() => import('./pages/Finance/Monthly'));
const FinancePerformance = lazy(() => import('./pages/Finance/Performance'));

const SuspenseWrapper = ({ children, title }: { children: React.ReactNode; title: string }) => (
  <Suspense fallback={<LazyPage title={title} />}>{children}</Suspense>
);

const ProtectedRoute = ({ children, allowedRole }: { children: React.ReactNode; allowedRole?: string }) => {
  const { isAuthenticated, currentUser } = useAuthStore();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (allowedRole && currentUser?.role !== allowedRole) {
    const roleRedirects: Record<string, string> = {
      player: '/player/scripts',
      host: '/host/sessions',
      manager: '/manager/reviews',
      finance: '/finance/reports',
    };
    return <Navigate to={roleRedirects[currentUser!.role] || '/login'} replace />;
  }
  return <>{children}</>;
};

function App() {
  return (
    <ConfigProvider
      locale={zhCN}
      theme={{
        token: {
          colorPrimary: '#722ed1',
          colorBgContainer: '#141414',
          colorBgLayout: '#1a1a2e',
          borderRadius: 8,
        },
        algorithm: undefined,
      }}
    >
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<Login />} />
          <Route
            path="/player"
            element={
              <ProtectedRoute allowedRole="player">
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="scripts" replace />} />
            <Route path="scripts" element={<SuspenseWrapper title="剧本大厅"><PlayerScripts /></SuspenseWrapper>} />
            <Route path="bookings" element={<SuspenseWrapper title="我的预约"><PlayerBookings /></SuspenseWrapper>} />
            <Route path="game-progress" element={<SuspenseWrapper title="游戏进度"><PlayerGameProgress /></SuspenseWrapper>} />
            <Route path="complaints" element={<SuspenseWrapper title="投诉反馈"><PlayerComplaints /></SuspenseWrapper>} />
          </Route>
          <Route
            path="/host"
            element={
              <ProtectedRoute allowedRole="host">
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="sessions" replace />} />
            <Route path="sessions" element={<SuspenseWrapper title="我的场次"><HostSessions /></SuspenseWrapper>} />
            <Route path="scripts" element={<SuspenseWrapper title="剧本管理"><HostScripts /></SuspenseWrapper>} />
            <Route path="game-monitor" element={<SuspenseWrapper title="游戏监控"><HostGameMonitor /></SuspenseWrapper>} />
            <Route path="complaints" element={<SuspenseWrapper title="投诉处理"><HostComplaints /></SuspenseWrapper>} />
          </Route>
          <Route
            path="/manager"
            element={
              <ProtectedRoute allowedRole="manager">
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="reviews" replace />} />
            <Route path="reviews" element={<SuspenseWrapper title="剧本审核"><ManagerReviews /></SuspenseWrapper>} />
            <Route path="pricing" element={<SuspenseWrapper title="定价管理"><ManagerPricing /></SuspenseWrapper>} />
            <Route path="complaints" element={<SuspenseWrapper title="投诉总览"><ManagerComplaints /></SuspenseWrapper>} />
            <Route path="dashboard" element={<SuspenseWrapper title="数据看板"><ManagerDashboard /></SuspenseWrapper>} />
            <Route path="waitlist-monitor" element={<SuspenseWrapper title="候补监控"><ManagerWaitlistMonitor /></SuspenseWrapper>} />
          </Route>
          <Route
            path="/finance"
            element={
              <ProtectedRoute allowedRole="finance">
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="reports" replace />} />
            <Route path="reports" element={<SuspenseWrapper title="财务报表"><FinanceReports /></SuspenseWrapper>} />
            <Route path="script-revenue" element={<SuspenseWrapper title="剧本收入"><FinanceScriptRevenue /></SuspenseWrapper>} />
            <Route path="monthly" element={<SuspenseWrapper title="月度统计"><FinanceMonthly /></SuspenseWrapper>} />
            <Route path="performance" element={<SuspenseWrapper title="绩效对比"><FinancePerformance /></SuspenseWrapper>} />
          </Route>
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </ConfigProvider>
  );
}

export default App;
