import type { Member, MemberOverride, RbacUser, ReportRole } from '../types/report';

export const ROOT_ADMIN_EMAIL = 'ndpn211@gmail.com';
const RBAC_USERS_KEY = 'youth_report_rbac_users_v1';
const MEMBER_OVERRIDES_KEY = 'youth_report_member_overrides_v1';

export const ROLE_META: Record<
  ReportRole,
  { label: string; color: string; description: string }
> = {
  admin: {
    label: 'Admin (Toàn quyền)',
    color: 'red',
    description: 'Toàn quyền chỉnh sửa 5 Slide, phân quyền người dùng và duyệt Tài chính',
  },
  editor: {
    label: 'Điều hành / Phụng sự',
    color: 'blue',
    description: 'Chỉnh sửa Slide 1 (Danh sách & Chăm sóc), Slide 3 (Word/Excel) & Slide 5 (Mục tiêu)',
  },
  finance: {
    label: 'Thủ quỹ (Tài chính)',
    color: 'gold',
    description: 'Chỉnh sửa Slide 4 (Tài chính & Kinh phí dự trù), chỉ xem các slide khác',
  },
  viewer: {
    label: 'Chỉ xem (Khách)',
    color: 'default',
    description: 'Chỉ xem 5 Slide, trình chiếu và xuất báo cáo PDF/Excel',
  },
};

export interface RolePermissions {
  canEditSlide1: boolean;
  canEditSlide3: boolean;
  canEditSlide4: boolean;
  canEditSlide5: boolean;
  canManageRbac: boolean;
  canEditMetadata: boolean;
  canUseQuickEntry: boolean;
}

export function getRolePermissions(role: ReportRole): RolePermissions {
  return {
    canEditSlide1: role === 'admin' || role === 'editor',
    canEditSlide3: role === 'admin' || role === 'editor',
    canEditSlide4: role === 'admin' || role === 'finance',
    canEditSlide5: role === 'admin' || role === 'editor',
    canManageRbac: role === 'admin',
    canEditMetadata: role === 'admin',
    canUseQuickEntry: role === 'admin' || role === 'editor' || role === 'finance',
  };
}

export function loadRbacUsers(): RbacUser[] {
  try {
    const raw = window.localStorage.getItem(RBAC_USERS_KEY);
    const parsed: RbacUser[] = raw ? JSON.parse(raw) : [];
    const normalized = Array.isArray(parsed)
      ? parsed.filter((u) => u && typeof u.email === 'string')
      : [];
    const hasRoot = normalized.some(
      (u) => u.email.trim().toLowerCase() === ROOT_ADMIN_EMAIL,
    );
    if (!hasRoot) {
      normalized.unshift({
        email: ROOT_ADMIN_EMAIL,
        role: 'admin',
        displayName: 'Quản trị viên chính',
        updatedAt: new Date().toISOString(),
      });
    }
    return normalized;
  } catch {
    return [
      {
        email: ROOT_ADMIN_EMAIL,
        role: 'admin',
        displayName: 'Quản trị viên chính',
        updatedAt: new Date().toISOString(),
      },
    ];
  }
}

export function saveRbacUsers(users: RbacUser[]): void {
  try {
    window.localStorage.setItem(RBAC_USERS_KEY, JSON.stringify(users));
  } catch {
    // Ignore storage quota errors
  }
}

export function resolveUserRole(
  email: string | null | undefined,
  isAnonymous: boolean | undefined,
  rbacUsers: RbacUser[],
): ReportRole {
  if (!email || isAnonymous) return 'viewer';
  const norm = email.trim().toLowerCase();
  if (norm === ROOT_ADMIN_EMAIL) return 'admin';
  const found = rbacUsers.find((u) => u.email.trim().toLowerCase() === norm);
  return found ? found.role : 'viewer';
}

export function loadMemberOverrides(): Record<string, MemberOverride> {
  try {
    const raw = window.localStorage.getItem(MEMBER_OVERRIDES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export function saveMemberOverrides(overrides: Record<string, MemberOverride>): void {
  try {
    window.localStorage.setItem(MEMBER_OVERRIDES_KEY, JSON.stringify(overrides));
  } catch {
    // Ignore storage errors
  }
}

/**
 * Merges synced members from Diem-danh-test with local memberOverrides
 * so classifications like "Anh chị em phụng sự", role, status, and notes are never overwritten on sync.
 */
export function applyMemberOverrides(
  syncedMembers: Member[],
  overrides: Record<string, MemberOverride>,
  existingMembers: Member[],
): Member[] {
  const syncedIds = new Set(syncedMembers.map((m) => m.id));
  const merged = syncedMembers.map((m) => {
    const ov = overrides[m.id];
    return ov ? { ...m, ...ov } : m;
  });

  // Preserve any manually added members (created directly inside youth-ministry-report)
  const manualOnly = existingMembers.filter(
    (m) => !syncedIds.has(m.id) && m.id.startsWith('mem-'),
  );
  return [...manualOnly, ...merged];
}

/**
 * Extracts overrides from updated members relative to base members so edits persist across syncs.
 */
export function computeMemberOverrides(
  nextMembers: Member[],
  currentOverrides: Record<string, MemberOverride>,
): Record<string, MemberOverride> {
  const nextOverrides = { ...currentOverrides };
  nextMembers.forEach((m) => {
    // Only persist report-specific classification & role overrides for synced members;
    // keep phone, fullName, birthYear, and schoolOrJob sourced directly from Diem-danh-test.
    if (!m.id.startsWith('mem-')) {
      nextOverrides[m.id] = {
        category: m.category,
        group: m.group,
        role: m.role,
        status: m.status,
        note: m.note,
      };
    }
  });
  return nextOverrides;
}
