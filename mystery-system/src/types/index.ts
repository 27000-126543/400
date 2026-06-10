export type UserRole = 'player' | 'host' | 'manager' | 'finance';

export interface User {
  id: string;
  username: string;
  password: string;
  role: UserRole;
  name: string;
  phone: string;
  avatar?: string;
  storeId?: string;
}

export type ScriptStatus = 'pending' | 'approved' | 'rejected' | 'locked';
export type Difficulty = 'easy' | 'medium' | 'hard' | 'expert';

export interface ScriptFile {
  name: string;
  url: string;
  content: string;
}

export interface ClueCard {
  id: string;
  scriptId: string;
  cardNumber: number;
  title: string;
  content: string;
  imageUrl?: string;
  phase: 'search' | 'reasoning' | 'confrontation' | 'final';
}

export interface Character {
  id: string;
  scriptId: string;
  name: string;
  description: string;
  skills: string[];
  isSecretRole: boolean;
  firstClueId?: string;
}

export interface Script {
  id: string;
  name: string;
  description: string;
  difficulty: Difficulty;
  minPlayers: number;
  maxPlayers: number;
  standardDuration: number;
  files: ScriptFile[];
  clueCards: ClueCard[];
  characters: Character[];
  status: ScriptStatus;
  similarityScore: number;
  basePrice: number;
  currentPrice: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  tags: string[];
  rating: number;
  totalRatings: number;
  popularity: number;
  storeIds: string[];
}

export type SessionStatus = 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
export type BookingStatus = 'confirmed' | 'waitlisted' | 'checked_in' | 'cancelled' | 'completed';

export interface Session {
  id: string;
  scriptId: string;
  hostId: string;
  storeId: string;
  date: string;
  startTime: string;
  endTime: string;
  capacity: number;
  currentBookings: number;
  status: SessionStatus;
  price: number;
  roomNumber: string;
}

export interface Booking {
  id: string;
  sessionId: Session;
  playerId: string;
  characterId?: string;
  characterName?: string;
  firstClueId?: string;
  status: BookingStatus;
  createdAt: string;
  checkedInAt?: string;
  waitlistPosition?: number;
  promotedFromWaitlist?: boolean;
  promotedAt?: string;
  promotedFromPosition?: number;
  promotedTriggerReason?: string;
  substitutionNotifiedAt?: string;
}

export type GamePhase = 'search' | 'reasoning' | 'confrontation' | 'final';

export interface GameProgress {
  id: string;
  bookingId: string;
  sessionId: string;
  playerId: string;
  scriptId: string;
  characterId: string;
  characterName: string;
  characterDescription: string;
  firstClueId?: string;
  firstClueContent?: string;
  currentPhase: GamePhase;
  unlockedAreas: string[];
  remainingTime: number;
  totalTime: number;
  startedAt: string;
  currentAct: number;
  cluesFound: string[];
  isOvertime: boolean;
  overtimeMinutes: number;
  extendedPaid: boolean;
}

export interface GameHint {
  id: string;
  scriptId: string;
  phase: GamePhase;
  triggerAt: number;
  title: string;
  content: string;
  targetRole: 'host' | 'player';
}

export type ComplaintType = 'service' | 'facility' | 'script_quality' | 'host_attitude' | 'timing' | 'other';
export type ComplaintStatus = 'pending' | 'assigned' | 'processing' | 'resolved' | 'closed';

export interface Complaint {
  id: string;
  playerId: string;
  playerName: string;
  sessionId: string;
  scriptId: string;
  hostId: string;
  type: ComplaintType;
  description: string;
  photos: string[];
  status: ComplaintStatus;
  createdAt: string;
  assignedAt?: string;
  resolvedAt?: string;
  closedAt?: string;
  resolution?: string;
  playerConfirmed: boolean;
}

export interface PricingRule {
  id: string;
  scriptId: string;
  storeId: string;
  basePrice: number;
  maxCapacity: number;
  priceAdjustment: number;
  adjustmentReason: string;
  updatedAt: string;
  updatedBy: string;
  minPrice: number;
  maxPrice: number;
}

export type NotificationType =
  | 'booking_success'
  | 'booking_waitlist'
  | 'script_review'
  | 'script_locked'
  | 'script_approved'
  | 'game_overtime'
  | 'game_hint'
  | 'complaint_new'
  | 'complaint_assigned'
  | 'complaint_resolved'
  | 'complaint_closed'
  | 'price_adjusted'
  | 'finance_report'
  | 'check_in'
  | 'payment_extended';

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  content: string;
  isRead: boolean;
  createdAt: string;
  relatedId?: string;
  relatedType?: string;
  hasAttachment: boolean;
  attachmentUrl?: string;
}

export interface FinancialRecord {
  id: string;
  scriptId: string;
  scriptName: string;
  month: string;
  totalSessions: number;
  totalBookings: number;
  attendanceRate: number;
  revenue: number;
  avgRating: number;
  totalRatings: number;
  ranking: number;
  storeId: string;
}

export interface MonthlyReport {
  id: string;
  month: string;
  storeId: string;
  records: FinancialRecord[];
  totalRevenue: number;
  totalAttendance: number;
  avgAttendanceRate: number;
  generatedAt: string;
  pushedToManagement: boolean;
}

export interface TimeSlot {
  date: string;
  startTime: string;
  endTime: string;
  sessionId?: string;
  available: boolean;
  currentBookings: number;
  capacity: number;
  hostId?: string;
  hostLoad: number;
  score: number;
  price: number;
}

export interface Store {
  id: string;
  name: string;
  address: string;
  phone: string;
  rooms: number;
}
