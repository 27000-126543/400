import { useState, useMemo } from 'react';
import {
  Tabs, Table, Tag, Button, Modal, Descriptions, Alert, Input, Space, message, Badge,
} from 'antd';
import { useScriptStore } from '../../stores/scriptStore';
import { useNotificationStore } from '../../stores/notificationStore';
import { checkScriptSimilarity } from '../../utils/similarity';
import type { Script, Difficulty } from '../../types';

const { TextArea } = Input;

const difficultyConfig: Record<Difficulty, { label: string; color: string }> = {
  easy: { label: '简单', color: 'green' },
  medium: { label: '中等', color: 'blue' },
  hard: { label: '困难', color: 'orange' },
  expert: { label: '专家', color: 'red' },
};

const phaseLabels: Record<string, string> = {
  search: '搜证阶段',
  reasoning: '推理阶段',
  confrontation: '对质阶段',
  final: '最终阶段',
};

const Reviews = () => {
  const { scripts, approveScript, rejectScript } = useScriptStore();
  const { addNotification } = useNotificationStore();

  const [activeTab, setActiveTab] = useState('pending');
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedScript, setSelectedScript] = useState<Script | null>(null);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [similarityResult, setSimilarityResult] = useState<{
    isDuplicate: boolean;
    similarityScore: number;
    matchedScripts: Array<{ id: string; name: string; score: number }>;
  } | null>(null);

  const pendingScripts = useMemo(
    () => scripts.filter((s) => s.status === 'pending' || s.status === 'locked'),
    [scripts]
  );

  const reviewedScripts = useMemo(
    () => scripts.filter((s) => s.status === 'approved' || s.status === 'rejected'),
    [scripts]
  );

  const handleReview = (script: Script) => {
    setSelectedScript(script);
    const existing = scripts
      .filter((s) => s.id !== script.id)
      .map((s) => ({ id: s.id, name: s.name, content: `${s.name} ${s.description}` }));
    const result = checkScriptSimilarity(`${script.name} ${script.description}`, existing);
    setSimilarityResult(result);
    setDetailModalOpen(true);
  };

  const handleApprove = () => {
    if (!selectedScript) return;
    approveScript(selectedScript.id);
    addNotification({
      userId: selectedScript.createdBy,
      type: 'script_approved',
      title: '剧本审核通过',
      content: `您的剧本《${selectedScript.name}》已通过审核，可以开始排期`,
      relatedId: selectedScript.id,
      relatedType: 'script',
      hasAttachment: true,
    });
    message.success('已通过审核');
    setDetailModalOpen(false);
    setSelectedScript(null);
    setSimilarityResult(null);
  };

  const handleRejectClick = () => {
    setRejectReason('');
    setRejectModalOpen(true);
  };

  const handleRejectConfirm = () => {
    if (!rejectReason.trim()) {
      message.warning('请输入驳回原因');
      return;
    }
    if (!selectedScript) return;
    rejectScript(selectedScript.id);
    addNotification({
      userId: selectedScript.createdBy,
      type: 'script_review',
      title: '剧本审核驳回',
      content: `您的剧本《${selectedScript.name}》未通过审核，原因：${rejectReason}`,
      relatedId: selectedScript.id,
      relatedType: 'script',
      hasAttachment: true,
    });
    message.success('已驳回剧本');
    setRejectModalOpen(false);
    setDetailModalOpen(false);
    setSelectedScript(null);
    setSimilarityResult(null);
  };

  const pendingColumns = [
    {
      title: '剧本名称',
      dataIndex: 'name',
      key: 'name',
      width: 180,
    },
    {
      title: '创建者',
      dataIndex: 'createdBy',
      key: 'createdBy',
      width: 100,
    },
    {
      title: '难度',
      dataIndex: 'difficulty',
      key: 'difficulty',
      width: 100,
      render: (d: Difficulty) => (
        <Tag color={difficultyConfig[d]?.color}>{difficultyConfig[d]?.label}</Tag>
      ),
    },
    {
      title: '相似度',
      dataIndex: 'similarityScore',
      key: 'similarityScore',
      width: 120,
      render: (score: number) => {
        const color = score > 0.3 ? 'red' : 'orange';
        return <Tag color={color}>{(score * 100).toFixed(1)}%</Tag>;
      },
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 150,
      render: (status: string) => {
        if (status === 'locked') {
          return <Tag color="red">已锁定(重复＞30%，人工审核)</Tag>;
        }
        return <Tag color="orange">待审核(普通)</Tag>;
      },
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 170,
      render: (t: string) => new Date(t).toLocaleString(),
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      render: (_: unknown, record: Script) => (
        <Button type="primary" size="small" onClick={() => handleReview(record)}>
          审核
        </Button>
      ),
    },
  ];

  const reviewedColumns = [
    {
      title: '剧本名称',
      dataIndex: 'name',
      key: 'name',
      width: 180,
    },
    {
      title: '创建者',
      dataIndex: 'createdBy',
      key: 'createdBy',
      width: 100,
    },
    {
      title: '难度',
      dataIndex: 'difficulty',
      key: 'difficulty',
      width: 100,
      render: (d: Difficulty) => (
        <Tag color={difficultyConfig[d]?.color}>{difficultyConfig[d]?.label}</Tag>
      ),
    },
    {
      title: '审核状态',
      dataIndex: 'status',
      key: 'status',
      width: 120,
      render: (status: string) => (
        <Tag color={status === 'approved' ? 'green' : 'red'}>
          {status === 'approved' ? '已通过' : '已驳回'}
        </Tag>
      ),
    },
    {
      title: '审核时间',
      dataIndex: 'updatedAt',
      key: 'updatedAt',
      width: 170,
      render: (t: string) => new Date(t).toLocaleString(),
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      render: (_: unknown, record: Script) => (
        <Button type="link" size="small" onClick={() => handleReview(record)}>
          查看
        </Button>
      ),
    },
  ];

  return (
    <div>
      <h2 style={{ marginBottom: 16 }}>剧本审核</h2>

      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        items={[
          {
            key: 'pending',
            label: (
              <Badge count={pendingScripts.length} offset={[10, 0]}>
                待审核
              </Badge>
            ),
          },
          {
            key: 'reviewed',
            label: '已审核',
          },
        ]}
      />

      {activeTab === 'pending' && (
        <Table
          dataSource={pendingScripts}
          columns={pendingColumns}
          rowKey="id"
          pagination={{ pageSize: 10 }}
        />
      )}

      {activeTab === 'reviewed' && (
        <Table
          dataSource={reviewedScripts}
          columns={reviewedColumns}
          rowKey="id"
          pagination={{ pageSize: 10 }}
        />
      )}

      <Modal
        title="剧本审核详情"
        open={detailModalOpen}
        onCancel={() => {
          setDetailModalOpen(false);
          setSelectedScript(null);
          setSimilarityResult(null);
        }}
        width={800}
        footer={
          selectedScript && (selectedScript.status === 'pending' || selectedScript.status === 'locked') ? (
            <Space>
              <Button onClick={() => { setDetailModalOpen(false); setSelectedScript(null); setSimilarityResult(null); }}>
                取消
              </Button>
              <Button danger onClick={handleRejectClick}>
                驳回
              </Button>
              <Button type="primary" onClick={handleApprove}>
                通过
              </Button>
            </Space>
          ) : (
            <Button onClick={() => { setDetailModalOpen(false); setSelectedScript(null); setSimilarityResult(null); }}>
              关闭
            </Button>
          )
        }
      >
        {selectedScript && (
          <div>
            {selectedScript.status === 'locked' && (
              <Alert
                type="error"
                message="该剧本疑似与已有剧本重复"
                description={`相似度得分：${(selectedScript.similarityScore * 100).toFixed(1)}%，请仔细审核`}
                showIcon
                style={{ marginBottom: 16 }}
              />
            )}

            <Descriptions column={2} size="small" bordered style={{ marginBottom: 16 }}>
              <Descriptions.Item label="剧本名称">{selectedScript.name}</Descriptions.Item>
              <Descriptions.Item label="创建者">{selectedScript.createdBy}</Descriptions.Item>
              <Descriptions.Item label="难度">
                <Tag color={difficultyConfig[selectedScript.difficulty]?.color}>
                  {difficultyConfig[selectedScript.difficulty]?.label}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="人数">
                {selectedScript.minPlayers}-{selectedScript.maxPlayers}人
              </Descriptions.Item>
              <Descriptions.Item label="时长">{selectedScript.standardDuration}分钟</Descriptions.Item>
              <Descriptions.Item label="基础价格">¥{selectedScript.basePrice}</Descriptions.Item>
              <Descriptions.Item label="标签" span={2}>
                {selectedScript.tags.map((tag) => (
                  <Tag key={tag}>{tag}</Tag>
                ))}
              </Descriptions.Item>
              <Descriptions.Item label="简介" span={2}>
                {selectedScript.description}
              </Descriptions.Item>
            </Descriptions>

            {similarityResult && similarityResult.matchedScripts.length > 0 && (
              <div style={{ marginBottom: 16 }}>
                <h4 style={{ marginBottom: 8 }}>相似度检测结果</h4>
                {similarityResult.matchedScripts.map((matched) => (
                  <Alert
                    key={matched.id}
                    type={matched.score > 0.3 ? 'error' : 'warning'}
                    message={
                      <span>
                        与《{matched.name}》相似度：
                        <span style={{ color: matched.score > 0.3 ? '#ff4d4f' : '#faad14', fontWeight: 600 }}>
                          {(matched.score * 100).toFixed(1)}%
                        </span>
                        {matched.score > 0.3 && <Tag color="red" style={{ marginLeft: 8 }}>疑似重复</Tag>}
                      </span>
                    }
                    style={{ marginBottom: 8 }}
                    showIcon
                  />
                ))}
              </div>
            )}

            {selectedScript.files.length > 0 && (
              <div style={{ marginBottom: 16 }}>
                <h4 style={{ marginBottom: 8 }}>文件列表</h4>
                <Space direction="vertical" style={{ width: '100%' }}>
                  {selectedScript.files.map((file, index) => (
                    <a key={index} href={file.url} target="_blank" rel="noreferrer">
                      {file.name}
                    </a>
                  ))}
                </Space>
              </div>
            )}

            <div style={{ marginBottom: 16 }}>
              <h4 style={{ marginBottom: 8 }}>角色列表</h4>
              <Table
                dataSource={selectedScript.characters}
                rowKey="id"
                size="small"
                pagination={false}
                columns={[
                  { title: '角色名', dataIndex: 'name', key: 'name', width: 140 },
                  { title: '描述', dataIndex: 'description', key: 'description', ellipsis: true },
                  {
                    title: '技能',
                    dataIndex: 'skills',
                    key: 'skills',
                    width: 160,
                    render: (skills: string[]) => skills.map((s) => <Tag key={s}>{s}</Tag>),
                  },
                  {
                    title: '隐藏角色',
                    dataIndex: 'isSecretRole',
                    key: 'isSecretRole',
                    width: 90,
                    render: (v: boolean) => v ? <Tag color="red">是</Tag> : <Tag>否</Tag>,
                  },
                ]}
              />
            </div>

            <div>
              <h4 style={{ marginBottom: 8 }}>线索卡预览</h4>
              <Table
                dataSource={selectedScript.clueCards}
                rowKey="id"
                size="small"
                pagination={false}
                columns={[
                  { title: '编号', dataIndex: 'cardNumber', key: 'cardNumber', width: 60 },
                  { title: '标题', dataIndex: 'title', key: 'title', width: 140 },
                  { title: '内容', dataIndex: 'content', key: 'content', ellipsis: true },
                  {
                    title: '阶段',
                    dataIndex: 'phase',
                    key: 'phase',
                    width: 110,
                    render: (phase: string) => <Tag>{phaseLabels[phase] || phase}</Tag>,
                  },
                ]}
              />
            </div>
          </div>
        )}
      </Modal>

      <Modal
        title="驳回剧本"
        open={rejectModalOpen}
        onOk={handleRejectConfirm}
        onCancel={() => setRejectModalOpen(false)}
        okText="确认驳回"
        cancelText="取消"
      >
        <TextArea
          rows={4}
          placeholder="请输入驳回原因"
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
        />
      </Modal>
    </div>
  );
};

export default Reviews;
