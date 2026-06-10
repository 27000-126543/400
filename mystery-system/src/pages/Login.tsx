import { useState } from 'react';
import { Form, Input, Button, Card, Space, Tag, message } from 'antd';
import { UserOutlined, LockOutlined, LoginOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import type { UserRole } from '../types';

const quickAccounts = [
  { username: 'player1', password: '123456', role: 'player' as UserRole, label: '玩家', color: 'blue' },
  { username: 'host1', password: '123456', role: 'host' as UserRole, label: '主持人', color: 'green' },
  { username: 'manager1', password: '123456', role: 'manager' as UserRole, label: '经理', color: 'orange' },
  { username: 'finance1', password: '123456', role: 'finance' as UserRole, label: '财务', color: 'purple' },
];

const roleRedirectMap: Record<UserRole, string> = {
  player: '/player/scripts',
  host: '/host/sessions',
  manager: '/manager/reviews',
  finance: '/finance/reports',
};

const Login = () => {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const login = useAuthStore((s) => s.login);

  const onFinish = async (values: { username: string; password: string }) => {
    setLoading(true);
    const success = login(values.username, values.password);
    if (success) {
      const user = useAuthStore.getState().currentUser;
      message.success(`欢迎回来，${user?.name}！`);
      navigate(roleRedirectMap[user!.role]);
    } else {
      message.error('用户名或密码错误');
    }
    setLoading(false);
  };

  const handleQuickLogin = (account: typeof quickAccounts[number]) => {
    setLoading(true);
    const success = login(account.username, account.password);
    if (success) {
      const user = useAuthStore.getState().currentUser;
      message.success(`欢迎回来，${user?.name}！`);
      navigate(roleRedirectMap[account.role]);
    }
    setLoading(false);
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #0d0221 0%, #1a0533 25%, #2d1b69 50%, #1a1a2e 75%, #0d0221 100%)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          width: 400,
          height: 400,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(114,46,209,0.3) 0%, transparent 70%)',
          top: -100,
          right: -100,
        }}
      />
      <div
        style={{
          position: 'absolute',
          width: 300,
          height: 300,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(114,46,209,0.2) 0%, transparent 70%)',
          bottom: -50,
          left: -50,
        }}
      />
      <Card
        style={{
          width: 440,
          borderRadius: 16,
          background: 'rgba(30, 30, 50, 0.85)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(114, 46, 209, 0.3)',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4), 0 0 60px rgba(114, 46, 209, 0.15)',
        }}
        styles={{ body: { padding: '40px 36px' } }}
      >
        <div style={{ textAlign: 'center', marginBottom: 36 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 16,
              background: 'linear-gradient(135deg, #722ed1, #531dab)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
              fontSize: 28,
              boxShadow: '0 4px 20px rgba(114, 46, 209, 0.5)',
            }}
          >
            🔍
          </div>
          <h1
            style={{
              color: '#fff',
              fontSize: 24,
              fontWeight: 700,
              margin: 0,
              letterSpacing: 2,
            }}
          >
            剧本杀沉浸式体验馆
          </h1>
          <p style={{ color: 'rgba(255,255,255,0.5)', marginTop: 8, fontSize: 14 }}>
            预约与智能剧情管理系统
          </p>
        </div>

        <Form onFinish={onFinish} size="large" autoComplete="off">
          <Form.Item name="username" rules={[{ required: true, message: '请输入用户名' }]}>
            <Input
              prefix={<UserOutlined style={{ color: 'rgba(255,255,255,0.35)' }} />}
              placeholder="请输入用户名"
              style={{
                background: 'rgba(255,255,255,0.08)',
                border: '1px solid rgba(255,255,255,0.15)',
                borderRadius: 8,
                color: '#fff',
              }}
            />
          </Form.Item>
          <Form.Item name="password" rules={[{ required: true, message: '请输入密码' }]}>
            <Input.Password
              prefix={<LockOutlined style={{ color: 'rgba(255,255,255,0.35)' }} />}
              placeholder="请输入密码"
              style={{
                background: 'rgba(255,255,255,0.08)',
                border: '1px solid rgba(255,255,255,0.15)',
                borderRadius: 8,
                color: '#fff',
              }}
            />
          </Form.Item>
          <Form.Item style={{ marginBottom: 24 }}>
            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              icon={<LoginOutlined />}
              block
              style={{
                height: 44,
                borderRadius: 8,
                fontWeight: 600,
                fontSize: 15,
                background: 'linear-gradient(135deg, #722ed1, #531dab)',
                border: 'none',
                boxShadow: '0 4px 16px rgba(114, 46, 209, 0.4)',
              }}
            >
              登录系统
            </Button>
          </Form.Item>
        </Form>

        <div
          style={{
            borderTop: '1px solid rgba(255,255,255,0.1)',
            paddingTop: 20,
          }}
        >
          <p
            style={{
              color: 'rgba(255,255,255,0.45)',
              textAlign: 'center',
              marginBottom: 12,
              fontSize: 13,
            }}
          >
            快速体验（演示账号）
          </p>
          <Space wrap style={{ display: 'flex', justifyContent: 'center' }}>
            {quickAccounts.map((account) => (
              <Button
                key={account.username}
                onClick={() => handleQuickLogin(account)}
                style={{
                  borderRadius: 6,
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  color: '#fff',
                }}
              >
                <Tag color={account.color} style={{ margin: 0, marginRight: 4 }}>
                  {account.label}
                </Tag>
                {account.username}
              </Button>
            ))}
          </Space>
        </div>
      </Card>
    </div>
  );
};

export default Login;
