import { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Droplets,
  Flame,
  Footprints,
  LogOut,
  Minus,
  Pause,
  Play,
  Plus,
  Settings2,
  Timer,
  Utensils,
} from 'lucide-react';
import {
  FIELD_LIMITS,
  INTENSITY_LABELS,
  MEAL_TYPE_LABELS,
  WELLNESS_IMAGES,
  WORKOUT_CATEGORY_LABELS,
  type AppTab,
  type DailyLog,
  type MealEntry,
  type UserProfile,
  type WorkoutEntry,
} from '../types/health';
import {
  addDays,
  formatDurationSeconds,
  formatNumber,
  getDateRange,
  getDayMonthLabel,
  getFullDateLabel,
  getGreetingByHour,
  getShortWeekday,
  getTodayKey,
  parseDateKey,
  stepsToCalories,
  stepsToKm,
} from '../utils/date';
import { ProgressRing } from './ProgressRing';
import { WellnessImage } from './WellnessImage';

interface OverviewViewProps {
  profile: UserProfile;
  selectedDate: string;
  onSelectDate: (dateKey: string) => void;
  dailyLog: DailyLog | undefined;
  dayWorkouts: WorkoutEntry[];
  dayMeals: MealEntry[];
  onSaveDailyLog: (data: { steps: number; waterMl: number; note: string }) => Promise<void>;
  onNavigateTab: (tab: AppTab) => void;
  onOpenGoals: () => void;
  onSignOut: () => void;
  onSeedDemo: () => Promise<void>;
  seeding: boolean;
}

