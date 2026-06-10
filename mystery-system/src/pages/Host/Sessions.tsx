import { useState, useMemo } from 'react';
import { Calendar, Card, Table, Tag, Button, Badge, Modal, List, Space, Statistic, message } from 'antd';
import { UnorderedListOutlined, CalendarOutlined, PlayCircleOutlined } from '@ant-design/icons';
import type { Dayjs } from 'dayjs';
import dayjs from 'dayjs';
import { useBookingStore } from '../../stores/bookingStore';
import { useAuthStore } from '../../stores/authStore';
import { useScriptStore } from '../../stores/scriptStore';
import { useGameStore } from '../../stores/gameStore';
import { useNotificationStore } from '../../stores/notificationStore';
import type { Session, Booking } from '../../types';

const sessionStatusConfig: Record<string, { label: string; color: string }> = {
  scheduled: { label: '已排期', color: 'blue' },
  in_progress: { label: '进行中', color: 'green' },
  completed: { label: '已完成', color: 'default' },
  cancelled: { label: '已取消', color: 'red' },
};

const bookingStatusConfig: Record<string, { label: string; color: string }> = {
  confirmed: { label: '已确认', color: 'green' },
  waitlisted: { label: '候补中', color: 'orange' },
  checked_in: { label: '已签到', color: 'blue' },
  cancelled: { label: '已取消', color: 'red' },
  completed: { label: '已完成', color: 'default' },
};

const Sessions = () => {
  const currentUser = useAuthStore((s) => s.currentUser);
  const { sessions, getBookingsBySession, updateBooking, updateSession } = useBookingStore();
  const scripts = useScriptStore((s) => s.scripts);
  const { startGame } = useGameStore();
  const { addNotification } = useNotificationStore();

  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('list');
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedSession, setSelectedSession] = useState<Session | null>(null);
  const [calendarDate, setCalendarDate] = useState(dayjs());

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
    setDetailModalOpen(true);
  };

  const handleStartGame = () => {
    if (!selectedSession) return;
    const script = getScript(selectedSession.scriptId);
    if (!script) return;

    const checkedInBookings = sessionBookings.filter((b) => b.status === 'checked_in');
    if (checkedInBookings.length < script.minPlayers) {
      message.warning(`签到人数不足，至少需要${script.minPlayers}人`);
      return;
    }

    const characters = script.characters;
    const standardDurationMinutes = script.standardDuration;
    const totalTimeSeconds = standardDurationMinutes * 60;

    checkedInBookings.forEach((booking, index) => {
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

  const bookingColumns = [
    {
      title: '玩家ID',
      dataIndex: 'playerId',
      key: 'playerId',
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={bookingStatusConfig[status]?.color || 'default'}>
          {bookingStatusConfig[status]?.label || status}
        </Tag>
      ),
    },
    {
      title: '签到时间',
      key: 'checkedInAt',
      render: (_: unknown, record: Booking) =>
        record.checkedInAt ? dayjs(record.checkedInAt).format('HH:mm:ss') : '-',
    },
    {
      title: '候补位置',
      key: 'waitlist',
      render: (_: unknown, record: Booking) =>
        record.waitlistPosition ? `第${record.waitlistPosition}位` : '-',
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
        width={720}
        footer={
          selectedSession?.status === 'scheduled' ? (
            <Space>
              <Button onClick={() => setDetailModalOpen(false)}>关闭</Button>
              <Button
                type="primary"
                icon={<PlayCircleOutlined />}
                onClick={handleStartGame}
              >
                开始游戏
              </Button>
            </Space>
          ) : null
        }
      >
        {selectedSession && (
          <div>
            <Card size="small" style={{ marginBottom: 16 }}>
              <Space size={32}>
                <Statistic title="日期" value={selectedSession.date} valueStyle={{ fontSize: 16 }} />
                <Statistic title="时间" value={`${selectedSession.startTime}-${selectedSession.endTime}`} valueStyle={{ fontSize: 16 }} />
                <Statistic title="房间" value={selectedSession.roomNumber} valueStyle={{ fontSize: 16 }} />
                <Statistic title="价格" value={`¥${selectedSession.price}`} valueStyle={{ fontSize: 16 }} />
              </Space>
            </Card>
            <div style={{ marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>
                预约列表
                <Badge
                  count={sessionBookings.length}
                  style={{ marginLeft: 8, backgroundColor: '#1677ff' }}
                />
              </span>
              <Tag color={sessionStatusConfig[selectedSession.status]?.color}>
                {sessionStatusConfig[selectedSession.status]?.label}
              </Tag>
            </div>
            <Table
              dataSource={sessionBookings}
              columns={bookingColumns}
              rowKey="id"
              pagination={false}
              size="small"
            />
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Sessions;
