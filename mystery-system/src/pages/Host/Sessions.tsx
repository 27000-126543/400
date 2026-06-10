import { useState, useMemo } from 'react';
import { Calendar, Card, Table, Tag, Button, Modal, List, Space, Statistic, message, Alert, Descriptions, Row, Col } from 'antd';
import { UnorderedListOutlined, CalendarOutlined, PlayCircleOutlined } from '@ant-design/icons';
import type { Dayjs } from 'dayjs';
import dayjs from 'dayjs';
import { useBookingStore } from '../../stores/bookingStore';
import { useAuthStore } from '../../stores/authStore';
import { useScriptStore } from '../../stores/scriptStore';
import { useGameStore } from '../../stores/gameStore';
import { useNotificationStore } from '../../stores/notificationStore';
import type { Session } from '../../types';

const sessionStatusConfig: Record<string, { label: string; color: string }> = {
  scheduled: { label: '已排期', color: 'blue' },
  in_progress: { label: '进行中', color: 'green' },
  completed: { label: '已完成', color: 'default' },
  cancelled: { label: '已取消', color: 'red' },
};

const Sessions = () => {
  const currentUser = useAuthStore((s) => s.currentUser);
  const { sessions, getBookingsBySession, updateBooking, updateSession, notifyWaitlistSubstitution, notifyUnconfirmedPlayers } = useBookingStore();
  const scripts = useScriptStore((s) => s.scripts);
  const { startGame } = useGameStore();
  const { addNotification } = useNotificationStore();

  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('list');
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedSession, setSelectedSession] = useState<Session | null>(null);
  const [calendarDate, setCalendarDate] = useState(dayjs());
  const [hostSubNotifiedIds, setHostSubNotifiedIds] = useState<string[]>([]);
  const [hostUnconfirmedNotifiedIds, setHostUnconfirmedNotifiedIds] = useState<string[]>([]);

  const hostSessions = useMemo(
    () => sessions.filter((s) => s.hostId === currentUser?.id),
    [sessions, currentUser?.id]
  );

  const getScriptName = (scriptId: string) => {
    const script = scripts.find((s) => s.id === scriptId);
    return script?.name || '未知剧本';
  };

  const getScript = (scriptId: string) => {
    return scripts.find((s) => s.id === scriptId);
  };

  const sessionBookings = useMemo(() => {
    if (!selectedSession) return [];
    return getBookingsBySession(selectedSession.id);
  }, [selectedSession, getBookingsBySession]);

  const sessionStats = useMemo(() => {
    if (!selectedSession) return null;
    const script = getScript(selectedSession.scriptId);
    const confirmed = sessionBookings.filter((b) => b.status === 'confirmed');
    const checkedIn = sessionBookings.filter((b) => b.status === 'checked_in');
    const waitlisted = sessionBookings.filter((b) => b.status === 'waitlisted');
    const cancelled = sessionBookings.filter((b) => b.status === 'cancelled');
    const totalConfirmedOrCheckedIn = confirmed.length + checkedIn.length;
    const minPlayers = script?.minPlayers || 0;
    const maxPlayers = script?.maxPlayers || selectedSession.capacity;
    const needMore = Math.max(0, minPlayers - checkedIn.length);
    return {
      confirmed,
      checkedIn,
      waitlisted,
      cancelled,
      totalConfirmedOrCheckedIn,
      minPlayers,
      maxPlayers,
      needMore,
      isEnough: checkedIn.length >= minPlayers,
      canStart: checkedIn.length >= minPlayers,
    };
  }, [selectedSession, sessionBookings, getScript]);

  const handleDateSelect = (date: Dayjs) => {
    setCalendarDate(date);
  };

  const dateCellRender = (date: Dayjs) => {
    const dateStr = date.format('YYYY-MM-DD');
    const daySessions = hostSessions.filter((s) => s.date === dateStr);
    if (daySessions.length === 0) return null;
    return (
      <List
        size="small"
        dataSource={daySessions}
        renderItem={(session) => (
          <List.Item
            style={{ padding: '2px 4px', cursor: 'pointer', border: 'none' }}
            onClick={() => {
              setSelectedSession(session);
              setDetailModalOpen(true);
            }}
          >
            <div style={{ fontSize: 12, width: '100%' }}>
              <div style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {getScriptName(session.scriptId)}
              </div>
              <div style={{ color: 'rgba(255,255,255,0.45)', fontSize: 11 }}>
                {session.startTime}-{session.endTime} | {session.roomNumber}
              </div>
            </div>
          </List.Item>
        )}
      />
    );
  };

  const handleViewDetail = (session: Session) => {
    setSelectedSession(session);
    setHostSubNotifiedIds([]);
    setHostUnconfirmedNotifiedIds([]);
    setDetailModalOpen(true);
  };

  const handleNotifyWaitlistHost = () => {
    if (!selectedSession) return;
    const ids = notifyWaitlistSubstitution(selectedSession.id);
    setHostSubNotifiedIds(ids);
    if (ids.length > 0) {
      message.success(`已通知 ${ids.length} 位候补玩家补位`);
    } else {
      message.info('没有需要通知的候补玩家');
    }
  };

  const handleNotifyUnconfirmedHost = () => {
    if (!selectedSession) return;
    const ids = notifyUnconfirmedPlayers(selectedSession.id);
    setHostUnconfirmedNotifiedIds(ids);
    if (ids.length > 0) {
      message.success(`已提醒 ${ids.length} 位未签到玩家`);
    } else {
      message.info('没有需要提醒的玩家');
    }
  };

  const handleStartGame = () => {
    if (!selectedSession || !sessionStats) return;
    const script = getScript(selectedSession.scriptId);
    if (!script) return;

    if (!sessionStats.isEnough) {
      message.warning(`签到人数不足，至少需要${script.minPlayers}人，还差${sessionStats.needMore}人`);
      return;
    }

    const characters = script.characters;
    const standardDurationMinutes = script.standardDuration;
    const totalTimeSeconds = standardDurationMinutes * 60;

    sessionStats.checkedIn.forEach((booking, index) => {
      const character = characters[index % characters.length];
      const firstClue = character.firstClueId
        ? script.clueCards.find((c) => c.id === character.firstClueId)
        : script.clueCards.find((c) => c.phase === 'search');
      const firstClueInfo = firstClue
        ? { id: firstClue.id, content: firstClue.content }
        : undefined;

      updateBooking(booking.id, {
        characterId: character.id,
        characterName: character.name,
        firstClueId: firstClue?.id,
      });

      startGame(
        booking.id,
        selectedSession.id,
        booking.playerId,
        selectedSession.scriptId,
        totalTimeSeconds,
        { id: character.id, name: character.name, description: character.description },
        firstClueInfo
      );

      addNotification({
        userId: booking.playerId,
        type: 'game_hint',
        title: '游戏已开始',
        content: `您被分配的角色：${character.name}。${firstClueInfo ? `首轮线索：${firstClueInfo.content.substring(0, 50)}...` : ''}`,
        relatedId: selectedSession.id,
        relatedType: 'session',
        hasAttachment: false,
      });
    });

    updateSession(selectedSession.id, { status: 'in_progress' });

    message.success('游戏已开始，角色已分配');
    setDetailModalOpen(false);
    setSelectedSession(null);
  };

  const listColumns = [
    {
      title: '剧本名称',
      key: 'scriptName',
      render: (_: unknown, record: Session) => getScriptName(record.scriptId),
    },
    {
      title: '日期',
      dataIndex: 'date',
      key: 'date',
    },
    {
      title: '时间',
      key: 'time',
      render: (_: unknown, record: Session) => `${record.startTime}-${record.endTime}`,
    },
    {
      title: '房间',
      dataIndex: 'roomNumber',
      key: 'roomNumber',
    },
    {
      title: '预约/容量',
      key: 'capacity',
      render: (_: unknown, record: Session) => `${record.currentBookings}/${record.capacity}`,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={sessionStatusConfig[status]?.color || 'default'}>
          {sessionStatusConfig[status]?.label || status}
        </Tag>
      ),
    },
    {
      title: '操作',
      key: 'action',
      render: (_: unknown, record: Session) => (
        <Space>
          <Button type="link" size="small" onClick={() => handleViewDetail(record)}>
            查看详情
          </Button>
          {record.status === 'scheduled' && record.currentBookings > 0 && (
            <Button type="primary" size="small" onClick={() => handleViewDetail(record)}>
              开始游戏
            </Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ margin: 0 }}>我的场次</h2>
        <Space>
          <Button
            type={viewMode === 'list' ? 'primary' : 'default'}
            icon={<UnorderedListOutlined />}
            onClick={() => setViewMode('list')}
          >
            列表
          </Button>
          <Button
            type={viewMode === 'calendar' ? 'primary' : 'default'}
            icon={<CalendarOutlined />}
            onClick={() => setViewMode('calendar')}
          >
            日历
          </Button>
        </Space>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 16 }}>
        <Card>
          <Statistic title="总场次" value={hostSessions.length} />
        </Card>
        <Card>
          <Statistic
            title="已排期"
            value={hostSessions.filter((s) => s.status === 'scheduled').length}
            valueStyle={{ color: '#1677ff' }}
          />
        </Card>
        <Card>
          <Statistic
            title="进行中"
            value={hostSessions.filter((s) => s.status === 'in_progress').length}
            valueStyle={{ color: '#52c41a' }}
          />
        </Card>
        <Card>
          <Statistic
            title="已完成"
            value={hostSessions.filter((s) => s.status === 'completed').length}
          />
        </Card>
      </div>

      {viewMode === 'list' ? (
        <Table
          dataSource={hostSessions}
          columns={listColumns}
          rowKey="id"
          pagination={{ pageSize: 10 }}
        />
      ) : (
        <Card>
          <Calendar
            value={calendarDate}
            onSelect={handleDateSelect}
            cellRender={(date, info) => {
              if (info.type === 'date') return dateCellRender(date);
              return info.originNode;
            }}
          />
        </Card>
      )}

      <Modal
        title={selectedSession ? `场次详情 - ${getScriptName(selectedSession.scriptId)}` : '场次详情'}
        open={detailModalOpen}
        onCancel={() => {
          setDetailModalOpen(false);
          setSelectedSession(null);
        }}
        width={1000}
        footer={
          selectedSession?.status === 'scheduled' && sessionStats ? (
            <Space>
              <Button onClick={() => setDetailModalOpen(false)}>关闭</Button>
              <Button
                type="primary"
                icon={<PlayCircleOutlined />}
                onClick={handleStartGame}
                disabled={!sessionStats.isEnough}
              >
                开始游戏
              </Button>
            </Space>
          ) : (
            <Button onClick={() => setDetailModalOpen(false)}>关闭</Button>
          )
        }
      >
        {selectedSession && sessionStats && (
          <div>
            <Card size="small" style={{ marginBottom: 16 }}>
              <Space size={32} wrap>
                <Statistic title="日期" value={selectedSession.date} valueStyle={{ fontSize: 16 }} />
                <Statistic title="时间" value={`${selectedSession.startTime}-${selectedSession.endTime}`} valueStyle={{ fontSize: 16 }} />
                <Statistic title="房间" value={selectedSession.roomNumber} valueStyle={{ fontSize: 16 }} />
                <Statistic title="价格" value={`¥${selectedSession.price}`} valueStyle={{ fontSize: 16 }} />
                <Statistic title="剧本标准人数" value={`${sessionStats.minPlayers}-${sessionStats.maxPlayers}人`} valueStyle={{ fontSize: 16 }} />
              </Space>
            </Card>

            <Row gutter={16} style={{ marginBottom: 16 }}>
              <Col span={6}>
                <Card style={{ background: '#002b00', border: '1px solid #52c41a' }}>
                  <Statistic
                    title="已签到"
                    value={sessionStats.checkedIn.length}
                    valueStyle={{ color: '#52c41a', fontSize: 24 }}
                  />
                </Card>
              </Col>
              <Col span={6}>
                <Card style={{ background: '#1a1a00', border: '1px solid #faad14' }}>
                  <Statistic
                    title="未签到(已确认)"
                    value={sessionStats.confirmed.length}
                    valueStyle={{ color: '#faad14', fontSize: 24 }}
                  />
                </Card>
              </Col>
              <Col span={6}>
                <Card style={{ background: '#1a0f00', border: '1px solid #d46b08' }}>
                  <Statistic
                    title="候补中"
                    value={sessionStats.waitlisted.length}
                    valueStyle={{ color: '#d46b08', fontSize: 24 }}
                  />
                </Card>
              </Col>
              <Col span={6}>
                <Card style={{ background: '#1a1a1a', border: '1px solid rgba(255,255,255,0.12)' }}>
                  <Statistic
                    title="已取消"
                    value={sessionStats.cancelled.length}
                    valueStyle={{ color: 'rgba(255,255,255,0.45)', fontSize: 24 }}
                  />
                </Card>
              </Col>
            </Row>

            {!sessionStats.isEnough && selectedSession.status === 'scheduled' && (
              <Alert
                message="人数不足，无法开始游戏"
                description={
                  <div>
                    <div>当前已签到：{sessionStats.checkedIn.length} 人，剧本要求至少 {sessionStats.minPlayers} 人，还差 <strong>{sessionStats.needMore}</strong> 人</div>
                    {sessionStats.confirmed.length > 0 && (
                      <div style={{ marginTop: 8 }}>
                        以下已预约玩家尚未签到：
                        <ul style={{ marginTop: 4, paddingLeft: 20 }}>
                          {sessionStats.confirmed.map((b) => (
                            <li key={b.id}>玩家 {b.playerId}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {sessionStats.waitlisted.length > 0 && (
                      <div style={{ marginTop: 4 }}>
                        可联系候补玩家补位，当前第一位：玩家 {sessionStats.waitlisted[0].playerId}
                      </div>
                    )}
                  </div>
                }
                type="warning"
                showIcon
                style={{ marginBottom: 16 }}
              />
            )}

            {sessionStats.isEnough && selectedSession.status === 'scheduled' && (
              <Alert
                message="人数充足，可以开始游戏"
                description={`已签到 ${sessionStats.checkedIn.length} 人，剧本要求至少 ${sessionStats.minPlayers} 人`}
                type="success"
                showIcon
                style={{ marginBottom: 16 }}
              />
            )}

            <Descriptions column={2} bordered size="small" style={{ marginBottom: 16 }}>
              <Descriptions.Item label="剧本">{getScriptName(selectedSession.scriptId)}</Descriptions.Item>
              <Descriptions.Item label="容量">{selectedSession.capacity} 人</Descriptions.Item>
              <Descriptions.Item label="已预约">
                <Tag color="blue">{sessionStats.totalConfirmedOrCheckedIn} 人</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="上座率">
                <Tag color="green">
                  {Math.round((sessionStats.totalConfirmedOrCheckedIn / selectedSession.capacity) * 100)}%
                </Tag>
              </Descriptions.Item>
            </Descriptions>

            <Row gutter={16}>
              <Col span={12}>
                <Card
                  size="small"
                  title={
                    <Space>
                      <Tag color="blue">已签到 ({sessionStats.checkedIn.length})</Tag>
                    </Space>
                  }
                  style={{ marginBottom: 16 }}
                >
                  {sessionStats.checkedIn.length === 0 ? (
                    <div style={{ textAlign: 'center', color: 'rgba(255,255,255,0.45)', padding: '20px 0' }}>
                      暂无签到玩家
                    </div>
                  ) : (
                    <List
                      size="small"
                      dataSource={sessionStats.checkedIn}
                      renderItem={(b) => (
                        <List.Item>
                          <Space size={12}>
                            <span>• 玩家 {b.playerId}</span>
                            {b.checkedInAt && (
                              <Tag color="blue" style={{ marginLeft: 'auto' }}>
                                {dayjs(b.checkedInAt).format('HH:mm')}
                              </Tag>
                            )}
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
                      <Tag color="orange">未签到 · 已确认 ({sessionStats.confirmed.length})</Tag>
                      {sessionStats.confirmed.length > 0 && (
                        <Button size="small" type="primary" ghost onClick={handleNotifyUnconfirmedHost}>
                          联系未签到
                        </Button>
                      )}
                    </Space>
                  }
                >
                  {sessionStats.confirmed.length === 0 ? (
                    <div style={{ textAlign: 'center', color: 'rgba(255,255,255,0.45)', padding: '20px 0' }}>
                      暂无
                    </div>
                  ) : (
                    <List
                      size="small"
                      dataSource={sessionStats.confirmed}
                      renderItem={(b) => (
                        <List.Item>
                          <Space size={12}>
                            <span>• 玩家 {b.playerId}</span>
                            <Tag color="orange">待签到</Tag>
                            {hostUnconfirmedNotifiedIds.includes(b.id) && (
                              <Tag color="purple" style={{ fontSize: 10 }}>已提醒</Tag>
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
                      <Tag color="geekblue">候补队列 ({sessionStats.waitlisted.length})</Tag>
                      {sessionStats.waitlisted.length > 0 && (
                        <Button size="small" type="primary" ghost onClick={handleNotifyWaitlistHost}>
                          通知补位
                        </Button>
                      )}
                    </Space>
                  }
                >
                  {sessionStats.waitlisted.length === 0 ? (
                    <div style={{ textAlign: 'center', color: 'rgba(255,255,255,0.45)', padding: '20px 0' }}>
                      暂无候补玩家
                    </div>
                  ) : (
                    <List
                      size="small"
                      dataSource={sessionStats.waitlisted.sort((a, b) => (a.waitlistPosition || 9999) - (b.waitlistPosition || 9999))}
                      renderItem={(b, idx) => (
                        <List.Item>
                          <Space size={12}>
                            <Tag color="geekblue">#{idx + 1}</Tag>
                            <span>玩家 {b.playerId}</span>
                            <span style={{ color: 'rgba(255,255,255,0.45)', fontSize: 11 }}>
                              {dayjs(b.createdAt).format('MM-DD HH:mm')}
                            </span>
                            {b.substitutionNotifiedAt ? (
                              <Tag color="purple" style={{ fontSize: 10 }}>
                                已通知 {dayjs(b.substitutionNotifiedAt).format('HH:mm')}
                              </Tag>
                            ) : hostSubNotifiedIds.includes(b.id) ? (
                              <Tag color="purple" style={{ fontSize: 10 }}>已通知</Tag>
                            ) : null}
                          </Space>
                        </List.Item>
                      )}
                    />
                  )}
                </Card>
              </Col>
            </Row>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Sessions;
