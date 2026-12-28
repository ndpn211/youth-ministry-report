export function formatVND(amount: number): string {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

export function formatShortVND(amount: number): string {
  if (Math.abs(amount) >= 1_000_000) {
    const mil = amount / 1_000_000;
    return `${Number.isInteger(mil) ? mil : mil.toFixed(1)} tr`;
  }
  if (Math.abs(amount) >= 1_000) {
    return `${Math.round(amount / 1_000)}k`;
  }
  return `${amount}đ`;
}

export function calcCompletionPercent(actual: number, target: number): number {
  if (!target || target <= 0) return 0;
  return Math.round((actual / target) * 100);
}

export function getGoalStatusColor(percent: number): string {
  if (percent >= 100) return '#10b981'; // Emerald / Green
  if (percent >= 70) return '#f59e0b'; // Amber / Yellow
  return '#ef4444'; // Red
}

export function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}
