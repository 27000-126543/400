import { useState, useMemo } from 'react';
import {
  Card, Statistic, Table, Progress, Rate, Row, Col, Button, Tag, Space,
} from 'antd';
import { ArrowUpOutlined, ArrowDownOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { useFinanceStore } from '../../stores/financeStore';

const allMonths = ['2025-04', '2025-05', '2025-06'];

const Monthly = () => {
  const [currentMonthIdx, setCurrentMonthIdx] = useState(2);
  const { financialRecords, getRecordsByMonth } = useFinanceStore();

  const monthStr = allMonths[currentMonthIdx];
  const prevMonthStr = currentMonthIdx > 0 ? allMonths[currentMonthIdx - 1] : null;

  const records = useMemo(() => getRecordsByMonth(monthStr), [monthStr, financialRecords]);
  const prevRecords = useMemo(() => prevMonthStr ? getRecordsByMonth(prevMonthStr) : [], [prevMonthStr, financialRecords]);

  const totalRevenue = useMemo(() => records.reduce((sum, r) => sum + r.revenue, 0), [records]);
  const totalAttendance = useMemo(() => records.reduce((sum, r) => sum + r.totalBookings, 0), [records]);
  const newBookings = useMemo(() => records.reduce((sum, r) => sum + r.totalBookings, 0), [records]);
  const avgRating = useMemo(() => {
    if (records.length === 0) return 0;
    return records.reduce((sum, r) => sum + r.avgRating, 0) / records.length;
  }, [records]);

  const prevTotalRevenue = useMemo(() => prevRecords.reduce((sum, r) => sum + r.revenue, 0), [prevRecords]);
  const prevTotalAttendance = useMemo(() => prevRecords.reduce((sum, r) => sum + r.totalBookings, 0), [prevRecords]);
  const prevAvgRating = useMemo(() => {
    if (prevRecords.length === 0) return 0;
    return prevRecords.reduce((sum, r) => sum + r.avgRating, 0) / prevRecords.length;
  }, [prevRecords]);

  const revenueChange = prevTotalRevenue > 0 ? ((totalRevenue - prevTotalRevenue) / prevTotalRevenue * 100) : 0;
  const attendanceChange = prevTotalAttendance > 0 ? ((totalAttendance - prevTotalAttendance) / prevTotalAttendance * 100) : 0;
  const ratingChange = prevAvgRating > 0 ? ((avgRating - prevAvgRating) / prevAvgRating * 100) : 0;

  const attendanceRankData = useMemo(() => {
    return [...records].sort((a, b) => b.attendanceRate - a.attendanceRate);
  }, [records]);

  const revenueContribution = useMemo(() => {
    return records.map((r) => ({
      ...r,
      percentage: totalRevenue > 0 ? (r.revenue / totalRevenue * 100) : 0,
    })).sort((a, b) => b.revenue - a.revenue);
  }, [records, totalRevenue]);

  const ratingRankData = useMemo(() => {
    return [...records].sort((a, b) => b.avgRating - a.avgRating);
  }, [records]);

  const handlePrev = () => {
    if (currentMonthIdx > 0) setCurrentMonthIdx(currentMonthIdx - 1);
  };

  const handleNext = () => {
    if (currentMonthIdx < allMonths.length - 1) setCurrentMonthIdx(currentMonthIdx + 1);
  };

  const attendanceColumns = [
    { title: '剧本', dataIndex: 'scriptName', key: 'scriptName' },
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
      sorter: (a: typeof records[0], b: typeof records[0]) => a.attendanceRate - b.attendanceRate,
    },
    {
      title: '等级',
      dataIndex: 'attendanceRate',
      key: 'level',
      render: (rate: number) => (
        <Tag color={rate >= 0.9 ? 'green' : rate >= 0.7 ? 'orange' : 'red'}>
          {rate >= 0.9 ? '优秀' : rate >= 0.7 ? '良好' : '待提升'}
        </Tag>
      ),
    },
  ];

  const ratingColumns = [
    { title: '排名', key: 'rank', width: 60, render: (_: unknown, __: unknown, idx: number) => idx + 1 },
    { title: '剧本', dataIndex: 'scriptName', key: 'scriptName' },
    {
      title: '评分',
      dataIndex: 'avgRating',
      key: 'avgRating',
      render: (val: number) => <Rate disabled allowHalf value={val} />,
      sorter: (a: typeof records[0], b: typeof records[0]) => a.avgRating - b.avgRating,
    },
    {
      title: '评分人数',
      dataIndex: 'totalRatings',
      key: 'totalRatings',
      render: (val: number) => <Tag>{val}人</Tag>,
    },
  ];

  const monthLabel = dayjs(monthStr + '-01').format('YYYY年MM月');

  return (
    <div>
      <h2 style={{ marginBottom: 16 }}>月度统计</h2>

      <Card style={{ marginBottom: 16 }}>
        <Space>
          <Button onClick={handlePrev} disabled={currentMonthIdx === 0}>上月</Button>
          <span style={{ fontSize: 18, fontWeight: 600, minWidth: 120, textAlign: 'center', display: 'inline-block' }}>
            {monthLabel}
          </span>
          <Button onClick={handleNext} disabled={currentMonthIdx === allMonths.length - 1}>下月</Button>
        </Space>
      </Card>

      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card>
            <Statistic title="月度收入" value={totalRevenue} prefix="¥" valueStyle={{ color: '#3f8600' }} />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic title="上座人次" value={totalAttendance} suffix="人" />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic title="新预约" value={newBookings} suffix="笔" />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic title="平均评分" value={avgRating} precision={1} suffix="/ 5" />
          </Card>
        </Col>
      </Row>

      <Card title="环比变化" style={{ marginBottom: 24 }}>
        <Row gutter={16}>
          <Col span={8}>
            <Statistic
              title="收入环比"
              value={Math.abs(revenueChange)}
              precision={1}
              suffix="%"
              prefix={revenueChange >= 0 ? <ArrowUpOutlined /> : <ArrowDownOutlined />}
              valueStyle={{ color: revenueChange >= 0 ? '#3f8600' : '#cf1322' }}
            />
          </Col>
          <Col span={8}>
            <Statistic
              title="预约环比"
              value={Math.abs(attendanceChange)}
              precision={1}
              suffix="%"
              prefix={attendanceChange >= 0 ? <ArrowUpOutlined /> : <ArrowDownOutlined />}
              valueStyle={{ color: attendanceChange >= 0 ? '#3f8600' : '#cf1322' }}
            />
          </Col>
          <Col span={8}>
            <Statistic
              title="评分环比"
              value={Math.abs(ratingChange)}
              precision={1}
              suffix="%"
              prefix={ratingChange >= 0 ? <ArrowUpOutlined /> : <ArrowDownOutlined />}
              valueStyle={{ color: ratingChange >= 0 ? '#3f8600' : '#cf1322' }}
            />
          </Col>
        </Row>
      </Card>

      <Card title="各剧本上座率排行" style={{ marginBottom: 24 }}>
        <Table
          dataSource={attendanceRankData}
          rowKey="id"
          columns={attendanceColumns}
          pagination={false}
          size="small"
        />
      </Card>

      <Card title="收入构成" style={{ marginBottom: 24 }}>
        {revenueContribution.map((item) => (
          <div key={item.id} style={{ marginBottom: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
              <span>{item.scriptName}</span>
              <span>¥{item.revenue.toLocaleString()} ({item.percentage.toFixed(1)}%)</span>
            </div>
            <Progress
              percent={Math.round(item.percentage)}
              showInfo={false}
              strokeColor={item.percentage >= 30 ? '#1890ff' : item.percentage >= 15 ? '#52c41a' : '#faad14'}
            />
          </div>
        ))}
      </Card>

      <Card title="好评率排名">
        <Table
          dataSource={ratingRankData}
          rowKey="id"
          columns={ratingColumns}
          pagination={false}
          size="small"
        />
      </Card>
    </div>
  );
};

export default Monthly;
