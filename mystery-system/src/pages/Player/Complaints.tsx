import { useState, useMemo } from 'react';
import { Tabs, Form, Select, Input, Upload, Button, Table, Tag, Modal, message, Space, Card } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { useComplaintStore } from '../../stores/complaintStore';
import { useAuthStore } from '../../stores/authStore';
import { useNotificationStore } from '../../stores/notificationStore';
import { useBookingStore } from '../../stores/bookingStore';
import { useScriptStore } from '../../stores/scriptStore';
import type { ComplaintType, Complaint } from '../../types';

const complaintTypeLabels: Record<ComplaintType, string> = {
  service: '服务质量',
  facility: '设施问题',
  script_quality: '剧本质量',
  host_attitude: '主持人态度',
  timing: '时间安排',
  other: '其他',
};

const statusConfig: Record<string, { label: string; color: string }> = {
  pending: { label: '待处理', color: 'default' },
  assigned: { label: '已分配', color: 'blue' },
  processing: { label: '处理中', color: 'orange' },
  resolved: { label: '已解决', color: 'green' },
  closed: { label: '已关闭', color: 'default' },
};

const Complaints = () => {
  const currentUser = useAuthStore((s) => s.currentUser);
  const { complaints, createComplaint, confirmClose, getComplaintsByPlayer } = useComplaintStore();
  const { addNotification } = useNotificationStore();
  const bookings = useBookingStore((s) => s.bookings);
  const scripts = useScriptStore((s) => s.scripts);
  const [form] = Form.useForm();

  const [fileList, setFileList] = useState<any[]>([]);
  const [confirmModalVisible, setConfirmModalVisible] = useState(false);
  const [selectedComplaintId, setSelectedComplaintId] = useState<string>('');

  const playerComplaints = useMemo(
    () => getComplaintsByPlayer(currentUser?.id || ''),
    [complaints, currentUser?.id]
  );

  const playerBookings = useMemo(
    () => bookings.filter((b) => b.playerId === currentUser?.id),
    [bookings, currentUser?.id]
  );

  const handleSubmit = (values: any) => {
    if (!currentUser) return;
    const sessionBooking = playerBookings.find((b) => b.id === values.sessionId);
    const session = sessionBooking?.sessionId;
    const sessionId = typeof session === 'object' ? session.id : session || '';

    createComplaint({
      playerId: currentUser.id,
      playerName: currentUser.name,
      sessionId,
      scriptId: session && typeof session === 'object' ? session.scriptId : '',
      hostId: session && typeof session === 'object' ? session.hostId : '',
      type: values.type,
      description: values.description,
      photos: fileList.map((f) => f.name),
    });

    addNotification({
      userId: currentUser.id,
      type: 'complaint_new',
      title: '投诉已提交',
      content: `您的${complaintTypeLabels[values.type as ComplaintType]}投诉已提交，我们将尽快处理`,
      hasAttachment: fileList.length > 0,
    });

    message.success('投诉提交成功，我们将尽快处理');
    form.resetFields();
    setFileList([]);
  };

  const handleConfirmClose = (id: string) => {
    setSelectedComplaintId(id);
    setConfirmModalVisible(true);
  };

  const doConfirmClose = () => {
    confirmClose(selectedComplaintId);
    message.success('已确认关闭投诉');
    setConfirmModalVisible(false);
    setSelectedComplaintId('');
  };

  const columns = [
    {
      title: '投诉类型',
      dataIndex: 'type',
      key: 'type',
      render: (type: ComplaintType) => complaintTypeLabels[type] || type,
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
      width: 200,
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
      title: '提交时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (val: string) => new Date(val).toLocaleString('zh-CN'),
    },
    {
      title: '处理结果',
      dataIndex: 'resolution',
      key: 'resolution',
      ellipsis: true,
      width: 180,
      render: (val: string) => val || '-',
    },
    {
      title: '操作',
      key: 'action',
      render: (_: unknown, record: Complaint) => (
        <Space>
          {record.status === 'resolved' && !record.playerConfirmed && (
            <Button type="primary" size="small" onClick={() => handleConfirmClose(record.id)}>
              确认关闭
            </Button>
          )}
          {record.playerConfirmed && (
            <Tag color="default">已确认</Tag>
          )}
        </Space>
      ),
    },
  ];

  const sessionOptions = playerBookings
    .filter((b) => b.status !== 'cancelled')
    .map((b) => {
      const session = b.sessionId;
      if (typeof session === 'object') {
        const script = scripts.find((s) => s.id === session.scriptId);
        return {
          value: b.id,
          label: `${script?.name || '未知剧本'} - ${session.date} ${session.startTime}`,
        };
      }
      return { value: b.id, label: `预约 #${b.id}` };
    });

  return (
    <div>
      <Tabs
        items={[
          {
            key: 'create',
            label: '发起投诉',
            children: (
              <Card style={{ maxWidth: 600 }}>
                <Form
                  form={form}
                  layout="vertical"
                  onFinish={handleSubmit}
                >
                  <Form.Item
                    name="sessionId"
                    label="选择场次"
                    rules={[{ required: true, message: '请选择场次' }]}
                  >
                    <Select
                      placeholder="请选择要投诉的场次"
                      options={sessionOptions}
                    />
                  </Form.Item>

                  <Form.Item
                    name="type"
                    label="投诉类型"
                    rules={[{ required: true, message: '请选择投诉类型' }]}
                  >
                    <Select
                      placeholder="请选择投诉类型"
                      options={Object.entries(complaintTypeLabels).map(([key, label]) => ({
                        value: key,
                        label,
                      }))}
                    />
                  </Form.Item>

                  <Form.Item
                    name="description"
                    label="投诉描述"
                    rules={[{ required: true, message: '请输入投诉描述' }]}
                  >
                    <Input.TextArea
                      rows={4}
                      placeholder="请详细描述您遇到的问题..."
                      maxLength={500}
                      showCount
                    />
                  </Form.Item>

                  <Form.Item label="上传照片">
                    <Upload
                      listType="picture-card"
                      fileList={fileList}
                      onChange={({ fileList: newFileList }) => setFileList(newFileList)}
                      beforeUpload={() => false}
                      maxCount={4}
                    >
                      {fileList.length >= 4 ? null : (
                        <div>
                          <PlusOutlined />
                          <div style={{ marginTop: 8 }}>上传</div>
                        </div>
                      )}
                    </Upload>
                  </Form.Item>

                  <Form.Item>
                    <Button type="primary" htmlType="submit" block>
                      提交投诉
                    </Button>
                  </Form.Item>
                </Form>
              </Card>
            ),
          },
          {
            key: 'list',
            label: `我的投诉 (${playerComplaints.length})`,
            children: (
              <Table
                dataSource={playerComplaints}
                columns={columns}
                rowKey="id"
                pagination={{ pageSize: 10 }}
              />
            ),
          },
        ]}
      />

      <Modal
        title="确认关闭投诉"
        open={confirmModalVisible}
        onOk={doConfirmClose}
        onCancel={() => setConfirmModalVisible(false)}
        okText="确认关闭"
        cancelText="取消"
      >
        <p>确认关闭此投诉？关闭后该投诉将标记为已解决并确认。</p>
      </Modal>
    </div>
  );
};

export default Complaints;
