import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Session, Booking, TimeSlot, BookingStatus } from '../types';
import { recommendOptimalSlots } from '../utils/scheduling';
import { useNotificationStore } from './notificationStore';
import { useScriptStore } from './scriptStore';

const mockSessions: Session[] = [
  { id: 'sess1', scriptId: 's1', hostId: 'h1', storeId: 'store1', date: '2025-07-01', startTime: '14:00', endTime: '19:00', capacity: 7, currentBookings: 5, status: 'scheduled', price: 168, roomNumber: 'A101' },
  { id: 'sess2', scriptId: 's2', hostId: 'h1', storeId: 'store1', date: '2025-07-01', startTime: '19:30', endTime: '01:30', capacity: 8, currentBookings: 8, status: 'scheduled', price: 198, roomNumber: 'A102' },
  { id: 'sess3', scriptId: 's3', hostId: 'h1', storeId: 'store2', date: '2025-07-02', startTime: '10:00', endTime: '14:00', capacity: 6, currentBookings: 3, status: 'scheduled', price: 128, roomNumber: 'B201' },
  { id: 'sess4', scriptId: 's4', hostId: 'h1', storeId: 'store1', date: '2025-07-02', startTime: '15:00', endTime: '20:00', capacity: 7, currentBookings: 6, status: 'scheduled', price: 158, roomNumber: 'A101' },
  { id: 'sess5', scriptId: 's5', hostId: 'h1', storeId: 'store2', date: '2025-07-03', startTime: '13:00', endTime: '17:00', capacity: 6, currentBookings: 2, status: 'scheduled', price: 138, roomNumber: 'B202' },
  { id: 'sess6', scriptId: 's6', hostId: 'h1', storeId: 'store3', date: '2025-07-03', startTime: '18:00', endTime: '22:30', capacity: 6, currentBookings: 4, status: 'scheduled', price: 188, roomNumber: 'C301' },
  { id: 'sess7', scriptId: 's1', hostId: 'h1', storeId: 'store2', date: '2025-07-04', startTime: '14:00', endTime: '19:00', capacity: 7, currentBookings: 7, status: 'scheduled', price: 168, roomNumber: 'B201' },
  { id: 'sess8', scriptId: 's2', hostId: 'h1', storeId: 'store1', date: '2025-07-05', startTime: '10:00', endTime: '16:00', capacity: 8, currentBookings: 5, status: 'scheduled', price: 198, roomNumber: 'A102' },
  { id: 'sess9', scriptId: 's4', hostId: 'h1', storeId: 'store3', date: '2025-07-05', startTime: '17:00', endTime: '22:00', capacity: 7, currentBookings: 3, status: 'scheduled', price: 158, roomNumber: 'C302' },
  { id: 'sess10', scriptId: 's3', hostId: 'h1', storeId: 'store1', date: '2025-07-06', startTime: '10:00', endTime: '14:00', capacity: 6, currentBookings: 6, status: 'scheduled', price: 128, roomNumber: 'A101' },
  { id: 'sess11', scriptId: 's5', hostId: 'h1', storeId: 'store2', date: '2025-07-06', startTime: '15:00', endTime: '19:00', capacity: 6, currentBookings: 1, status: 'scheduled', price: 138, roomNumber: 'B202' },
  { id: 'sess12', scriptId: 's6', hostId: 'h1', storeId: 'store1', date: '2025-07-07', startTime: '13:00', endTime: '17:30', capacity: 6, currentBookings: 0, status: 'scheduled', price: 188, roomNumber: 'A102' },
];

const mockBookings: Booking[] = [
  { id: 'b1', sessionId: mockSessions[0], playerId: 'p1', status: 'confirmed', createdAt: '2025-06-20T10:00:00Z' },
  { id: 'b2', sessionId: mockSessions[1], playerId: 'p1', status: 'confirmed', createdAt: '2025-06-21T11:00:00Z' },
  { id: 'b3', sessionId: mockSessions[3], playerId: 'p1', status: 'waitlisted', createdAt: '2025-06-22T09:00:00Z', waitlistPosition: 1 },
  { id: 'b4', sessionId: mockSessions[0], playerId: 'p2', status: 'confirmed', createdAt: '2025-06-20T12:00:00Z' },
  { id: 'b5', sessionId: mockSessions[6], playerId: 'p3', status: 'waitlisted', createdAt: '2025-06-23T14:00:00Z', waitlistPosition: 1 },
  { id: 'b6', sessionId: mockSessions[2], playerId: 'p1', status: 'checked_in', createdAt: '2025-06-19T08:00:00Z', checkedInAt: '2025-07-02T09:50:00Z' },
];

