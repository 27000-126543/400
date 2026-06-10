import { useState } from 'react';
import { Steps, Form, Input, Select, InputNumber, Upload, Switch, Button, Table, Tag, Modal, message, Divider, Space, Card, Alert } from 'antd';
import { PlusOutlined, UploadOutlined } from '@ant-design/icons';
import { useScriptStore } from '../../stores/scriptStore';
import { useAuthStore } from '../../stores/authStore';
import type { Difficulty, Character, ClueCard } from '../../types';

const { TextArea } = Input;
const { Dragger } = Upload;

const difficultyOptions: { value: Difficulty; label: string }[] = [
  { value: 'easy', label: '简单' },
  { value: 'medium', label: '中等' },
  { value: 'hard', label: '困难' },
  { value: 'expert', label: '专家' },
];

const phaseOptions: { value: ClueCard['phase']; label: string }[] = [
  { value: 'search', label: '搜索阶段' },
  { value: 'reasoning', label: '推理阶段' },
  { value: 'confrontation', label: '对峙阶段' },
  { value: 'final', label: '终局阶段' },
];

const tagOptions = [
  { value: '民国', label: '民国' },
  { value: '古代', label: '古代' },
  { value: '欧美', label: '欧美' },
  { value: '科幻', label: '科幻' },
  { value: '航海', label: '航海' },
  { value: '恐怖', label: '恐怖' },
  { value: '推理', label: '推理' },
  { value: '阵营', label: '阵营' },
  { value: '情感', label: '情感' },
  { value: '悬疑', label: '悬疑' },
  { value: '权谋', label: '权谋' },
  { value: '黑客', label: '黑客' },
];

const scriptStatusConfig: Record<string, { label: string; color: string }> = {
  pending: { label: '待审核', color: 'orange' },
  approved: { label: '已通过', color: 'green' },
  rejected: { label: '已拒绝', color: 'red' },
  locked: { label: '已锁定', color: 'volcano' },
};

