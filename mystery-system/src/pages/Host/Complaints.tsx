import { useState, useMemo } from 'react';
import { Table, Tag, Modal, Input, Button, Tabs, Image, Space, Form, message, Descriptions } from 'antd';
import { useComplaintStore } from '../../stores/complaintStore';
import { useAuthStore } from '../../stores/authStore';
import { useNotificationStore } from '../../stores/notificationStore';
import type { Complaint, ComplaintType, ComplaintStatus } from '../../types';

const { TextArea } = Input;

const complaintTypeConfig: Record<ComplaintType, { label: string; color: string }> = {
  service: { label: '服务', color: 'blue' },
  facility: { label: '设施', color: 'purple' },
  script_quality: { label: '剧本质量', color: 'orange' },
  host_attitude: { label: '主持人态度', color: 'red' },
  timing: { label: '时间安排', color: 'cyan' },
  other: { label: '其他', color: 'default' },
};

const complaintStatusConfig: Record<ComplaintStatus, { label: string; color: string }> = {
  pending: { label: '待处理', color: 'orange' },
  assigned: { label: '已分配', color: 'blue' },
  processing: { label: '处理中', color: 'processing' },
  resolved: { label: '已解决', color: 'green' },
  closed: { label: '已关闭', color: 'default' },
};

