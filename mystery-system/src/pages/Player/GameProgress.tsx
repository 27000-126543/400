import { useMemo } from 'react';
import { Steps, Timeline, Tag, Progress, Card, Row, Col, Statistic, Descriptions } from 'antd';
import { ClockCircleOutlined, ThunderboltOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { useGameStore } from '../../stores/gameStore';
import { useAuthStore } from '../../stores/authStore';
import { useScriptStore } from '../../stores/scriptStore';
import type { GameProgress, GamePhase } from '../../types';

const phaseLabels: Record<GamePhase, string> = {
  search: '搜证',
  reasoning: '推理',
  confrontation: '对质',
  final: '终局',
};

const phaseOrder: GamePhase[] = ['search', 'reasoning', 'confrontation', 'final'];

const GameProgressPage = () => {
  const currentUser = useAuthStore((s) => s.currentUser);
  const { gameProgress, gameHints, getProgressByPlayer } = useGameStore();
  const scripts = useScriptStore((s) => s.scripts);

  const playerProgress = useMemo(
    () => getProgressByPlayer(currentUser?.id || ''),
    [gameProgress, currentUser?.id]
  );

  const activeGames = playerProgress.filter(
    (gp) => gp.remainingTime > 0 || gp.isOvertime
  );

  const pastGames = playerProgress.filter(
    (gp) => gp.remainingTime <= 0 && !gp.isOvertime
  );

  const formatCountdown = (remainingTime: number) => {
    const absTime = Math.abs(remainingTime);
    const hours = Math.floor(absTime / 3600);
    const minutes = Math.floor((absTime % 3600) / 60);
    const seconds = absTime % 60;
    const prefix = remainingTime < 0 ? '-' : '';
    if (hours > 0) {
      return `${prefix}${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    return `${prefix}${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  const getScriptName = (scriptId: string) => {
    return scripts.find((s) => s.id === scriptId)?.name || '未知剧本';
  };

  const getCharacterInfo = (gp: GameProgress) => {
    if (gp.characterId && gp.characterName) {
      const script = scripts.find((s) => s.id === gp.scriptId);
      return script?.characters.find((ch) => ch.id === gp.characterId) || {
        id: gp.characterId,
        name: gp.characterName,
        description: gp.characterDescription,
        skills: [],
        isSecretRole: false,
        scriptId: gp.scriptId,
      };
    }
    const script = scripts.find((s) => s.id === gp.scriptId);
    if (!script) return null;
    const character = script.characters.find((ch) => {
      const firstClue = script.clueCards.find((c) => c.id === ch.firstClueId);
      return gp.cluesFound.includes(ch.firstClueId || '') || firstClue?.phase === gp.currentPhase;
    });
    return character || script.characters[0];
  };

  const getClueDetails = (gp: GameProgress) => {
    const script = scripts.find((s) => s.id === gp.scriptId);
    if (!script) return [];
    return script.clueCards
      .filter((c) => gp.cluesFound.includes(c.id))
      .sort((a, b) => a.cardNumber - b.cardNumber);
  };

  const getPlayerHints = (gp: GameProgress) => {
    return gameHints.filter(
      (h) => h.scriptId === gp.scriptId && h.targetRole === 'player' && h.phase === gp.currentPhase
    );
  };

  const getCurrentPhaseIndex = (gp: GameProgress) => {
    return phaseOrder.indexOf(gp.currentPhase);
  };

  const renderActiveGame = (gp: GameProgress) => {
    const phaseIndex = getCurrentPhaseIndex(gp);
    const character = getCharacterInfo(gp);
    const clueDetails = getClueDetails(gp);
    const hints = getPlayerHints(gp);
    const progressPercent = Math.round(
      ((gp.totalTime - Math.max(gp.remainingTime, 0)) / gp.totalTime) * 100
    );
    const totalMinutes = Math.floor(gp.totalTime / 60);

    return (
      <Card key={gp.id} style={{ marginBottom: 16 }}>
        <Descriptions title={getScriptName(gp.scriptId)} column={3} bordered size="small">
          <Descriptions.Item label="当前阶段">
            <Tag color="purple">{phaseLabels[gp.currentPhase]}</Tag>
          </Descriptions.Item>
          <Descriptions.Item label="当前幕数">第{gp.currentAct}幕</Descriptions.Item>
          <Descriptions.Item label="开始时间">
            {dayjs(gp.startedAt).format('YYYY-MM-DD HH:mm')}
          </Descriptions.Item>
        </Descriptions>

        <div style={{ margin: '20px 0' }}>
          <Steps
            current={phaseIndex}
            items={phaseOrder.map((phase) => ({
              title: phaseLabels[phase],
            }))}
          />
        </div>

        <Row gutter={16} style={{ marginBottom: 20 }}>
          <Col span={8}>
            <Statistic
              title="剩余时间"
              value={formatCountdown(gp.remainingTime)}
              prefix={gp.isOvertime ? <ThunderboltOutlined /> : <ClockCircleOutlined />}
              valueStyle={{
                color: gp.isOvertime ? '#ff4d4f' : gp.remainingTime < 300 ? '#faad14' : '#52c41a',
                fontSize: 28,
              }}
            />
            <div style={{ color: 'rgba(255,255,255,0.45)', fontSize: 12, marginTop: 4 }}>
              标准时长: {Math.floor(totalMinutes / 60)}小时{totalMinutes % 60}分钟
            </div>
            {gp.isOvertime && (
              <div style={{ color: '#ff4d4f', fontSize: 12, marginTop: 2 }}>
                已超时{gp.overtimeMinutes}分钟
              </div>
            )}
          </Col>
          <Col span={8}>
            <Statistic
              title="游戏进度"
              value={progressPercent}
              suffix="%"
              valueStyle={{ fontSize: 28 }}
            />
            <Progress percent={progressPercent} showInfo={false} size="small" />
          </Col>
          <Col span={8}>
            <Statistic
              title="已发现线索"
              value={gp.cluesFound.length}
              suffix="条"
              valueStyle={{ fontSize: 28 }}
            />
          </Col>
        </Row>

        {(gp.characterName || character) && (
          <Card size="small" title="角色分配" style={{ marginBottom: 12 }}>
            <div>
              <Tag color={character?.isSecretRole ? 'red' : 'blue'} style={{ fontSize: 14 }}>
                {gp.characterName || character?.name}
              </Tag>
              <span style={{ marginLeft: 8, color: 'rgba(255,255,255,0.65)' }}>
                {gp.characterDescription || character?.description}
              </span>
            </div>
            {character && (
              <div style={{ marginTop: 8 }}>
                <span style={{ color: 'rgba(255,255,255,0.45)', marginRight: 8 }}>技能:</span>
                {character.skills.map((skill) => (
                  <Tag key={skill}>{skill}</Tag>
                ))}
              </div>
            )}
            {(gp.firstClueContent || character?.firstClueId) && (
              <div style={{ marginTop: 8 }}>
                <span style={{ color: 'rgba(255,255,255,0.45)', marginRight: 8 }}>初始线索:</span>
                <Tag color="gold">
                  {gp.firstClueContent ||
                    scripts.find((s) => s.id === gp.scriptId)?.clueCards.find((c) => c.id === character?.firstClueId)?.title ||
                    '已获取'}
                </Tag>
              </div>
            )}
          </Card>
        )}

        {gp.unlockedAreas.length > 0 && (
          <div style={{ marginBottom: 12 }}>
            <span style={{ color: 'rgba(255,255,255,0.45)', marginRight: 8 }}>已解锁区域:</span>
            {gp.unlockedAreas.map((area) => (
              <Tag key={area} color="cyan">{area}</Tag>
            ))}
          </div>
        )}

        {clueDetails.length > 0 && (
          <Card size="small" title="已发现线索" style={{ marginBottom: 12 }}>
            <Timeline
              items={clueDetails.map((clue) => ({
                color: 'green',
                children: (
                  <div>
                    <Tag color={clue.phase === 'search' ? 'blue' : clue.phase === 'reasoning' ? 'purple' : clue.phase === 'confrontation' ? 'orange' : 'red'}>
                      {phaseLabels[clue.phase]}
                    </Tag>
                    <strong>{clue.title}</strong>
                    <div style={{ color: 'rgba(255,255,255,0.65)', fontSize: 13, marginTop: 4 }}>
                      {clue.content}
                    </div>
                  </div>
                ),
              }))}
            />
          </Card>
        )}

        {hints.length > 0 && (
          <Card size="small" title="当前提示">
            {hints.map((hint) => (
              <div key={hint.id} style={{ marginBottom: 8 }}>
                <Tag color="gold">{hint.title}</Tag>
                <span style={{ color: 'rgba(255,255,255,0.65)' }}>{hint.content}</span>
              </div>
            ))}
          </Card>
        )}
      </Card>
    );
  };

  const renderPastGame = (gp: GameProgress) => {
    return (
      <Card key={gp.id} size="small" style={{ marginBottom: 12 }}>
        <Descriptions column={3} size="small">
          <Descriptions.Item label="剧本">{getScriptName(gp.scriptId)}</Descriptions.Item>
          <Descriptions.Item label="开始时间">
            {dayjs(gp.startedAt).format('YYYY-MM-DD HH:mm')}
          </Descriptions.Item>
          <Descriptions.Item label="最终阶段">
            <Tag>{phaseLabels[gp.currentPhase]}</Tag>
          </Descriptions.Item>
          <Descriptions.Item label="发现线索数">{gp.cluesFound.length}条</Descriptions.Item>
          <Descriptions.Item label="解锁区域数">{gp.unlockedAreas.length}个</Descriptions.Item>
          <Descriptions.Item label="是否超时">
            {gp.isOvertime ? <Tag color="red">超时{gp.overtimeMinutes}分钟</Tag> : <Tag color="green">按时完成</Tag>}
          </Descriptions.Item>
        </Descriptions>
      </Card>
    );
  };

  return (
    <div>
      <h2 style={{ marginBottom: 16 }}>游戏进度</h2>

      <div style={{ marginBottom: 24 }}>
        <h3 style={{ marginBottom: 12 }}>进行中的游戏</h3>
        {activeGames.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 0', color: 'rgba(255,255,255,0.45)' }}>
            暂无进行中的游戏
          </div>
        ) : (
          activeGames.map(renderActiveGame)
        )}
      </div>

      <div>
        <h3 style={{ marginBottom: 12 }}>已完成的游戏</h3>
        {pastGames.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 0', color: 'rgba(255,255,255,0.45)' }}>
            暂无已完成的游戏
          </div>
        ) : (
          pastGames.map(renderPastGame)
        )}
      </div>
    </div>
  );
};

export default GameProgressPage;