export function OverviewView({
  profile,
  selectedDate,
  onSelectDate,
  dailyLog,
  dayWorkouts,
  dayMeals,
  onSaveDailyLog,
  onNavigateTab,
  onOpenGoals,
  onSignOut,
  onSeedDemo,
  seeding,
}: OverviewViewProps) {
  const todayKey = getTodayKey();
  const dateStrip = getDateRange(selectedDate <= todayKey ? todayKey : selectedDate, 7);

  const steps = dailyLog?.steps ?? 0;
  const waterMl = dailyLog?.waterMl ?? 0;
  const [noteDraft, setNoteDraft] = useState(dailyLog?.note ?? '');
  const [customStepsInput, setCustomStepsInput] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  // Live walking timer (client-side only; commits once stopped & saved)
  const [walkingActive, setWalkingActive] = useState(false);
  const [walkingSeconds, setWalkingSeconds] = useState(0);
  const liveSessionSteps = Math.floor(walkingSeconds * 1.65);

  useEffect(() => {
    setNoteDraft(dailyLog?.note ?? '');
  }, [dailyLog?.note, selectedDate]);

  useEffect(() => {
    if (!walkingActive) return;
    const id = window.setInterval(() => {
      setWalkingSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [walkingActive]);

  const displayedSteps = steps + liveSessionSteps;
  const stepPercent = Math.min(100, Math.round((displayedSteps / Math.max(1, profile.dailyStepGoal)) * 100));
  const waterPercent = Math.min(100, Math.round((waterMl / Math.max(1, profile.dailyWaterGoalMl)) * 100));

  const workoutMin = dayWorkouts.reduce((acc, w) => acc + w.durationMin, 0);
  const workoutCalories = dayWorkouts.reduce((acc, w) => acc + w.calories, 0);
  const walkCalories = stepsToCalories(steps);
  const totalBurned = workoutCalories + walkCalories;
  const mealCalories = dayMeals.reduce((acc, m) => acc + m.calories, 0);

  async function adjustSteps(delta: number) {
    const nextSteps = Math.max(0, Math.min(FIELD_LIMITS.stepsMax, steps + delta));
    await onSaveDailyLog({ steps: nextSteps, waterMl, note: noteDraft });
  }

  async function handleCustomStepsSubmit(e: React.FormEvent) {
    e.preventDefault();
    const val = Number(customStepsInput);
    if (!Number.isFinite(val) || val < 0) return;
    setCustomStepsInput('');
    await onSaveDailyLog({ steps: Math.min(FIELD_LIMITS.stepsMax, Math.round(val)), waterMl, note: noteDraft });
  }

  async function handleStopAndSaveWalk() {
    setWalkingActive(false);
    const addSteps = liveSessionSteps;
    setWalkingSeconds(0);
    if (addSteps > 0) {
      await onSaveDailyLog({
        steps: Math.min(FIELD_LIMITS.stepsMax, steps + addSteps),
        waterMl,
        note: noteDraft,
      });
    }
  }

  async function adjustWater(deltaMl: number) {
    const nextWater = Math.max(0, Math.min(FIELD_LIMITS.waterMlMax, waterMl + deltaMl));
    await onSaveDailyLog({ steps, waterMl: nextWater, note: noteDraft });
  }

  async function handleSaveNote() {
    if (noteDraft.trim() === (dailyLog?.note ?? '').trim()) return;
    setSavingNote(true);
    try {
      await onSaveDailyLog({ steps, waterMl, note: noteDraft });
    } finally {
      setSavingNote(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Greeting Banner + Account Controls */}
      <section className="bg-white border border-[#EED8E2] rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div>
            <p className="text-sm text-[#6F545F] mb-1.5">{getFullDateLabel(selectedDate)}</p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#2D1B22] tracking-tight mb-2">
              {getGreetingByHour()}, {profile.displayName}
            </h1>
            <p className="text-sm text-[#6F545F] max-w-lg leading-relaxed">
              Hôm nay bạn đã hoàn thành <strong className="text-[#2D1B22] tabular-nums">{stepPercent}%</strong>{' '}
              mục tiêu bước chân và nạp{' '}
              <strong className="text-[#2D1B22] tabular-nums">{formatNumber(mealCalories)}</strong> /{' '}
              <span className="tabular-nums">{formatNumber(profile.dailyCalorieGoal)} kcal</span>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onOpenGoals}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#FAF0F4] hover:bg-[#F5E5EC] text-[#2D1B22] text-sm font-medium transition-colors cursor-pointer min-h-[40px]"
            >
              <Settings2 className="w-4 h-4 text-[#C95B7F]" />
              <span>Mục tiêu cá nhân</span>
            </button>

            {!profile.demoSeeded && (
              <button
                type="button"
                onClick={onSeedDemo}
                disabled={seeding}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#E3C2D1] hover:bg-[#FAF0F4] disabled:opacity-60 text-[#2D1B22] text-sm font-medium transition-colors cursor-pointer min-h-[40px]"
              >
                <span>{seeding ? 'Đang tạo...' : 'Tải dữ liệu mẫu'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-[#6F545F] hover:text-[#2D1B22] hover:bg-[#FAF0F4] text-sm font-medium transition-colors cursor-pointer min-h-[40px]"
            >
              <LogOut className="w-4 h-4" />
              <span>Đăng xuất</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[180px] lg:min-h-full">
          <WellnessImage
            src={WELLNESS_IMAGES.heroMorning}
            alt="Thảm tập yoga hồng pastel và bình nước buổi sáng"
            fallbackLabel="Không gian rèn luyện"
            className="w-full h-full object-cover"
          />
        </div>
      </section>

      {/* Date Scroller */}
      <section className="flex items-center justify-between gap-2 bg-white border border-[#EED8E2] rounded-2xl p-2">
        <button
          type="button"
          onClick={() => onSelectDate(addDays(selectedDate, -1))}
          aria-label="Ngày trước"
          className="w-10 h-10 rounded-xl hover:bg-[#FAF0F4] text-[#6F545F] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 px-1">
          {dateStrip.map((dateKey) => {
            const active = dateKey === selectedDate;
            const isToday = dateKey === todayKey;
            const dayNum = parseDateKey(dateKey).getDate();
            return (
              <button
                key={dateKey}
                type="button"
                onClick={() => onSelectDate(dateKey)}
                className={`flex flex-col items-center justify-center min-w-[52px] sm:min-w-[64px] py-2 px-2 rounded-xl transition-colors cursor-pointer shrink-0 ${
                  active
                    ? 'bg-[#C95B7F] text-white'
                    : 'hover:bg-[#FAF0F4] text-[#2D1B22]'
                }`}
              >
                <span className={`text-[11px] font-medium ${active ? 'text-white/90' : 'text-[#6F545F]'}`}>
                  {isToday ? 'Nay' : getShortWeekday(dateKey)}
                </span>
                <span className="text-sm font-semibold tabular-nums mt-0.5">{dayNum}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => onSelectDate(addDays(selectedDate, 1))}
          disabled={selectedDate >= todayKey}
          aria-label="Ngày sau"
          className="w-10 h-10 rounded-xl hover:bg-[#FAF0F4] disabled:opacity-35 text-[#6F545F] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </section>

      {/* Main Step Counter Anchor + Hydration & Note */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Step Counter Card */}
        <div className="lg:col-span-7 bg-white border border-[#EED8E2] rounded-3xl p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-[#2D1B22]">Đếm bước chân</h2>
              <p className="text-sm text-[#6F545F] mt-0.5">
                {stepsToKm(displayedSteps)} km · ~{formatNumber(stepsToCalories(displayedSteps))} kcal đi bộ
              </p>
            </div>
            <span className="text-sm font-semibold text-[#C95B7F] tabular-nums">{stepPercent}%</span>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-7">
            <ProgressRing value={displayedSteps} max={profile.dailyStepGoal} size={208} strokeWidth={15}>
              <Footprints className="w-5 h-5 text-[#C95B7F] mb-1.5" />
              <span className="text-3xl font-bold text-[#2D1B22] tabular-nums leading-none">
                {formatNumber(displayedSteps)}
              </span>
              <span className="text-xs text-[#6F545F] mt-2 tabular-nums">
                / {formatNumber(profile.dailyStepGoal)} bước
              </span>
            </ProgressRing>

            <div className="flex-1 w-full space-y-4">
              {/* Quick increment buttons */}
              <div>
                <p className="text-xs text-[#6F545F] mb-2">Cập nhật nhanh</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => adjustSteps(-250)}
                    className="py-2.5 px-3 rounded-xl bg-[#FAF0F4] hover:bg-[#F5E5EC] text-[#2D1B22] text-sm font-medium tabular-nums transition-colors cursor-pointer min-h-[44px]"
                  >
                    -250
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustSteps(250)}
                    className="py-2.5 px-3 rounded-xl bg-[#FAF0F4] hover:bg-[#F5E5EC] text-[#2D1B22] text-sm font-medium tabular-nums transition-colors cursor-pointer min-h-[44px]"
                  >
                    +250
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustSteps(500)}
                    className="py-2.5 px-3 rounded-xl bg-[#FAF0F4] hover:bg-[#F5E5EC] text-[#2D1B22] text-sm font-medium tabular-nums transition-colors cursor-pointer min-h-[44px]"
                  >
                    +500
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustSteps(1000)}
                    className="py-2.5 px-3 rounded-xl bg-[#C95B7F] hover:bg-[#B2486B] text-white text-sm font-medium tabular-nums transition-colors cursor-pointer min-h-[44px]"
                  >
                    +1.000
                  </button>
                </div>
              </div>

              {/* Manual exact steps input */}
              <form onSubmit={handleCustomStepsSubmit} className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  max={FIELD_LIMITS.stepsMax}
                  placeholder="Nhập tổng bước chân..."
                  value={customStepsInput}
                  onChange={(e) => setCustomStepsInput(e.target.value)}
                  className="flex-1 rounded-xl border border-[#EED8E2] bg-[#FDF8FA] px-3.5 py-2.5 text-sm text-[#2D1B22] tabular-nums focus:bg-white min-h-[44px]"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl border border-[#E3C2D1] hover:bg-[#FAF0F4] text-sm font-medium text-[#2D1B22] whitespace-nowrap cursor-pointer min-h-[44px]"
                >
                  Đặt số bước
                </button>
              </form>

              {/* Walking cadence timer */}
              <div className="pt-3 border-t border-[#EED8E2] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm text-[#2D1B22]">
                  <Timer className="w-4 h-4 text-[#C95B7F]" />
                  <span className="tabular-nums font-medium">{formatDurationSeconds(walkingSeconds)}</span>
                  <span className="text-[#6F545F]">·</span>
                  <span className="text-xs text-[#6F545F] tabular-nums">
                    +{formatNumber(liveSessionSteps)} bước phiên này
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {walkingSeconds > 0 && (
                    <button
                      type="button"
                      onClick={handleStopAndSaveWalk}
                      className="px-3.5 py-1.5 rounded-full bg-[#4E8A72] hover:bg-[#40745F] text-white text-xs font-medium cursor-pointer min-h-[36px]"
                    >
                      Lưu phiên
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setWalkingActive((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FAF0F4] hover:bg-[#F5E5EC] text-[#2D1B22] text-xs font-medium cursor-pointer min-h-[36px]"
                  >
                    {walkingActive ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{walkingActive ? 'Tạm dừng' : 'Bấm giờ đi bộ'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Hydration + Daily Reflection */}
        <div className="lg:col-span-5 bg-white border border-[#EED8E2] rounded-3xl p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div>
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-2">
                <Droplets className="w-5 h-5 text-[#4E8A72]" />
                <h2 className="text-lg font-semibold text-[#2D1B22]">Nước uống</h2>
              </div>
              <span className="text-sm font-semibold text-[#4E8A72] tabular-nums">{waterPercent}%</span>
            </div>

            <div className="flex items-baseline gap-2 mb-3">
              <span className="text-3xl font-bold text-[#2D1B22] tabular-nums">
                {formatNumber(waterMl)}
              </span>
              <span className="text-sm text-[#6F545F] tabular-nums">
                / {formatNumber(profile.dailyWaterGoalMl)} ml
              </span>
            </div>

            <div className="w-full h-3 rounded-full bg-[#EDF5F1] overflow-hidden mb-4">
              <div
                className="h-full rounded-full bg-[#4E8A72]"
                style={{
                  width: `${waterPercent}%`,
                  transition: 'width 350ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => adjustWater(-250)}
                className="inline-flex items-center justify-center gap-1 flex-1 py-2.5 px-3 rounded-xl bg-[#FAF0F4] hover:bg-[#F5E5EC] text-[#2D1B22] text-sm font-medium cursor-pointer min-h-[44px]"
              >
                <Minus className="w-4 h-4" />
                <span className="tabular-nums">250 ml</span>
              </button>
              <button
                type="button"
                onClick={() => adjustWater(250)}
                className="inline-flex items-center justify-center gap-1 flex-1 py-2.5 px-3 rounded-xl bg-[#EDF5F1] hover:bg-[#DFEDE6] text-[#2C5A48] text-sm font-medium cursor-pointer min-h-[44px]"
              >
                <Plus className="w-4 h-4" />
                <span className="tabular-nums">250 ml</span>
              </button>
              <button
                type="button"
                onClick={() => adjustWater(500)}
                className="inline-flex items-center justify-center gap-1 flex-1 py-2.5 px-3 rounded-xl bg-[#4E8A72] hover:bg-[#40745F] text-white text-sm font-medium cursor-pointer min-h-[44px]"
              >
                <Plus className="w-4 h-4" />
                <span className="tabular-nums">500 ml</span>
              </button>
            </div>
          </div>

          <div className="pt-5 border-t border-[#EED8E2]">
            <label htmlFor="daily-note" className="block text-sm font-medium text-[#2D1B22] mb-2">
              Ghi chú cảm nhận ngày {getDayMonthLabel(selectedDate)}
            </label>
            <textarea
              id="daily-note"
              rows={2}
              maxLength={FIELD_LIMITS.dailyNoteMax}
              placeholder="Hôm nay bạn cảm thấy cơ thể thế nào?"
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              onBlur={handleSaveNote}
              className="w-full rounded-xl border border-[#EED8E2] bg-[#FDF8FA] px-3.5 py-2.5 text-sm text-[#2D1B22] resize-none focus:bg-white"
            />
            {savingNote && <p className="text-xs text-[#6F545F] mt-1">Đang lưu ghi chú...</p>}
          </div>
        </div>
      </section>

      {/* Full-Width 4-Column KPI Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#EED8E2] rounded-2xl p-5">
          <p className="text-xs text-[#6F545F] mb-1.5">Bước chân</p>
          <p className="text-2xl font-bold text-[#2D1B22] tabular-nums">{formatNumber(displayedSteps)}</p>
          <p className="text-xs text-[#6F545F] mt-1 tabular-nums">
            Mục tiêu {formatNumber(profile.dailyStepGoal)}
          </p>
        </div>

        <div className="bg-white border border-[#EED8E2] rounded-2xl p-5">
          <p className="text-xs text-[#6F545F] mb-1.5 flex items-center gap-1">
            <Flame className="w-3.5 h-3.5 text-[#CF7455]" />
            <span>Calo tiêu hao</span>
          </p>
          <p className="text-2xl font-bold text-[#2D1B22] tabular-nums">{formatNumber(totalBurned)}</p>
          <p className="text-xs text-[#6F545F] mt-1 tabular-nums">
            Đi bộ {formatNumber(walkCalories)} · Tập {formatNumber(workoutCalories)}
          </p>
        </div>

        <div className="bg-white border border-[#EED8E2] rounded-2xl p-5">
          <p className="text-xs text-[#6F545F] mb-1.5 flex items-center gap-1">
            <Utensils className="w-3.5 h-3.5 text-[#C95B7F]" />
            <span>Calo nạp vào</span>
          </p>
          <p className="text-2xl font-bold text-[#2D1B22] tabular-nums">{formatNumber(mealCalories)}</p>
          <p className="text-xs text-[#6F545F] mt-1 tabular-nums">
            Còn lại {formatNumber(Math.max(0, profile.dailyCalorieGoal - mealCalories))} kcal
          </p>
        </div>

        <div className="bg-white border border-[#EED8E2] rounded-2xl p-5">
          <p className="text-xs text-[#6F545F] mb-1.5">Thời lượng tập</p>
          <p className="text-2xl font-bold text-[#2D1B22] tabular-nums">{workoutMin} phút</p>
          <p className="text-xs text-[#6F545F] mt-1 tabular-nums">
            Mục tiêu {profile.dailyWorkoutGoalMin} phút
          </p>
        </div>
      </section>

      {/* Today's Workouts & Meals Snapshot */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#EED8E2] rounded-3xl p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <h2 className="text-lg font-semibold text-[#2D1B22]">Bài tập trong ngày</h2>
            <button
              type="button"
              onClick={() => onNavigateTab('workouts')}
              className="text-sm font-medium text-[#C95B7F] hover:underline whitespace-nowrap cursor-pointer"
            >
              Xem tất cả
            </button>
          </div>
          {dayWorkouts.length === 0 ? (
            <div className="py-6 text-center">
              <p className="text-sm text-[#6F545F] mb-3">Chưa có bài tập nào được ghi nhận ngày này.</p>
              <button
                type="button"
                onClick={() => onNavigateTab('workouts')}
                className="px-4 py-2 rounded-full bg-[#FAF0F4] hover:bg-[#F5E5EC] text-[#2D1B22] text-sm font-medium cursor-pointer"
              >
                Thêm bài tập
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#F4E6EC]">
              {dayWorkouts.slice(0, 4).map((w) => (
                <li key={w.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#2D1B22] truncate">{w.title}</p>
                    <p className="text-xs text-[#6F545F] mt-0.5">
                      {WORKOUT_CATEGORY_LABELS[w.category]} · {INTENSITY_LABELS[w.intensity]} ·{' '}
                      <span className="tabular-nums">{w.durationMin} phút</span>
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-[#2D1B22] tabular-nums whitespace-nowrap shrink-0">
                    {w.calories} kcal
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white border border-[#EED8E2] rounded-3xl p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <h2 className="text-lg font-semibold text-[#2D1B22]">Thực đơn trong ngày</h2>
            <button
              type="button"
              onClick={() => onNavigateTab('nutrition')}
              className="text-sm font-medium text-[#C95B7F] hover:underline whitespace-nowrap cursor-pointer"
            >
              Xem tất cả
            </button>
          </div>
          {dayMeals.length === 0 ? (
            <div className="py-6 text-center">
              <p className="text-sm text-[#6F545F] mb-3">Chưa có bữa ăn nào được ghi nhận ngày này.</p>
              <button
                type="button"
                onClick={() => onNavigateTab('nutrition')}
                className="px-4 py-2 rounded-full bg-[#FAF0F4] hover:bg-[#F5E5EC] text-[#2D1B22] text-sm font-medium cursor-pointer"
              >
                Thêm bữa ăn
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#F4E6EC]">
              {dayMeals.slice(0, 4).map((m) => (
                <li key={m.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#2D1B22] truncate">{m.name}</p>
                    <p className="text-xs text-[#6F545F] mt-0.5 tabular-nums">
                      {MEAL_TYPE_LABELS[m.mealType]} · {m.time} · Đạm {m.proteinG}g
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-[#2D1B22] tabular-nums whitespace-nowrap shrink-0">
                    {m.calories} kcal
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
