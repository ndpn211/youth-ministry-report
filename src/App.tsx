import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  App as AntdApp,
  Button,
  ConfigProvider,
  Drawer,
  Dropdown,
  Grid,
  Layout,
  Menu,
  Popconfirm,
  Select,
  Space,
  Tag,
  Tooltip,
  Typography,
  theme as antdTheme,
} from 'antd';
import viVN from 'antd/locale/vi_VN';
import { AnimatePresence, motion } from 'framer-motion';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  BarChart3,
  CalendarDays,
  CloudUpload,
  FileSpreadsheet,
  FileText,
  HeartHandshake,
  LogIn,
  LogOut,
  Menu as MenuIcon,
  Moon,
  MoreVertical,
  Presentation,
  Printer,
  RefreshCw,
  RotateCcw,
  Settings,
  ShieldCheck,
  Sun,
  TableProperties,
  Target,
  Users,
  Wallet,
} from 'lucide-react';
import { TnsvLogo } from './components/TnsvLogo';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MeetingMinutesView } from './components/MeetingMinutesView';
import { AgeGroupServantsPanel } from './components/AgeGroupServantsPanel';
import { SLIDE_DEFINITIONS } from './data/mockData';
import { fetchAttendanceMetrics, getAttendanceApiUrl } from './services/attendanceApi';
import {
  consumeFirebaseRedirectResult,
  DIEM_DANH_WORKSPACES,
  isEmbeddedInAppBrowser,
  signInFirebaseAnonymous,
  signInFirebaseGoogle,
  signOutFirebase,
  subscribeFirebaseAuth,
  syncFromDiemDanhFirestore,
  type DiemDanhWorkspaceFilter,
} from './services/diemDanhFirebase';
import { syncFromAttendanceApp } from './services/syncMerge';
import {
  computeMemberOverrides,
  getRolePermissions,
  loadMemberOverrides,
  loadRbacUsers,
  resolveUserRole,
  ROLE_META,
  saveMemberOverrides,
  saveRbacUsers,
} from './services/rbacStorage';
import { loadReportDataSync, reportStorage } from './services/storage';
import {
  saveReportSettingsToCloud,
  subscribeReportSettingsFromCloud,
} from './services/reportSettingsCloud';
import {
  pushCollectionBatchToCloud,
  saveMemberOverridesToCloud,
  saveRbacUsersToCloud,
  subscribeMemberOverridesFromCloud,
  subscribeRbacUsersFromCloud,
  subscribeReportWorkspaceCollection,
  syncCollectionDiffToCloud,
  type ReportWorkspaceSubcollection,
} from './services/reportDataCloud';
import type {
  AgeGroupServant,
  BudgetItem,
  CoordinationTask,
  MeetingMinute,
  Member,
  MemberOverride,
  MinistryEvent,
  MinistryGoal,
  RbacUser,
  ReportData,
  StudentCareRecord,
} from './types/report';
import { Slide1Members } from './slides/Slide1Members';
import { Slide2Metrics } from './slides/Slide2Metrics';
import { Slide3Events } from './slides/Slide3Events';
import { Slide5Finance } from './slides/Slide5Finance';
import { Slide6Goals } from './slides/Slide6Goals';
import { Slide7Care } from './slides/Slide7Care';
import { PresentationMode } from './components/PresentationMode';
import { PrintReportView } from './components/PrintReportView';
import { QuickEntryModal } from './components/QuickEntryModal';
import { RbacManagerModal } from './components/RbacManagerModal';
import { ReportSettingsModal } from './components/ReportSettingsModal';
import { exportReportToExcel, triggerPrintPDF } from './utils/export';

const { Header, Sider, Content } = Layout;
const { Text } = Typography;
const { useBreakpoint } = Grid;

const SLIDE_ICONS = [
  <Users size={17} key="1" />,
  <BarChart3 size={17} key="2" />,
  <CalendarDays size={17} key="3" />,
  <Wallet size={17} key="4" />,
  <Target size={17} key="5" />,
];

const MOBILE_SHORT_LABELS = [
  'Danh sách',
  'Số liệu',
  'Hoạt động',
  'Tài chính',
  'Mục tiêu',
];

