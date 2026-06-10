import { useMemo } from 'react';
import {
  Card, Statistic, Row, Col, Table, Tag, Progress, Alert, Timeline,
} from 'antd';
import {
  TeamOutlined,
} from '@ant-design/icons';
import { useScriptStore } from '../../stores/scriptStore';
import { useBookingStore } from '../../stores/bookingStore';
import { useComplaintStore } from '../../stores/complaintStore';
import type { ComplaintType, ComplaintStatus } from '../../types';

const complaintTypeLabels: Record<ComplaintType, string> = {
  service: '服务',
  facility: '设施',
  script_quality: '剧本质量',
  host_attitude: '主持人态度',
  timing: '时间安排',
  other: '其他',
};

const complaintStatusColors: Record<ComplaintStatus, string> = {
  pending: 'orange',
  assigned: 'blue',
  processing: 'processing',
  resolved: 'green',
  closed: 'default',
};

const complaintStatusLabels: Record<ComplaintStatus, string> = {
  pending: '待处理',
  assigned: '已分配',
  processing: '处理中',
  resolved: '已解决',
  closed: '已关闭',
};

const Dashboard = () => {
  const { scripts } = useScriptStore();
  const { sessions, bookings } = useBookingStore();
  const { complaints } = useComplaintStore();

  const totalSessions = sessions.length;
  const totalBookings = bookings.filter((b) => b.status !== 'cancelled').length;
  const totalCapacity = sessions.reduce((sum, s) => sum + s.capacity, 0);
  const totalCurrentBookings = sessions.reduce((sum, s) => sum + s.currentBookings, 0);
  const attendanceRate = totalCapacity > 0 ? Math.round((totalCurrentBookings / totalCapacity) * 100) : 0;
  const totalRevenue = sessions.reduce((sum, s) => sum + s.price * s.currentBookings, 0);

  const sortedByPopularity = useMemo(
    () => [...scripts].filter((s) => s.status === 'approved').sort((a, b) => b.popularity - a.popularity),
    [scripts]
  );

  const complaintTypeDistribution = useMemo(() => {
    const counts: Record<string, number> = {};
    complaints.forEach((c) => {
      counts[c.type] = (counts[c.type] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([type, count]) => ({
        type,
        label: complaintTypeLabels[type as ComplaintType] || type,
        count,
        percent: complaints.length > 0 ? Math.round((count / complaints.length) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);
  }, [complaints]);

  const weeklyBookings = useMemo(() => {
    const days = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
    return days.map((day, i) => {
      const count = bookings.filter((b) => {
        const session = b.sessionId;
        if (typeof session === 'object') {
          const d = new Date(session.date);
          return d.getDay() === (i + 1) % 7;
        }
        return false;
      }).length;
      return { day, count };
    });
  }, [bookings]);

  const recentActivities = useMemo(() => {
    const activities: Array<{ time: string; content: string; color: string }> = [];

    const recentBookings = [...bookings]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 3);
    recentBookings.forEach((b) => {
      const session = b.sessionId;
      activities.push({
        time: new Date(b.createdAt).toLocaleString(),
        content: `新预约：玩家 ${b.playerId} 预约了场次 ${typeof session === 'object' ? session.id : session}`,
        color: 'blue',
      });
    });

    const recentComplaints = [...complaints]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 3);
    recentComplaints.forEach((c) => {
      activities.push({
        time: new Date(c.createdAt).toLocaleString(),
        content: `新投诉：${c.playerName} - ${complaintTypeLabels[c.type]}`,
        color: 'red',
      });
    });

    const recentScripts = [...scripts]
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 2);
    recentScripts.forEach((s) => {
      activities.push({
        time: new Date(s.updatedAt).toLocaleString(),
        content: `剧本更新：《${s.name}》状态变更为 ${s.status === 'approved' ? '已通过' : s.status === 'rejected' ? '已驳回' : s.status === 'locked' ? '已锁定' : '待审核'}`,
        color: 'green',
      });
    });

    return activities.sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime()).slice(0, 8);
  }, [bookings, complaints, scripts]);

  const pendingReviewCount = scripts.filter((s) => s.status === 'pending' || s.status === 'locked').length;
  const unresolvedComplaints = complaints.filter((c) => c.status === 'pending' || c.status === 'processing' || c.status === 'assigned');

  const alerts = useMemo(() => {
    const items: Array<{ type: 'error' | 'warning' | 'info'; message: string }> = [];
    if (pendingReviewCount > 0) {
      items.push({ type: 'warning', message: `有 ${pendingReviewCount} 个剧本待审核` });
    }
    if (unresolvedComplaints.length > 0) {
      items.push({ type: 'error', message: `有 ${unresolvedComplaints.length} 条投诉未解决` });
    }
    const overtimeSessions = sessions.filter((s) => s.status === 'in_progress');
    if (overtimeSessions.length > 0) {
      items.push({ type: 'warning', message: `有 ${overtimeSessions.length} 场游戏正在进行中` });
    }
    return items;
  }, [pendingReviewCount, unresolvedComplaints.length, sessions]);

  return (
    <div>
      <h2 style={{ marginBottom: 16 }}>数据看板</h2>

      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card>
            <Statistic title="总场次" value={totalSessions} prefix={<TeamOutlined />} />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic title="总预约" value={totalBookings} />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic title="上座率" value={attendanceRate} suffix="%" valueStyle={{ color: attendanceRate > 70 ? '#3f8600' : '#cf1322' }} />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic title="总收入" value={totalRevenue} prefix="¥" />
          </Card>
        </Col>
      </Row>

      {alerts.length > 0 && (
        <div style={{ marginBottom: 24 }}>
          {alerts.map((alert, index) => (
            <Alert
              key={index}
              type={alert.type}
              message={alert.message}
              showIcon
              style={{ marginBottom: 8 }}
            />
          ))}
        </div>
      )}

      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={12}>
          <Card title="剧本热度排行" size="small">
            {sortedByPopularity.slice(0, 6).map((script) => (
              <div key={script.id} style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span>{script.name}</span>
                  <span style={{ color: script.popularity > 80 ? '#cf1322' : '#666' }}>{script.popularity}%</span>
                </div>
                <Progress
                  percent={script.popularity}
                  showInfo={false}
                  strokeColor={script.popularity > 80 ? '#cf1322' : script.popularity > 60 ? '#faad14' : '#1890ff'}
                  size="small"
                />
              </div>
            ))}
          </Card>
        </Col>

        <Col span={12}>
          <Card title="预约趋势" size="small">
            <Row gutter={[8, 8]}>
              {weeklyBookings.map((item) => (
                <Col key={item.day} span={8}>
                  <Card size="small" style={{ textAlign: 'center' }}>
                    <Statistic title={item.day} value={item.count} suffix="场" />
                  </Card>
                </Col>
              ))}
            </Row>
          </Card>
        </Col>
      </Row>

      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={12}>
          <Card title="投诉类型分布" size="small">
            {complaintTypeDistribution.map((item) => (
              <div key={item.type} style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span>{item.label}</span>
                  <span>{item.count}条 ({item.percent}%)</span>
                </div>
                <Progress percent={item.percent} showInfo={false} size="small" />
              </div>
            ))}
            {complaintTypeDistribution.length === 0 && (
              <div style={{ textAlign: 'center', color: '#999', padding: 16 }}>暂无投诉数据</div>
            )}
          </Card>
        </Col>

        <Col span={12}>
          <Card title="最近动态" size="small">
            <Timeline
              items={recentActivities.map((activity) => ({
                color: activity.color,
                children: (
                  <div>
                    <div style={{ fontSize: 12, color: '#999' }}>{activity.time}</div>
                    <div>{activity.content}</div>
                  </div>
                ),
              }))}
            />
            {recentActivities.length === 0 && (
              <div style={{ textAlign: 'center', color: '#999', padding: 16 }}>暂无动态</div>
            )}
          </Card>
        </Col>
      </Row>

      <Card title="未解决投诉" size="small">
        {unresolvedComplaints.length > 0 ? (
          <Table
            dataSource={unresolvedComplaints}
            rowKey="id"
            size="small"
            pagination={false}
            columns={[
              { title: '编号', dataIndex: 'id', key: 'id', width: 80 },
              { title: '玩家', dataIndex: 'playerName', key: 'playerName', width: 90 },
              {
                title: '类型',
                dataIndex: 'type',
                key: 'type',
                width: 100,
                render: (type: ComplaintType) => <Tag>{complaintTypeLabels[type]}</Tag>,
              },
              {
                title: '状态',
                dataIndex: 'status',
                key: 'status',
                width: 90,
                render: (status: ComplaintStatus) => (
                  <Tag color={complaintStatusColors[status]}>{complaintStatusLabels[status]}</Tag>
                ),
              },
              { title: '描述', dataIndex: 'description', key: 'description', ellipsis: true },
            ]}
          />
        ) : (
          <div style={{ textAlign: 'center', color: '#999', padding: 16 }}>所有投诉已处理完毕</div>
        )}
      </Card>
    </div>
  );
};

export default Dashboard;