const Scripts = () => {
  const currentUser = useAuthStore((s) => s.currentUser);
  const { scripts, addScript } = useScriptStore();

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [basicForm] = Form.useForm();
  const [characters, setCharacters] = useState<Character[]>([]);
  const [clueCards, setClueCards] = useState<ClueCard[]>([]);
  const [fileList, setFileList] = useState<any[]>([]);
  const [similarityResult, setSimilarityResult] = useState<{
    isDuplicate: boolean;
    similarityScore: number;
    matchedScripts: Array<{ id: string; name: string; score: number }>;
  } | null>(null);
  const [showResultModal, setShowResultModal] = useState(false);

  const hostScripts = scripts.filter((s) => s.createdBy === currentUser?.id);

  const handleAddCharacter = () => {
    const newChar: Character = {
      id: `ch_temp_${Date.now()}`,
      scriptId: '',
      name: '',
      description: '',
      skills: [],
      isSecretRole: false,
    };
    setCharacters([...characters, newChar]);
  };

  const handleCharacterChange = (index: number, field: string, value: unknown) => {
    const updated = [...characters];
    updated[index] = { ...updated[index], [field]: value };
    setCharacters(updated);
  };

  const handleRemoveCharacter = (index: number) => {
    setCharacters(characters.filter((_, i) => i !== index));
  };

  const handleAddClueCard = () => {
    const newCard: ClueCard = {
      id: `clue_temp_${Date.now()}`,
      scriptId: '',
      cardNumber: clueCards.length + 1,
      title: '',
      content: '',
      phase: 'search',
    };
    setClueCards([...clueCards, newCard]);
  };

  const handleClueCardChange = (index: number, field: string, value: unknown) => {
    const updated = [...clueCards];
    updated[index] = { ...updated[index], [field]: value };
    setClueCards(updated);
  };

  const handleRemoveClueCard = (index: number) => {
    const updated = clueCards.filter((_, i) => i !== index);
    updated.forEach((card, i) => {
      card.cardNumber = i + 1;
    });
    setClueCards(updated);
  };

  const handleNext = async () => {
    if (currentStep === 0) {
      try {
        await basicForm.validateFields();
        setCurrentStep(1);
      } catch {
        message.warning('请填写必要信息');
      }
    } else {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleSubmit = () => {
    basicForm.validateFields().then((values) => {
      const result = addScript({
        name: values.name,
        description: values.description,
        difficulty: values.difficulty,
        minPlayers: values.minPlayers,
        maxPlayers: values.maxPlayers,
        standardDuration: values.standardDuration,
        tags: values.tags || [],
        basePrice: values.price,
        currentPrice: values.price,
        files: fileList.map((f: any) => ({
          name: f.name as string || '',
          url: f.url as string || '',
          content: '',
        })),
        characters: characters.map((ch) => ({
          ...ch,
          id: `ch_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        })),
        clueCards: clueCards.map((card) => ({
          ...card,
          id: `clue_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        })),
        createdBy: currentUser?.id || '',
        storeIds: [],
        rating: 0,
        totalRatings: 0,
        popularity: 0,
      });

      const similarityScore = result.similarity.similarityScore;
      setSimilarityResult(result.similarity);
      setShowResultModal(true);

      if (result.similarity.isDuplicate) {
        message.warning(`剧本相似度为${(similarityScore * 100).toFixed(1)}%，已锁定并等待管理员人工审核`);
      } else {
        message.success('剧本创建成功，等待审核');
      }

      setCreateModalOpen(false);
      setCurrentStep(0);
      basicForm.resetFields();
      setCharacters([]);
      setClueCards([]);
      setFileList([]);
    });
  };

  const columns = [
    {
      title: '剧本名称',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '难度',
      dataIndex: 'difficulty',
      key: 'difficulty',
      render: (d: Difficulty) => {
        const map: Record<string, string> = { easy: '简单', medium: '中等', hard: '困难', expert: '专家' };
        return map[d] || d;
      },
    },
    {
      title: '人数',
      key: 'players',
      render: (_: unknown, record: typeof scripts[0]) => `${record.minPlayers}-${record.maxPlayers}人`,
    },
    {
      title: '价格',
      dataIndex: 'basePrice',
      key: 'basePrice',
      render: (price: number) => `¥${price}`,
    },
    {
      title: '相似度',
      dataIndex: 'similarityScore',
      key: 'similarityScore',
      render: (score: number) => {
        const pct = (score * 100).toFixed(1);
        const color = score > 0.3 ? 'red' : score > 0.1 ? 'orange' : 'green';
        return <Tag color={color}>{pct}%</Tag>;
      },
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string, _record: typeof scripts[0]) => {
        let label = scriptStatusConfig[status]?.label || status;
        let color = scriptStatusConfig[status]?.color || 'default';
        if (status === 'locked') {
          label = '已锁定(重复＞30%，人工审核)';
          color = 'red';
        } else if (status === 'pending') {
          label = '待审核(普通)';
          color = 'orange';
        }
        return (
          <Tag color={color}>
            {label}
          </Tag>
        );
      },
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (t: string) => new Date(t).toLocaleDateString(),
    },
  ];

  const uploadProps = {
    onRemove: () => {
      setFileList([]);
    },
    beforeUpload: (file: File) => {
      const isValid = file.name.endsWith('.pdf') || file.name.endsWith('.doc') || file.name.endsWith('.txt') || file.name.endsWith('.docx');
      if (!isValid) {
        message.error('仅支持 PDF、DOC、TXT 格式文件');
        return Upload.LIST_IGNORE;
      }
      setFileList([...fileList, file]);
      return false;
    },
    fileList,
  };

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
        <h2 style={{ margin: 0 }}>剧本管理</h2>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => {
            setCreateModalOpen(true);
            setCurrentStep(0);
            setCharacters([]);
            setClueCards([]);
            setFileList([]);
          }}
        >
          创建新剧本
        </Button>
      </div>

      <Table
        dataSource={hostScripts}
        columns={columns}
        rowKey="id"
        pagination={{ pageSize: 10 }}
      />

      <Modal
        title="创建新剧本"
        open={createModalOpen}
        onCancel={() => {
          setCreateModalOpen(false);
          setCurrentStep(0);
          basicForm.resetFields();
          setCharacters([]);
          setClueCards([]);
          setFileList([]);
        }}
        width={800}
        footer={
          <Space>
            <Button onClick={() => setCreateModalOpen(false)}>取消</Button>
            {currentStep > 0 && <Button onClick={() => setCurrentStep(currentStep - 1)}>上一步</Button>}
            {currentStep < 3 && <Button type="primary" onClick={handleNext}>下一步</Button>}
            {currentStep === 3 && <Button type="primary" onClick={handleSubmit}>提交</Button>}
          </Space>
        }
      >
        <Steps
          current={currentStep}
          items={[
            { title: '基本信息' },
            { title: '上传文件' },
            { title: '添加角色' },
            { title: '添加线索卡' },
          ]}
          style={{ marginBottom: 24 }}
        />

        {currentStep === 0 && (
          <Form form={basicForm} layout="vertical">
            <Form.Item name="name" label="剧本名称" rules={[{ required: true, message: '请输入剧本名称' }]}>
              <Input placeholder="请输入剧本名称" />
            </Form.Item>
            <Form.Item name="description" label="剧本描述" rules={[{ required: true, message: '请输入剧本描述' }]}>
              <TextArea rows={4} placeholder="请输入剧本描述" />
            </Form.Item>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <Form.Item name="difficulty" label="难度" rules={[{ required: true, message: '请选择难度' }]}>
                <Select options={difficultyOptions} placeholder="选择难度" />
              </Form.Item>
              <Form.Item name="standardDuration" label="标准时长(分钟)" rules={[{ required: true, message: '请输入标准时长' }]}>
                <InputNumber min={60} max={600} style={{ width: '100%' }} placeholder="如：240" />
              </Form.Item>
              <Form.Item name="minPlayers" label="最少人数" rules={[{ required: true, message: '请输入最少人数' }]}>
                <InputNumber min={2} max={15} style={{ width: '100%' }} placeholder="如：4" />
              </Form.Item>
              <Form.Item name="maxPlayers" label="最多人数" rules={[{ required: true, message: '请输入最多人数' }]}>
                <InputNumber min={2} max={15} style={{ width: '100%' }} placeholder="如：8" />
              </Form.Item>
              <Form.Item name="price" label="基础价格(元)" rules={[{ required: true, message: '请输入基础价格' }]}>
                <InputNumber min={0} style={{ width: '100%' }} placeholder="如：168" />
              </Form.Item>
              <Form.Item name="tags" label="标签">
                <Select mode="multiple" options={tagOptions} placeholder="选择标签" />
              </Form.Item>
            </div>
          </Form>
        )}

        {currentStep === 1 && (
          <div>
            <Dragger {...uploadProps} multiple={false}>
              <p><UploadOutlined style={{ fontSize: 32, color: '#1677ff' }} /></p>
              <p>点击或拖拽上传剧本文件</p>
              <p style={{ color: 'rgba(255,255,255,0.45)', fontSize: 12 }}>支持 PDF、DOC、TXT 格式</p>
            </Dragger>
          </div>
        )}

        {currentStep === 2 && (
          <div>
            {characters.map((ch, index) => (
              <Card key={ch.id} size="small" style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span style={{ fontWeight: 600 }}>角色 {index + 1}</span>
                  <Button danger size="small" onClick={() => handleRemoveCharacter(index)}>删除</Button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <div style={{ marginBottom: 4, fontSize: 12 }}>角色名称</div>
                    <Input
                      value={ch.name}
                      onChange={(e) => handleCharacterChange(index, 'name', e.target.value)}
                      placeholder="输入角色名称"
                    />
                  </div>
                  <div>
                    <div style={{ marginBottom: 4, fontSize: 12 }}>技能(逗号分隔)</div>
                    <Input
                      value={ch.skills.join(',')}
                      onChange={(e) => handleCharacterChange(index, 'skills', e.target.value.split(',').filter(Boolean))}
                      placeholder="如：洞察,威压"
                    />
                  </div>
                </div>
                <div style={{ marginTop: 8 }}>
                  <div style={{ marginBottom: 4, fontSize: 12 }}>角色描述</div>
                  <TextArea
                    rows={2}
                    value={ch.description}
                    onChange={(e) => handleCharacterChange(index, 'description', e.target.value)}
                    placeholder="输入角色描述"
                  />
                </div>
                <div style={{ marginTop: 8 }}>
                  <Switch
                    checked={ch.isSecretRole}
                    onChange={(v) => handleCharacterChange(index, 'isSecretRole', v)}
                    checkedChildren="隐藏角色"
                    unCheckedChildren="公开角色"
                  />
                </div>
              </Card>
            ))}
            <Button type="dashed" block icon={<PlusOutlined />} onClick={handleAddCharacter}>
              添加角色
            </Button>
          </div>
        )}

        {currentStep === 3 && (
          <div>
            {clueCards.map((card, index) => (
              <Card key={card.id} size="small" style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span style={{ fontWeight: 600 }}>线索卡 #{card.cardNumber}</span>
                  <Button danger size="small" onClick={() => handleRemoveClueCard(index)}>删除</Button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <div style={{ marginBottom: 4, fontSize: 12 }}>卡片标题</div>
                    <Input
                      value={card.title}
                      onChange={(e) => handleClueCardChange(index, 'title', e.target.value)}
                      placeholder="输入线索卡标题"
                    />
                  </div>
                  <div>
                    <div style={{ marginBottom: 4, fontSize: 12 }}>所属阶段</div>
                    <Select
                      value={card.phase}
                      onChange={(v) => handleClueCardChange(index, 'phase', v)}
                      options={phaseOptions}
                      style={{ width: '100%' }}
                    />
                  </div>
                </div>
                <div style={{ marginTop: 8 }}>
                  <div style={{ marginBottom: 4, fontSize: 12 }}>卡片内容</div>
                  <TextArea
                    rows={2}
                    value={card.content}
                    onChange={(e) => handleClueCardChange(index, 'content', e.target.value)}
                    placeholder="输入线索卡内容"
                  />
                </div>
                <div style={{ marginTop: 8 }}>
                  <Upload
                    maxCount={1}
                    beforeUpload={() => false}
                    listType="picture"
                  >
                    <Button size="small" icon={<UploadOutlined />}>上传图片</Button>
                  </Upload>
                </div>
              </Card>
            ))}
            <Button type="dashed" block icon={<PlusOutlined />} onClick={handleAddClueCard}>
              添加线索卡
            </Button>
            <Divider />
            <div style={{ color: 'rgba(255,255,255,0.45)', fontSize: 12 }}>
              提交后将自动进行相似度检测，相似度超过30%的剧本将被锁定并等待管理员审核
            </div>
          </div>
        )}
      </Modal>

      <Modal
        title={similarityResult?.isDuplicate ? '剧本相似度检测结果（疑似重复）' : '剧本相似度检测结果'}
        open={showResultModal}
        onCancel={() => setShowResultModal(false)}
        footer={[
          <Button key="ok" type="primary" onClick={() => setShowResultModal(false)}>
            知道了
          </Button>,
        ]}
      >
        {similarityResult && (
          <div>
            <div style={{ marginBottom: 16, textAlign: 'center' }}>
              <div style={{ fontSize: 48, fontWeight: 'bold', color: similarityResult.isDuplicate ? '#ff4d4f' : '#52c41a' }}>
                {(similarityResult.similarityScore * 100).toFixed(1)}%
              </div>
              <div style={{ color: 'rgba(255,255,255,0.65)' }}>综合相似度</div>
              {similarityResult.isDuplicate && (
                <Alert
                  type="error"
                  showIcon
                  style={{ marginTop: 12 }}
                  message="相似度超过30%"
                  description="该剧本已被锁定并进入人工审核流程，请等待运营经理审核。"
                />
              )}
            </div>

            <Divider>与以下剧本存在内容重叠</Divider>

            {similarityResult.matchedScripts.length === 0 ? (
              <div style={{ textAlign: 'center', color: 'rgba(255,255,255,0.45)', padding: 20 }}>
                未检测到与现有剧本的显著重复
              </div>
            ) : (
              <Table
                dataSource={similarityResult.matchedScripts}
                rowKey="id"
                pagination={false}
                size="small"
                columns={[
                  {
                    title: '剧本名称',
                    dataIndex: 'name',
                    key: 'name',
                  },
                  {
                    title: '相似度',
                    dataIndex: 'score',
                    key: 'score',
                    render: (score: number) => {
                      const color = score > 0.3 ? 'red' : score > 0.1 ? 'orange' : 'green';
                      return <Tag color={color}>{(score * 100).toFixed(1)}%</Tag>;
                    },
                  },
                ]}
              />
            )}

            <div style={{ marginTop: 16, padding: 12, background: 'rgba(114,46,209,0.1)', borderRadius: 4 }}>
              <div style={{ fontWeight: 600, marginBottom: 4 }}>当前状态</div>
              <Tag color={similarityResult.isDuplicate ? 'red' : 'orange'}>
                {similarityResult.isDuplicate ? '已锁定 - 等待人工审核' : '待审核(普通)'}
              </Tag>
              {similarityResult.isDuplicate && (
                <span style={{ marginLeft: 8, color: 'rgba(255,255,255,0.65)', fontSize: 12 }}>
                  运营经理将在24小时内处理您的审核请求
                </span>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Scripts;
