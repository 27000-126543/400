import { useState, useMemo } from 'react';
import { Row, Col, Card, Tag, Rate, Input, Select, Button, Modal, Space, Badge } from 'antd';
import { SearchOutlined, ClockCircleOutlined, TeamOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useScriptStore } from '../../stores/scriptStore';
import type { Script, Difficulty } from '../../types';

const difficultyConfig: Record<Difficulty, { label: string; color: string }> = {
  easy: { label: '简单', color: 'green' },
  medium: { label: '中等', color: 'blue' },
  hard: { label: '困难', color: 'orange' },
  expert: { label: '专家', color: 'red' },
};

const difficultyExplanation: Record<Difficulty, string> = {
  easy: '适合新手玩家，线索清晰，推理路径简单，节奏轻松',
  medium: '需要一定推理经验，线索需要组合分析，有一定挑战性',
  hard: '适合有经验的玩家，线索隐蔽，推理链复杂，需要深度思考',
  expert: '最高难度，多重反转，阵营博弈激烈，考验玩家综合能力',
};

const Scripts = () => {
  const navigate = useNavigate();
  const scripts = useScriptStore((s) => s.scripts);
  const [searchText, setSearchText] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState<Difficulty | undefined>();
  const [playerRange, setPlayerRange] = useState<[number, number] | undefined>();
  const [sortBy, setSortBy] = useState<string>('popularity');
  const [selectedScript, setSelectedScript] = useState<Script | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const approvedScripts = scripts.filter((s) => s.status === 'approved');

  const filteredScripts = useMemo(() => {
    let result = approvedScripts;

    if (searchText) {
      result = result.filter((s) =>
        s.name.toLowerCase().includes(searchText.toLowerCase())
      );
    }

    if (difficultyFilter) {
      result = result.filter((s) => s.difficulty === difficultyFilter);
    }

    if (playerRange) {
      result = result.filter(
        (s) => s.maxPlayers >= playerRange[0] && s.minPlayers <= playerRange[1]
      );
    }

    switch (sortBy) {
      case 'price_asc':
        result = [...result].sort((a, b) => a.currentPrice - b.currentPrice);
        break;
      case 'price_desc':
        result = [...result].sort((a, b) => b.currentPrice - a.currentPrice);
        break;
      case 'rating':
        result = [...result].sort((a, b) => b.rating - a.rating);
        break;
      case 'popularity':
      default:
        result = [...result].sort((a, b) => b.popularity - a.popularity);
        break;
    }

    return result;
  }, [approvedScripts, searchText, difficultyFilter, playerRange, sortBy]);

  const handleCardClick = (script: Script) => {
    setSelectedScript(script);
    setDetailOpen(true);
  };

  const handleBookNow = (scriptId: string) => {
    navigate(`/player/bookings?scriptId=${scriptId}`);
  };

  return (
    <div>
      <Card style={{ marginBottom: 16 }}>
        <Space wrap size="middle">
          <Input
            placeholder="搜索剧本名称"
            prefix={<SearchOutlined />}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            style={{ width: 220 }}
            allowClear
          />
          <Select
            placeholder="难度筛选"
            value={difficultyFilter}
            onChange={setDifficultyFilter}
            allowClear
            style={{ width: 140 }}
            options={Object.entries(difficultyConfig).map(([key, val]) => ({
              value: key,
              label: val.label,
            }))}
          />
          <Select
            placeholder="人数范围"
            value={playerRange}
            onChange={setPlayerRange}
            allowClear
            style={{ width: 160 }}
            options={[
              { value: [3, 5] as [number, number], label: '3-5人' },
              { value: [4, 6] as [number, number], label: '4-6人' },
              { value: [5, 7] as [number, number], label: '5-7人' },
              { value: [6, 8] as [number, number], label: '6-8人' },
            ]}
          />
          <Select
            placeholder="排序方式"
            value={sortBy}
            onChange={setSortBy}
            style={{ width: 140 }}
            options={[
              { value: 'popularity', label: '按热度' },
              { value: 'rating', label: '按评分' },
              { value: 'price_asc', label: '价格从低到高' },
              { value: 'price_desc', label: '价格从高到低' },
            ]}
          />
        </Space>
      </Card>

      <Row gutter={[16, 16]}>
        {filteredScripts.map((script) => (
          <Col xs={24} sm={12} lg={8} xl={6} key={script.id}>
            <Badge.Ribbon
              text={difficultyConfig[script.difficulty].label}
              color={difficultyConfig[script.difficulty].color}
            >
              <Card
                hoverable
                onClick={() => handleCardClick(script)}
                styles={{ body: { padding: 16 } }}
              >
                <div style={{ minHeight: 140 }}>
                  <h3 style={{ margin: '0 0 8px', fontSize: 16 }}>{script.name}</h3>
                  <div style={{ marginBottom: 8 }}>
                    <Tag color={difficultyConfig[script.difficulty].color}>
                      {difficultyConfig[script.difficulty].label}
                    </Tag>
                  </div>
                  <div style={{ color: 'rgba(255,255,255,0.65)', fontSize: 13, marginBottom: 4 }}>
                    <TeamOutlined style={{ marginRight: 4 }} />
                    {script.minPlayers}-{script.maxPlayers}人
                  </div>
                  <div style={{ color: 'rgba(255,255,255,0.65)', fontSize: 13, marginBottom: 4 }}>
                    <ClockCircleOutlined style={{ marginRight: 4 }} />
                    {Math.floor(script.standardDuration / 60)}小时{script.standardDuration % 60 > 0 ? `${script.standardDuration % 60}分` : ''}
                  </div>
                  <div style={{ fontSize: 18, fontWeight: 600, color: '#722ed1', marginBottom: 8 }}>
                    ¥{script.currentPrice}
                  </div>
                  <div style={{ marginBottom: 8 }}>
                    <Rate disabled value={script.rating} allowHalf style={{ fontSize: 14 }} />
                    <span style={{ marginLeft: 8, color: 'rgba(255,255,255,0.45)', fontSize: 12 }}>
                      {script.rating} ({script.totalRatings})
                    </span>
                  </div>
                  <div>
                    {script.tags.map((tag) => (
                      <Tag key={tag} style={{ marginBottom: 4 }}>{tag}</Tag>
                    ))}
                  </div>
                </div>
                <Button
                  type="primary"
                  block
                  style={{ marginTop: 12 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleBookNow(script.id);
                  }}
                >
                  立即预约
                </Button>
              </Card>
            </Badge.Ribbon>
          </Col>
        ))}
      </Row>

      {filteredScripts.length === 0 && (
        <div style={{ textAlign: 'center', padding: '60px 0', color: 'rgba(255,255,255,0.45)' }}>
          暂无符合条件的剧本
        </div>
      )}

      <Modal
        title={selectedScript?.name}
        open={detailOpen}
        onCancel={() => setDetailOpen(false)}
        width={640}
        footer={[
          <Button key="back" onClick={() => setDetailOpen(false)}>
            关闭
          </Button>,
          <Button
            key="book"
            type="primary"
            onClick={() => {
              setDetailOpen(false);
              if (selectedScript) handleBookNow(selectedScript.id);
            }}
          >
            立即预约
          </Button>,
        ]}
      >
        {selectedScript && (
          <div>
            <div style={{ marginBottom: 16 }}>
              <Tag color={difficultyConfig[selectedScript.difficulty].color} style={{ fontSize: 14, padding: '2px 12px' }}>
                {difficultyConfig[selectedScript.difficulty].label}
              </Tag>
              <span style={{ marginLeft: 8, color: 'rgba(255,255,255,0.65)' }}>
                {selectedScript.minPlayers}-{selectedScript.maxPlayers}人 · {Math.floor(selectedScript.standardDuration / 60)}小时
              </span>
            </div>

            <h4>剧本简介</h4>
            <p style={{ color: 'rgba(255,255,255,0.75)', lineHeight: 1.8 }}>
              {selectedScript.description}
            </p>

            <h4>难度说明</h4>
            <p style={{ color: 'rgba(255,255,255,0.75)', lineHeight: 1.8 }}>
              {difficultyExplanation[selectedScript.difficulty]}
            </p>

            <h4>角色列表</h4>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {selectedScript.characters.map((ch) => (
                <Tag
                  key={ch.id}
                  color={ch.isSecretRole ? 'red' : 'default'}
                  style={{ marginBottom: 4 }}
                >
                  {ch.name} — {ch.description}
                </Tag>
              ))}
            </div>

            <div style={{ marginTop: 16 }}>
              <Space>
                <span style={{ fontSize: 22, fontWeight: 600, color: '#722ed1' }}>
                  ¥{selectedScript.currentPrice}
                </span>
                <Rate disabled value={selectedScript.rating} allowHalf />
                <span style={{ color: 'rgba(255,255,255,0.45)' }}>
                  {selectedScript.rating}分 · {selectedScript.totalRatings}人评价
                </span>
              </Space>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Scripts;
