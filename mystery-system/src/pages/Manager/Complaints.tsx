import { useState, useMemo } from 'react';
import {
  Table, Tag, Modal, Select, Card, Statistic, Row, Col, Button, Descriptions, Badge, Space, DatePicker, message,
} from 'antd';
import { useComplaintStore } from '../../stores/complaintStore';
import type { Complaint, ComplaintType, ComplaintStatus } from '../../types';

const { RangePicker } = DatePicker;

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
  const { complaints, assignComplaint } = useComplaintStore();

  const [statusFilter, setStatusFilter] = useState<ComplaintStatus | undefined>(undefined);
  const [typeFilter, setTypeFilter] = useState<ComplaintType | undefined>(undefined);
  const [dateRange, setDateRange] = useState<[string, string] | null>(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [reassignModalOpen, setReassignModalOpen] = useState(false);
  const [newHostId, setNewHostId] = useState('');
  const [urgentIds, setUrgentIds] = useState<Set<string>>(new Set());

  const stats = useMemo(() => {
    const total = complaints.length;
    const pending = complaints.filter((c) => c.status === 'pending').length;
    const processing = complaints.filter((c) => c.status === 'processing' || c.status === 'assigned').length;
    const resolved = complaints.filter((c) => c.status === 'resolved' || c.status === 'closed').length;
    const resolvedComplaints = complaints.filter((c) => c.resolvedAt && c.assignedAt);
    const avgResolutionMs = resolvedComplaints.length > 0
      ? resolvedComplaints.reduce((sum, c) => sum + (new Date(c.resolvedAt!).getTime() - new Date(c.assignedAt!).getTime()), 0) / resolvedComplaints.length
      : 0;
    const avgHours = Math.round(avgResolutionMs / (1000 * 60 * 60 * 10)) / 10;
    return { total, pending, processing, resolved, avgHours };
  }, [complaints]);

  const filteredComplaints = useMemo(() => {
    let result = [...complaints];
    if (statusFilter) result = result.filter((c) => c.status === statusFilter);
    if (typeFilter) result = result.filter((c) => c.type === typeFilter);
    if (dateRange) {
      const [start, end] = dateRange;
      result = result.filter((c) => c.createdAt >= start && c.createdAt <= end);
    }
    return result;
  }, [complaints, statusFilter, typeFilter, dateRange]);

  const handleViewDetail = (complaint: Complaint) => {
    setSelectedComplaint(complaint);
    setDetailModalOpen(true);
  };

  const handleReassign = () => {
    if (!selectedComplaint || !newHostId) return;
    assignComplaint(selectedComplaint.id, newHostId);
    message.success('已重新分配');
    setReassignModalOpen(false);
    setNewHostId('');
    setDetailModalOpen(false);
    setSelectedComplaint(null);
  };

  const toggleUrgent = (id: string) => {
    setUrgentIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const columns = [
    {
      title: '编号',
      dataIndex: 'id',
      key: 'id',
      width: 80,
    },
    {
      title: '玩家',
      dataIndex: 'playerName',
      key: 'playerName',
      width: 90,
    },
    {
      title: '主持人',
      dataIndex: 'hostId',
      key: 'hostId',
      width: 90,
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      width: 110,
      render: (type: ComplaintType) => (
        <Tag color={complaintTypeConfig[type]?.color}>{complaintTypeConfig[type]?.label}</Tag>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: ComplaintStatus) => (
        <Tag color={complaintStatusConfig[status]?.color}>{complaintStatusConfig[status]?.label}</Tag>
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
      title: '解决时间',
      dataIndex: 'resolvedAt',
      key: 'resolvedAt',
      width: 160,
      render: (t?: string) => t ? new Date(t).toLocaleString() : '-',
    },
    {
      title: '紧急',
      key: 'urgent',
      width: 80,
      render: (_: unknown, record: Complaint) => (
        <Button
          type={urgentIds.has(record.id) ? 'primary' : 'default'}
          danger={urgentIds.has(record.id)}
          size="small"
          onClick={(e) => { e.stopPropagation(); toggleUrgent(record.id); }}
        >
          {urgentIds.has(record.id) ? '紧急' : '标记'}
        </Button>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 80,
      render: (_: unknown, record: Complaint) => (
        <Button type="link" size="small" onClick={() => handleViewDetail(record)}>
          详情
        </Button>
      ),
    },
  ];

  return (
    <div>
      <h2 style={{ marginBottom: 16 }}>投诉总览</h2>

      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={5}>
          <Card size="small">
            <Statistic title="总投诉数" value={stats.total} />
          </Card>
        </Col>
        <Col span={5}>
          <Card size="small">
            <Statistic title="待处理" value={stats.pending} valueStyle={{ color: '#faad14' }} />
          </Card>
        </Col>
        <Col span={5}>
          <Card size="small">
            <Statistic title="处理中" value={stats.processing} valueStyle={{ color: '#1890ff' }} />
          </Card>
        </Col>
        <Col span={5}>
          <Card size="small">
            <Statistic title="已解决" value={stats.resolved} valueStyle={{ color: '#52c41a' }} />
          </Card>
        </Col>
        <Col span={4}>
          <Card size="small">
            <Statistic title="平均处理时长" value={stats.avgHours} suffix="小时" />
          </Card>
        </Col>
      </Row>

      <Card size="small" style={{ marginBottom: 16 }}>
        <Space wrap>
          <span>筛选：</span>
          <Select
            placeholder="投诉状态"
            allowClear
            style={{ width: 130 }}
            value={statusFilter}
            onChange={setStatusFilter}
            options={Object.entries(complaintStatusConfig).map(([key, cfg]) => ({ value: key, label: cfg.label }))}
          />
          <Select
            placeholder="投诉类型"
            allowClear
            style={{ width: 130 }}
            value={typeFilter}
            onChange={setTypeFilter}
            options={Object.entries(complaintTypeConfig).map(([key, cfg]) => ({ value: key, label: cfg.label }))}
          />
          <RangePicker
            onChange={(_, dateStrings) => {
              if (dateStrings[0] && dateStrings[1]) {
                setDateRange([dateStrings[0], dateStrings[1]]);
              } else {
                setDateRange(null);
              }
            }}
          />
          <Button onClick={() => { setStatusFilter(undefined); setTypeFilter(undefined); setDateRange(null); }}>
            重置
          </Button>
        </Space>
      </Card>

      <Table
        dataSource={filteredComplaints}
        columns={columns}
        rowKey="id"
        pagination={{ pageSize: 10 }}
        onRow={(record) => ({ onClick: () => handleViewDetail(record), style: { cursor: 'pointer' } })}
      />

      <Modal
        title="投诉详情"
        open={detailModalOpen}
        onCancel={() => { setDetailModalOpen(false); setSelectedComplaint(null); }}
        width={700}
        footer={
          <Space>
            <Button onClick={() => { setDetailModalOpen(false); setSelectedComplaint(null); }}>关闭</Button>
            {selectedComplaint && (selectedComplaint.status === 'assigned' || selectedComplaint.status === 'processing') && (
              <Button type="primary" onClick={() => setReassignModalOpen(true)}>
                重新分配
              </Button>
            )}
          </Space>
        }
      >
        {selectedComplaint && (
          <div>
            {urgentIds.has(selectedComplaint.id) && (
              <Badge.Ribbon text="紧急" color="red">
                <div style={{ height: 8 }} />
              </Badge.Ribbon>
            )}
            <Descriptions column={2} size="small" bordered>
              <Descriptions.Item label="投诉编号">{selectedComplaint.id}</Descriptions.Item>
              <Descriptions.Item label="玩家">{selectedComplaint.playerName}</Descriptions.Item>
              <Descriptions.Item label="主持人">{selectedComplaint.hostId}</Descriptions.Item>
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
              <Descriptions.Item label="创建时间">
                {new Date(selectedComplaint.createdAt).toLocaleString()}
              </Descriptions.Item>
              {selectedComplaint.assignedAt && (
                <Descriptions.Item label="分配时间">
                  {new Date(selectedComplaint.assignedAt).toLocaleString()}
                </Descriptions.Item>
              )}
              {selectedComplaint.resolvedAt && (
                <Descriptions.Item label="解决时间">
                  {new Date(selectedComplaint.resolvedAt).toLocaleString()}
                </Descriptions.Item>
              )}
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
              <div style={{ marginTop: 16 }}>
                <div style={{ marginBottom: 8, fontWeight: 600 }}>相关照片</div>
                <Space>
                  {selectedComplaint.photos.map((photo, index) => (
                    <img
                      key={index}
                      src={photo}
                      alt={`照片${index + 1}`}
                      style={{ width: 100, height: 100, objectFit: 'cover', border: '1px solid #d9d9d9', borderRadius: 4 }}
                    />
                  ))}
                </Space>
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal
        title="重新分配主持人"
        open={reassignModalOpen}
        onOk={handleReassign}
        onCancel={() => { setReassignModalOpen(false); setNewHostId(''); }}
        okText="确认分配"
        cancelText="取消"
      >
        <Select
          placeholder="选择新主持人"
          style={{ width: '100%' }}
          value={newHostId || undefined}
          onChange={setNewHostId}
          options={[
            { value: 'h1', label: '主持人1 (h1)' },
            { value: 'h2', label: '主持人2 (h2)' },
            { value: 'h3', label: '主持人3 (h3)' },
          ]}
        />
      </Modal>
    </div>
  );
};

export default Complaints;
