export type MemberStatus = 'Đang sinh hoạt' | 'Mới' | 'Tạm vắng';

export type MemberCategory =
  | 'Anh chị em phụng sự'
  | 'Thanh niên'
  | 'Sinh viên'
  | 'Nhà sinh viên';

export interface Member {
  id: string;
  fullName: string;
  phone: string;
  category: MemberCategory;
  group: string;
  role: string;
  status: MemberStatus;
  schoolOrJob: string;
  joinDate: string;
  age?: number;
  birthYear?: number;
  note?: string;
  isManual?: boolean;
  lastAttendanceWeek?: string;
}

export type QuarterCode = 'Q1' | 'Q2' | 'Q3' | 'Q4';

export interface AttendanceMetric {
  id: string;
  period: string; // e.g., 'T1', 'T2', ... 'T12'
  year?: number;
  month?: number;
  weekCount?: number;
  quarter: QuarterCode;
  totalRegistered: number;
  avgAttendance: number;
  newStudents: number;
  retentionRate: number; // percentage 0-100
  extraMetrics?: Record<string, number>;
}

export type EventQuarter = 'Quý I' | 'Quý II' | 'Quý III' | 'Quý IV';
export type EventFrequency = 'Tuần' | 'Tháng' | 'Quý' | 'Nửa năm' | '1 năm';
export type EventStatus = 'Đã hoàn thành' | 'Đang chuẩn bị' | 'Kế hoạch';

export interface MinistryEvent {
  id: string;
  title: string;
  frequency: EventFrequency;
  quarter: EventQuarter;
  month: number; // 1 - 12
  dateRange: string;
  location: string;
  leadPerson: string;
  expectedParticipants: number;
  status: EventStatus;
  description: string;
  richContentHtml?: string;
  objectives: string[];
}

export type TaskStatus = 'Chờ xử lý' | 'Đang thực hiện' | 'Hoàn thành';
export type TaskPriority = 'Cao' | 'Trung bình' | 'Thấp';

export interface CoordinationTask {
  id: string;
  eventId: string;
  title: string;
  department: string;
  assignee: string;
  status: TaskStatus;
  deadline: string;
  priority: TaskPriority;
  quantity?: number;
  unitPrice?: number;
  actualAmount?: number;
  note?: string;
}

export type BudgetStatus = 'Đã quyết toán' | 'Đang chi' | 'Chưa chi';

export interface BudgetItem {
  id: string;
  eventId: string;
  linkedTaskId?: string;
  itemName: string;
  category: string;
  estimatedAmount: number;
  actualAmount: number;
  status: BudgetStatus;
  note?: string;
}

export interface MinistryGoal {
  id: string;
  title: string;
  category: string;
  unit: string;
  targetValue: number;
  actualValue: number;
  note?: string;
}

export interface ReportMetadata {
  reportTitle: string;
  churchName: string;
  departmentName: string;
  fiscalYear: string;
  preparedBy: string;
}

export type WeeklyPracticeKey =
  | 'cauNguyen'
  | 'phucAm'
  | 'tuGia'
  | 'toNho'
  | 'banChua'
  | 'noiTienTri'
  | 'nghienCuuSuSong';

export type CareStatus = 'Đã chăm sóc' | 'Đang theo dõi' | 'Chưa được chăm sóc';

export interface StudentCareRecord {
  id: string;
  studentId: string;
  caretakerId?: string;
  careStatus: CareStatus;
  lastCareDate?: string;
  practices: Record<WeeklyPracticeKey, boolean>;
  rewardClaimed?: boolean;
  note?: string;
}

export interface CareRewardConfig {
  weekLabel: string;
  minPracticesForReward: number;
  rewardTitle: string;
}

export type MeetingMinuteStatus = 'Nháp' | 'Đã chốt';

export interface MeetingActionItem {
  id: string;
  title: string;
  assignee: string;
  deadline: string;
  completed: boolean;
  carriedFromDate?: string;
}

export interface MeetingSnapshot {
  totalYouth: number;
  presentCount: number;
  absentCount: number;
  weekLabel?: string;
}

export interface MeetingMinute {
  id: string;
  title: string;
  meetingDate: string; // YYYY-MM-DD
  chairperson: string;
  attendees: string[];
  status: MeetingMinuteStatus;
  discussion: string;
  decisions: string;
  actionItems: MeetingActionItem[];
  snapshot?: MeetingSnapshot;
  createdAt: string;
  updatedAt: string;
}

export interface AgeGroupServant {
  id: string;
  fullName: string;
  contact: string;
  age?: number;
  birthYear?: number;
  group: string; // Phòng/Nhóm sinh hoạt
  servantRole: string;
  ageGroupScope: string;
  note?: string;
  memberId?: string;
  createdAt: string;
}

export interface AttendanceSessionRecord {
  key: string; // `${memberId}__${sessionId}`
  memberId: string;
  sessionId: string; // weekKey / date
  present: boolean;
  mask: number;
}

export interface ReportData {
  metadata: ReportMetadata;
  members: Member[];
  ageGroupServants?: AgeGroupServant[];
  attendanceRecords?: AttendanceSessionRecord[];
  metrics: AttendanceMetric[];
  events: MinistryEvent[];
  tasks: CoordinationTask[];
  budgets: BudgetItem[];
  goals: MinistryGoal[];
  careConfig: CareRewardConfig;
  careRecords: StudentCareRecord[];
  meetingMinutes?: MeetingMinute[];
}

export type SlideKey =
  | 'danh-sach'
  | 'so-lieu'
  | 'hoat-dong-phoi-hop'
  | 'tai-chinh'
  | 'muc-tieu';

export interface SlideDefinition {
  key: SlideKey;
  index: number;
  title: string;
  shortTitle: string;
  subtitle: string;
}

export type ReportRole = 'admin' | 'editor' | 'finance' | 'viewer';

export interface RbacUser {
  email: string;
  role: ReportRole;
  displayName?: string;
  updatedAt: string;
}

export type MemberOverride = Partial<
  Pick<
    Member,
    'fullName' | 'phone' | 'category' | 'group' | 'role' | 'status' | 'schoolOrJob' | 'note'
  >
>;

