import { useState, useMemo } from 'react';
import {
  Select, Card, Statistic, Table, Row, Col, Tag, Space, Descriptions, Divider,
} from 'antd';
import { useFinanceStore } from '../../stores/financeStore';
import type { FinancialRecord } from '../../types';

const scriptOptions = [
  { value: 's1', label: '孤城闭' },
  { value: 's2', label: '雾中花' },
  { value: 's3', label: '长安夜' },
  { value: 's4', label: '暗影迷踪' },
  { value: 's5', label: '风雨渡' },
  { value: 's6', label: '龙吟阁' },
];

const ScriptRevenue = () => {
  const [selectedScript, setSelectedScript] = useState<string>('s1');
  const [compareScriptA, setCompareScriptA] = useState<string>('s1');
  const [compareScriptB, setCompareScriptB] = useState<string>('s2');
  const { financialRecords, getRecordsByScript } = useFinanceStore();

  const scriptRecords = useMemo(() => getRecordsByScript(selectedScript), [selectedScript, financialRecords]);

  const totalRevenue = useMemo(() => scriptRecords.reduce((sum, r) => sum + r.revenue, 0), [scriptRecords]);
  const totalBookings = useMemo(() => scriptRecords.reduce((sum, r) => sum + r.totalBookings, 0), [scriptRecords]);
  const avgPrice = useMemo(() => {
    if (totalBookings === 0) return 0;
    return Math.round(totalRevenue / totalBookings);
  }, [totalRevenue, totalBookings]);

  const monthlyRevenueMap = useMemo(() => {
    const map: Record<string, FinancialRecord> = {};
    scriptRecords.forEach((r) => { map[r.month] = r; });
    return map;
  }, [scriptRecords]);

  const months = ['2025-04', '2025-05', '2025-06'];

  const revenueTrendData = useMemo(() => {
    return months.map((m) => {
      const r = monthlyRevenueMap[m];
      return { month: m, revenue: r?.revenue || 0 };
    });
  }, [monthlyRevenueMap]);

  const prevRevenue = revenueTrendData.length >= 2 ? revenueTrendData[revenueTrendData.length - 2].revenue : 0;
  const currentRevenue = revenueTrendData[revenueTrendData.length - 1].revenue;
  const revenueChange = prevRevenue > 0 ? ((currentRevenue - prevRevenue) / prevRevenue * 100).toFixed(1) : '-';

  const bookingTrendData = useMemo(() => {
    return months.map((m) => {
      const r = monthlyRevenueMap[m];
      return { month: m, bookings: r?.totalBookings || 0 };
    });
  }, [monthlyRevenueMap]);

  const prevBookings = bookingTrendData.length >= 2 ? bookingTrendData[bookingTrendData.length - 2].bookings : 0;
  const currentBookings = bookingTrendData[bookingTrendData.length - 1].bookings;
  const bookingChange = prevBookings > 0 ? ((currentBookings - prevBookings) / prevBookings * 100).toFixed(1) : '-';

  const breakdownColumns = [
    { title: '月份', dataIndex: 'month', key: 'month' },
    { title: '场次', dataIndex: 'totalSessions', key: 'totalSessions' },
    { title: '预约数', dataIndex: 'totalBookings', key: 'totalBookings' },
    {
      title: '收入',
      dataIndex: 'revenue',
      key: 'revenue',
      render: (val: number) => <span style={{ color: '#3f8600', fontWeight: 600 }}>¥{val.toLocaleString()}</span>,
    },
    {
      title: '上座率',
      dataIndex: 'attendanceRate',
      key: 'attendanceRate',
      render: (rate: number) => <Tag color={rate >= 0.9 ? 'green' : rate >= 0.7 ? 'orange' : 'red'}>{(rate * 100).toFixed(1)}%</Tag>,
    },
    {
      title: '平均评分',
      dataIndex: 'avgRating',
      key: 'avgRating',
      render: (val: number) => <Tag color={val >= 4.8 ? 'gold' : 'blue'}>{val}</Tag>,
    },
  ];

  const recordsA = useMemo(() => getRecordsByScript(compareScriptA), [compareScriptA, financialRecords]);
  const recordsB = useMemo(() => getRecordsByScript(compareScriptB), [compareScriptB, financialRecords]);

  const summaryA = useMemo(() => ({
    totalRevenue: recordsA.reduce((s, r) => s + r.revenue, 0),
    totalBookings: recordsA.reduce((s, r) => s + r.totalBookings, 0),
    totalSessions: recordsA.reduce((s, r) => s + r.totalSessions, 0),
    avgAttendance: recordsA.length > 0 ? recordsA.reduce((s, r) => s + r.attendanceRate, 0) / recordsA.length : 0,
    avgRating: recordsA.length > 0 ? recordsA.reduce((s, r) => s + r.avgRating, 0) / recordsA.length : 0,
  }), [recordsA]);

  const summaryB = useMemo(() => ({
    totalRevenue: recordsB.reduce((s, r) => s + r.revenue, 0),
    totalBookings: recordsB.reduce((s, r) => s + r.totalBookings, 0),
    totalSessions: recordsB.reduce((s, r) => s + r.totalSessions, 0),
    avgAttendance: recordsB.length > 0 ? recordsB.reduce((s, r) => s + r.attendanceRate, 0) / recordsB.length : 0,
    avgRating: recordsB.length > 0 ? recordsB.reduce((s, r) => s + r.avgRating, 0) / recordsB.length : 0,
  }), [recordsB]);

  const scriptNameA = scriptOptions.find((s) => s.value === compareScriptA)?.label || '';
  const scriptNameB = scriptOptions.find((s) => s.value === compareScriptB)?.label || '';
  const selectedScriptName = scriptOptions.find((s) => s.value === selectedScript)?.label || '';

  return (
    <div>
      <h2 style={{ marginBottom: 16 }}>剧本收入</h2>

      <Card style={{ marginBottom: 16 }}>
        <Space>
          <span>选择剧本：</span>
          <Select
            value={selectedScript}
            onChange={setSelectedScript}
            options={scriptOptions}
            style={{ width: 200 }}
          />
        </Space>
      </Card>

      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={8}>
          <Card>
            <Statistic
              title={`${selectedScriptName} - 收入趋势`}
              value={currentRevenue}
              prefix="¥"
              valueStyle={{ color: '#3f8600' }}
            />
            <div style={{ marginTop: 8 }}>
              <Tag color={Number(revenueChange) >= 0 ? 'green' : 'red'}>
                较上月 {Number(revenueChange) >= 0 ? '↑' : '↓'} {Math.abs(Number(revenueChange))}%
              </Tag>
            </div>
            <div style={{ marginTop: 8, fontSize: 12, color: '#999' }}>
              {revenueTrendData.map((item) => (
                <div key={item.month}>{item.month}: ¥{item.revenue.toLocaleString()}</div>
              ))}
            </div>
          </Card>
        </Col>
        <Col span={8}>
          <Card>
            <Statistic
              title={`${selectedScriptName} - 预约趋势`}
              value={currentBookings}
              suffix="人"
            />
            <div style={{ marginTop: 8 }}>
              <Tag color={Number(bookingChange) >= 0 ? 'green' : 'red'}>
                较上月 {Number(bookingChange) >= 0 ? '↑' : '↓'} {Math.abs(Number(bookingChange))}%
              </Tag>
            </div>
            <div style={{ marginTop: 8, fontSize: 12, color: '#999' }}>
              {bookingTrendData.map((item) => (
                <div key={item.month}>{item.month}: {item.bookings}人</div>
              ))}
            </div>
          </Card>
        </Col>
        <Col span={8}>
          <Card>
            <Statistic
              title={`${selectedScriptName} - 平均单价`}
              value={avgPrice}
              prefix="¥"
              suffix="/人"
            />
            <div style={{ marginTop: 8, fontSize: 12, color: '#999' }}>
              <div>总收入：¥{totalRevenue.toLocaleString()}</div>
              <div>总预约：{totalBookings}人</div>
            </div>
          </Card>
        </Col>
      </Row>

      <Card title={`${selectedScriptName} - 月度收入明细`} style={{ marginBottom: 24 }}>
        <Table
          dataSource={scriptRecords}
          rowKey="id"
          columns={breakdownColumns}
          pagination={false}
          size="small"
        />
      </Card>

      <Divider />

      <Card title="收入对比">
        <Space style={{ marginBottom: 16 }}>
          <span>剧本A：</span>
          <Select value={compareScriptA} onChange={setCompareScriptA} options={scriptOptions} style={{ width: 160 }} />
          <span>剧本B：</span>
          <Select value={compareScriptB} onChange={setCompareScriptB} options={scriptOptions} style={{ width: 160 }} />
        </Space>
        <Row gutter={16}>
          <Col span={12}>
            <Card title={scriptNameA} size="small">
              <Descriptions column={1} size="small">
                <Descriptions.Item label="总收入">¥{summaryA.totalRevenue.toLocaleString()}</Descriptions.Item>
                <Descriptions.Item label="总场次">{summaryA.totalSessions}</Descriptions.Item>
                <Descriptions.Item label="总预约">{summaryA.totalBookings}</Descriptions.Item>
                <Descriptions.Item label="平均上座率">{(summaryA.avgAttendance * 100).toFixed(1)}%</Descriptions.Item>
                <Descriptions.Item label="平均评分">{summaryA.avgRating.toFixed(1)}</Descriptions.Item>
              </Descriptions>
            </Card>
          </Col>
          <Col span={12}>
            <Card title={scriptNameB} size="small">
              <Descriptions column={1} size="small">
                <Descriptions.Item label="总收入">¥{summaryB.totalRevenue.toLocaleString()}</Descriptions.Item>
                <Descriptions.Item label="总场次">{summaryB.totalSessions}</Descriptions.Item>
                <Descriptions.Item label="总预约">{summaryB.totalBookings}</Descriptions.Item>
                <Descriptions.Item label="平均上座率">{(summaryB.avgAttendance * 100).toFixed(1)}%</Descriptions.Item>
                <Descriptions.Item label="平均评分">{summaryB.avgRating.toFixed(1)}</Descriptions.Item>
              </Descriptions>
            </Card>
          </Col>
        </Row>
      </Card>
    </div>
  );
};

export default ScriptRevenue;
