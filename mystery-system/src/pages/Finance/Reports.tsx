import { useState, useMemo } from 'react';
import {
  DatePicker, Card, Statistic, Row, Col, Table, Button, Progress, Tag, Badge, Space, message,
} from 'antd';
import { TrophyOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import type { Dayjs } from 'dayjs';
import { useFinanceStore } from '../../stores/financeStore';
import type { FinancialRecord } from '../../types';

const Reports = () => {
  const [selectedMonth, setSelectedMonth] = useState<Dayjs>(dayjs('2025-06'));
  const { financialRecords, monthlyReports, generateMonthlyReport, getRecordsByMonth } = useFinanceStore();

  const monthStr = selectedMonth.format('YYYY-MM');

  const records = useMemo(() => getRecordsByMonth(monthStr), [monthStr, financialRecords]);
  const reports = useMemo(() => monthlyReports.filter((r) => r.month === monthStr), [monthStr, monthlyReports]);

  const totalRevenue = useMemo(() => records.reduce((sum, r) => sum + r.revenue, 0), [records]);
  const totalSessions = useMemo(() => records.reduce((sum, r) => sum + r.totalSessions, 0), [records]);
  const totalBookings = useMemo(() => records.reduce((sum, r) => sum + r.totalBookings, 0), [records]);
  const avgAttendance = useMemo(() => {
    if (records.length === 0) return 0;
    return records.reduce((sum, r) => sum + r.attendanceRate, 0) / records.length;
  }, [records]);

  const isPushed = reports.some((r) => r.pushedToManagement);

  const handleGenerate = () => {
    generateMonthlyReport(monthStr, 'store1');
    generateMonthlyReport(monthStr, 'store2');
    generateMonthlyReport(monthStr, 'store3');
    message.success(`${monthStr} 月度报表已生成`);
  };

  const handleExport = () => {
    message.success('报表导出成功，文件已下载');
  };

  const handlePush = () => {
    message.success('报表已推送至管理层');
  };

  const columns = [
    {
      title: '排名',
      dataIndex: 'ranking',
      key: 'ranking',
      width: 80,
      render: (ranking: number) => {
        if (ranking === 1) return <span style={{ fontSize: 20 }}>🥇</span>;
        if (ranking === 2) return <span style={{ fontSize: 20 }}>🥈</span>;
        if (ranking === 3) return <span style={{ fontSize: 20 }}>🥉</span>;
        return <span style={{ color: '#999' }}>#{ranking}</span>;
      },
    },
    {
      title: '剧本名称',
      dataIndex: 'scriptName',
      key: 'scriptName',
      render: (name: string, record: FinancialRecord) => (
        <Space>
          {record.ranking <= 3 && <TrophyOutlined style={{ color: record.ranking === 1 ? '#ffd700' : record.ranking === 2 ? '#c0c0c0' : '#cd7f32' }} />}
          {name}
        </Space>
      ),
    },
    {
      title: '总场次',
      dataIndex: 'totalSessions',
      key: 'totalSessions',
      render: (val: number) => <Badge count={val} style={{ backgroundColor: '#1890ff' }} />,
    },
    {
      title: '总预约',
      dataIndex: 'totalBookings',
      key: 'totalBookings',
    },
    {
      title: '上座率',
      dataIndex: 'attendanceRate',
      key: 'attendanceRate',
      render: (rate: number) => (
        <Progress
          percent={Math.round(rate * 100)}
          size="small"
          strokeColor={rate >= 0.9 ? '#52c41a' : rate >= 0.7 ? '#faad14' : '#ff4d4f'}
        />
      ),
    },
    {
      title: '收入',
      dataIndex: 'revenue',
      key: 'revenue',
      render: (val: number) => <span style={{ fontWeight: 600, color: '#3f8600' }}>¥{val.toLocaleString()}</span>,
      sorter: (a: FinancialRecord, b: FinancialRecord) => a.revenue - b.revenue,
    },
    {
      title: '平均评分',
      dataIndex: 'avgRating',
      key: 'avgRating',
      render: (val: number) => <Tag color={val >= 4.8 ? 'gold' : val >= 4.5 ? 'green' : 'blue'}>{val}</Tag>,
      sorter: (a: FinancialRecord, b: FinancialRecord) => a.avgRating - b.avgRating,
    },
  ];

  const sortedRecords = useMemo(() => [...records].sort((a, b) => a.ranking - b.ranking), [records]);

  return (
    <div>
      <h2 style={{ marginBottom: 16 }}>财务报表</h2>

      <Card style={{ marginBottom: 16 }}>
        <Space>
          <DatePicker
            picker="month"
            value={selectedMonth}
            onChange={(date) => date && setSelectedMonth(date)}
            allowClear={false}
          />
          <Button type="primary" onClick={handleGenerate}>生成月度报表</Button>
          <Button onClick={handleExport}>导出报表</Button>
          <Button onClick={handlePush} disabled={isPushed}>
            {isPushed ? '已推送至管理层' : '推送至管理层'}
          </Button>
        </Space>
      </Card>

      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card>
            <Statistic title="总收入" value={totalRevenue} prefix="¥" valueStyle={{ color: '#3f8600' }} />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic title="总场次" value={totalSessions} />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic title="总预约" value={totalBookings} />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="平均上座率"
              value={Math.round(avgAttendance * 100)}
              suffix="%"
              valueStyle={{ color: avgAttendance >= 0.85 ? '#3f8600' : avgAttendance >= 0.7 ? '#faad14' : '#cf1322' }}
            />
          </Card>
        </Col>
      </Row>

      <Card title={`${monthStr} 各剧本财务数据`}>
        <Table
          dataSource={sortedRecords}
          rowKey="id"
          columns={columns}
          pagination={false}
          size="small"
        />
      </Card>
    </div>
  );
};

export default Reports;