const Complaints = () => {
  const currentUser = useAuthStore((s) => s.currentUser);
  const { complaints, getComplaintsByHost, resolveComplaint } = useComplaintStore();
  const { addNotification } = useNotificationStore();

  const [activeTab, setActiveTab] = useState('all');
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [resolutionForm] = Form.useForm();

  const hostComplaints = useMemo(
    () => getComplaintsByHost(currentUser?.id || ''),
    [complaints, currentUser?.id, getComplaintsByHost]
  );

  const filteredComplaints = useMemo(() => {
    if (activeTab === 'all') return hostComplaints;
    return hostComplaints.filter((c) => c.status === activeTab);
  }, [hostComplaints, activeTab]);

  const handleViewDetail = (complaint: Complaint) => {
    setSelectedComplaint(complaint);
    resolutionForm.resetFields();
    setDetailModalOpen(true);
  };

  const handleStartProcessing = () => {
    if (!selectedComplaint) return;
    const store = useComplaintStore.getState();
    store.complaints = store.complaints.map((c) =>
      c.id === selectedComplaint.id ? { ...c, status: 'processing' as ComplaintStatus } : c
    );
    message.success('已开始处理');
    setSelectedComplaint({ ...selectedComplaint, status: 'processing' });
  };

  const handleSubmitResolution = () => {
    resolutionForm.validateFields().then((values) => {
      if (!selectedComplaint) return;
      resolveComplaint(selectedComplaint.id, values.resolution);
      addNotification({
        userId: selectedComplaint.playerId,
        type: 'complaint_resolved',
        title: '投诉已处理',
        content: `您的投诉已处理完毕，处理结果：${values.resolution}`,
        relatedId: selectedComplaint.id,
        relatedType: 'complaint',
        hasAttachment: false,
      });
      message.success('处理结果已提交');
      setDetailModalOpen(false);
      setSelectedComplaint(null);
      resolutionForm.resetFields();
    });
  };

  const columns = [
    {
      title: '投诉编号',
      dataIndex: 'id',
      key: 'id',
      width: 100,
    },
    {
      title: '玩家',
      dataIndex: 'playerName',
      key: 'playerName',
      width: 100,
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      width: 120,
      render: (type: ComplaintType) => (
        <Tag color={complaintTypeConfig[type]?.color || 'default'}>
          {complaintTypeConfig[type]?.label || type}
        </Tag>
      ),
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: ComplaintStatus) => (
        <Tag color={complaintStatusConfig[status]?.color || 'default'}>
          {complaintStatusConfig[status]?.label || status}
        </Tag>
      ),
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 160,
      render: (t: string) => new Date(t).toLocaleString(),
    },
    {
      title: '操作',
      key: 'action',
      width: 120,
      render: (_: unknown, record: Complaint) => (
        <Button type="link" size="small" onClick={() => handleViewDetail(record)}>
          查看详情
        </Button>
      ),
    },
  ];

  const tabCounts = useMemo(() => {
    const counts: Record<string, number> = { all: hostComplaints.length };
    (['pending', 'assigned', 'processing', 'resolved', 'closed'] as ComplaintStatus[]).forEach((status) => {
      counts[status] = hostComplaints.filter((c) => c.status === status).length;
    });
    return counts;
  }, [hostComplaints]);

  return (
    <div>
      <h2 style={{ marginBottom: 16 }}>投诉处理</h2>

      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        items={[
          { key: 'all', label: `全部 (${tabCounts.all})` },
          { key: 'pending', label: `待处理 (${tabCounts.pending})` },
          { key: 'processing', label: `处理中 (${tabCounts.processing})` },
          { key: 'resolved', label: `已解决 (${tabCounts.resolved})` },
        ]}
      />

      <Table
        dataSource={filteredComplaints}
        columns={columns}
        rowKey="id"
        pagination={{ pageSize: 10 }}
      />

      <Modal
        title="投诉详情"
        open={detailModalOpen}
        onCancel={() => {
          setDetailModalOpen(false);
          setSelectedComplaint(null);
          resolutionForm.resetFields();
        }}
        width={680}
        footer={
          selectedComplaint && (selectedComplaint.status === 'pending' || selectedComplaint.status === 'assigned') ? (
            <Space>
              <Button onClick={() => setDetailModalOpen(false)}>关闭</Button>
              <Button type="primary" onClick={handleStartProcessing}>开始处理</Button>
            </Space>
          ) : selectedComplaint && selectedComplaint.status === 'processing' ? (
            <Space>
              <Button onClick={() => setDetailModalOpen(false)}>关闭</Button>
              <Button type="primary" onClick={handleSubmitResolution}>提交处理结果</Button>
            </Space>
          ) : (
            <Button onClick={() => setDetailModalOpen(false)}>关闭</Button>
          )
        }
      >
        {selectedComplaint && (
          <div>
            <Descriptions column={2} size="small" bordered style={{ marginBottom: 16 }}>
              <Descriptions.Item label="投诉编号">{selectedComplaint.id}</Descriptions.Item>
              <Descriptions.Item label="玩家">{selectedComplaint.playerName}</Descriptions.Item>
              <Descriptions.Item label="类型">
                <Tag color={complaintTypeConfig[selectedComplaint.type]?.color}>
                  {complaintTypeConfig[selectedComplaint.type]?.label}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="状态">
                <Tag color={complaintStatusConfig[selectedComplaint.status]?.color}>
                  {complaintStatusConfig[selectedComplaint.status]?.label}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="创建时间" span={2}>
                {new Date(selectedComplaint.createdAt).toLocaleString()}
              </Descriptions.Item>
              <Descriptions.Item label="投诉内容" span={2}>
                {selectedComplaint.description}
              </Descriptions.Item>
              {selectedComplaint.resolution && (
                <Descriptions.Item label="处理结果" span={2}>
                  {selectedComplaint.resolution}
                </Descriptions.Item>
              )}
            </Descriptions>

            {selectedComplaint.photos.length > 0 && (
              <div style={{ marginBottom: 16 }}>
                <div style={{ marginBottom: 8, fontWeight: 600 }}>相关照片</div>
                <Image.PreviewGroup>
                  <Space>
                    {selectedComplaint.photos.map((photo, index) => (
                      <Image
                        key={index}
                        width={100}
                        height={100}
                        src={photo}
                        fallback="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mN88P/BfwAJhAPk2iGl2AAAAABJRU5ErkJggg=="
                      />
                    ))}
                  </Space>
                </Image.PreviewGroup>
              </div>
            )}

            {selectedComplaint.status === 'processing' && (
              <Form form={resolutionForm} layout="vertical">
                <Form.Item
                  name="resolution"
                  label="处理结果"
                  rules={[{ required: true, message: '请输入处理结果' }]}
                >
                  <TextArea rows={4} placeholder="请输入处理结果" />
                </Form.Item>
              </Form>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Complaints;
