import { useState, useMemo } from 'react';
import { Tabs, Table, Tag, Button, Modal, DatePicker, InputNumber, Select, Card, Steps, message, Space } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { useBookingStore } from '../../stores/bookingStore';
import { useAuthStore } from '../../stores/authStore';
import { useNotificationStore } from '../../stores/notificationStore';
import { useScriptStore } from '../../stores/scriptStore';
import type { Booking, TimeSlot, Difficulty } from '../../types';

const statusConfig: Record<string, { label: string; color: string }> = {
  confirmed: { label: '已确认', color: 'green' },
  waitlisted: { label: '候补中', color: 'orange' },
  checked_in: { label: '已签到', color: 'blue' },
  cancelled: { label: '已取消', color: 'red' },
  completed: { label: '已完成', color: 'default' },
};

const difficultyOptions: { value: Difficulty; label: string }[] = [
  { value: 'easy', label: '简单' },
  { value: 'medium', label: '中等' },
  { value: 'hard', label: '困难' },
  { value: 'expert', label: '专家' },
];

const Bookings = () => {
  const currentUser = useAuthStore((s) => s.currentUser);
  const { bookings, checkIn, getBookingsByPlayer, getRecommendedSlots, bookSession, cancelBooking, getBookingsBySession } = useBookingStore();
  const scripts = useScriptStore((s) => s.scripts);
  const { addNotification } = useNotificationStore();

  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [playerCount, setPlayerCount] = useState<number>(4);
  const [difficultyPref, setDifficultyPref] = useState<string>('medium');
  const [recommendedSlots, setRecommendedSlots] = useState<TimeSlot[]>([]);
  const [currentStep, setCurrentStep] = useState(0);

  const playerBookings = useMemo(
    () => getBookingsByPlayer(currentUser?.id || ''),
    [bookings, currentUser?.id]
  );

  const upcomingBookings = playerBookings.filter(
    (b) => ['confirmed', 'waitlisted'].includes(b.status)
  );

  const pastBookings = playerBookings.filter(
    (b) => ['checked_in', 'cancelled', 'completed'].includes(b.status)
  );

  const getSessionName = (booking: Booking) => {
    const session = booking.sessionId;
    if (typeof session === 'object') {
      const script = scripts.find((s) => s.id === session.scriptId);
      return script?.name || '未知剧本';
    }
    return '未知剧本';
  };

  const getSession = (booking: Booking) => {
    return typeof booking.sessionId === 'object' ? booking.sessionId : null;
  };

  const handleCheckIn = (bookingId: string) => {
    checkIn(bookingId);
    addNotification({
      userId: currentUser?.id || '',
      type: 'check_in',
      title: '签到成功',
      content: '您已成功签到，祝您游戏愉快！',
      relatedId: bookingId,
      relatedType: 'booking',
      hasAttachment: false,
    });
    message.success('签到成功！');
  };

  const handleSearchSlots = () => {
    if (!selectedDate || !playerCount) {
      message.warning('请先填写日期和人数');
      return;
    }
    const slots = getRecommendedSlots(selectedDate, playerCount, difficultyPref);
    setRecommendedSlots(slots);
    setCurrentStep(1);
  };

  const handleBookSlot = (slot: TimeSlot) => {
    if (!currentUser) return;
    if (!slot.sessionId) {
      message.error('该时段暂无对应场次，请选择其他时段');
      return;
    }
    const session = useBookingStore.getState().sessions.find((s) => s.id === slot.sessionId);
    if (!session) {
      message.error('场次不存在，请刷新后重试');
      return;
    }
    const booking = bookSession(slot.sessionId, currentUser.id);
    const isWaitlisted = booking.status === 'waitlisted';
    const script = useScriptStore.getState().scripts.find((s) => s.id === session.scriptId);
    addNotification({
      userId: currentUser.id,
      type: isWaitlisted ? 'booking_waitlist' : 'booking_success',
      title: isWaitlisted ? '候补排队' : '预约成功',
      content: isWaitlisted
        ? `${script?.name || '剧本'}场次已满，您已进入候补队列，位置：第${booking.waitlistPosition}位`
        : `您已成功预约${script?.name || '剧本'} ${selectedDate} ${slot.startTime}-${slot.endTime}场次`,
      relatedId: booking.id,
      relatedType: 'booking',
      hasAttachment: true,
    });
    message.success(isWaitlisted ? '已加入候补队列' : '预约成功！');
    setBookingModalOpen(false);
    setCurrentStep(0);
    setRecommendedSlots([]);
  };

  const handleCancelBooking = (bookingId: string) => {
    Modal.confirm({
      title: '确认取消预约？',
      content: '取消后，候补玩家将按顺序自动转正。',
      onOk: () => {
        cancelBooking(bookingId);
        message.success('已取消预约');
      },
    });
  };

  const columns = [
    {
      title: '剧本名称',
      dataIndex: 'sessionId',
      key: 'scriptName',
      render: (_: unknown, record: Booking) => getSessionName(record),
    },
    {
      title: '日期时间',
      key: 'datetime',
      render: (_: unknown, record: Booking) => {
        const session = getSession(record);
        return session ? `${session.date} ${session.startTime}-${session.endTime}` : '-';
      },
    },
    {
      title: '主持人',
      key: 'host',
      render: (_: unknown, record: Booking) => {
        const session = getSession(record);
        return session?.hostId || '-';
      },
    },
    {
      title: '价格',
      key: 'price',
      render: (_: unknown, record: Booking) => {
        const session = getSession(record);
        return session ? `¥${session.price}` : '-';
      },
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={statusConfig[status]?.color || 'default'}>
          {statusConfig[status]?.label || status}
        </Tag>
      ),
    },
    {
      title: '候补队列',
      key: 'waitlist',
      render: (_: unknown, record: Booking) => {
        if (record.status !== 'waitlisted' || !record.waitlistPosition) return '-';
        const sessionId = typeof record.sessionId === 'object' ? record.sessionId.id : record.sessionId;
        const waitlistBookings = getBookingsBySession(sessionId).filter((b) => b.status === 'waitlisted');
        const aheadCount = record.waitlistPosition - 1;
        return (
          <div>
            <div>
              <Tag color="orange">第{record.waitlistPosition}位</Tag>
            </div>
            <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.45)', marginTop: 4 }}>
              前面还有 {aheadCount} 人 · 共 {waitlistBookings.length} 人候补
            </div>
          </div>
        );
      },
    },
    {
      title: '操作',
      key: 'action',
      render: (_: unknown, record: Booking) => (
        <>
          {record.status === 'confirmed' && (
            <Space size={8}>
              <Button type="primary" size="small" onClick={() => handleCheckIn(record.id)}>
                签到
              </Button>
              <Button size="small" danger onClick={() => handleCancelBooking(record.id)}>
                取消
              </Button>
            </Space>
          )}
          {record.status === 'waitlisted' && (
            <Space size={8}>
              <Tag color="orange">等待中 第{record.waitlistPosition}位</Tag>
              <Button size="small" danger onClick={() => handleCancelBooking(record.id)}>
                取消候补
              </Button>
            </Space>
          )}
        </>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
        <h2 style={{ margin: 0 }}>我的预约</h2>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => {
            setBookingModalOpen(true);
            setCurrentStep(0);
            setRecommendedSlots([]);
          }}
        >
          预约新场次
        </Button>
      </div>

      <Tabs
        items={[
          {
            key: 'upcoming',
            label: `即将到来 (${upcomingBookings.length})`,
            children: (
              <Table
                dataSource={upcomingBookings}
                columns={columns}
                rowKey="id"
                pagination={false}
              />
            ),
          },
          {
            key: 'past',
            label: `历史记录 (${pastBookings.length})`,
            children: (
              <Table
                dataSource={pastBookings}
                columns={columns}
                rowKey="id"
                pagination={false}
              />
            ),
          },
        ]}
      />

      <Modal
        title="预约新场次"
        open={bookingModalOpen}
        onCancel={() => {
          setBookingModalOpen(false);
          setCurrentStep(0);
          setRecommendedSlots([]);
        }}
        width={720}
        footer={null}
      >
        <Steps
          current={currentStep}
          items={[{ title: '选择条件' }, { title: '选择时段' }]}
          style={{ marginBottom: 24 }}
        />

        {currentStep === 0 && (
          <div style={{ maxWidth: 400, margin: '0 auto' }}>
            <div style={{ marginBottom: 16 }}>
              <div style={{ marginBottom: 8 }}>选择日期</div>
              <DatePicker
                style={{ width: '100%' }}
                onChange={(_, dateString) => setSelectedDate(dateString as string)}
              />
            </div>
            <div style={{ marginBottom: 16 }}>
              <div style={{ marginBottom: 8 }}>参与人数</div>
              <InputNumber
                min={3}
                max={10}
                value={playerCount}
                onChange={(v) => setPlayerCount(v || 4)}
                style={{ width: '100%' }}
              />
            </div>
            <div style={{ marginBottom: 16 }}>
              <div style={{ marginBottom: 8 }}>难度偏好</div>
              <Select
                value={difficultyPref}
                onChange={setDifficultyPref}
                style={{ width: '100%' }}
                options={difficultyOptions}
              />
            </div>
            <Button type="primary" block onClick={handleSearchSlots}>
              查找推荐时段
            </Button>
          </div>
        )}

        {currentStep === 1 && (
          <div>
            {recommendedSlots.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 40, color: 'rgba(255,255,255,0.45)' }}>
                暂无可用时段，请尝试其他日期
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
                {recommendedSlots.map((slot, idx) => {
                  const isFull = slot.currentBookings >= slot.capacity;
                  const canBook = slot.sessionId !== undefined;
                  return (
                    <Card
                      key={idx}
                      hoverable={canBook}
                      onClick={() => canBook && handleBookSlot(slot)}
                      size="small"
                      style={{
                        opacity: canBook ? 1 : 0.5,
                        cursor: canBook ? 'pointer' : 'not-allowed',
                        borderColor: isFull ? '#faad14' : undefined,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                        <div style={{ fontWeight: 600 }}>
                          {slot.startTime} - {slot.endTime}
                        </div>
                        {isFull ? (
                          <Tag color="orange" style={{ margin: 0 }}>满场可候补</Tag>
                        ) : (
                          <Tag color="green" style={{ margin: 0 }}>可预约</Tag>
                        )}
                      </div>
                      <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.65)', marginBottom: 4 }}>
                        推荐指数: {slot.score.toFixed(1)}
                      </div>
                      <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.65)', marginBottom: 4 }}>
                        剩余座位: {Math.max(0, slot.capacity - slot.currentBookings)}/{slot.capacity}
                      </div>
                      <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.65)', marginBottom: 4 }}>
                        价格: ¥{slot.price}
                      </div>
                      <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.65)' }}>
                        主持人负载: {slot.hostLoad > 0.7 ? '较高' : slot.hostLoad > 0.4 ? '中等' : '轻松'}
                      </div>
                      {!canBook && (
                        <div style={{ fontSize: 11, color: '#ff4d4f', marginTop: 6 }}>
                          该时段暂无可预约场次
                        </div>
                      )}
                    </Card>
                  );
                })}
              </div>
            )}
            <Button style={{ marginTop: 16 }} onClick={() => setCurrentStep(0)}>
              返回修改条件
            </Button>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Bookings;