const AppContent: React.FC<{
  isDark: boolean;
  onToggleTheme: () => void;
}> = ({ isDark, onToggleTheme }) => {
  const { message } = AntdApp.useApp();
  const screens = useBreakpoint();
  const isMobile = !screens.md;

  const [data, setData] = useState<ReportData>(() => loadReportDataSync());
  const [currentSlideIndex, setCurrentSlideIndex] = useState<number>(0);
  const [slide1SubTab, setSlide1SubTab] = useState<'members' | 'servants' | 'care'>('members');
  const [slide3SubTab, setSlide3SubTab] = useState<'events' | 'minutes'>('events');
  const [siderCollapsed, setSiderCollapsed] = useState<boolean>(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState<boolean>(false);
  const [presentationOpen, setPresentationOpen] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [quickEntryOpen, setQuickEntryOpen] = useState<boolean>(false);

  const [syncingMetrics, setSyncingMetrics] = useState<boolean>(false);
  const [apiConnected, setApiConnected] = useState<boolean>(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | undefined>(undefined);
  const [syncMessage, setSyncMessage] = useState<string | undefined>(undefined);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [workspaceId, setWorkspaceId] = useState<DiemDanhWorkspaceFilter>('all');
  const [rbacUsers, setRbacUsers] = useState<RbacUser[]>(() => loadRbacUsers());
  const [memberOverrides, setMemberOverrides] = useState<Record<string, MemberOverride>>(() =>
    loadMemberOverrides(),
  );
  const [rbacModalOpen, setRbacModalOpen] = useState<boolean>(false);

  const currentRole = resolveUserRole(
    firebaseUser?.email,
    firebaseUser?.isAnonymous,
    rbacUsers,
  );
  const permissions = getRolePermissions(currentRole);

  useEffect(() => {
    reportStorage.save(data);
  }, [data]);

  useEffect(() => {
    saveRbacUsers(rbacUsers);
  }, [rbacUsers]);

  useEffect(() => {
    saveMemberOverrides(memberOverrides);
  }, [memberOverrides]);

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    let cancelled = false;

    const initAuth = async () => {
      const { user: redirectUser, error: redirectError } =
        await consumeFirebaseRedirectResult();
      if (cancelled) return;

      if (redirectUser) {
        message.success('Đăng nhập Google thành công! Đang đồng bộ dữ liệu...');
      } else if (redirectError) {
        const code = (redirectError as { code?: string } | null)?.code ?? '';
        if (code && code !== 'auth/no-auth-event') {
          message.warning(
            `Không thể hoàn tất đăng nhập chuyển hướng (${code}). Hãy thử mở bằng Chrome/Safari.`,
            6,
          );
        }
      }

      unsubscribe = subscribeFirebaseAuth((user) => {
        if (!user && !redirectUser) {
          void signInFirebaseAnonymous().catch(() => {});
        }
        setFirebaseUser(user);
      });
    };

    void initAuth();

    return () => {
      cancelled = true;
      if (unsubscribe) unsubscribe();
    };
  }, [message]);

  // Realtime sync of shared report settings (metadata, careConfig) from Firestore
  useEffect(() => {
    if (!firebaseUser) return;
    const unsubscribe = subscribeReportSettingsFromCloud((remote) => {
      if (!remote) return;
      setData((prev) => ({
        ...prev,
        metadata: remote.metadata ? { ...prev.metadata, ...remote.metadata } : prev.metadata,
        careConfig: remote.careConfig
          ? { ...prev.careConfig, ...remote.careConfig }
          : prev.careConfig,
      }));
    });
    return () => unsubscribe();
  }, [firebaseUser?.uid]);

  const dataRef = useRef(data);
  dataRef.current = data;
  const memberOverridesRef = useRef(memberOverrides);
  memberOverridesRef.current = memberOverrides;
  const rbacUsersRef = useRef(rbacUsers);
  rbacUsersRef.current = rbacUsers;
  const migratedCollectionsRef = useRef<Set<string>>(new Set());

  const syncReportCollection = useCallback(
    <T extends { id: string }>(
      subcol: ReportWorkspaceSubcollection,
      prevItems: T[],
      nextItems: T[],
    ) => {
      if (!firebaseUser) return;
      void syncCollectionDiffToCloud(subcol, prevItems, nextItems).catch((err) => {
        const errMsg = err instanceof Error ? err.message : String(err);
        message.warning(
          `Đã lưu tạm trên thiết bị, nhưng chưa đồng bộ được lên cloud (${errMsg}).`,
          5,
        );
      });
    },
    [firebaseUser, message],
  );

  // Realtime sync of workspace collections (events, tasks, meetingMinutes, ageGroupServants, budgets, goals, manualMembers, careRecords)
  useEffect(() => {
    if (!firebaseUser) return;
    const isAdminUser = currentRole === 'admin';
    const unsubs: Array<() => void> = [];

    const handleMigrationOrSet = <T extends { id: string }>(
      subcol: ReportWorkspaceSubcollection,
      remoteItems: T[],
      isEmpty: boolean,
      getLocalItems: () => T[],
      applyRemote: (items: T[]) => void,
    ) => {
      if (isEmpty && isAdminUser && !migratedCollectionsRef.current.has(subcol)) {
        const localItems = getLocalItems();
        if (localItems.length > 0) {
          migratedCollectionsRef.current.add(subcol);
          void pushCollectionBatchToCloud(subcol, localItems).catch(() => {});
          return;
        }
      }
      applyRemote(remoteItems);
    };

    unsubs.push(
      subscribeReportWorkspaceCollection<MinistryEvent>('events', (items, isEmpty) => {
        handleMigrationOrSet(
          'events',
          items,
          isEmpty,
          () => dataRef.current.events || [],
          (remote) => setData((prev) => ({ ...prev, events: remote })),
        );
      }),
    );

    unsubs.push(
      subscribeReportWorkspaceCollection<CoordinationTask>('tasks', (items, isEmpty) => {
        handleMigrationOrSet(
          'tasks',
          items,
          isEmpty,
          () => dataRef.current.tasks || [],
          (remote) => setData((prev) => ({ ...prev, tasks: remote })),
        );
      }),
    );

    unsubs.push(
      subscribeReportWorkspaceCollection<MeetingMinute>('meetingMinutes', (items, isEmpty) => {
        handleMigrationOrSet(
          'meetingMinutes',
          items,
          isEmpty,
          () => dataRef.current.meetingMinutes || [],
          (remote) =>
            setData((prev) => ({
              ...prev,
              meetingMinutes: [...remote].sort((a, b) =>
                (b.meetingDate || '').localeCompare(a.meetingDate || ''),
              ),
            })),
        );
      }),
    );

    unsubs.push(
      subscribeReportWorkspaceCollection<AgeGroupServant>('ageGroupServants', (items, isEmpty) => {
        handleMigrationOrSet(
          'ageGroupServants',
          items,
          isEmpty,
          () => dataRef.current.ageGroupServants || [],
          (remote) => setData((prev) => ({ ...prev, ageGroupServants: remote })),
        );
      }),
    );

    unsubs.push(
      subscribeReportWorkspaceCollection<BudgetItem>('budgets', (items, isEmpty) => {
        handleMigrationOrSet(
          'budgets',
          items,
          isEmpty,
          () => dataRef.current.budgets || [],
          (remote) => setData((prev) => ({ ...prev, budgets: remote })),
        );
      }),
    );

    unsubs.push(
      subscribeReportWorkspaceCollection<MinistryGoal>('goals', (items, isEmpty) => {
        handleMigrationOrSet(
          'goals',
          items,
          isEmpty,
          () => dataRef.current.goals || [],
          (remote) => setData((prev) => ({ ...prev, goals: remote })),
        );
      }),
    );

    unsubs.push(
      subscribeReportWorkspaceCollection<Member>('manualMembers', (items, isEmpty) => {
        handleMigrationOrSet(
          'manualMembers',
          items,
          isEmpty,
          () =>
            (dataRef.current.members || []).filter(
              (m) => m.isManual || m.id.startsWith('mem-'),
            ),
          (remoteManual) =>
            setData((prev) => {
              const syncedOnly = prev.members.filter(
                (m) => !m.isManual && !m.id.startsWith('mem-'),
              );
              return { ...prev, members: [...remoteManual, ...syncedOnly] };
            }),
        );
      }),
    );

    unsubs.push(
      subscribeReportWorkspaceCollection<StudentCareRecord>('careRecords', (items, isEmpty) => {
        handleMigrationOrSet(
          'careRecords',
          items,
          isEmpty,
          () => dataRef.current.careRecords || [],
          (remote) => {
            if (remote.length > 0) {
              setData((prev) => ({ ...prev, careRecords: remote }));
            }
          },
        );
      }),
    );

    unsubs.push(
      subscribeMemberOverridesFromCloud((remoteOverrides, isEmpty) => {
        if (isEmpty && isAdminUser && !migratedCollectionsRef.current.has('member_overrides')) {
          const localOv = memberOverridesRef.current;
          if (Object.keys(localOv).length > 0) {
            migratedCollectionsRef.current.add('member_overrides');
            void saveMemberOverridesToCloud(localOv).catch(() => {});
            return;
          }
        }
        if (!isEmpty) {
          setMemberOverrides(remoteOverrides);
          setData((prev) => ({
            ...prev,
            members: prev.members.map((m) => {
              const ov = remoteOverrides[m.id];
              return ov?.category ? { ...m, category: ov.category } : m;
            }),
          }));
        }
      }),
    );

    unsubs.push(
      subscribeRbacUsersFromCloud((remoteUsers, isEmpty) => {
        if (isEmpty && isAdminUser && !migratedCollectionsRef.current.has('rbac_users')) {
          const localUsers = rbacUsersRef.current;
          if (localUsers.length > 0) {
            migratedCollectionsRef.current.add('rbac_users');
            void saveRbacUsersToCloud(localUsers).catch(() => {});
            return;
          }
        }
        if (!isEmpty && remoteUsers.length > 0) {
          setRbacUsers(remoteUsers);
        }
      }),
    );

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [firebaseUser?.uid, currentRole]);

  const handleSyncData = useCallback(
    async (silent = false, targetWs: DiemDanhWorkspaceFilter = workspaceId) => {
      setSyncingMetrics(true);
      try {
        if (firebaseUser) {
          const payload = await syncFromDiemDanhFirestore(targetWs);
          setApiConnected(true);
          setLastSyncedAt(payload.syncedAt);
          setSyncMessage(undefined);
          setData((prev) => syncFromAttendanceApp(payload, prev, memberOverrides));
          if (!silent) {
            message.success(
              `Đã đồng bộ ${payload.members.length} thành viên từ ${payload.syncedWorkspaces.length} Phòng Nhóm (đã giữ nguyên phân loại cục bộ)`,
            );
          }
        } else if (getAttendanceApiUrl()) {
          const result = await fetchAttendanceMetrics();
          if (result.connected && result.metrics) {
            setApiConnected(true);
            setLastSyncedAt(result.syncedAt);
            setSyncMessage(undefined);
            setData((prev) => ({ ...prev, metrics: result.metrics! }));
            if (!silent) message.success('Đã đồng bộ số liệu từ API điểm danh');
          } else {
            setApiConnected(false);
            setSyncMessage(result.errorMessage || 'Chưa kết nối API điểm danh');
            if (!silent) message.warning(result.errorMessage || 'Chưa kết nối API điểm danh');
          }
        } else {
          await signInFirebaseAnonymous();
        }
      } catch (err) {
        const isPerm =
          err instanceof Error && err.message.toLowerCase().includes('permission');
        if (isPerm && firebaseUser && !firebaseUser.isAnonymous) {
          const blockedEmail = firebaseUser.email || 'Google';
          try {
            await signInFirebaseAnonymous();
            message.warning(
              `Tài khoản ${blockedEmail} chưa được cấp quyền riêng — đã tự chuyển sang Chế độ Chỉ xem để đồng bộ dữ liệu!`,
              6,
            );
            return;
          } catch {
            // Fall through to error message
          }
        }
        setApiConnected(false);
        const errCode = (err as { code?: string } | null)?.code || '';
        const errRaw = err instanceof Error ? err.message : String(err);
        const errMsg = isPerm
          ? `Tài khoản ${firebaseUser?.email || ''} chưa được cấp quyền đọc dữ liệu trên app Diem-danh-test`
          : `Không thể đồng bộ dữ liệu từ Firebase Firestore${errCode ? ` (${errCode})` : ''}: ${errRaw}`;
        setSyncMessage(errMsg);
        if (!silent) message.error(errMsg, 6);
      } finally {
        setSyncingMetrics(false);
      }
    },
    [firebaseUser, workspaceId, message],
  );

  useEffect(() => {
    if (firebaseUser || getAttendanceApiUrl()) {
      void handleSyncData(true, workspaceId);
    }
  }, [firebaseUser, workspaceId, handleSyncData]);

  const handleSignInGoogle = async () => {
    if (isEmbeddedInAppBrowser()) {
      message.warning(
        'Trình duyệt trong Zalo/Facebook chặn đăng nhập Google. Vui lòng bấm nút "⋮" ở góc trên và chọn "Mở bằng trình duyệt" (Chrome / Safari) rồi đăng nhập lại nhé!',
        8,
      );
      return;
    }
    try {
      const user = await signInFirebaseGoogle();
      if (user) {
        message.success('Đăng nhập Google thành công! Đang đồng bộ dữ liệu...');
      }
    } catch (err) {
      const code = (err as { code?: string } | null)?.code ?? '';
      if (code === 'auth/unauthorized-domain') {
        message.error(
          `Tên miền "${window.location.hostname}" chưa được cấp phép trong Firebase Authorized Domains.`,
          6,
        );
      } else if (code === 'auth/popup-closed-by-user') {
        message.warning('Bạn đã đóng cửa sổ đăng nhập Google.');
      } else {
        message.error(
          `Đăng nhập Google thất bại${code ? ` (${code})` : ''}. Nếu đang dùng Zalo/App, hãy mở bằng Chrome hoặc Safari.`,
          6,
        );
      }
    }
  };

  const handleSignOut = async () => {
    await signOutFirebase();
    setApiConnected(false);
    message.info('Đã đăng xuất tài khoản Google');
  };

  const enterPresentation = useCallback(() => {
    setPresentationOpen(true);
    try {
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    } catch {
      // Ignore fullscreen API restrictions in embedded views
    }
  }, []);

  const exitPresentation = useCallback(() => {
    setPresentationOpen(false);
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    } catch {
      // Ignore
    }
  }, []);

  useEffect(() => {
    if (!presentationOpen) return;
    let enteredFullscreen = Boolean(document.fullscreenElement);
    const onFsChange = () => {
      if (document.fullscreenElement) {
        enteredFullscreen = true;
      } else if (enteredFullscreen) {
        setPresentationOpen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, [presentationOpen]);

  const handleResetData = async () => {
    const fresh = await reportStorage.reset();
    setData(fresh);
    message.success('Đã xóa toàn bộ dữ liệu cục bộ');
  };

  const handlePushLocalToCloud = async () => {
    if (!firebaseUser) {
      message.warning('Vui lòng đăng nhập tài khoản Admin trước khi đồng bộ lên Cloud.');
      return;
    }
    const curr = dataRef.current;
    const hide = message.loading('Đang đẩy toàn bộ dữ liệu lên Cloud...', 0);
    try {
      const manualMembers = (curr.members || []).filter(
        (m) => m.isManual || m.id.startsWith('mem-'),
      );
      await Promise.all([
        saveReportSettingsToCloud({
          metadata: curr.metadata,
          careConfig: curr.careConfig,
          updatedBy: firebaseUser.email || 'admin',
        }),
        pushCollectionBatchToCloud('events', curr.events || []),
        pushCollectionBatchToCloud('tasks', curr.tasks || []),
        pushCollectionBatchToCloud('meetingMinutes', curr.meetingMinutes || []),
        pushCollectionBatchToCloud('ageGroupServants', curr.ageGroupServants || []),
        pushCollectionBatchToCloud('budgets', curr.budgets || []),
        pushCollectionBatchToCloud('goals', curr.goals || []),
        pushCollectionBatchToCloud('manualMembers', manualMembers),
        pushCollectionBatchToCloud('careRecords', curr.careRecords || []),
        saveMemberOverridesToCloud(memberOverridesRef.current),
        saveRbacUsersToCloud(rbacUsersRef.current),
      ]);
      hide();
      message.success('Đã đẩy toàn bộ dữ liệu lên Cloud thành công! Các thiết bị khác sẽ tự cập nhật.');
    } catch (err) {
      hide();
      const errMsg = err instanceof Error ? err.message : String(err);
      message.error(`Không thể đẩy dữ liệu lên Cloud: ${errMsg}`, 6);
    }
  };

  const handleExportExcel = () => {
    exportReportToExcel(data);
    message.success('Đã xuất file Excel (7 sheets) thành công');
  };

  const handlePrintPDF = () => {
    triggerPrintPDF();
  };

  const renderSlide = (index: number, isPresentation: boolean) => {
    switch (index) {
      case 0:
        return (
          <div>
            <div
              style={{
                marginBottom: 12,
                padding: '8px 12px',
                borderRadius: 20,
                background: 'var(--surface-bg)',
                boxShadow: 'var(--shadow-card)',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <Space wrap size={8}>
                <Button
                  size="middle"
                  type={slide1SubTab === 'members' ? 'primary' : 'text'}
                  icon={<Users size={15} />}
                  onClick={() => setSlide1SubTab('members')}
                  style={{ fontWeight: 600 }}
                >
                  Danh sách ({data.members.length})
                </Button>
                <Button
                  size="middle"
                  type={slide1SubTab === 'servants' ? 'primary' : 'text'}
                  icon={<ShieldCheck size={15} />}
                  onClick={() => setSlide1SubTab('servants')}
                  style={{ fontWeight: 600 }}
                >
                  Người phụng sự lứa tuổi ({(data.ageGroupServants || []).length})
                </Button>
                <Button
                  size="middle"
                  type={slide1SubTab === 'care' ? 'primary' : 'text'}
                  icon={<HeartHandshake size={15} />}
                  onClick={() => setSlide1SubTab('care')}
                  style={{ fontWeight: 600 }}
                >
                  Chăm sóc tuần ({data.careRecords.length})
                </Button>
              </Space>
              {!isMobile && (
                <Text type="secondary" style={{ fontSize: 13 }}>
                  Chỉ đồng bộ 3 nhóm: Thanh niên • Sinh viên • Gia đình trẻ (không ghi đè)
                </Text>
              )}
            </div>
            {slide1SubTab === 'members' ? (
              <Slide1Members
                members={data.members}
                onChange={(members) => {
                  const nextOv = computeMemberOverrides(members, memberOverridesRef.current);
                  setMemberOverrides(nextOv);
                  if (firebaseUser) {
                    void saveMemberOverridesToCloud(nextOv).catch(() => {});
                  }
                  const prevManual = (dataRef.current.members || []).filter(
                    (m) => m.isManual || m.id.startsWith('mem-'),
                  );
                  const nextManual = members.filter(
                    (m) => m.isManual || m.id.startsWith('mem-'),
                  );
                  syncReportCollection('manualMembers', prevManual, nextManual);
                  setData((prev) => ({ ...prev, members }));
                }}
                isPresentation={isPresentation || !permissions.canEditSlide1}
              />
            ) : slide1SubTab === 'servants' ? (
              <AgeGroupServantsPanel
                servants={data.ageGroupServants || []}
                members={data.members}
                onChange={(ageGroupServants) => {
                  syncReportCollection(
                    'ageGroupServants',
                    dataRef.current.ageGroupServants || [],
                    ageGroupServants,
                  );
                  setData((prev) => ({ ...prev, ageGroupServants }));
                }}
                isPresentation={isPresentation || !permissions.canEditSlide1}
              />
            ) : (
              <Slide7Care
                careRecords={data.careRecords}
                careConfig={data.careConfig}
                members={data.members}
                onChangeRecords={(careRecords) => {
                  syncReportCollection(
                    'careRecords',
                    dataRef.current.careRecords || [],
                    careRecords,
                  );
                  setData((prev) => ({ ...prev, careRecords }));
                }}
                onChangeConfig={(careConfig) => {
                  setData((prev) => ({ ...prev, careConfig }));
                  if (firebaseUser) {
                    void saveReportSettingsToCloud({
                      careConfig,
                      updatedBy: firebaseUser.email || 'admin',
                    }).catch(() => {});
                  }
                }}
                isPresentation={isPresentation || !permissions.canEditSlide1}
              />
            )}
          </div>
        );
      case 1:
        return (
          <Slide2Metrics
            metrics={data.metrics}
            members={data.members}
            weekLabel={data.careConfig.weekLabel}
            syncing={syncingMetrics}
            apiConnected={apiConnected}
            needsAuth={!firebaseUser && !getAttendanceApiUrl()}
            lastSyncedAt={lastSyncedAt}
            syncMessage={syncMessage}
            onSync={() => void handleSyncData(false, workspaceId)}
            onSignIn={() => void handleSignInGoogle()}
            isPresentation={isPresentation}
          />
        );
      case 2:
        return (
          <div>
            <div
              style={{
                marginBottom: 12,
                padding: '8px 12px',
                borderRadius: 20,
                background: 'var(--surface-bg)',
                boxShadow: 'var(--shadow-card)',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <Space wrap size={8}>
                <Button
                  size="middle"
                  type={slide3SubTab === 'events' ? 'primary' : 'text'}
                  icon={<CalendarDays size={15} />}
                  onClick={() => setSlide3SubTab('events')}
                  style={{ fontWeight: 600 }}
                >
                  Hoạt động & Phối hợp ({data.events.length})
                </Button>
                <Button
                  size="middle"
                  type={slide3SubTab === 'minutes' ? 'primary' : 'text'}
                  icon={<FileText size={15} />}
                  onClick={() => setSlide3SubTab('minutes')}
                  style={{ fontWeight: 600 }}
                >
                  Biên bản họp ({(data.meetingMinutes || []).length})
                </Button>
              </Space>
              {!isMobile && (
                <Text type="secondary" style={{ fontSize: 13 }}>
                  Bấm vào từng sự kiện hoặc biên bản để mở chi tiết
                </Text>
              )}
            </div>
            {slide3SubTab === 'events' ? (
              <Slide3Events
                events={data.events}
            tasks={data.tasks}
            budgets={data.budgets}
            onChangeEvents={(events) => {
              syncReportCollection('events', dataRef.current.events || [], events);
              setData((prev) => ({ ...prev, events }));
            }}
            onChangeTasks={(tasks) => {
              syncReportCollection('tasks', dataRef.current.tasks || [], tasks);
              setData((prev) => ({ ...prev, tasks }));
            }}
            onSaveWorkspace={(updatedEvent, updatedEventTasks) => {
              const prev = dataRef.current;
              const nextEvents = prev.events.map((e) =>
                e.id === updatedEvent.id ? updatedEvent : e,
              );
              const otherTasks = prev.tasks.filter((t) => t.eventId !== updatedEvent.id);
              const nextTasks = [...otherTasks, ...updatedEventTasks];

              // Auto-aggregate financial rows from event spreadsheet into Slide 4 (budgets)
              const manualBudgets = prev.budgets.filter(
                (b) => !(b.eventId === updatedEvent.id && b.linkedTaskId),
              );
              const syncedBudgets = updatedEventTasks
                .filter(
                  (t) =>
                    (t.quantity ?? 1) * (t.unitPrice ?? 0) > 0 ||
                    (t.actualAmount ?? 0) > 0,
                )
                .map((t) => {
                  const est = (t.quantity ?? 1) * (t.unitPrice ?? 0);
                  const act = t.actualAmount ?? 0;
                  return {
                    id: `bdg-sync-${t.id}`,
                    eventId: updatedEvent.id,
                    linkedTaskId: t.id,
                    itemName: t.title || 'Khoản chi hoạt động',
                    category: t.department || 'Ẩm thực & Hậu cần',
                    estimatedAmount: est,
                    actualAmount: act,
                    status: (act >= est && est > 0
                      ? 'Đã quyết toán'
                      : act > 0
                      ? 'Đang chi'
                      : 'Chưa chi') as 'Đã quyết toán' | 'Đang chi' | 'Chưa chi',
                    note: t.note,
                  };
                });
              const nextBudgets = [...manualBudgets, ...syncedBudgets];

              // Auto-aggregate task completion % into Slide 5 (goals)
              const totalTasksCount = nextTasks.length;
              const doneTasksCount = nextTasks.filter((t) => t.status === 'Hoàn thành').length;
              const completionPct =
                totalTasksCount > 0
                  ? Math.round((doneTasksCount / totalTasksCount) * 100)
                  : 0;
              const autoGoalId = 'goal-auto-tasks';
              const hasAutoGoal = prev.goals.some((g) => g.id === autoGoalId);
              const autoGoal = {
                id: autoGoalId,
                title: 'Tiến độ hoàn thành đầu việc các hoạt động',
                category: 'Đào tạo nhân sự',
                unit: '%',
                targetValue: 100,
                actualValue: completionPct,
                note: `Tổng hợp tự động: ${doneTasksCount}/${totalTasksCount} đầu việc đã hoàn thành`,
              };
              const nextGoals = hasAutoGoal
                ? prev.goals.map((g) => (g.id === autoGoalId ? autoGoal : g))
                : [autoGoal, ...prev.goals];

              syncReportCollection('events', prev.events || [], nextEvents);
              syncReportCollection('tasks', prev.tasks || [], nextTasks);
              syncReportCollection('budgets', prev.budgets || [], nextBudgets);
              syncReportCollection('goals', prev.goals || [], nextGoals);

              setData((curr) => ({
                ...curr,
                events: nextEvents,
                tasks: nextTasks,
                budgets: nextBudgets,
                goals: nextGoals,
              }));
            }}
            isPresentation={isPresentation || !permissions.canEditSlide3}
          />
            ) : (
              <MeetingMinutesView
                minutes={data.meetingMinutes || []}
                members={data.members}
                metrics={data.metrics}
                weekLabel={data.careConfig.weekLabel}
                metadata={data.metadata}
                onChange={(meetingMinutes) => {
                  syncReportCollection(
                    'meetingMinutes',
                    dataRef.current.meetingMinutes || [],
                    meetingMinutes,
                  );
                  setData((prev) => ({ ...prev, meetingMinutes }));
                }}
                isPresentation={isPresentation || !permissions.canEditSlide3}
              />
            )}
          </div>
        );
      case 3:
        return (
          <Slide5Finance
            budgets={data.budgets}
            events={data.events}
            onChange={(budgets) => {
              syncReportCollection('budgets', dataRef.current.budgets || [], budgets);
              setData((prev) => ({ ...prev, budgets }));
            }}
            isPresentation={isPresentation || !permissions.canEditSlide4}
          />
        );
      case 4:
        return (
          <Slide6Goals
            goals={data.goals}
            onChange={(goals) => {
              syncReportCollection('goals', dataRef.current.goals || [], goals);
              setData((prev) => ({ ...prev, goals }));
            }}
            isPresentation={isPresentation || !permissions.canEditSlide5}
          />
        );
      default:
        return null;
    }
  };

  const menuItems = SLIDE_DEFINITIONS.map((slide, idx) => ({
    key: String(idx),
    icon: SLIDE_ICONS[idx],
    label: slide.shortTitle,
  }));

  return (
    <>
      <Layout style={{ minHeight: '100vh', background: 'var(--app-bg)' }} className="no-print">
        {/* Desktop Sidebar */}
        {!isMobile && (
          <Sider
            collapsible
            collapsed={siderCollapsed}
            onCollapse={setSiderCollapsed}
            width={240}
            theme={isDark ? 'dark' : 'light'}
            style={{
              borderRight: '1px solid var(--border-subtle)',
              background: 'var(--surface-bg)',
            }}
          >
            <div
              style={{
                padding: siderCollapsed ? '18px 8px' : '18px 18px 14px',
                borderBottom: '1px solid var(--border-subtle)',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <TnsvLogo size={36} />
              {!siderCollapsed && (
                <div style={{ overflow: 'hidden' }}>
                  <div
                    style={{
                      fontWeight: 800,
                      fontSize: 13.5,
                      whiteSpace: 'nowrap',
                      textOverflow: 'ellipsis',
                      overflow: 'hidden',
                    }}
                  >
                    {data.metadata.departmentName}
                  </div>
                  <Text type="secondary" style={{ fontSize: 11 }} ellipsis>
                    {data.metadata.churchName}
                  </Text>
                </div>
              )}
            </div>

            <Menu
              mode="inline"
              selectedKeys={[String(currentSlideIndex)]}
              items={menuItems}
              onClick={({ key }) => setCurrentSlideIndex(Number(key))}
              style={{
                borderInlineEnd: 'none',
                padding: '10px 8px',
                background: 'transparent',
              }}
            />

            <div
              style={{
                padding: '12px',
                borderTop: '1px solid var(--border-subtle)',
                marginTop: 8,
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              {!siderCollapsed && (
                <>
                  <Tag
                    color={ROLE_META[currentRole].color}
                    style={{ margin: '0 0 2px 0', textAlign: 'center', borderRadius: 8 }}
                  >
                    {ROLE_META[currentRole].label}
                  </Tag>
                  <Select
                    size="small"
                    value={workspaceId}
                    onChange={(val) => setWorkspaceId(val)}
                    options={DIEM_DANH_WORKSPACES.map((w) => ({
                      label: w.label,
                      value: w.id,
                    }))}
                    style={{ width: '100%', marginBottom: 4 }}
                  />
                </>
              )}
              {firebaseUser && !firebaseUser.isAnonymous ? (
                <Button
                  block
                  size="small"
                  icon={<LogOut size={14} />}
                  onClick={() => void handleSignOut()}
                  style={{ justifyContent: siderCollapsed ? 'center' : 'flex-start' }}
                >
                  {!siderCollapsed && (firebaseUser.email?.split('@')[0] || 'Đăng xuất')}
                </Button>
              ) : (
                <Button
                  block
                  type="primary"
                  ghost
                  size="small"
                  icon={<LogIn size={14} />}
                  onClick={() => void handleSignInGoogle()}
                  style={{ justifyContent: siderCollapsed ? 'center' : 'flex-start' }}
                >
                  {!siderCollapsed && 'Đăng nhập Google'}
                </Button>
              )}
              {permissions.canManageRbac && (
                <Button
                  block
                  size="small"
                  icon={<ShieldCheck size={14} />}
                  onClick={() => setRbacModalOpen(true)}
                  style={{ justifyContent: siderCollapsed ? 'center' : 'flex-start' }}
                >
                  {!siderCollapsed && 'Quản lý phân quyền'}
                </Button>
              )}
              {permissions.canEditMetadata && (
                <Button
                  block
                  icon={<Settings size={15} />}
                  onClick={() => setSettingsOpen(true)}
                  style={{ justifyContent: siderCollapsed ? 'center' : 'flex-start' }}
                >
                  {!siderCollapsed && 'Thông tin báo cáo'}
                </Button>
              )}
              {permissions.canManageRbac && (
                <Popconfirm
                  title="Đẩy toàn bộ dữ liệu trên máy này lên Cloud?"
                  description="Dùng khi bạn vừa nhập dữ liệu cũ trên trình duyệt này và muốn đồng bộ sang các thiết bị khác."
                  okText="Đẩy lên Cloud"
                  cancelText="Hủy"
                  onConfirm={handlePushLocalToCloud}
                >
                  <Button
                    block
                    size="small"
                    icon={<CloudUpload size={14} />}
                    style={{ justifyContent: siderCollapsed ? 'center' : 'flex-start' }}
                  >
                    {!siderCollapsed && 'Đẩy dữ liệu lên Cloud'}
                  </Button>
                </Popconfirm>
              )}
              {permissions.canManageRbac && (
                <Popconfirm
                  title="Xóa toàn bộ dữ liệu cục bộ?"
                  description="Dữ liệu hiện tại trên trình duyệt sẽ được làm trống."
                  okText="Xóa"
                  cancelText="Hủy"
                  onConfirm={handleResetData}
                >
                  <Button
                    block
                    danger
                    type="text"
                    icon={<RotateCcw size={15} />}
                    style={{ justifyContent: siderCollapsed ? 'center' : 'flex-start' }}
                  >
                    {!siderCollapsed && 'Xóa dữ liệu cục bộ'}
                  </Button>
                </Popconfirm>
              )}
            </div>
          </Sider>
        )}

        <Layout style={{ background: 'var(--app-bg)' }}>
          {/* Top Header */}
          <Header
            style={{
              background: 'var(--surface-bg)',
              borderBottom: '1px solid var(--border-subtle)',
              padding: isMobile ? '0 12px' : '0 20px',
              height: 58,
              lineHeight: '58px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              position: 'sticky',
              top: 0,
              zIndex: 800,
            }}
          >
            <Space size={10} style={{ overflow: 'hidden' }}>
              {isMobile && (
                <>
                  <Button
                    type="text"
                    icon={<MenuIcon size={20} />}
                    onClick={() => setMobileDrawerOpen(true)}
                  />
                  <TnsvLogo size={28} />
                </>
              )}
              <div style={{ lineHeight: 1.25, overflow: 'hidden' }}>
                <div
                  style={{
                    fontWeight: 700,
                    fontSize: isMobile ? 13.5 : 15,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {data.metadata.reportTitle}
                </div>
                {!isMobile && (
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    {data.metadata.churchName} • Năm {data.metadata.fiscalYear}
                  </Text>
                )}
              </div>
            </Space>

            <Space size={8}>
              <Tooltip title={isDark ? 'Chuyển giao diện Sáng' : 'Chuyển giao diện Tối'}>
                <Button
                  shape="circle"
                  icon={isDark ? <Sun size={16} /> : <Moon size={16} />}
                  onClick={onToggleTheme}
                />
              </Tooltip>

              {!isMobile ? (
                <>
                  <Button
                    icon={<RefreshCw size={15} className={syncingMetrics ? 'animate-spin' : ''} />}
                    loading={syncingMetrics}
                    onClick={() =>
                      firebaseUser && !firebaseUser.isAnonymous
                        ? void handleSyncData(false, workspaceId)
                        : void handleSignInGoogle()
                    }
                  >
                    {firebaseUser && !firebaseUser.isAnonymous
                      ? 'Đồng bộ dữ liệu'
                      : 'Đăng nhập & Đồng bộ'}
                  </Button>
                  {permissions.canUseQuickEntry && (
                    <Button
                      icon={<TableProperties size={16} />}
                      onClick={() => setQuickEntryOpen(true)}
                    >
                      Nhập liệu nhanh
                    </Button>
                  )}
                  <Button icon={<FileSpreadsheet size={16} />} onClick={handleExportExcel}>
                    Xuất Excel
                  </Button>
                  <Button icon={<Printer size={16} />} onClick={handlePrintPDF}>
                    Xuất PDF
                  </Button>
                </>
              ) : (
                <Dropdown
                  menu={{
                    items: [
                      {
                        key: 'sync-data',
                        icon: <RefreshCw size={15} />,
                        label:
                          firebaseUser && !firebaseUser.isAnonymous
                            ? 'Đồng bộ dữ liệu'
                            : 'Đăng nhập Google & Đồng bộ',
                        onClick: () =>
                          firebaseUser && !firebaseUser.isAnonymous
                            ? void handleSyncData(false, workspaceId)
                            : void handleSignInGoogle(),
                      },
                      ...(permissions.canUseQuickEntry
                        ? [
                            {
                              key: 'quick-entry',
                              icon: <TableProperties size={15} />,
                              label: 'Nhập liệu nhanh (Bảng Excel)',
                              onClick: () => setQuickEntryOpen(true),
                            },
                          ]
                        : []),
                      ...(permissions.canManageRbac
                        ? [
                            {
                              key: 'rbac',
                              icon: <ShieldCheck size={15} />,
                              label: 'Quản lý phân quyền',
                              onClick: () => setRbacModalOpen(true),
                            },
                          ]
                        : []),
                      {
                        key: 'excel',
                        icon: <FileSpreadsheet size={15} />,
                        label: 'Xuất Excel (.xlsx)',
                        onClick: handleExportExcel,
                      },
                      {
                        key: 'pdf',
                        icon: <Printer size={15} />,
                        label: 'Xuất PDF (A4 Ngang)',
                        onClick: handlePrintPDF,
                      },
                      ...(permissions.canEditMetadata
                        ? [
                            {
                              key: 'settings',
                              icon: <Settings size={15} />,
                              label: 'Thông tin báo cáo',
                              onClick: () => setSettingsOpen(true),
                            },
                          ]
                        : []),
                    ],
                  }}
                >
                  <Button icon={<MoreVertical size={16} />} />
                </Dropdown>
              )}

              <Button
                type="primary"
                icon={<Presentation size={16} />}
                onClick={enterPresentation}
                style={{ fontWeight: 600 }}
              >
                {isMobile ? 'Chiếu' : 'Trình chiếu'}
              </Button>
            </Space>
          </Header>

          {/* Main Content Area */}
          <Content
            style={{
              padding: isMobile ? '12px 10px 84px' : '14px 20px 24px',
              width: '100%',
            }}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={currentSlideIndex}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
              >
                {renderSlide(currentSlideIndex, false)}
              </motion.div>
            </AnimatePresence>
          </Content>
        </Layout>
      </Layout>

      {/* Mobile Bottom Tab Bar */}
      {isMobile && !presentationOpen && (
        <nav className="mobile-bottom-nav no-print" aria-label="Điều hướng slide">
          {SLIDE_DEFINITIONS.map((slide, idx) => (
            <button
              key={slide.key}
              type="button"
              className={`mobile-bottom-nav-item ${currentSlideIndex === idx ? 'active' : ''}`}
              onClick={() => setCurrentSlideIndex(idx)}
            >
              {SLIDE_ICONS[idx]}
              <span>{MOBILE_SHORT_LABELS[idx]}</span>
            </button>
          ))}
        </nav>
      )}

      {/* Mobile Navigation Drawer */}
      <Drawer
        title="Menu Công tác Thanh niên"
        placement="left"
        open={mobileDrawerOpen}
        onClose={() => setMobileDrawerOpen(false)}
        width={260}
      >
        <Menu
          mode="inline"
          selectedKeys={[String(currentSlideIndex)]}
          items={menuItems}
          onClick={({ key }) => {
            setCurrentSlideIndex(Number(key));
            setMobileDrawerOpen(false);
          }}
          style={{ borderInlineEnd: 'none' }}
        />
        <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <Tag
            color={ROLE_META[currentRole].color}
            style={{ margin: 0, textAlign: 'center', borderRadius: 8 }}
          >
            {ROLE_META[currentRole].label}
          </Tag>
          <Select
            size="small"
            value={workspaceId}
            onChange={(val) => setWorkspaceId(val)}
            options={DIEM_DANH_WORKSPACES.map((w) => ({
              label: w.label,
              value: w.id,
            }))}
            style={{ width: '100%' }}
          />
          {firebaseUser && !firebaseUser.isAnonymous ? (
            <Button
              block
              size="small"
              icon={<LogOut size={14} />}
              onClick={() => {
                setMobileDrawerOpen(false);
                void handleSignOut();
              }}
            >
              {firebaseUser.email?.split('@')[0] || 'Đăng xuất'}
            </Button>
          ) : (
            <Button
              block
              type="primary"
              ghost
              size="small"
              icon={<LogIn size={14} />}
              onClick={() => {
                setMobileDrawerOpen(false);
                void handleSignInGoogle();
              }}
            >
              Đăng nhập Google
            </Button>
          )}
          {permissions.canManageRbac && (
            <Button
              block
              size="small"
              icon={<ShieldCheck size={14} />}
              onClick={() => {
                setMobileDrawerOpen(false);
                setRbacModalOpen(true);
              }}
            >
              Quản lý phân quyền
            </Button>
          )}
          {permissions.canEditMetadata && (
            <Button
              block
              icon={<Settings size={15} />}
              onClick={() => {
                setMobileDrawerOpen(false);
                setSettingsOpen(true);
              }}
            >
              Thông tin báo cáo
            </Button>
          )}
          {permissions.canManageRbac && (
            <Popconfirm
              title="Đẩy toàn bộ dữ liệu trên máy này lên Cloud?"
              description="Dùng khi bạn muốn đồng bộ dữ liệu cục bộ hiện tại lên Firestore cho các thiết bị khác."
              okText="Đẩy lên Cloud"
              cancelText="Hủy"
              onConfirm={() => {
                setMobileDrawerOpen(false);
                void handlePushLocalToCloud();
              }}
            >
              <Button block icon={<CloudUpload size={15} />}>
                Đẩy dữ liệu lên Cloud
              </Button>
            </Popconfirm>
          )}
          {permissions.canManageRbac && (
            <Popconfirm
              title="Xóa toàn bộ dữ liệu cục bộ?"
              description="Dữ liệu hiện tại trên trình duyệt sẽ được làm trống."
              okText="Xóa"
              cancelText="Hủy"
              onConfirm={handleResetData}
            >
              <Button block danger icon={<RotateCcw size={15} />}>
                Xóa dữ liệu cục bộ
              </Button>
            </Popconfirm>
          )}
        </div>
      </Drawer>

      {/* Presentation Mode Overlay */}
      <PresentationMode
        open={presentationOpen}
        currentSlideIndex={currentSlideIndex}
        onSlideChange={setCurrentSlideIndex}
        onExit={exitPresentation}
        isDark={isDark}
        onToggleTheme={onToggleTheme}
        metadata={data.metadata}
        renderSlide={renderSlide}
      />

      {/* Report Metadata Modal */}
      <ReportSettingsModal
        open={settingsOpen}
        metadata={data.metadata}
        onSave={async (metadata) => {
          setData((prev) => ({ ...prev, metadata }));
          setSettingsOpen(false);
          try {
            await saveReportSettingsToCloud({
              metadata,
              updatedBy: firebaseUser?.email || 'admin',
            });
            message.success('Đã lưu & đồng bộ thông tin báo cáo lên cloud');
          } catch (err) {
            const errMsg = err instanceof Error ? err.message : String(err);
            message.warning(
              `Đã lưu tạm trên thiết bị, nhưng chưa đồng bộ được lên cloud (${errMsg}). Hãy đăng nhập tài khoản Admin để đồng bộ.`,
              6,
            );
          }
        }}
        onCancel={() => setSettingsOpen(false)}
      />

      {/* Excel-like Quick Entry Modal */}
      <QuickEntryModal
        open={quickEntryOpen}
        data={data}
        permissions={permissions}
        onApply={(nextData) => {
          const prev = dataRef.current;
          const nextOv = computeMemberOverrides(nextData.members, memberOverridesRef.current);
          setMemberOverrides(nextOv);
          if (firebaseUser) {
            void saveMemberOverridesToCloud(nextOv).catch(() => {});
          }
          const prevManual = (prev.members || []).filter(
            (m) => m.isManual || m.id.startsWith('mem-'),
          );
          const nextManual = (nextData.members || []).filter(
            (m) => m.isManual || m.id.startsWith('mem-'),
          );
          syncReportCollection('manualMembers', prevManual, nextManual);
          syncReportCollection('events', prev.events || [], nextData.events || []);
          syncReportCollection('tasks', prev.tasks || [], nextData.tasks || []);
          syncReportCollection('budgets', prev.budgets || [], nextData.budgets || []);
          syncReportCollection('goals', prev.goals || [], nextData.goals || []);
          syncReportCollection('careRecords', prev.careRecords || [], nextData.careRecords || []);
          syncReportCollection(
            'ageGroupServants',
            prev.ageGroupServants || [],
            nextData.ageGroupServants || [],
          );
          syncReportCollection(
            'meetingMinutes',
            prev.meetingMinutes || [],
            nextData.meetingMinutes || [],
          );
          setData(nextData);
          setQuickEntryOpen(false);
        }}
        onCancel={() => setQuickEntryOpen(false)}
      />

      {/* RBAC Manager Modal (Admin Only) */}
      <RbacManagerModal
        open={rbacModalOpen}
        users={rbacUsers}
        onChangeUsers={(nextUsers) => {
          setRbacUsers(nextUsers);
          if (firebaseUser) {
            void saveRbacUsersToCloud(nextUsers).catch(() => {});
          }
        }}
        onCancel={() => setRbacModalOpen(false)}
      />

      {/* Hidden A4 Landscape Print Container */}
      <PrintReportView data={data} />
    </>
  );
};

export function App() {
  const [isDark, setIsDark] = useState<boolean>(() => {
    return window.localStorage.getItem('youth_report_theme') === 'dark';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    window.localStorage.setItem('youth_report_theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  return (
    <ConfigProvider
      locale={viVN}
      theme={{
        algorithm: isDark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
        token: {
          colorPrimary: '#2563eb',
          borderRadius: 16,
          fontSize: 15,
          fontSizeLG: 17,
          fontSizeSM: 13.5,
          fontFamily:
            "'Be Vietnam Pro', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        },
      }}
    >
      <AntdApp>
        <ErrorBoundary>
          <AppContent isDark={isDark} onToggleTheme={() => setIsDark((d) => !d)} />
        </ErrorBoundary>
      </AntdApp>
    </ConfigProvider>
  );
}

export default App;
