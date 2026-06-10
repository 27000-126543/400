import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { FinancialRecord, MonthlyReport } from '../types';
import { useNotificationStore } from './notificationStore';

const scriptNames: Record<string, string> = {
  s1: '孤城闭',
  s2: '雾中花',
  s3: '长安夜',
  s4: '暗影迷踪',
  s5: '风雨渡',
  s6: '龙吟阁',
};

const months = ['2025-04', '2025-05', '2025-06'];
const scriptIds = ['s1', 's2', 's3', 's4', 's5', 's6'];

function generateMockRecords(): FinancialRecord[] {
  const records: FinancialRecord[] = [];
  const baseData: Record<string, { sessions: number; bookings: number; rate: number; rev: number; rating: number; ratings: number }[]> = {
    '2025-04': [
      { sessions: 8, bookings: 52, rate: 0.87, rev: 8736, rating: 4.5, ratings: 42 },
      { sessions: 10, bookings: 78, rate: 0.92, rev: 15444, rating: 4.8, ratings: 68 },
      { sessions: 6, bookings: 30, rate: 0.75, rev: 3840, rating: 4.2, ratings: 22 },
      { sessions: 7, bookings: 45, rate: 0.82, rev: 7110, rating: 4.6, ratings: 38 },
      { sessions: 5, bookings: 22, rate: 0.68, rev: 3036, rating: 3.9, ratings: 18 },
      { sessions: 9, bookings: 50, rate: 0.89, rev: 9400, rating: 4.7, ratings: 44 },
    ],
    '2025-05': [
      { sessions: 9, bookings: 58, rate: 0.88, rev: 9744, rating: 4.6, ratings: 48 },
      { sessions: 12, bookings: 92, rate: 0.94, rev: 18216, rating: 4.9, ratings: 80 },
      { sessions: 7, bookings: 35, rate: 0.78, rev: 4480, rating: 4.3, ratings: 28 },
      { sessions: 8, bookings: 50, rate: 0.85, rev: 7900, rating: 4.5, ratings: 42 },
      { sessions: 6, bookings: 28, rate: 0.72, rev: 3864, rating: 4.0, ratings: 22 },
      { sessions: 10, bookings: 56, rate: 0.91, rev: 10528, rating: 4.8, ratings: 50 },
    ],
    '2025-06': [
      { sessions: 10, bookings: 65, rate: 0.90, rev: 10920, rating: 4.7, ratings: 55 },
      { sessions: 14, bookings: 105, rate: 0.96, rev: 20790, rating: 4.9, ratings: 92 },
      { sessions: 8, bookings: 40, rate: 0.80, rev: 5120, rating: 4.4, ratings: 32 },
      { sessions: 9, bookings: 55, rate: 0.86, rev: 8690, rating: 4.6, ratings: 46 },
      { sessions: 7, bookings: 32, rate: 0.74, rev: 4416, rating: 4.1, ratings: 26 },
      { sessions: 11, bookings: 62, rate: 0.93, rev: 11656, rating: 4.8, ratings: 55 },
    ],
  };

  for (const month of months) {
    const monthData = baseData[month];
    for (let i = 0; i < scriptIds.length; i++) {
      const d = monthData[i];
      records.push({
        id: `fr_${month}_${scriptIds[i]}`,
        scriptId: scriptIds[i],
        scriptName: scriptNames[scriptIds[i]],
        month,
        totalSessions: d.sessions,
        totalBookings: d.bookings,
        attendanceRate: d.rate,
        revenue: d.rev,
        avgRating: d.rating,
        totalRatings: d.ratings,
        ranking: 0,
        storeId: i < 2 ? 'store1' : i < 4 ? 'store2' : 'store3',
      });
    }
    const monthRecords = records.filter((r) => r.month === month);
    monthRecords.sort((a, b) => b.revenue - a.revenue);
    monthRecords.forEach((r, idx) => {
      r.ranking = idx + 1;
    });
  }

  return records;
}

