import type { WorkoutCategory, WorkoutIntensity } from '../types/health';

export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayKey(): string {
  return formatDateKey(new Date());
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(dateKey: string, delta: number): string {
  const dt = parseDateKey(dateKey);
  dt.setDate(dt.getDate() + delta);
  return formatDateKey(dt);
}

export function getDateRange(endDateKey: string, days: number): string[] {
  const result: string[] = [];
  for (let i = days - 1; i >= 0; i--) {
    result.push(addDays(endDateKey, -i));
  }
  return result;
}

const WEEKDAY_SHORT = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const WEEKDAY_FULL = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];

export function getShortWeekday(dateKey: string): string {
  return WEEKDAY_SHORT[parseDateKey(dateKey).getDay()];
}

export function getDayMonthLabel(dateKey: string): string {
  const dt = parseDateKey(dateKey);
  return `${dt.getDate()}/${dt.getMonth() + 1}`;
}

export function getFullDateLabel(dateKey: string): string {
  const dt = parseDateKey(dateKey);
  const weekday = WEEKDAY_FULL[dt.getDay()];
  return `${weekday}, ${dt.getDate()} tháng ${dt.getMonth() + 1}, ${dt.getFullYear()}`;
}

export function getCurrentTimeStr(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.round(value)));
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('vi-VN').format(Math.round(value));
}

export function stepsToKm(steps: number): string {
  return (steps * 0.00072).toFixed(1);
}

export function stepsToCalories(steps: number): number {
  return Math.round(steps * 0.04);
}

export function estimateWorkoutCalories(
  category: WorkoutCategory,
  durationMin: number,
  intensity: WorkoutIntensity
): number {
  const basePerMin: Record<WorkoutCategory, number> = {
    cardio: 7.5,
    yoga: 3.8,
    strength: 5.8,
    walking: 3.6,
    other: 4.5,
  };
  const multiplier: Record<WorkoutIntensity, number> = {
    light: 0.85,
    moderate: 1.0,
    high: 1.28,
  };
  return Math.round(durationMin * basePerMin[category] * multiplier[intensity]);
}

export function formatDurationSeconds(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getGreetingByHour(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Chào buổi sáng';
  if (h < 18) return 'Chào buổi chiều';
  return 'Chào buổi tối';
}