interface BookingState {
  sessions: Session[];
  bookings: Booking[];
}

interface BookingActions {
  createSession: (session: Session) => void;
  bookSession: (sessionId: string, playerId: string) => Booking;
  cancelBooking: (bookingId: string) => void;
  checkIn: (bookingId: string) => void;
  updateBooking: (bookingId: string, partial: Partial<Booking>) => void;
  updateSession: (sessionId: string, partial: Partial<Session>) => void;
  getBookingsByPlayer: (playerId: string) => Booking[];
  getBookingsBySession: (sessionId: string) => Booking[];
  getRecommendedSlots: (date: string, playerCount: number, difficulty: string, hostId?: string) => TimeSlot[];
  getNextWaitlistPosition: (sessionId: string) => number;
  notifyWaitlistSubstitution: (sessionId: string) => string[];
  notifyUnconfirmedPlayers: (sessionId: string) => string[];
}

export const useBookingStore = create<BookingState & BookingActions>()(
  persist(
    (set, get) => ({
      sessions: mockSessions,
      bookings: mockBookings,
      createSession: (session) => {
        set((state) => ({ sessions: [...state.sessions, session] }));
      },
      bookSession: (sessionId, playerId) => {
        const session = get().sessions.find((s) => s.id === sessionId);
        if (!session) throw new Error('Session not found');
        const isFull = session.currentBookings >= session.capacity;
        const sessionBookings = get().bookings.filter(
          (b) => {
            const bSession = b.sessionId;
            return (typeof bSession === 'object' ? bSession.id : bSession) === sessionId && b.status !== 'cancelled';
          }
        );
        const waitlistPosition = isFull ? sessionBookings.filter((b) => b.status === 'waitlisted').length + 1 : undefined;
        const booking: Booking = {
          id: `b${Date.now()}`,
          sessionId: session,
          playerId,
          status: isFull ? 'waitlisted' : 'confirmed',
          createdAt: new Date().toISOString(),
          waitlistPosition,
        };
        set((state) => {
          const newSessions = isFull
            ? state.sessions
            : state.sessions.map((s) =>
                s.id === sessionId ? { ...s, currentBookings: s.currentBookings + 1 } : s
              );
          return {
            bookings: [...state.bookings, booking],
            sessions: newSessions,
          };
        });
        return booking;
      },
      cancelBooking: (bookingId) => {
        const booking = get().bookings.find((b) => b.id === bookingId);
        if (!booking) return;
        const sessionId = typeof booking.sessionId === 'object' ? booking.sessionId.id : booking.sessionId;
        const sessionObj = get().sessions.find((s) => s.id === sessionId);
        const script = sessionObj ? useScriptStore.getState().scripts.find((s) => s.id === sessionObj.scriptId) : null;

        let promotedPlayerId: string | null = null;

        set((state) => {
          const updatedBookings = state.bookings.map((b) =>
            b.id === bookingId ? { ...b, status: 'cancelled' as BookingStatus } : b
          );
          const session = state.sessions.find((s) => s.id === sessionId);
          let newSessions = state.sessions;

          if (session && booking.status === 'confirmed') {
            const confirmedCount = updatedBookings.filter(
              (b) => {
                const bSid = typeof b.sessionId === 'object' ? b.sessionId.id : b.sessionId;
                return bSid === sessionId && b.status === 'confirmed';
              }
            ).length;
            newSessions = state.sessions.map((s) =>
              s.id === sessionId ? { ...s, currentBookings: confirmedCount } : s
            );
            const waitlistBookings = updatedBookings
              .filter((b) => {
                const bSid = typeof b.sessionId === 'object' ? b.sessionId.id : b.sessionId;
                return bSid === sessionId && b.status === 'waitlisted';
              })
              .sort((a, b) => (a.waitlistPosition || 9999) - (b.waitlistPosition || 9999));

            if (waitlistBookings.length > 0 && session.capacity > confirmedCount) {
              const promoted = waitlistBookings[0];
              const originalPosition = promoted.waitlistPosition || 1;
              const idx = updatedBookings.indexOf(promoted);
              const now = new Date().toISOString();
              updatedBookings[idx] = {
                ...promoted,
                status: 'confirmed' as BookingStatus,
                waitlistPosition: undefined,
                promotedFromWaitlist: true,
                promotedAt: now,
                promotedFromPosition: originalPosition,
                promotedTriggerReason: `玩家 ${booking.playerId} 取消预约`,
              };
              promotedPlayerId = promoted.playerId;
              newSessions = newSessions.map((s) =>
                s.id === sessionId ? { ...s, currentBookings: confirmedCount + 1 } : s
              );
              const remainingWaitlist = waitlistBookings.slice(1);
              remainingWaitlist.forEach((wb, i) => {
                const wIdx = updatedBookings.indexOf(wb);
                if (wIdx >= 0) {
                  updatedBookings[wIdx] = { ...wb, waitlistPosition: i + 1 };
                }
              });
            }
          }
          return { bookings: updatedBookings, sessions: newSessions };
        });

        const { addNotification } = useNotificationStore.getState();
        addNotification({
          userId: booking.playerId,
          type: 'booking_success',
          title: '预约已取消',
          content: script
            ? `您已取消《${script.name}》${sessionObj?.date || ''} ${sessionObj?.startTime || ''}场次`
            : '您的预约已取消',
          relatedId: bookingId,
          relatedType: 'booking',
          hasAttachment: true,
        });

        if (promotedPlayerId) {
          const promotedBooking = get().bookings.find(
            (b) => b.playerId === promotedPlayerId && b.promotedFromWaitlist && b.promotedAt
              && (() => { const bSid = typeof b.sessionId === 'object' ? b.sessionId.id : b.sessionId; return bSid === sessionId; })()
          );
          addNotification({
            userId: promotedPlayerId,
            type: 'booking_success',
            title: '候补转正成功',
            content: script
              ? `您在《${script.name}》${sessionObj?.date || ''} ${sessionObj?.startTime || ''}场次的候补已转正，请及时签到`
              : '您的候补已成功转正为已确认预约',
            relatedId: promotedBooking?.id || bookingId,
            relatedType: 'booking',
            hasAttachment: true,
          });
        }
      },
      checkIn: (bookingId) => {
        set((state) => ({
          bookings: state.bookings.map((b) =>
            b.id === bookingId
              ? { ...b, status: 'checked_in' as BookingStatus, checkedInAt: new Date().toISOString() }
              : b
          ),
        }));
      },
      updateBooking: (bookingId, partial) => {
        set((state) => ({
          bookings: state.bookings.map((b) =>
            b.id === bookingId ? { ...b, ...partial } : b
          ),
        }));
      },
      updateSession: (sessionId, partial) => {
        set((state) => ({
          sessions: state.sessions.map((s) =>
            s.id === sessionId ? { ...s, ...partial } : s
          ),
        }));
      },
      getBookingsByPlayer: (playerId) => get().bookings.filter((b) => b.playerId === playerId),
      getBookingsBySession: (sessionId) =>
        get().bookings.filter((b) => {
          const bSid = typeof b.sessionId === 'object' ? b.sessionId.id : b.sessionId;
          return bSid === sessionId;
        }),
      getRecommendedSlots: (date, playerCount, difficulty, hostId) => {
        const daySessions = get().sessions.filter((s) => s.date === date && s.status !== 'cancelled');
        const slots: TimeSlot[] = [
          { date, startTime: '10:00', endTime: '14:00', available: true, currentBookings: 0, capacity: 8, hostLoad: 0, score: 0, price: 128 },
          { date, startTime: '13:00', endTime: '17:00', available: true, currentBookings: 0, capacity: 8, hostLoad: 0, score: 0, price: 138 },
          { date, startTime: '14:00', endTime: '18:00', available: true, currentBookings: 0, capacity: 8, hostLoad: 0, score: 0, price: 148 },
          { date, startTime: '15:00', endTime: '19:00', available: true, currentBookings: 0, capacity: 8, hostLoad: 0, score: 0, price: 138 },
          { date, startTime: '17:00', endTime: '21:00', available: true, currentBookings: 0, capacity: 8, hostLoad: 0, score: 0, price: 158 },
          { date, startTime: '18:00', endTime: '22:00', available: true, currentBookings: 0, capacity: 8, hostLoad: 0, score: 0, price: 168 },
          { date, startTime: '19:00', endTime: '23:00', available: true, currentBookings: 0, capacity: 8, hostLoad: 0, score: 0, price: 178 },
          { date, startTime: '19:30', endTime: '23:30', available: true, currentBookings: 0, capacity: 8, hostLoad: 0, score: 0, price: 188 },
        ];
        for (const slot of slots) {
          const matchSession = daySessions.find((s) => s.startTime === slot.startTime && s.endTime === slot.endTime && (!hostId || s.hostId === hostId));
          if (matchSession) {
            slot.sessionId = matchSession.id;
            slot.currentBookings = matchSession.currentBookings;
            slot.capacity = matchSession.capacity;
            slot.hostId = matchSession.hostId;
            slot.price = matchSession.price;
            slot.available = matchSession.currentBookings < matchSession.capacity;
          } else {
            slot.available = false;
            slot.sessionId = undefined;
          }
        }
        const validSlots = slots.filter((s) => s.sessionId);
        for (const slot of validSlots) {
          if (slot.hostId) {
            const hostDaySessions = daySessions.filter((s) => s.hostId === slot.hostId);
            const totalHours = hostDaySessions.reduce((sum, s) => {
              const [sh] = s.startTime.split(':').map(Number);
              const [eh] = s.endTime.split(':').map(Number);
              return sum + (eh - sh);
            }, 0);
            slot.hostLoad = Math.min(totalHours / 12, 1);
          }
        }
        return recommendOptimalSlots(validSlots, playerCount, difficulty);
      },
      getNextWaitlistPosition: (sessionId) => {
        const sessionBookings = get().bookings.filter((b) => {
          const bSid = typeof b.sessionId === 'object' ? b.sessionId.id : b.sessionId;
          return bSid === sessionId && b.status === 'waitlisted';
        });
        return sessionBookings.length + 1;
      },
      notifyWaitlistSubstitution: (sessionId) => {
        const session = get().sessions.find((s) => s.id === sessionId);
        if (!session) return [];
        const script = useScriptStore.getState().scripts.find((s) => s.id === session.scriptId);
        const waitlistBookings = get().bookings.filter((b) => {
          const bSid = typeof b.sessionId === 'object' ? b.sessionId.id : b.sessionId;
          return bSid === sessionId && b.status === 'waitlisted';
        }).sort((a, b) => (a.waitlistPosition || 9999) - (b.waitlistPosition || 9999));

        const now = new Date().toISOString();
        const notifiedIds: string[] = [];
        const { addNotification } = useNotificationStore.getState();

        set((state) => {
          const updatedBookings = state.bookings.map((b) => {
            const bSid = typeof b.sessionId === 'object' ? b.sessionId.id : b.sessionId;
            if (bSid === sessionId && b.status === 'waitlisted' && !b.substitutionNotifiedAt) {
              notifiedIds.push(b.id);
              return { ...b, substitutionNotifiedAt: now };
            }
            return b;
          });
          return { bookings: updatedBookings };
        });

        waitlistBookings.forEach((b) => {
          if (notifiedIds.includes(b.id)) {
            addNotification({
              userId: b.playerId,
              type: 'booking_waitlist',
              title: '补位通知',
              content: script
                ? `《${script.name}》${session.date} ${session.startTime}场次有空位，您当前候补第${b.waitlistPosition || 1}位，请尽快确认`
                : `场次有空位，您当前候补第${b.waitlistPosition || 1}位，请尽快确认`,
              relatedId: b.id,
              relatedType: 'booking',
              hasAttachment: true,
            });
          }
        });

        return notifiedIds;
      },
      notifyUnconfirmedPlayers: (sessionId) => {
        const session = get().sessions.find((s) => s.id === sessionId);
        if (!session) return [];
        const script = useScriptStore.getState().scripts.find((s) => s.id === session.scriptId);
        const confirmedBookings = get().bookings.filter((b) => {
          const bSid = typeof b.sessionId === 'object' ? b.sessionId.id : b.sessionId;
          return bSid === sessionId && b.status === 'confirmed';
        });

        const { addNotification } = useNotificationStore.getState();
        const notifiedIds: string[] = [];

        confirmedBookings.forEach((b) => {
          addNotification({
            userId: b.playerId,
            type: 'check_in',
            title: '签到提醒',
            content: script
              ? `《${script.name}》${session.date} ${session.startTime}场次即将开始，请尽快签到`
              : '您预约的场次即将开始，请尽快签到',
            relatedId: b.id,
            relatedType: 'booking',
            hasAttachment: true,
          });
          notifiedIds.push(b.id);
        });

        return notifiedIds;
      },
    }),
    {
      name: 'mystery-bookings',
    }
  )
);
