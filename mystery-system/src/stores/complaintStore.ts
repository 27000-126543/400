import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Complaint, ComplaintType, ComplaintStatus } from '../types';
import { useNotificationStore } from './notificationStore';

const mockComplaints: Complaint[] = [
  {
    id: 'c1',
    playerId: 'p1',
    playerName: '张三',
    sessionId: 'sess1',
    scriptId: 's1',
    hostId: 'h1',
    type: 'service',
    description: '服务态度差，等待时间过长，工作人员响应缓慢',
    photos: [],
    status: 'pending',
    createdAt: '2025-06-01T10:00:00Z',
    playerConfirmed: false,
  },
  {
    id: 'c2',
    playerId: 'p2',
    playerName: '李四',
    sessionId: 'sess2',
    scriptId: 's2',
    hostId: 'h1',
    type: 'script_quality',
    description: '剧本逻辑混乱，线索衔接不合理，推理环节存在明显漏洞',
    photos: ['photo1.jpg'],
    status: 'assigned',
    createdAt: '2025-06-05T14:30:00Z',
    assignedAt: '2025-06-05T16:00:00Z',
    playerConfirmed: false,
  },
  {
    id: 'c3',
    playerId: 'p1',
    playerName: '张三',
    sessionId: 'sess3',
    scriptId: 's3',
    hostId: 'h1',
    type: 'host_attitude',
    description: '主持人全程敷衍，角色演绎不到位，带节奏过于明显',
    photos: [],
    status: 'processing',
    createdAt: '2025-06-10T09:00:00Z',
    assignedAt: '2025-06-10T10:00:00Z',
    playerConfirmed: false,
  },
  {
    id: 'c4',
    playerId: 'p3',
    playerName: '王五',
    sessionId: 'sess4',
    scriptId: 's4',
    hostId: 'h1',
    type: 'facility',
    description: '房间空调损坏，灯光闪烁，道具破损严重影响体验',
    photos: ['photo2.jpg', 'photo3.jpg'],
    status: 'resolved',
    createdAt: '2025-06-15T11:00:00Z',
    assignedAt: '2025-06-15T12:00:00Z',
    resolvedAt: '2025-06-16T09:00:00Z',
    resolution: '已维修空调和灯光，更换全新道具，赠送下次体验券',
    playerConfirmed: true,
  },
];

const hostAssignmentMap: Record<ComplaintType, string> = {
  service: 'h2',
  facility: 'h2',
  script_quality: 'h3',
  host_attitude: 'h3',
  timing: 'h1',
  other: 'h1',
};

interface ComplaintState {
  complaints: Complaint[];
}

interface ComplaintActions {
  createComplaint: (complaint: Omit<Complaint, 'id' | 'createdAt' | 'status' | 'playerConfirmed'>) => void;
  assignComplaint: (id: string, hostId: string) => void;
  startProcessing: (id: string) => void;
  resolveComplaint: (id: string, resolution: string) => void;
  confirmClose: (id: string) => void;
  getComplaintsByPlayer: (playerId: string) => Complaint[];
  getComplaintsByHost: (hostId: string) => Complaint[];
  getComplaintsByStatus: (status: ComplaintStatus) => Complaint[];
}

export const useComplaintStore = create<ComplaintState & ComplaintActions>()(
  persist(
    (set, get) => ({
      complaints: mockComplaints,
      createComplaint: (complaint) => {
        const newComplaint: Complaint = {
          ...complaint,
          id: `c${Date.now()}`,
          createdAt: new Date().toISOString(),
          status: 'assigned',
          playerConfirmed: false,
        };
        const assignedHostId = hostAssignmentMap[complaint.type];
        newComplaint.hostId = assignedHostId;
        newComplaint.assignedAt = new Date().toISOString();
        set((state) => ({ complaints: [...state.complaints, newComplaint] }));
        const { addNotification } = useNotificationStore.getState();
        addNotification({
          userId: assignedHostId,
          type: 'complaint_new',
          title: '新投诉待处理',
          content: `收到新的${complaint.type === 'service' ? '服务' : complaint.type === 'script_quality' ? '剧本质量' : complaint.type === 'host_attitude' ? '主持人态度' : complaint.type === 'facility' ? '设施' : complaint.type === 'timing' ? '时间安排' : '其他'}投诉，请及时处理`,
          relatedId: newComplaint.id,
          relatedType: 'complaint',
          hasAttachment: true,
        });
      },
      assignComplaint: (id, hostId) => {
        set((state) => ({
          complaints: state.complaints.map((c) =>
            c.id === id
              ? { ...c, hostId, status: 'assigned' as ComplaintStatus, assignedAt: new Date().toISOString() }
              : c
          ),
        }));
        const { addNotification } = useNotificationStore.getState();
        addNotification({
          userId: hostId,
          type: 'complaint_assigned',
          title: '投诉已分配给您',
          content: `投诉#${id}已分配给您处理，请尽快跟进`,
          relatedId: id,
          relatedType: 'complaint',
          hasAttachment: true,
        });
      },
      startProcessing: (id) => {
        set((state) => ({
          complaints: state.complaints.map((c) =>
            c.id === id
              ? { ...c, status: 'processing' as ComplaintStatus }
              : c
          ),
        }));
      },
      resolveComplaint: (id, resolution) => {
        set((state) => ({
          complaints: state.complaints.map((c) =>
            c.id === id
              ? { ...c, status: 'resolved' as ComplaintStatus, resolution, resolvedAt: new Date().toISOString() }
              : c
          ),
        }));
        const complaint = get().complaints.find((c) => c.id === id);
        if (complaint) {
          const { addNotification } = useNotificationStore.getState();
          addNotification({
            userId: complaint.playerId,
            type: 'complaint_resolved',
            title: '投诉已处理',
            content: `您的投诉已处理完毕，处理结果：${resolution}，请确认是否满意`,
            relatedId: id,
            relatedType: 'complaint',
            hasAttachment: true,
          });
        }
      },
      confirmClose: (id) => {
        set((state) => ({
          complaints: state.complaints.map((c) =>
            c.id === id
              ? { ...c, status: 'closed' as ComplaintStatus, playerConfirmed: true, closedAt: new Date().toISOString() }
              : c
          ),
        }));
        const complaint = get().complaints.find((c) => c.id === id);
        if (complaint) {
          const { addNotification } = useNotificationStore.getState();
          addNotification({
            userId: complaint.hostId,
            type: 'complaint_closed',
            title: '投诉已关闭',
            content: `玩家已确认投诉#${id}，该投诉正式关闭`,
            relatedId: id,
            relatedType: 'complaint',
            hasAttachment: true,
          });
        }
      },
      getComplaintsByPlayer: (playerId) => get().complaints.filter((c) => c.playerId === playerId),
      getComplaintsByHost: (hostId) => get().complaints.filter((c) => c.hostId === hostId),
      getComplaintsByStatus: (status) => get().complaints.filter((c) => c.status === status),
    }),
    {
      name: 'mystery-complaints',
    }
  )
);
