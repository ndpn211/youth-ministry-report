import React, { useMemo, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Col,
  Empty,
  Row,
  Segmented,
  Select,
  Space,
  Statistic,
  Tag,
  Typography,
} from 'antd';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  Calendar,
  CloudOff,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
  Wifi,
} from 'lucide-react';
import { SLIDE_DEFINITIONS } from '../data/mockData';
import { getMemberAge } from '../services/attendanceApi';
import type { AttendanceMetric, Member } from '../types/report';
import { SlideHeader } from '../components/SlideHeader';

const { Text } = Typography;

interface Slide2MetricsProps {
  metrics: AttendanceMetric[];
  members: Member[];
  weekLabel?: string;
  syncing: boolean;
  apiConnected: boolean;
  needsAuth?: boolean;
  lastSyncedAt?: string;
  syncMessage?: string;
  onSync: () => void;
  onSignIn?: () => void;
  isPresentation?: boolean;
}

const DONUT_COLORS = ['#2563eb', '#10b981', '#f59e0b', '#8b5cf6', '#0ea5e9', '#ec4899'];

function inferAgeBracket(member: Member): string {
  const age = getMemberAge(member);
  if (age !== null) {
    if (age <= 18) return '≤ 18 tuổi';
    if (age <= 22) return '19–22 tuổi';
    if (age <= 28) return '23–28 tuổi';
    return '29–35 tuổi';
  }
  if (member.role === 'Sinh viên năm nhất' || member.category === 'Nhà sinh viên') {
    return '19–22 tuổi';
  }
  if (member.category === 'Sinh viên') {
    return '19–22 tuổi';
  }
  if (member.category === 'Thanh niên') {
    return '23–28 tuổi';
  }
  return '23–28 tuổi';
}

