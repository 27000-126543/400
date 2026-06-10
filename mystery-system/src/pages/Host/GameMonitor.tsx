import { useState, useEffect, useMemo } from 'react';
import { Card, Table, Progress, Steps, Tag, Button, Statistic, Row, Col, Alert, Modal, Select, message, Badge } from 'antd';
import { ClockCircleOutlined, WarningOutlined, BulbOutlined } from '@ant-design/icons';
import { useGameStore } from '../../stores/gameStore';
import { useScriptStore } from '../../stores/scriptStore';
import { useBookingStore } from '../../stores/bookingStore';
import { useNotificationStore } from '../../stores/notificationStore';
import { useAuthStore } from '../../stores/authStore';
import type { GameProgress, GamePhase, GameHint } from '../../types';

const phaseLabels: Record<GamePhase, string> = {
  search: '搜索',
  reasoning: '推理',
  confrontation: '对峙',
  final: '终局',
};

const phaseOrder: GamePhase[] = ['search', 'reasoning', 'confrontation', 'final'];

const GameMonitor = () => {
  const { gameProgress, gameHints, checkOvertime, triggerExtensionPayment, getProgressBySession } = useGameStore();
  const scripts = useScriptStore((s) => s.scripts);
  const sessions = useBookingStore((s) => s.sessions);
  const { addNotification } = useNotificationStore();

  const [hintModalOpen, setHintModalOpen] = useState(false);
  const [selectedProgress, setSelectedProgress] = useState<GameProgress | null>(null);
  const [selectedHint, setSelectedHint] = useState<string>('');
  const [countdowns, setCountdowns] = useState<Record<string, number>>({});

  const activeProgress = useMemo(
    () => gameProgress.filter((gp) => gp.remainingTime > 0 || gp.isOvertime),
    [gameProgress]
  );

  const activeSessionIds = useMemo(
    () => [...new Set(activeProgress.map((gp) => gp.sessionId))],
    [activeProgress]
  );

  const totalActiveGames = activeSessionIds.length;
  const totalPlayers = activeProgress.length;
  const overtimeAlerts = activeProgress.filter((gp) => gp.isOvertime).length;

  useEffect(() => {
    const interval = setInterval(() => {
      activeProgress.forEach((gp) => {
        const script = scripts.find((s) => s.id === gp.scriptId);
        const standardDurationSeconds = (script?.standardDuration || 240) * 60;
        const overtimeThreshold = standardDurationSeconds * 1.2;
        checkOvertime(gp.id, overtimeThreshold);
        if (gp.remainingTime < 0 && !gp.isOvertime && Math.abs(gp.remainingTime) > standardDurationSeconds * 0.2) {
          addNotification({
            userId: useAuthStore.getState().currentUser?.id || '',
            type: 'game_overtime',
            title: '游戏超时提醒',
            content: `${getScriptName(gp.scriptId)} 中玩家 ${getCharacterName(gp)} 已超时超过标准时长20%`,
            relatedId: gp.id,
            relatedType: 'game',
            hasAttachment: true,
          });
        }
      });
    }, 30000);
    return () => clearInterval(interval);
  }, [activeProgress, checkOvertime, scripts, addNotification]);

  useEffect(() => {
    const timer = setInterval(() => {
      const newCountdowns: Record<string, number> = {};
      activeProgress.forEach((gp) => {
        newCountdowns[gp.id] = gp.remainingTime > 0 ? gp.remainingTime - 1 : gp.remainingTime;
      });
      setCountdowns(newCountdowns);
    }, 1000);
    return () => clearInterval(timer);
  }, [activeProgress]);

  const getScriptName = (scriptId: string) => {
    const script = scripts.find((s) => s.id === scriptId);
    return script?.name || '未知剧本';
  };

  const getSessionInfo = (sessionId: string) => {
    return sessions.find((s) => s.id === sessionId);
  };

  const getCharacterName = (gp: GameProgress) => {
    if (gp.characterName) return gp.characterName;
    const script = scripts.find((s) => s.id === gp.scriptId);
    if (!script) return gp.playerId;
    const playerProgress = activeProgress.filter((p) => p.scriptId === gp.scriptId);
    const index = playerProgress.findIndex((p) => p.playerId === gp.playerId);
    if (index >= 0 && index < script.characters.length) {
      return script.characters[index].name;
    }
    return gp.playerId;
  };

  const formatTime = (seconds: number) => {
    if (seconds < 0) {
      const absSec = Math.abs(seconds);
      const h = Math.floor(absSec / 3600);
      const m = Math.floor((absSec % 3600) / 60);
      const s = absSec % 60;
      return `-${h > 0 ? `${h}:` : ''}${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    }
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h > 0 ? `${h}:` : ''}${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const formatDuration = (totalSeconds: number) => {
    const totalMin = Math.floor(totalSeconds / 60);
    const h = Math.floor(totalMin / 60);
    const m = totalMin % 60;
    return h > 0 ? `${h}小时${m > 0 ? `${m}分钟` : ''}` : `${totalMin}分钟`;
  };

  const getProgressPercent = (gp: GameProgress) => {
    const phaseIndex = phaseOrder.indexOf(gp.currentPhase);
    const basePercent = (phaseIndex / phaseOrder.length) * 100;
    const phaseProgress = gp.remainingTime > 0
      ? ((gp.totalTime - gp.remainingTime) / gp.totalTime) * (100 / phaseOrder.length)
      : 100 / phaseOrder.length;
    return Math.min(Math.round(basePercent + phaseProgress), 100);
  };

  const handleTriggerExtension = (gp: GameProgress) => {
    triggerExtensionPayment(gp.id);
    addNotification({
      userId: gp.playerId,
      type: 'payment_extended',
      title: '延长付费通知',
      content: `您的游戏已超时${gp.overtimeMinutes}分钟，已触发延长付费`,
      relatedId: gp.id,
      relatedType: 'game',
      hasAttachment: true,
    });
    message.success('已触发延长付费');
  };

  const handleOpenHintModal = (gp: GameProgress) => {
    setSelectedProgress(gp);
    setSelectedHint('');
    setHintModalOpen(true);
  };

  const handlePushHint = () => {
    if (!selectedProgress || !selectedHint) {
      message.warning('请选择要推送的提示');
      return;
    }
    const hint = gameHints.find((h) => h.id === selectedHint);
    if (!hint) return;

    addNotification({
      userId: selectedProgress.playerId,
      type: 'game_hint',
      title: hint.title,
      content: hint.content,
      relatedId: selectedProgress.id,
      relatedType: 'game',
      hasAttachment: false,
    });
    message.success('提示已推送');
    setHintModalOpen(false);
    setSelectedProgress(null);
    setSelectedHint('');
  };

  const getAvailableHints = (gp: GameProgress): GameHint[] => {
    return gameHints.filter((h) => h.scriptId === gp.scriptId && h.phase === gp.currentPhase && h.targetRole === 'player');
  };

  const playerColumns = [
    {
      title: '玩家',
      key: 'player',
      render: (_: unknown, record: GameProgress) => getCharacterName(record),
    },
    {
      title: '角色',
      key: 'character',
      render: (_: unknown, record: GameProgress) => (
        <Tag color="blue">{record.characterName || '-'}</Tag>
      ),
    },
    {
      title: '当前阶段',
      key: 'phase',
      render: (_: unknown, record: GameProgress) => (
        <Tag color={
          record.currentPhase === 'search' ? 'blue' :
          record.currentPhase === 'reasoning' ? 'orange' :
          record.currentPhase === 'confrontation' ? 'red' : 'green'
        }>
          {phaseLabels[record.currentPhase]}
        </Tag>
      ),
    },
    {
      title: '进度',
      key: 'progress',
      render: (_: unknown, record: GameProgress) => (
        <Progress percent={getProgressPercent(record)} size="small" />
      ),
    },
    {
      title: '已解锁区域',
      key: 'areas',
      render: (_: unknown, record: GameProgress) => record.unlockedAreas.length,
    },
    {
      title: '已发现线索',
      key: 'clues',
      render: (_: unknown, record: GameProgress) => record.cluesFound.length,
    },
    {
      title: '剩余时间',
      key: 'remaining',
      render: (_: unknown, record: GameProgress) => {
        const time = countdowns[record.id] ?? record.remainingTime;
        return (
          <div>
            <span style={{ color: time < 0 ? '#ff4d4f' : time < 600 ? '#faad14' : 'inherit', fontWeight: time < 0 ? 600 : 400 }}>
              {formatTime(time)}
            </span>
            <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.45)' }}>
              标准{formatDuration(record.totalTime)}
            </div>
          </div>
        );
      },
    },
    {
      title: '操作',
      key: 'action',
      render: (_: unknown, record: GameProgress) => (
        <Button
          type="link"
          size="small"
          icon={<BulbOutlined />}
          onClick={() => handleOpenHintModal(record)}
        >
          推送提示
        </Button>
      ),
    },
  ];

  return (
    <div>
      <h2 style={{ marginBottom: 16 }}>游戏监控</h2>

      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={8}>
          <Card>
            <Statistic
              title="进行中游戏"
              value={totalActiveGames}
              prefix={<ClockCircleOutlined />}
              valueStyle={{ color: '#1677ff' }}
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card>
            <Statistic
              title="在线玩家"
              value={totalPlayers}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card>
            <Statistic
              title="超时警告"
              value={overtimeAlerts}
              prefix={<WarningOutlined />}
              valueStyle={{ color: overtimeAlerts > 0 ? '#ff4d4f' : '#52c41a' }}
            />
          </Card>
        </Col>
      </Row>

      {activeSessionIds.length === 0 && (
        <Card>
          <div style={{ textAlign: 'center', padding: 40, color: 'rgba(255,255,255,0.45)' }}>
            暂无进行中的游戏
          </div>
        </Card>
      )}

      {activeSessionIds.map((sessionId) => {
        const sessionProgress = getProgressBySession(sessionId);
        const session = getSessionInfo(sessionId);
        const scriptId = sessionProgress[0]?.scriptId || '';
        const hasOvertime = sessionProgress.some((gp) => gp.isOvertime);

        return (
          <Card
            key={sessionId}
            style={{ marginBottom: 16 }}
            title={
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>
                  <Badge status="processing" />
                  {getScriptName(scriptId)}
                  {session && <span style={{ color: 'rgba(255,255,255,0.45)', marginLeft: 8, fontSize: 12 }}>({session.date} {session.startTime}-{session.endTime} | {session.roomNumber})</span>}
                </span>
                <Tag color="green">进行中</Tag>
              </div>
            }
          >
            {hasOvertime && (
              <Alert
                type="error"
                showIcon
                icon={<WarningOutlined />}
                message="超时警告"
                description={`有玩家已超时，请及时处理`}
                style={{ marginBottom: 16 }}
              />
            )}

            <Steps
              size="small"
              current={phaseOrder.indexOf(sessionProgress[0]?.currentPhase || 'search')}
              items={phaseOrder.map((phase) => ({
                title: phaseLabels[phase],
              }))}
              style={{ marginBottom: 16 }}
            />

            <Table
              dataSource={sessionProgress}
              columns={playerColumns}
              rowKey="id"
              pagination={false}
              size="small"
            />

            {sessionProgress.filter((gp) => gp.isOvertime).map((gp) => (
              <Alert
                key={gp.id}
                type="error"
                showIcon
                style={{ marginTop: 12 }}
                message={`玩家 ${getCharacterName(gp)} 已超时 ${gp.overtimeMinutes} 分钟`}
                action={
                  !gp.extendedPaid ? (
                    <Button
                      danger
                      size="small"
                      onClick={() => handleTriggerExtension(gp)}
                    >
                      触发延长付费
                    </Button>
                  ) : (
                    <Tag color="green">已付费延长</Tag>
                  )
                }
              />
            ))}
          </Card>
        );
      })}

      <Modal
        title="推送游戏提示"
        open={hintModalOpen}
        onCancel={() => {
          setHintModalOpen(false);
          setSelectedProgress(null);
          setSelectedHint('');
        }}
        onOk={handlePushHint}
        okText="推送"
        cancelText="取消"
      >
        {selectedProgress && (
          <div>
            <div style={{ marginBottom: 12 }}>
              <span style={{ color: 'rgba(255,255,255,0.45)' }}>当前玩家：</span>
              {getCharacterName(selectedProgress)}
              <Tag style={{ marginLeft: 8 }} color="blue">{phaseLabels[selectedProgress.currentPhase]}</Tag>
            </div>
            <div style={{ marginBottom: 8 }}>选择提示：</div>
            <Select
              value={selectedHint}
              onChange={setSelectedHint}
              style={{ width: '100%' }}
              placeholder="请选择要推送的提示"
              options={getAvailableHints(selectedProgress).map((hint) => ({
                value: hint.id,
                label: `${hint.title} - ${hint.content.slice(0, 30)}...`,
              }))}
            />
            {selectedHint && (
              <Card size="small" style={{ marginTop: 12 }}>
                <div style={{ fontWeight: 600, marginBottom: 4 }}>
                  {gameHints.find((h) => h.id === selectedHint)?.title}
                </div>
                <div style={{ color: 'rgba(255,255,255,0.65)' }}>
                  {gameHints.find((h) => h.id === selectedHint)?.content}
                </div>
              </Card>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default GameMonitor;
