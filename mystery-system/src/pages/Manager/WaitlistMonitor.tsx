import { useState, useMemo } from 'react';
import { Table, Tag, Button, DatePicker, Select, Modal, Descriptions, List, Card, Row, Col, Statistic, Empty, Space, Divider } from 'antd';
import { TeamOutlined, UserOutlined, ClockCircleOutlined, CalendarOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { useBookingStore } from '../../stores/bookingStore';
import { useScriptStore } from '../../stores/scriptStore';
import type { Session, Booking } from '../../types';

const { RangePicker } = DatePicker;
const { Option } = Select;

const storeNameMap: Record<string, string> = {
  store1: '沉浸馆·旗舰店',
  store2: '沉浸馆·城西店',
  store3: '沉浸馆·新区店',
};

const WaitlistMonitor = () => {
  const { sessions, bookings, getBookingsBySession } = useBookingStore();
  const scripts = useScriptStore((s) => s.scripts);

  const [dateRange, setDateRange] = useState<[dayjs.Dayjs, dayjs.Dayjs] | null>(null);
  const [selectedStore, setSelectedStore] = useState<string | undefined>();
  const [selectedScriptId, setSelectedScriptId] = useState<string | undefined>();
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedSession, setSelectedSession] = useState<Session | null>(null);
  const [sessionBookings, setSessionBookings] = useState<Booking[]>([]);

  const storeOptions = useMemo(() => {
    const storeIds = [...new Set(sessions.map((s) => s.storeId))];
    return storeIds.map((id) => ({
      value: id,
      label: storeNameMap[id] || id,
    }));
  }, [sessions]);

  const scriptOptions = useMemo(() => {
    return scripts.map((s) => ({
      value: s.id,
      label: s.name,
    }));
  }, [scripts]);

  const fullSessions = useMemo(() => {
    let filtered = sessions.filter((s) => s.status !== 'cancelled');

    if (dateRange && dateRange[0] && dateRange[1]) {
      const startDate = dateRange[0].format('YYYY-MM-DD');
      const endDate = dateRange[1].format('YYYY-MM-DD');
      filtered = filtered.filter((s) => s.date >= startDate && s.date <= endDate);
    }

    if (selectedStore) {
      filtered = filtered.filter((s) => s.storeId === selectedStore);
    }

    if (selectedScriptId) {
      filtered = filtered.filter((s) => s.scriptId === selectedScriptId);
    }

    return filtered
      .map((session) => {
        const bookings = getBookingsBySession(session.id);
        const confirmedCount = bookings.filter((b) => b.status === 'confirmed').length;
        const checkedInCount = bookings.filter((b) => b.status === 'checked_in').length;
        const waitlistCount = bookings.filter((b) => b.status === 'waitlisted').length;
        const isFull = confirmedCount + checkedInCount >= session.capacity;
        const script = scripts.find((s) => s.id === session.scriptId);
        return {
          ...session,
          scriptName: script?.name || '未知',
          confirmedCount,
          checkedInCount,
          waitlistCount,
          isFull,
          occupancyRate: Math.round(((confirmedCount + checkedInCount) / session.capacity) * 100),
        };
      })
      .sort((a, b) => b.waitlistCount - a.waitlistCount || b.occupancyRate - a.occupancyRate);
  }, [sessions, bookings, dateRange, selectedStore, selectedScriptId, getBookingsBySession, scripts]);

  const stats = useMemo(() => {
    const fullSessionsCount = fullSessions.filter((s) => s.isFull).length;
    const totalWaitlist = fullSessions.reduce((sum, s) => sum + s.waitlistCount, 0);
    const avgOccupancy = fullSessions.length > 0
      ? Math.round(fullSessions.reduce((sum, s) => sum + s.occupancyRate, 0) / fullSessions.length)
      : 0;
    return { fullSessionsCount, totalWaitlist, avgOccupancy, totalSessions: fullSessions.length };
  }, [fullSessions]);

  const handleViewDetail = (session: Session) => {
    setSelectedSession(session);
    const bs = getBookingsBySession(session.id);
    setSessionBookings(bs);
    setDetailModalOpen(true);
  };

  const getScriptName = (scriptId: string) => scripts.find((s) => s.id === scriptId)?.name || '未知';

  const confirmedBookings = sessionBookings.filter((b) => b.status === 'confirmed');
  const checkedInBookings = sessionBookings.filter((b) => b.status === 'checked_in');
  const waitlistBookings = sessionBookings
    .filter((b) => b.status === 'waitlisted')
    .sort((a, b) => (a.waitlistPosition || 9999) - (b.waitlistPosition || 9999));
  const cancelledBookings = sessionBookings.filter((b) => b.status === 'cancelled');

  const promotionRecords = useMemo(() => {
    const promotions: {
      id: string;
      playerId: string;
      fromPosition: number;
      promotedAt: string;
    }[] = [];
    const sessionId = selectedSession?.id;
    if (!sessionId) return promotions;

    cancelledBookings.forEach((cb) => {
      const cancelTime = cb.createdAt;
      const laterWaitlist = bookings
        .filter((b) => {
          const bSid = typeof b.sessionId === 'object' ? b.sessionId.id : b.sessionId;
          return bSid === sessionId && b.status === 'confirmed' && b.createdAt > cancelTime;
        })
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      if (laterWaitlist.length > 0) {
        const promoted = laterWaitlist[0];
        promotions.push({
          id: promoted.id,
          playerId: promoted.playerId,
          fromPosition: 1,
          promotedAt: promoted.createdAt,
        });
      }
    });
    return promotions;
  }, [selectedSession, cancelledBookings, bookings]);

  const columns = [
    {
      title: '日期',
      dataIndex: 'date',
      key: 'date',
      width: 120,
    },
    {
      title: '时间',
      key: 'time',
      width: 120,
      render: (_: unknown, record: Session) => `${record.startTime} - ${record.endTime}`,
    },
    {
      title: '剧本',
      key: 'script',
      dataIndex: 'scriptName',
    },
    {
      title: '门店',
      key: 'store',
      dataIndex: 'storeId',
      width: 120,
      render: (storeId: string) => storeNameMap[storeId] || storeId,
    },
    {
      title: '房间',
      dataIndex: 'roomNumber',
      key: 'room',
      width: 80,
    },
    {
      title: '预约/容量',
      key: 'occupancy',
      width: 120,
      render: (_: unknown, record: { confirmedCount: number; checkedInCount: number; capacity: number }) => (
        <span>
          {record.confirmedCount + record.checkedInCount} / {record.capacity}
        </span>
      ),
    },
    {
      title: '上座率',
      key: 'rate',
      dataIndex: 'occupancyRate',
      width: 100,
      render: (rate: number) => (
        <Tag color={rate >= 100 ? 'red' : rate >= 80 ? 'orange' : 'green'}>
          {rate}%
        </Tag>
      ),
    },
    {
      title: '候补人数',
      key: 'waitlist',
      dataIndex: 'waitlistCount',
      width: 100,
      render: (count: number) => (
        <Tag color={count > 0 ? 'orange' : 'default'}>
          {count} 人
        </Tag>
      ),
    },
    {
      title: '状态',
      key: 'isFull',
      width: 100,
      render: (_: unknown, record: { isFull: boolean; waitlistCount: number }) => (
        record.isFull && record.waitlistCount > 0
          ? <Tag color="red">满场+候补</Tag>
          : record.isFull
            ? <Tag color="orange">已满场</Tag>
            : <Tag color="green">可预约</Tag>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      render: (_: unknown, record: Session) => (
        <Button type="link" size="small" onClick={() => handleViewDetail(record)}>
          查看详情
        </Button>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ margin: 0 }}>候补与满场监控</h2>
      </div>

      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={6}>
          <Card>
            <Statistic
              title="场次总数"
              value={stats.totalSessions}
              prefix={<CalendarOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="满场场次"
              value={stats.fullSessionsCount}
              valueStyle={{ color: '#fa8c16' }}
              prefix={<TeamOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="平均上座率"
              value={stats.avgOccupancy}
              suffix="%"
              prefix={<UserOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="候补总人数"
              value={stats.totalWaitlist}
              valueStyle={{ color: '#f5222d' }}
              prefix={<ClockCircleOutlined />}
            />
          </Card>
        </Col>
      </Row>

      <Card style={{ marginBottom: 16 }}>
        <Space size={16} wrap>
          <div>
            <div style={{ marginBottom: 8, fontSize: 13 }}>日期范围</div>
            <RangePicker
              value={dateRange}
              onChange={(dates) => setDateRange(dates as [dayjs.Dayjs, dayjs.Dayjs] | null)}
            />
          </div>
          <div>
            <div style={{ marginBottom: 8, fontSize: 13 }}>门店</div>
            <Select
              style={{ width: 180 }}
              placeholder="全部门店"
              allowClear
              value={selectedStore}
              onChange={setSelectedStore}
            >
              {storeOptions.map((opt) => (
                <Option key={opt.value} value={opt.value}>
                  {opt.label}
                </Option>
              ))}
            </Select>
          </div>
          <div>
            <div style={{ marginBottom: 8, fontSize: 13 }}>剧本</div>
            <Select
              style={{ width: 220 }}
              placeholder="全部剧本"
              allowClear
              value={selectedScriptId}
              onChange={setSelectedScriptId}
              showSearch
              optionFilterProp="label"
            >
              {scriptOptions.map((opt) => (
                <Option key={opt.value} value={opt.value}>
                  {opt.label}
                </Option>
              ))}
            </Select>
          </div>
          <div style={{ alignSelf: 'flex-end' }}>
            <Button onClick={() => {
              setDateRange(null);
              setSelectedStore(undefined);
              setSelectedScriptId(undefined);
            }}>
              重置筛选
            </Button>
          </div>
        </Space>
      </Card>

      <Table
        dataSource={fullSessions}
        columns={columns}
        rowKey="id"
        locale={{
          emptyText: <Empty description="暂无符合条件的场次" />,
        }}
      />

      <Modal
        title={selectedSession ? `${getScriptName(selectedSession.scriptId)} - 场次详情` : '场次详情'}
        open={detailModalOpen}
        onCancel={() => setDetailModalOpen(false)}
        width={900}
        footer={[
          <Button key="close" onClick={() => setDetailModalOpen(false)}>
            关闭
          </Button>,
        ]}
      >
        {selectedSession && (
          <div>
            <Descriptions column={2} bordered size="small" style={{ marginBottom: 16 }}>
              <Descriptions.Item label="剧本名称">
                {getScriptName(selectedSession.scriptId)}
              </Descriptions.Item>
              <Descriptions.Item label="日期时间">
                {selectedSession.date} {selectedSession.startTime} - {selectedSession.endTime}
              </Descriptions.Item>
              <Descriptions.Item label="门店">
                {storeNameMap[selectedSession.storeId] || selectedSession.storeId}
              </Descriptions.Item>
              <Descriptions.Item label="房间号">
                {selectedSession.roomNumber}
              </Descriptions.Item>
              <Descriptions.Item label="容量">
                {selectedSession.capacity} 人
              </Descriptions.Item>
              <Descriptions.Item label="价格">
                ¥{selectedSession.price}
              </Descriptions.Item>
              <Descriptions.Item label="已签到">
                <Tag color="blue">{checkedInBookings.length} 人</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="已确认">
                <Tag color="green">{confirmedBookings.length} 人</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="候补中">
                <Tag color="orange">{waitlistBookings.length} 人</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="已取消">
                <Tag color="default">{cancelledBookings.length} 人</Tag>
              </Descriptions.Item>
            </Descriptions>

            <Row gutter={16}>
              <Col span={12}>
                <Card
                  size="small"
                  title={
                    <Space>
                      <Tag color="green">已确认预约</Tag>
                      <span style={{ color: 'rgba(255,255,255,0.45)', fontSize: 12 }}>
                        共 {confirmedBookings.length} 人
                      </span>
                    </Space>
                  }
                  style={{ marginBottom: 16 }}
                >
                  {confirmedBookings.length === 0 ? (
                    <Empty description="暂无已确认预约" image={Empty.PRESENTED_IMAGE_SIMPLE} />
                  ) : (
                    <List
                      size="small"
                      dataSource={confirmedBookings}
                      renderItem={(b) => (
                        <List.Item>
                          <Space>
                            <UserOutlined />
                            <span>玩家 {b.playerId}</span>
                            <Tag color="green">已确认</Tag>
                            {b.characterName && <Tag color="blue">角色: {b.characterName}</Tag>}
                          </Space>
                        </List.Item>
                      )}
                    />
                  )}
                </Card>

                <Card
                  size="small"
                  title={
                    <Space>
                      <Tag color="blue">已签到</Tag>
                      <span style={{ color: 'rgba(255,255,255,0.45)', fontSize: 12 }}>
                        共 {checkedInBookings.length} 人
                      </span>
                    </Space>
                  }
                  style={{ marginBottom: 16 }}
                >
                  {checkedInBookings.length === 0 ? (
                    <Empty description="暂无签到玩家" image={Empty.PRESENTED_IMAGE_SIMPLE} />
                  ) : (
                    <List
                      size="small"
                      dataSource={checkedInBookings}
                      renderItem={(b) => (
                        <List.Item>
                          <Space>
                            <UserOutlined />
                            <span>玩家 {b.playerId}</span>
                            <Tag color="blue">已签到</Tag>
                            {b.characterName && <Tag color="blue">角色: {b.characterName}</Tag>}
                            {b.checkedInAt && (
                              <span style={{ color: 'rgba(255,255,255,0.45)', fontSize: 11 }}>
                                {dayjs(b.checkedInAt).format('HH:mm:ss')}
                              </span>
                            )}
                          </Space>
                        </List.Item>
                      )}
                    />
                  )}
                </Card>
              </Col>

              <Col span={12}>
                <Card
                  size="small"
                  title={
                    <Space>
                      <Tag color="orange">候补队列</Tag>
                      <span style={{ color: 'rgba(255,255,255,0.45)', fontSize: 12 }}>
                        共 {waitlistBookings.length} 人
                      </span>
                    </Space>
                  }
                  style={{ marginBottom: 16 }}
                >
                  {waitlistBookings.length === 0 ? (
                    <Empty description="暂无候补玩家" image={Empty.PRESENTED_IMAGE_SIMPLE} />
                  ) : (
                    <List
                      size="small"
                      dataSource={waitlistBookings}
                      renderItem={(b, idx) => (
                        <List.Item>
                          <Space>
                            <Tag color="orange">#{idx + 1}</Tag>
                            <UserOutlined />
                            <span>玩家 {b.playerId}</span>
                            <Tag color="orange">候补中</Tag>
                            <span style={{ color: 'rgba(255,255,255,0.45)', fontSize: 11 }}>
                              {dayjs(b.createdAt).format('MM-DD HH:mm')} 加入
                            </span>
                          </Space>
                        </List.Item>
                      )}
                    />
                  )}
                </Card>

                {promotionRecords.length > 0 && (
                  <Card
                    size="small"
                    title={
                      <Space>
                        <Tag color="purple">候补转正记录</Tag>
                        <span style={{ color: 'rgba(255,255,255,0.45)', fontSize: 12 }}>
                          共 {promotionRecords.length} 次
                        </span>
                      </Space>
                    }
                  >
                    <List
                      size="small"
                      dataSource={promotionRecords}
                      renderItem={(p) => (
                        <List.Item>
                          <Space>
                            <Tag color="purple">转正</Tag>
                            <UserOutlined />
                            <span>玩家 {p.playerId}</span>
                            <Tag color="green">已确认</Tag>
                            <span style={{ color: 'rgba(255,255,255,0.45)', fontSize: 11 }}>
                              {dayjs(p.promotedAt).format('MM-DD HH:mm')}
                            </span>
                          </Space>
                        </List.Item>
                      )}
                    />
                  </Card>
                )}
              </Col>
            </Row>

            <Divider />

            <div style={{ textAlign: 'center' }}>
              <Space size={16}>
                <Button type="primary">协调加场</Button>
                <Button>短信通知候补玩家</Button>
              </Space>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default WaitlistMonitor;