const mockFinancialRecords = generateMockRecords();

function generateMockReports(): MonthlyReport[] {
  const reports: MonthlyReport[] = [];
  for (const month of months) {
    const storeIds = ['store1', 'store2', 'store3'];
    for (const storeId of storeIds) {
      const records = mockFinancialRecords.filter((r) => r.month === month && r.storeId === storeId);
      if (records.length === 0) continue;
      const totalRevenue = records.reduce((sum, r) => sum + r.revenue, 0);
      const totalAttendance = records.reduce((sum, r) => sum + r.totalBookings, 0);
      const avgAttendanceRate = records.reduce((sum, r) => sum + r.attendanceRate, 0) / records.length;
      reports.push({
        id: `mr_${month}_${storeId}`,
        month,
        storeId,
        records,
        totalRevenue,
        totalAttendance,
        avgAttendanceRate,
        generatedAt: `${month}-28T09:00:00Z`,
        pushedToManagement: true,
      });
    }
  }
  return reports;
}

const mockMonthlyReports = generateMockReports();

interface FinanceState {
  financialRecords: FinancialRecord[];
  monthlyReports: MonthlyReport[];
}

interface FinanceActions {
  generateMonthlyReport: (month: string, storeId: string) => void;
  getReportByMonth: (month: string) => MonthlyReport[];
  getRecordsByScript: (scriptId: string) => FinancialRecord[];
  getRecordsByMonth: (month: string) => FinancialRecord[];
  getTopScripts: (month: string, n: number) => FinancialRecord[];
}

export const useFinanceStore = create<FinanceState & FinanceActions>()(
  persist(
    (set, get) => ({
      financialRecords: mockFinancialRecords,
      monthlyReports: mockMonthlyReports,
      generateMonthlyReport: (month, storeId) => {
        const records = get().financialRecords.filter(
          (r) => r.month === month && r.storeId === storeId
        );
        const ranked = [...records].sort((a, b) => b.revenue - a.revenue);
        ranked.forEach((r, idx) => {
          r.ranking = idx + 1;
        });
        const totalRevenue = records.reduce((sum, r) => sum + r.revenue, 0);
        const totalAttendance = records.reduce((sum, r) => sum + r.totalBookings, 0);
        const avgAttendanceRate = records.length > 0
          ? records.reduce((sum, r) => sum + r.attendanceRate, 0) / records.length
          : 0;
        const newReport: MonthlyReport = {
          id: `mr_${month}_${storeId}`,
          month,
          storeId,
          records: ranked,
          totalRevenue,
          totalAttendance,
          avgAttendanceRate,
          generatedAt: new Date().toISOString(),
          pushedToManagement: true,
        };
        set((state) => {
          const filtered = state.monthlyReports.filter(
            (r) => !(r.month === month && r.storeId === storeId)
          );
          return { monthlyReports: [...filtered, newReport] };
        });
        const { addNotification } = useNotificationStore.getState();
        addNotification({
          userId: 'm1',
          type: 'finance_report',
          title: '月度财务报告已生成',
          content: `${month}门店${storeId}财务报告已生成，总营收：¥${totalRevenue.toLocaleString()}，平均上座率：${(avgAttendanceRate * 100).toFixed(1)}%`,
          relatedId: newReport.id,
          relatedType: 'report',
          hasAttachment: true,
          attachmentUrl: `/reports/${month}_${storeId}.pdf`,
        });
      },
      getReportByMonth: (month) => get().monthlyReports.filter((r) => r.month === month),
      getRecordsByScript: (scriptId) => get().financialRecords.filter((r) => r.scriptId === scriptId),
      getRecordsByMonth: (month) => get().financialRecords.filter((r) => r.month === month),
      getTopScripts: (month, n) => {
        const records = get().financialRecords.filter((r) => r.month === month);
        return [...records].sort((a, b) => b.revenue - a.revenue).slice(0, n);
      },
    }),
    {
      name: 'mystery-finance',
    }
  )
);
