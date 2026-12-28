import type {
  EventFrequency,
  MemberCategory,
  ReportData,
  SlideDefinition,
  WeeklyPracticeKey,
} from '../types/report';

export const MEMBER_CATEGORIES: MemberCategory[] = [
  'Anh chị em phụng sự',
  'Thanh niên',
  'Sinh viên',
  'Nhà sinh viên',
];

export const EVENT_FREQUENCIES: EventFrequency[] = [
  'Tuần',
  'Tháng',
  'Quý',
  'Nửa năm',
  '1 năm',
];

export const WEEKLY_PRACTICE_ITEMS: Array<{
  key: WeeklyPracticeKey;
  label: string;
  shortLabel: string;
}> = [
  { key: 'cauNguyen', label: 'Cầu nguyện', shortLabel: 'Cầu nguyện' },
  { key: 'phucAm', label: 'Phúc âm', shortLabel: 'Phúc âm' },
  { key: 'tuGia', label: 'Tư gia', shortLabel: 'Tư gia' },
  { key: 'toNho', label: 'Tổ nhỏ', shortLabel: 'Tổ nhỏ' },
  { key: 'banChua', label: 'Bàn Chúa', shortLabel: 'Bàn Chúa' },
  { key: 'noiTienTri', label: 'Nói tiên tri', shortLabel: 'Tiên tri' },
  { key: 'nghienCuuSuSong', label: 'Đọc nghiên cứu sự sống', shortLabel: 'NC Sự Sống' },
];

export const SLIDE_DEFINITIONS: SlideDefinition[] = [
  {
    key: 'danh-sach',
    index: 1,
    title: 'Danh sách Nhân sự & Thanh niên Sinh viên',
    shortTitle: '1. Danh sách',
    subtitle: 'Đồng bộ từ app Điểm danh (Anh chị em phụng sự, Thanh niên, Sinh viên, Nhà sinh viên)',
  },
  {
    key: 'so-lieu',
    index: 2,
    title: 'Số liệu & Biến động Sinh hoạt',
    shortTitle: '2. Số liệu',
    subtitle: 'Số liệu lọc riêng lứa tuổi TNSV (≤ 35 tuổi)',
  },
  {
    key: 'su-kien',
    index: 3,
    title: 'Hoạt động & Sự kiện (Tuần – Tháng – Quý – Nửa năm – 1 năm)',
    shortTitle: '3. Sự kiện năm',
    subtitle: 'Nhịp độ sinh hoạt hàng tuần, hòa lẫn khu vực, tiệc phúc âm và kỳ hòa lẫn xa',
  },
  {
    key: 'phoi-hop',
    index: 4,
    title: 'Phối hợp Xử lý Công việc',
    shortTitle: '4. Phối hợp',
    subtitle: 'Điều phối đầu việc theo sự kiện, ban phụ trách và tiến độ thực hiện',
  },
  {
    key: 'tai-chinh',
    index: 5,
    title: 'Tài chính & Kinh phí Dự trù',
    shortTitle: '5. Tài chính',
    subtitle: 'Tổng hợp dự toán, thực chi và chênh lệch ngân sách theo từng sự kiện',
  },
  {
    key: 'muc-tieu',
    index: 6,
    title: 'Mục tiêu & Kết quả Đạt được',
    shortTitle: '6. Mục tiêu',
    subtitle: 'Đánh giá mức độ hoàn thành chỉ tiêu năm và định hướng giai đoạn tới',
  },
  {
    key: 'cham-soc',
    index: 7,
    title: 'Chăm sóc Sinh viên & Sinh hoạt Tuần',
    shortTitle: '7. Chăm sóc tuần',
    subtitle: 'Phân công ai chăm sóc ai, theo dõi 7 nội dung thuộc linh & xét thưởng đạt tiêu chí',
  },
];

export const MEMBER_GROUPS = [
  'Tổ 1',
  'Tổ 2',
  'Tổ 3',
  'Tổ 4',
  'Chưa phân tổ',
];

export const MEMBER_ROLES = [
  'Trưởng ban',
  'Phó ban',
  'Tổ trưởng',
  'Thành viên',
  'Sinh viên',
];

export const DEPARTMENTS = [
  'Âm thanh & Ánh sáng',
  'Hậu cần',
  'Đón tiếp',
  'Truyền thông',
  'Thờ phượng',
  'Kỹ thuật & Máy chiếu',
];

export const BUDGET_CATEGORIES = [
  'Địa điểm & Cơ sở vật chất',
  'Ẩm thực & Hậu cần',
  'Truyền thông & Ấn phẩm',
  'Âm thanh & Thiết bị',
  'Hỗ trợ & Quà tặng',
];

export const GOAL_CATEGORIES = [
  'Thuộc linh & Môn đệ hóa',
  'Phát triển quân số',
  'Truyền giảng & Tiếp cận',
  'Đào tạo nhân sự',
];

export const EMPTY_REPORT_DATA: ReportData = {
  metadata: {
    reportTitle: 'BÁO CÁO & TRIỂN KHAI CÔNG TÁC THANH NIÊN SINH VIÊN',
    churchName: 'Hội Thánh – Phòng Nhóm Tân Phú',
    departmentName: 'Ban Thanh Niên – Sinh Viên',
    fiscalYear: String(new Date().getFullYear()),
    preparedBy: 'Ban Điều Hành Thanh Niên Sinh Viên',
  },
  members: [],
  metrics: [],
  events: [],
  tasks: [],
  budgets: [],
  goals: [],
  careConfig: {
    weekLabel: 'Tuần hiện tại',
    minPracticesForReward: 5,
    rewardTitle: 'Phần thưởng khích lệ đạt tiêu chí tuần',
  },
  careRecords: [],
};