export const Slide2Metrics: React.FC<Slide2MetricsProps> = ({
  metrics,
  members,
  weekLabel,
  syncing,
  apiConnected,
  needsAuth = false,
  lastSyncedAt,
  syncMessage,
  onSync,
  onSignIn,
  isPresentation = false,
}) => {
  const [viewMode, setViewMode] = useState<'month' | 'quarter' | 'year'>('month');
  const [selectedYear, setSelectedYear] = useState<number | 'all' | 'latest'>('latest');

  const availableYears = useMemo(() => {
    const years = Array.from(
      new Set(
        metrics
          .map((m) => m.year)
          .filter((y): y is number => typeof y === 'number' && y >= 2000),
      ),
    ).sort((a, b) => b - a);
    return years;
  }, [metrics]);

  const effectiveYear: number | 'all' =
    selectedYear === 'latest'
      ? availableYears[0] ?? 'all'
      : selectedYear !== 'all' && availableYears.length > 0 && !availableYears.includes(selectedYear)
      ? availableYears[0]
      : selectedYear;

  const yearFilteredMetrics = useMemo(() => {
    if (effectiveYear === 'all') return metrics;
    return metrics.filter((m) => (m.year ?? effectiveYear) === effectiveYear);
  }, [metrics, effectiveYear]);

  const timeRangeSummary = useMemo(() => {
    if (yearFilteredMetrics.length === 0) return null;
    const first = yearFilteredMetrics[0];
    const last = yearFilteredMetrics[yearFilteredMetrics.length - 1];
    const totalWeeks = yearFilteredMetrics.reduce((s, m) => s + (m.weekCount || 0), 0);
    const periodSpan =
      first.period === last.period ? first.period : `${first.period} – ${last.period}`;
    const yearText = effectiveYear === 'all' ? 'Tất cả các năm' : `Năm ${effectiveYear}`;
    return { yearText, periodSpan, totalWeeks };
  }, [yearFilteredMetrics, effectiveYear]);

  // 1. Filter members strictly <= 35 years old for TNSV analytics
  const youthMembers = useMemo(() => {
    return members.filter((m) => {
      const age = getMemberAge(m);
      return age === null || age <= 35;
    });
  }, [members]);

  // Group & Age distributions for Donut charts
  const groupDistribution = useMemo(() => {
    const counts = new Map<string, number>();
    youthMembers.forEach((m) => {
      counts.set(m.group, (counts.get(m.group) || 0) + 1);
    });
    return Array.from(counts.entries()).map(([name, value]) => ({ name, value }));
  }, [youthMembers]);

  const ageDistribution = useMemo(() => {
    const order = ['≤ 18 tuổi', '19–22 tuổi', '23–28 tuổi', '29–35 tuổi'];
    const counts = new Map<string, number>(order.map((b) => [b, 0]));
    youthMembers.forEach((m) => {
      const bracket = inferAgeBracket(m);
      counts.set(bracket, (counts.get(bracket) || 0) + 1);
    });
    return order
      .map((name) => ({ name, value: counts.get(name) || 0 }))
      .filter((item) => item.value > 0);
  }, [youthMembers]);

  // Aggregate metrics by Tháng / Quý / Năm
  const chartData = useMemo(() => {
    if (viewMode === 'month') {
      if (effectiveYear === 'all' && availableYears.length > 1) {
        return yearFilteredMetrics.map((m) => ({
          ...m,
          period: m.year ? `${m.period}/${String(m.year).slice(-2)}` : m.period,
        }));
      }
      return yearFilteredMetrics;
    }
    if (viewMode === 'quarter') {
      const quarters: Array<'Q1' | 'Q2' | 'Q3' | 'Q4'> = ['Q1', 'Q2', 'Q3', 'Q4'];
      return quarters.map((q) => {
        const items = yearFilteredMetrics.filter((m) => m.quarter === q);
        if (items.length === 0) {
          return {
            id: q,
            period: q.replace('Q', 'Quý '),
            quarter: q,
            totalRegistered: 0,
            avgAttendance: 0,
            newStudents: 0,
            retentionRate: 0,
          };
        }
        const extraSum: Record<string, number> = {};
        items.forEach((item) => {
          if (!item.extraMetrics) return;
          Object.entries(item.extraMetrics).forEach(([k, v]) => {
            extraSum[k] = (extraSum[k] || 0) + v;
          });
        });
        return {
          id: q,
          period: q.replace('Q', 'Quý '),
          quarter: q,
          totalRegistered: items[items.length - 1].totalRegistered,
          avgAttendance: Math.round(
            items.reduce((s, i) => s + i.avgAttendance, 0) / items.length,
          ),
          newStudents: items.reduce((s, i) => s + i.newStudents, 0),
          retentionRate: Math.round(
            items.reduce((s, i) => s + i.retentionRate, 0) / items.length,
          ),
          extraMetrics: Object.keys(extraSum).length > 0 ? extraSum : undefined,
        };
      });
    }

    // Year summary
    if (yearFilteredMetrics.length === 0) return [];
    const extraYear: Record<string, number> = {};
    yearFilteredMetrics.forEach((item) => {
      if (!item.extraMetrics) return;
      Object.entries(item.extraMetrics).forEach(([k, v]) => {
        extraYear[k] = (extraYear[k] || 0) + v;
      });
    });
    return [
      {
        id: `year-${effectiveYear}`,
        period: effectiveYear === 'all' ? 'Tất cả' : `Năm ${effectiveYear}`,
        quarter: 'Q4' as const,
        totalRegistered: yearFilteredMetrics[yearFilteredMetrics.length - 1].totalRegistered,
        avgAttendance: Math.round(
          yearFilteredMetrics.reduce((s, i) => s + i.avgAttendance, 0) / yearFilteredMetrics.length,
        ),
        newStudents: yearFilteredMetrics.reduce((s, i) => s + i.newStudents, 0),
        retentionRate: Math.round(
          yearFilteredMetrics.reduce((s, i) => s + i.retentionRate, 0) / yearFilteredMetrics.length,
        ),
        extraMetrics: Object.keys(extraYear).length > 0 ? extraYear : undefined,
      },
    ];
  }, [yearFilteredMetrics, viewMode, effectiveYear, availableYears.length]);

  // 4 Core KPIs with period-over-period comparison
  const kpis = useMemo(() => {
    if (chartData.length === 0) {
      return {
        totalRegistered: youthMembers.length,
        regDeltaPct: 0,
        avgAttendance: 0,
        attDeltaPct: 0,
        retentionRate: 0,
        retDelta: 0,
        totalNewStudents: youthMembers.filter((m) => m.status === 'Mới').length,
        newDeltaPct: 0,
      };
    }

    const latest = chartData[chartData.length - 1];
    const prev = chartData.length > 1 ? chartData[chartData.length - 2] : latest;

    const calcPctDelta = (curr: number, before: number) =>
      before > 0 ? Math.round(((curr - before) / before) * 100) : 0;

    return {
      totalRegistered: latest.totalRegistered,
      regDeltaPct: calcPctDelta(latest.totalRegistered, prev.totalRegistered),
      avgAttendance: latest.avgAttendance,
      attDeltaPct: calcPctDelta(latest.avgAttendance, prev.avgAttendance),
      retentionRate: latest.retentionRate,
      retDelta: latest.retentionRate - prev.retentionRate,
      totalNewStudents: chartData.reduce((s, m) => s + m.newStudents, 0),
      newDeltaPct: calcPctDelta(latest.newStudents, prev.newStudents),
    };
  }, [chartData, youthMembers]);

  // Extra dynamic numeric columns from API JSON
  const extraMetricsSummary = useMemo(() => {
    const totals = new Map<string, number>();
    const latestVals = new Map<string, number>();

    chartData.forEach((row) => {
      if (!row.extraMetrics) return;
      Object.entries(row.extraMetrics).forEach(([key, val]) => {
        totals.set(key, (totals.get(key) || 0) + val);
        latestVals.set(key, val);
      });
    });

    return Array.from(totals.entries()).map(([name, total]) => ({
      name,
      total,
      latest: latestVals.get(name) || 0,
    }));
  }, [chartData]);

  const chartHeight = isPresentation ? 205 : 230;

  return (
    <div>
      <SlideHeader
        slide={SLIDE_DEFINITIONS[1]}
        isPresentation={isPresentation}
        extra={
          <Space wrap>
            <Tag color="geekblue" style={{ borderRadius: 999, margin: 0, fontWeight: 600 }}>
              TNSV ≤ 35 tuổi ({youthMembers.length} HS)
            </Tag>
            {availableYears.length > 0 && (
              <Select
                size="small"
                value={effectiveYear}
                onChange={(val) => setSelectedYear(val)}
                style={{ width: 118 }}
                options={[
                  ...availableYears.map((y) => ({ label: `Năm ${y}`, value: y })),
                  ...(availableYears.length > 1
                    ? [{ label: 'Tất cả năm', value: 'all' as const }]
                    : []),
                ]}
              />
            )}
            <Segmented
              value={viewMode}
              onChange={(val) => setViewMode(val as 'month' | 'quarter' | 'year')}
              options={[
                { label: 'Tháng', value: 'month' },
                { label: 'Quý', value: 'quarter' },
                { label: 'Năm', value: 'year' },
              ]}
            />
            {!isPresentation && (
              <Button
                type="primary"
                icon={<RefreshCw size={15} className={syncing ? 'animate-spin' : ''} />}
                loading={syncing}
                onClick={onSync}
              >
                Đồng bộ số liệu
              </Button>
            )}
          </Space>
        }
      />

      {/* Active Time Scope & API Status Banner */}
      <div
        style={{
          marginBottom: 14,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 8,
        }}
      >
        {timeRangeSummary && (
          <Tag
            color="processing"
            icon={<Calendar size={12} style={{ marginRight: 5, verticalAlign: 'middle' }} />}
            style={{ borderRadius: 999, padding: '3px 12px', fontWeight: 600, margin: 0 }}
          >
            Dữ liệu: {timeRangeSummary.yearText} • {timeRangeSummary.periodSpan}
            {timeRangeSummary.totalWeeks > 0 ? ` (${timeRangeSummary.totalWeeks} tuần)` : ''}
            {weekLabel ? ` • Tuần mới nhất: ${weekLabel}` : ''}
          </Tag>
        )}
        {!isPresentation &&
          (apiConnected ? (
            <Tag
              color="success"
              icon={<Wifi size={12} style={{ marginRight: 5, verticalAlign: 'middle' }} />}
              style={{ borderRadius: 999, padding: '3px 12px', margin: 0 }}
            >
              Đã đồng bộ dữ liệu thật từ app Điểm danh (Chế độ chỉ đọc)
              {lastSyncedAt ? ` • Cập nhật lúc ${lastSyncedAt}` : ''}
            </Tag>
          ) : (
            <Alert
              type="warning"
              showIcon
              icon={<CloudOff size={16} />}
              style={{ borderRadius: 12, padding: '6px 12px' }}
              action={
                needsAuth && onSignIn ? (
                  <Button size="small" type="primary" onClick={onSignIn}>
                    Đăng nhập Google
                  </Button>
                ) : undefined
              }
              message={
                <span style={{ fontSize: 12.5 }}>
                  <strong>{syncMessage || 'Chưa đồng bộ dữ liệu từ app Điểm danh'}</strong>
                  {needsAuth
                    ? ' — Đăng nhập bằng tài khoản Google có quyền trong Diem-danh-test để tải dữ liệu thật.'
                    : ' — Bấm "Đồng bộ số liệu" để tải dữ liệu mới nhất.'}
                </span>
              }
            />
          ))}
      </div>

      {metrics.length === 0 && youthMembers.length === 0 ? (
        <Card className="ministry-card" styles={{ body: { padding: 48 } }}>
          <Empty
            description={
              <span>
                Chưa có dữ liệu điểm danh thật (≤ 35 tuổi).{' '}
                {needsAuth
                  ? 'Hãy đăng nhập Google ở nút bên trên để đồng bộ trực tiếp từ app Diem-danh-test.'
                  : 'Hãy bấm "Đồng bộ số liệu" để tải dữ liệu từ app Diem-danh-test.'}
              </span>
            }
          >
            {needsAuth && onSignIn ? (
              <Button type="primary" onClick={onSignIn}>
                Đăng nhập Google & Đồng bộ
              </Button>
            ) : (
              <Button type="primary" loading={syncing} onClick={onSync}>
                Đồng bộ dữ liệu ngay
              </Button>
            )}
          </Empty>
        </Card>
      ) : (
        <>

      {/* 4 Core KPI Cards */}
      <Row gutter={[12, 12]} style={{ marginBottom: 14 }}>
        <Col xs={12} lg={6}>
          <Card className="ministry-card ministry-card-hover" styles={{ body: { padding: 15 } }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text type="secondary" style={{ fontSize: 12.5, fontWeight: 600 }}>
                Tổng quân số TNSV
              </Text>
              <Users size={17} color="#2563eb" />
            </div>
            <Statistic
              value={kpis.totalRegistered}
              suffix="người"
              valueStyle={{ fontWeight: 800, fontSize: 23, marginTop: 4 }}
            />
            <Tag
              color={kpis.regDeltaPct >= 0 ? 'blue' : 'red'}
              style={{ marginTop: 6, borderRadius: 999 }}
            >
              {kpis.regDeltaPct >= 0 ? (
                <TrendingUp size={11} style={{ marginRight: 4, verticalAlign: 'middle' }} />
              ) : (
                <TrendingDown size={11} style={{ marginRight: 4, verticalAlign: 'middle' }} />
              )}
              {kpis.regDeltaPct >= 0 ? `+${kpis.regDeltaPct}%` : `${kpis.regDeltaPct}%`} so với kỳ
              trước
            </Tag>
          </Card>
        </Col>

        <Col xs={12} lg={6}>
          <Card className="ministry-card ministry-card-hover" styles={{ body: { padding: 15 } }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text type="secondary" style={{ fontSize: 12.5, fontWeight: 600 }}>
                Tham gia (Điểm danh)
              </Text>
              <UserCheck size={17} color="#10b981" />
            </div>
            <Statistic
              value={kpis.avgAttendance}
              suffix="người"
              valueStyle={{ fontWeight: 800, fontSize: 23, marginTop: 4 }}
            />
            <Tag
              color={kpis.attDeltaPct >= 0 ? 'success' : 'warning'}
              style={{ marginTop: 6, borderRadius: 999 }}
            >
              {kpis.attDeltaPct >= 0 ? `+${kpis.attDeltaPct}%` : `${kpis.attDeltaPct}%`} so với kỳ
              trước
            </Tag>
          </Card>
        </Col>

        <Col xs={12} lg={6}>
          <Card className="ministry-card ministry-card-hover" styles={{ body: { padding: 15 } }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text type="secondary" style={{ fontSize: 12.5, fontWeight: 600 }}>
                Tỷ lệ chuyên cần
              </Text>
              <Activity size={17} color="#f59e0b" />
            </div>
            <Statistic
              value={kpis.retentionRate}
              suffix="%"
              valueStyle={{ fontWeight: 800, fontSize: 23, marginTop: 4 }}
            />
            <Tag
              color={kpis.retDelta >= 0 ? 'warning' : 'error'}
              style={{ marginTop: 6, borderRadius: 999 }}
            >
              {kpis.retDelta >= 0 ? `+${kpis.retDelta}%` : `${kpis.retDelta}%`} điểm so với kỳ
              trước
            </Tag>
          </Card>
        </Col>

        <Col xs={12} lg={6}>
          <Card className="ministry-card ministry-card-hover" styles={{ body: { padding: 15 } }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text type="secondary" style={{ fontSize: 12.5, fontWeight: 600 }}>
                Bạn mới / Tân SV
              </Text>
              <UserPlus size={17} color="#8b5cf6" />
            </div>
            <Statistic
              value={kpis.totalNewStudents}
              suffix="bạn"
              valueStyle={{ fontWeight: 800, fontSize: 23, marginTop: 4 }}
            />
            <Tag color="purple" style={{ marginTop: 6, borderRadius: 999 }}>
              {kpis.newDeltaPct >= 0 ? `+${kpis.newDeltaPct}%` : `${kpis.newDeltaPct}%`} kỳ gần
              nhất
            </Tag>
          </Card>
        </Col>
      </Row>

      {/* Extra Dynamic KPIs from API JSON (if present) */}
      {extraMetricsSummary.length > 0 && (
        <Row gutter={[12, 12]} style={{ marginBottom: 14 }}>
          {extraMetricsSummary.map((item) => (
            <Col xs={12} sm={8} lg={Math.max(6, Math.floor(24 / extraMetricsSummary.length))} key={item.name}>
              <Card className="ministry-card" styles={{ body: { padding: '10px 14px' } }}>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {item.name} (tổng kỳ)
                </Text>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 2 }}>
                  <span style={{ fontSize: 19, fontWeight: 800, color: '#0ea5e9' }}>
                    {item.total}
                  </span>
                  <Text type="secondary" style={{ fontSize: 11.5 }}>
                    (kỳ cuối: {item.latest})
                  </Text>
                </div>
              </Card>
            </Col>
          ))}
        </Row>
      )}

      {/* Charts Grid: Dedicated Chart for Each Metric (2-3 columns on desktop) */}
      <Row gutter={[14, 14]}>
        {/* 1. Donut Charts: Tổng quân số TNSV theo Tổ/Nhóm & Độ tuổi */}
        <Col xs={24} lg={12} xxl={8}>
          <Card
            className="ministry-card"
            title={<span style={{ fontWeight: 700, fontSize: 14 }}>1. Cơ cấu Quân số TNSV (Tổ/Nhóm & Độ tuổi)</span>}
            styles={{ body: { padding: 12 } }}
          >
            <Row gutter={8}>
              <Col xs={24} sm={12}>
                <div style={{ textAlign: 'center', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                  Theo Tổ / Nhóm
                </div>
                <div style={{ width: '100%', height: chartHeight - 20 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={groupDistribution}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={38}
                        outerRadius={64}
                        paddingAngle={3}
                      >
                        {groupDistribution.map((_, idx) => (
                          <Cell key={idx} fill={DONUT_COLORS[idx % DONUT_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </Col>
              <Col xs={24} sm={12}>
                <div style={{ textAlign: 'center', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                  Theo Độ tuổi (≤ 35)
                </div>
                <div style={{ width: '100%', height: chartHeight - 20 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={ageDistribution}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={38}
                        outerRadius={64}
                        paddingAngle={3}
                      >
                        {ageDistribution.map((_, idx) => (
                          <Cell key={idx} fill={DONUT_COLORS[(idx + 2) % DONUT_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </Col>
            </Row>
          </Card>
        </Col>

        {/* 2. ComposedChart: Số lượng tham gia (Điểm danh) */}
        <Col xs={24} lg={12} xxl={8}>
          <Card
            className="ministry-card"
            title={<span style={{ fontWeight: 700, fontSize: 14 }}>2. Số lượng Tham gia Điểm danh</span>}
            styles={{ body: { padding: '12px 12px 4px 0' } }}
          >
            <div style={{ width: '100%', height: chartHeight }}>
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.25)" />
                  <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar
                    dataKey="avgAttendance"
                    name="Tham gia trung bình"
                    fill="#10b981"
                    radius={[5, 5, 0, 0]}
                    barSize={viewMode === 'month' ? 16 : 32}
                  />
                  <Line
                    type="monotone"
                    dataKey="totalRegistered"
                    name="Tổng quân số TNSV"
                    stroke="#2563eb"
                    strokeWidth={2.5}
                    dot={{ r: 3 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </Col>

        {/* 3. AreaChart: Tỷ lệ duy trì / chuyên cần (%) */}
        <Col xs={24} lg={12} xxl={8}>
          <Card
            className="ministry-card"
            title={<span style={{ fontWeight: 700, fontSize: 14 }}>3. Tỷ lệ Duy trì / Chuyên cần (%)</span>}
            styles={{ body: { padding: '12px 12px 4px 0' } }}
          >
            <div style={{ width: '100%', height: chartHeight }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="retentionGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.03} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.25)" />
                  <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="retentionRate"
                    name="Tỷ lệ chuyên cần (%)"
                    stroke="#f59e0b"
                    strokeWidth={2.5}
                    fill="url(#retentionGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </Col>

        {/* 4. BarChart: Số người mới (Tân SV / Bạn mới) */}
        <Col xs={24} lg={12} xxl={8}>
          <Card
            className="ministry-card"
            title={<span style={{ fontWeight: 700, fontSize: 14 }}>4. Số Bạn mới / Tân Sinh viên Tiếp nhận</span>}
            styles={{ body: { padding: '12px 12px 4px 0' } }}
          >
            <div style={{ width: '100%', height: chartHeight }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.25)" />
                  <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar
                    dataKey="newStudents"
                    name="Bạn mới"
                    fill="#8b5cf6"
                    radius={[6, 6, 0, 0]}
                    barSize={viewMode === 'month' ? 18 : 34}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </Col>

        {/* 5. Horizontal BarChart: Dynamic Extra API Columns */}
        {extraMetricsSummary.length > 0 && (
          <Col xs={24} xxl={16}>
            <Card
              className="ministry-card"
              title={
                <span style={{ fontWeight: 700, fontSize: 14 }}>
                  5. Các Chỉ số Mở rộng từ API Điểm danh (Tổng hợp toàn kỳ)
                </span>
              }
              styles={{ body: { padding: '12px 18px 8px 12px' } }}
            >
              <div style={{ width: '100%', height: Math.max(150, extraMetricsSummary.length * 48) }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={extraMetricsSummary}
                    layout="vertical"
                    margin={{ top: 4, right: 24, left: 20, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.25)" />
                    <XAxis type="number" tick={{ fontSize: 11 }} />
                    <YAxis dataKey="name" type="category" width={130} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar
                      dataKey="total"
                      name="Tổng lũy kế"
                      fill="#0ea5e9"
                      radius={[0, 6, 6, 0]}
                      barSize={22}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </Col>
        )}
      </Row>
        </>
      )}
    </div>
  );
};
