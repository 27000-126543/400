import { useState, useMemo } from 'react';
import { Table, Tag, Button, DatePicker, Select, Modal, Descriptions, List, Card, Row, Col, Statistic, Empty, Space, Alert, Form, InputNumber, Input, message } from 'antd';
import { TeamOutlined, UserOutlined, ClockCircleOutlined, CalendarOutlined, ExclamationCircleOutlined, BellOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { useBookingStore } from '../../stores/bookingStore';
import { useScriptStore } from '../../stores/scriptStore';
import { useNotificationStore } from '../../stores/notificationStore';
import type { Session, Booking } from '../../types';

const { RangePicker } = DatePicker;
const { Option } = Select;

const storeNameMap: Record<string, string> = {
  store1: '沉浸馆·旗舰店',
  store2: '沉浸馆·城西店',
  store3: '沉浸馆·新区店',
};

type RiskLevel = 'critical' | 'high' | 'medium' | 'low';

const riskConfig: Record<RiskLevel, { label: string; color: string; bg: string }> = {
  critical: { label: '紧急', color: '#f5222d', bg: '#2a1215' },
  high: { label: '高风险', color: '#fa541c', bg: '#2a1b13' },
  medium: { label: '关注', color: '#faad14', bg: '#2a2613' },
  low: { label: '正常', color: '#52c41a', bg: '#132a1b' },
};

interface SessionRow extends Session {
  scriptName: string;
  confirmedCount: number;
  checkedInCount: number;
  waitlistCount: number;
  isFull: boolean;
  occupancyRate: number;
  riskLevel: RiskLevel;
  riskReasons: string[];
}

const WaitlistMonitor = () => {
  const { sessions, bookings, getBookingsBySession, createSession, notifyWaitlistSubstitution, notifyUnconfirmedPlayers } = useBookingStore();
  const scripts = useScriptStore((s) => s.scripts);
  const { addNotification } = useNotificationStore();

  const [dateRange, setDateRange] = useState<[dayjs.Dayjs, dayjs.Dayjs] | null>(null);
  const [selectedStore, setSelectedStore] = useState<string | undefined>();
  const [selectedScriptId, setSelectedScriptId] = useState<string | undefined>();
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedSession, setSelectedSession] = useState<SessionRow | null>(null);
  const [sessionBookings, setSessionBookings] = useState<Booking[]>([]);
  const [addSessionModalOpen, setAddSessionModalOpen] = useState(false);
  const [addSessionForm] = Form.useForm();
  const [substitutionNotifiedIds, setSubstitutionNotifiedIds] = useState<string[]>([]);
  const [unconfirmedNotifiedIds, setUnconfirmedNotifiedIds] = useState<string[]>([]);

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

  const enrichedSessions = useMemo((): SessionRow[] => {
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
        const bs = getBookingsBySession(session.id);
        const confirmedCount = bs.filter((b) => b.status === 'confirmed').length;
        const checkedInCount = bs.filter((b) => b.status === 'checked_in').length;
        const waitlistCount = bs.filter((b) => b.status === 'waitlisted').length;
        const isFull = confirmedCount + checkedInCount >= session.capacity;
        const script = scripts.find((s) => s.id === session.scriptId);
        const occupancyRate = Math.round(((confirmedCount + checkedInCount) / session.capacity) * 100);

        const riskReasons: string[] = [];
        let riskLevel: RiskLevel = 'low';

        if (isFull && waitlistCount >= 3) {
          riskLevel = 'critical';
          riskReasons.push(`满场+${waitlistCount}人候补`);
        } else if (isFull && waitlistCount > 0) {
          riskLevel = 'high';
          riskReasons.push(`满场+${waitlistCount}人候补`);
        }

        if (session.status === 'scheduled' && script) {
          const minPlayers = script.minPlayers;
          if (checkedInCount < minPlayers) {
            if (riskLevel === 'low') riskLevel = 'high';
            else if (riskLevel !== 'critical') riskLevel = 'critical';
            riskReasons.push(`签到不足(${checkedInCount}/${minPlayers})`);
          }
        }

        if (occupancyRate >= 80 && !isFull) {
          if (riskLevel === 'low') riskLevel = 'medium';
          riskReasons.push(`上座率${occupancyRate}%`);
        }

        return {
          ...session,
          scriptName: script?.name || '未知',
          confirmedCount,
          checkedInCount,
          waitlistCount,
          isFull,
          occupancyRate,
          riskLevel,
          riskReasons,
        };
      })
      .sort((a, b) => {
        const riskOrder: Record<RiskLevel, number> = { critical: 0, high: 1, medium: 2, low: 3 };
        return riskOrder[a.riskLevel] - riskOrder[b.riskLevel] || b.waitlistCount - a.waitlistCount;
      });
  }, [sessions, bookings, dateRange, selectedStore, selectedScriptId, getBookingsBySession, scripts]);

  const stats = useMemo(() => {
    const criticalCount = enrichedSessions.filter((s) => s.riskLevel === 'critical').length;
    const highCount = enrichedSessions.filter((s) => s.riskLevel === 'high').length;
    const fullSessionsCount = enrichedSessions.filter((s) => s.isFull).length;
    const totalWaitlist = enrichedSessions.reduce((sum, s) => sum + s.waitlistCount, 0);
    return { criticalCount, highCount, fullSessionsCount, totalWaitlist, totalSessions: enrichedSessions.length };
  }, [enrichedSessions]);

  const handleViewDetail = (session: SessionRow) => {
    setSelectedSession(session);
    const bs = getBookingsBySession(session.id);
    setSessionBookings(bs);
    setSubstitutionNotifiedIds([]);
    setUnconfirmedNotifiedIds([]);
    setDetailModalOpen(true);
  };

  const getScriptName = (scriptId: string) => scripts.find((s) => s.id === scriptId)?.name || '未知';

  const confirmedBookings = sessionBookings.filter((b) => b.status === 'confirmed');
  const checkedInBookings = sessionBookings.filter((b) => b.status === 'checked_in');
  const waitlistBookings = sessionBookings
    .filter((b) => b.status === 'waitlisted')
    .sort((a, b) => (a.waitlistPosition || 9999) - (b.waitlistPosition || 9999));
  const cancelledBookings = sessionBookings.filter((b) => b.status === 'cancelled');
  const promotedBookings = sessionBookings.filter((b) => b.promotedFromWaitlist);

  const handleNotifyWaitlist = () => {
    if (!selectedSession) return;
    const ids = notifyWaitlistSubstitution(selectedSession.id);
    setSubstitutionNotifiedIds(ids);
    if (ids.length > 0) {
      message.success(`已通知 ${ids.length} 位候补玩家`);
      const bs = getBookingsBySession(selectedSession.id);
      setSessionBookings(bs);
    } else {
      message.info('没有需要通知的候补玩家');
    }
  };

  const handleNotifyUnconfirmed = () => {
    if (!selectedSession) return;
    const ids = notifyUnconfirmedPlayers(selectedSession.id);
    setUnconfirmedNotifiedIds(ids);
    if (ids.length > 0) {
      message.success(`已提醒 ${ids.length} 位未签到玩家`);
    } else {
      message.info('没有需要提醒的未签到玩家');
    }
  };

  const handleOpenAddSession = () => {
    if (!selectedSession) return;
    addSessionForm.setFieldsValue({
      scriptId: selectedSession.scriptId,
      scriptName: getScriptName(selectedSession.scriptId),
      storeId: selectedSession.storeId,
      date: selectedSession.date,
      price: selectedSession.price,
      capacity: selectedSession.capacity,
      roomNumber: '',
      startTime: '',
      endTime: '',
    });
    setAddSessionModalOpen(true);
  };

  const handleAddSession = () => {
    addSessionForm.validateFields().then((values) => {
      const script = scripts.find((s) => s.id === selectedSession?.scriptId);
      const newSession: Session = {
        id: `sess_${Date.now()}`,
        scriptId: values.scriptId,
        hostId: selectedSession?.hostId || 'h1',
        storeId: values.storeId,
        date: values.date,
        startTime: values.startTime,
        endTime: values.endTime,
        capacity: values.capacity,
        currentBookings: 0,
        status: 'scheduled',
        price: values.price,
        roomNumber: values.roomNumber,
      };
      createSession(newSession);

      const waitlistForScript = bookings.filter((b) => {
        const bSid = typeof b.sessionId === 'object' ? b.sessionId.id : b.sessionId;
        const bSession = sessions.find((s) => s.id === bSid);
        return bSession?.scriptId === values.scriptId && b.status === 'waitlisted';
      });

      const notifiedPlayerIds = [...new Set(waitlistForScript.map((b) => b.playerId))];
      notifiedPlayerIds.forEach((playerId) => {
        addNotification({
          userId: playerId,
          type: 'booking_success',
          title: '新场次开放预约',
          content: script
            ? `《${script.name}》新增${values.date} ${values.startTime}-${values.endTime}场次（${storeNameMap[values.storeId] || values.storeId} ${values.roomNumber}），请尽快预约`
            : `新场次已开放，请尽快预约`,
          relatedId: newSession.id,
          relatedType: 'booking',
          hasAttachment: true,
        });
      });

      message.success(`已创建新场次，并通知 ${notifiedPlayerIds.length} 位候补玩家`);
      setAddSessionModalOpen(false);
    });
  };

  const suggestedActions = useMemo(() => {
    if (!selectedSession) return [];
    const actions: { key: string; label: string; type: 'primary' | 'default' | 'dashed'; action: () => void; disabled: boolean; desc: string }[] = [];
    const script = scripts.find((s) => s.id === selectedSession.scriptId);

    if (confirmedBookings.length > 0 && selectedSession.status === 'scheduled') {
      actions.push({
        key: 'notify_unconfirmed',
        label: `联系未签到玩家(${confirmedBookings.length}人)`,
        type: 'primary',
        action: handleNotifyUnconfirmed,
        disabled: false,
        desc: '向已确认但未签到的玩家发送签到提醒通知',
      });
    }

    if (waitlistBookings.length > 0) {
      actions.push({
        key: 'notify_waitlist',
        label: `通知候补补位(${waitlistBookings.length}人)`,
        type: confirmedBookings.length > 0 || (script && checkedInBookings.length < script.minPlayers) ? 'primary' : 'default',
        action: handleNotifyWaitlist,
        disabled: false,
        desc: '通知候补玩家有空位可补位',
      });
    }

    if (selectedSession.isFull) {
      actions.push({
        key: 'add_session',
        label: '建议加开同剧本相邻时段',
        type: 'dashed',
        action: handleOpenAddSession,
        disabled: false,
        desc: '复制当前场次信息，改房间和时间后创建新场次',
      });
    }

    return actions;
  }, [selectedSession, confirmedBookings, waitlistBookings, checkedInBookings, scripts, sessions, bookings]);

  const columns = [
    {
      title: '风险等级',
      key: 'risk',
      width: 90,
      render: (_: unknown, record: SessionRow) => {
        const cfg = riskConfig[record.riskLevel];
        return (
          <Tag color={cfg.color} style={{ fontWeight: 600 }}>
            {cfg.label}
          </Tag>
        );
      },
    },
    {
      title: '日期',
      dataIndex: 'date',
      key: 'date',
      width: 110,
    },
    {
      title: '时间',
      key: 'time',
      width: 110,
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
      width: 110,
      render: (storeId: string) => storeNameMap[storeId] || storeId,
    },
    {
      title: '房间',
      dataIndex: 'roomNumber',
      key: 'room',
      width: 70,
    },
    {
      title: '预约/容量',
      key: 'occupancy',
      width: 100,
      render: (_: unknown, record: SessionRow) => (
        <span>{record.confirmedCount + record.checkedInCount} / {record.capacity}</span>
      ),
    },
    {
      title: '候补',
      key: 'waitlist',
      dataIndex: 'waitlistCount',
      width: 70,
      render: (count: number) => (
        <Tag color={count > 2 ? 'red' : count > 0 ? 'orange' : 'default'}>
          {count}
        </Tag>
      ),
    },
    {
      title: '风险原因',
      key: 'riskReasons',
      render: (_: unknown, record: SessionRow) => (
        <Space size={4}>
          {record.riskReasons.map((r, i) => (
            <Tag key={i} color="volcano" style={{ fontSize: 11 }}>{r}</Tag>
          ))}
          {record.riskReasons.length === 0 && <span style={{ color: 'rgba(255,255,255,0.3)' }}>-</span>}
        </Space>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 90,
      render: (_: unknown, record: SessionRow) => (
        <Button type="link" size="small" onClick={() => handleViewDetail(record)}>
          详情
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
        <Col span={5}>
          <Card style={{ background: riskConfig.critical.bg, border: `1px solid ${riskConfig.critical.color}33` }}>
            <Statistic title="紧急场次" value={stats.criticalCount} valueStyle={{ color: riskConfig.critical.color }} prefix={<ExclamationCircleOutlined />} />
          </Card>
        </Col>
        <Col span={5}>
          <Card style={{ background: riskConfig.high.bg, border: `1px solid ${riskConfig.high.color}33` }}>
            <Statistic title="高风险场次" value={stats.highCount} valueStyle={{ color: riskConfig.high.color }} prefix={<ExclamationCircleOutlined />} />
          </Card>
        </Col>
        <Col span={5}>
          <Card>
            <Statistic title="满场场次" value={stats.fullSessionsCount} valueStyle={{ color: '#fa8c16' }} prefix={<TeamOutlined />} />
          </Card>
        </Col>
        <Col span={5}>
          <Card>
            <Statistic title="候补总人数" value={stats.totalWaitlist} valueStyle={{ color: '#f5222d' }} prefix={<ClockCircleOutlined />} />
          </Card>
        </Col>
        <Col span={4}>
          <Card>
            <Statistic title="场次总数" value={stats.totalSessions} prefix={<CalendarOutlined />} />
          </Card>
        </Col>
      </Row>

      <Card style={{ marginBottom: 16 }}>
        <Space size={16} wrap>
          <div>
            <div style={{ marginBottom: 8, fontSize: 13 }}>日期范围</div>
            <RangePicker value={dateRange} onChange={(dates) => setDateRange(dates as [dayjs.Dayjs, dayjs.Dayjs] | null)} />
          </div>
          <div>
            <div style={{ marginBottom: 8, fontSize: 13 }}>门店</div>
            <Select style={{ width: 160 }} placeholder="全部门店" allowClear value={selectedStore} onChange={setSelectedStore}>
              {storeOptions.map((opt) => (
                <Option key={opt.value} value={opt.value}>{opt.label}</Option>
              ))}
            </Select>
          </div>
          <div>
            <div style={{ marginBottom: 8, fontSize: 13 }}>剧本</div>
            <Select style={{ width: 200 }} placeholder="全部剧本" allowClear value={selectedScriptId} onChange={setSelectedScriptId} showSearch optionFilterProp="label">
              {scriptOptions.map((opt) => (
                <Option key={opt.value} value={opt.value}>{opt.label}</Option>
              ))}
            </Select>
          </div>
          <div style={{ alignSelf: 'flex-end' }}>
            <Button onClick={() => { setDateRange(null); setSelectedStore(undefined); setSelectedScriptId(undefined); }}>重置筛选</Button>
          </div>
        </Space>
      </Card>

      <Table dataSource={enrichedSessions} columns={columns} rowKey="id" locale={{ emptyText: <Empty description="暂无符合条件的场次" /> }} rowClassName={(record) => {
        const bg = riskConfig[record.riskLevel]?.bg;
        return bg ? `risk-row-${record.riskLevel}` : '';
      }} />

      <Modal
        title={selectedSession ? `${getScriptName(selectedSession.scriptId)} - 场次详情` : '场次详情'}
        open={detailModalOpen}
        onCancel={() => setDetailModalOpen(false)}
        width={960}
        footer={<Button onClick={() => setDetailModalOpen(false)}>关闭</Button>}
      >
        {selectedSession && (
          <div>
            {selectedSession.riskLevel !== 'low' && (
              <Alert
                message={`${riskConfig[selectedSession.riskLevel].label}场次`}
                description={
                  <div>
                    {selectedSession.riskReasons.map((r, i) => <div key={i}>• {r}</div>)}
                  </div>
                }
                type={selectedSession.riskLevel === 'critical' ? 'error' : 'warning'}
                showIcon
                style={{ marginBottom: 16 }}
              />
            )}

            <Descriptions column={2} bordered size="small" style={{ marginBottom: 16 }}>
              <Descriptions.Item label="剧本">{getScriptName(selectedSession.scriptId)}</Descriptions.Item>
              <Descriptions.Item label="日期时间">{selectedSession.date} {selectedSession.startTime}-{selectedSession.endTime}</Descriptions.Item>
              <Descriptions.Item label="门店">{storeNameMap[selectedSession.storeId] || selectedSession.storeId}</Descriptions.Item>
              <Descriptions.Item label="房间">{selectedSession.roomNumber}</Descriptions.Item>
              <Descriptions.Item label="容量">{selectedSession.capacity} 人</Descriptions.Item>
              <Descriptions.Item label="价格">¥{selectedSession.price}</Descriptions.Item>
              <Descriptions.Item label="已签到"><Tag color="blue">{checkedInBookings.length} 人</Tag></Descriptions.Item>
              <Descriptions.Item label="已确认(未签到)"><Tag color="green">{confirmedBookings.length} 人</Tag></Descriptions.Item>
              <Descriptions.Item label="候补中"><Tag color="orange">{waitlistBookings.length} 人</Tag></Descriptions.Item>
              <Descriptions.Item label="上座率"><Tag color={selectedSession.occupancyRate >= 100 ? 'red' : 'green'}>{selectedSession.occupancyRate}%</Tag></Descriptions.Item>
            </Descriptions>

            {suggestedActions.length > 0 && (
              <Card size="small" title={<Space><BellOutlined /> 建议操作</Space>} style={{ marginBottom: 16 }}>
                <Space direction="vertical" style={{ width: '100%' }} size={8}>
                  {suggestedActions.map((a) => (
                    <div key={a.key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ color: 'rgba(255,255,255,0.65)', fontSize: 13 }}>{a.desc}</span>
                      <Button type={a.type} size="small" onClick={a.action} disabled={a.disabled}>{a.label}</Button>
                    </div>
                  ))}
                </Space>
              </Card>
            )}

            <Row gutter={16}>
              <Col span={8}>
                <Card size="small" title={<Space><Tag color="green">已确认 ({confirmedBookings.length})</Tag></Space>} style={{ marginBottom: 16 }}>
                  {confirmedBookings.length === 0 ? <Empty description="暂无" image={Empty.PRESENTED_IMAGE_SIMPLE} /> : (
                    <List size="small" dataSource={confirmedBookings} renderItem={(b) => (
                      <List.Item>
                        <Space size={8}>
                          <UserOutlined />
                          <span>玩家 {b.playerId}</span>
                          <Tag color="green">已确认</Tag>
                          {unconfirmedNotifiedIds.includes(b.id) && (
                            <Tag color="purple" style={{ fontSize: 10 }}>已提醒</Tag>
                          )}
                        </Space>
                      </List.Item>
                    )} />
                  )}
                </Card>
                <Card size="small" title={<Space><Tag color="blue">已签到 ({checkedInBookings.length})</Tag></Space>}>
                  {checkedInBookings.length === 0 ? <Empty description="暂无" image={Empty.PRESENTED_IMAGE_SIMPLE} /> : (
                    <List size="small" dataSource={checkedInBookings} renderItem={(b) => (
                      <List.Item>
                        <Space size={8}>
                          <UserOutlined /><span>玩家 {b.playerId}</span>
                          {b.checkedInAt && <span style={{ color: 'rgba(255,255,255,0.45)', fontSize: 11 }}>{dayjs(b.checkedInAt).format('HH:mm')}</span>}
                        </Space>
                      </List.Item>
                    )} />
                  )}
                </Card>
              </Col>
              <Col span={8}>
                <Card size="small" title={<Space><Tag color="orange">候补队列 ({waitlistBookings.length})</Tag></Space>} style={{ marginBottom: 16 }}>
                  {waitlistBookings.length === 0 ? <Empty description="暂无候补" image={Empty.PRESENTED_IMAGE_SIMPLE} /> : (
                    <List size="small" dataSource={waitlistBookings} renderItem={(b, idx) => (
                      <List.Item>
                        <Space size={8}>
                          <Tag color="orange">#{idx + 1}</Tag>
                          <UserOutlined /><span>玩家 {b.playerId}</span>
                          {b.substitutionNotifiedAt ? (
                            <Tag color="purple" style={{ fontSize: 10 }}>已通知 {dayjs(b.substitutionNotifiedAt).format('HH:mm')}</Tag>
                          ) : substitutionNotifiedIds.includes(b.id) ? (
                            <Tag color="purple" style={{ fontSize: 10 }}>已通知</Tag>
                          ) : null}
                        </Space>
                      </List.Item>
                    )} />
                  )}
                </Card>
              </Col>
              <Col span={8}>
                {promotedBookings.length > 0 && (
                  <Card size="small" title={<Space><Tag color="purple">转正流水 ({promotedBookings.length})</Tag></Space>}>
                    <List size="small" dataSource={promotedBookings.sort((a, b) => (b.promotedAt || '').localeCompare(a.promotedAt || ''))} renderItem={(b) => (
                      <List.Item>
                        <Space size={8} direction="vertical" style={{ width: '100%' }}>
                          <div>
                            <Tag color="purple">转正</Tag>
                            <UserOutlined />
                            <span>玩家 {b.playerId}</span>
                          </div>
                          <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.45)', paddingLeft: 20 }}>
                            原位置：第{b.promotedFromPosition}位 → 已确认<br />
                            时间：{b.promotedAt ? dayjs(b.promotedAt).format('YYYY-MM-DD HH:mm:ss') : '-'}<br />
                            原因：{b.promotedTriggerReason || '候补自动转正'}
                          </div>
                        </Space>
                      </List.Item>
                    )} />
                  </Card>
                )}
                {cancelledBookings.length > 0 && (
                  <Card size="small" title={<Space><Tag color="default">已取消 ({cancelledBookings.length})</Tag></Space>} style={{ marginTop: 16 }}>
                    <List size="small" dataSource={cancelledBookings} renderItem={(b) => (
                      <List.Item>
                        <Space size={8}>
                          <UserOutlined /><span style={{ color: 'rgba(255,255,255,0.45)' }}>玩家 {b.playerId}</span>
                          <span style={{ color: 'rgba(255,255,255,0.3)', fontSize: 11 }}>{dayjs(b.createdAt).format('MM-DD HH:mm')}</span>
                        </Space>
                      </List.Item>
                    )} />
                  </Card>
                )}
              </Col>
            </Row>
          </div>
        )}
      </Modal>

      <Modal
        title="临时加场"
        open={addSessionModalOpen}
        onCancel={() => setAddSessionModalOpen(false)}
        onOk={handleAddSession}
        width={560}
      >
        <Form form={addSessionForm} layout="vertical">
          <Form.Item label="剧本" name="scriptName">
            <Input disabled />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="日期" name="date" rules={[{ required: true }]}>
                <Input disabled />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="门店" name="storeId" rules={[{ required: true }]}>
                <Select disabled>
                  {storeOptions.map((opt) => (
                    <Option key={opt.value} value={opt.value}>{opt.label}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item label="开始时间" name="startTime" rules={[{ required: true, message: '请输入开始时间' }]}>
                <Input placeholder="如 14:00" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item label="结束时间" name="endTime" rules={[{ required: true, message: '请输入结束时间' }]}>
                <Input placeholder="如 19:00" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item label="房间号" name="roomNumber" rules={[{ required: true, message: '请输入房间号' }]}>
                <Input placeholder="如 A103" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item label="容量" name="capacity">
                <InputNumber min={1} max={20} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item label="价格" name="price">
                <InputNumber min={1} style={{ width: '100%' }} prefix="¥" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="scriptId" hidden><Input /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default WaitlistMonitor;
