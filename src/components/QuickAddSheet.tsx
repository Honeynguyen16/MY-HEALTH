import { useState } from 'react';
import { X } from 'lucide-react';
import {
  FIELD_LIMITS,
  INTENSITY_LABELS,
  MEAL_TYPE_LABELS,
  WORKOUT_CATEGORY_LABELS,
  type MealType,
  type WorkoutCategory,
  type WorkoutIntensity,
} from '../types/health';
import { estimateWorkoutCalories, getCurrentTimeStr, getDayMonthLabel } from '../utils/date';
import type { MealInput, WorkoutInput } from '../services/healthService';

type QuickMode = 'steps' | 'workout' | 'meal';

interface QuickAddSheetProps {
  selectedDate: string;
  currentSteps: number;
  currentWaterMl: number;
  onClose: () => void;
  onAddStepsAndWater: (deltaSteps: number, deltaWaterMl: number) => Promise<void>;
  onCreateWorkout: (input: WorkoutInput) => Promise<void>;
  onCreateMeal: (input: MealInput) => Promise<void>;
}

export function QuickAddSheet({
  selectedDate,
  currentSteps,
  currentWaterMl,
  onClose,
  onAddStepsAndWater,
  onCreateWorkout,
  onCreateMeal,
}: QuickAddSheetProps) {
  const [mode, setMode] = useState<QuickMode>('steps');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Steps & Water state
  const [deltaSteps, setDeltaSteps] = useState('500');
  const [deltaWater, setDeltaWater] = useState('250');

  // Workout state
  const [wTitle, setWTitle] = useState('');
  const [wCategory, setWCategory] = useState<WorkoutCategory>('yoga');
  const [wDuration, setWDuration] = useState('30');
  const [wIntensity, setWIntensity] = useState<WorkoutIntensity>('moderate');

  // Meal state
  const [mName, setMName] = useState('');
  const [mType, setMType] = useState<MealType>('lunch');
  const [mCalories, setMCalories] = useState('400');
  const [mProtein, setMProtein] = useState('20');
  const [mCarbs, setMCarbs] = useState('45');
  const [mFat, setMFat] = useState('12');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === 'steps') {
        await onAddStepsAndWater(Number(deltaSteps) || 0, Number(deltaWater) || 0);
      } else if (mode === 'workout') {
        if (!wTitle.trim()) {
          setError('Vui lòng nhập tên bài tập.');
          setBusy(false);
          return;
        }
        const dur = Math.max(1, Number(wDuration) || 20);
        await onCreateWorkout({
          date: selectedDate,
          title: wTitle.trim(),
          category: wCategory,
          durationMin: dur,
          intensity: wIntensity,
          calories: estimateWorkoutCalories(wCategory, dur, wIntensity),
          note: '',
        });
      } else {
        if (!mName.trim()) {
          setError('Vui lòng nhập tên món ăn.');
          setBusy(false);
          return;
        }
        await onCreateMeal({
          date: selectedDate,
          name: mName.trim(),
          mealType: mType,
          time: getCurrentTimeStr(),
          calories: Number(mCalories) || 0,
          proteinG: Number(mProtein) || 0,
          carbsG: Number(mCarbs) || 0,
          fatG: Number(mFat) || 0,
          note: '',
        });
      }
      onClose();
    } catch {
      setError('Không thể lưu dữ liệu. Vui lòng thử lại.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[#2D1B22]/35 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-add-title"
    >
      <div className="bg-white border border-[#EED8E2] rounded-t-3xl sm:rounded-3xl max-w-md w-full p-6 max-h-[90vh] overflow-y-auto">
        <div className="w-10 h-1 bg-[#EED8E2] rounded-full mx-auto mb-4 sm:hidden" />

        <div className="flex items-center justify-between gap-4 mb-5">
          <div>
            <h2 id="quick-add-title" className="font-display text-2xl font-semibold text-[#2D1B22]">
              Ghi nhanh
            </h2>
            <p className="text-xs text-[#6F545F] mt-0.5">Ngày {getDayMonthLabel(selectedDate)}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="w-10 h-10 rounded-full hover:bg-[#FAF0F4] text-[#6F545F] flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1 p-1 bg-[#FAF0F4] rounded-xl mb-5">
          {(
            [
              ['steps', 'Bước & nước'],
              ['workout', 'Bài tập'],
              ['meal', 'Bữa ăn'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setMode(id);
                setError(null);
              }}
              className={`py-2 px-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer min-h-[38px] ${
                mode === id ? 'bg-white text-[#2D1B22] shadow-xs' : 'text-[#6F545F] hover:text-[#2D1B22]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'steps' && (
            <>
              <div>
                <label htmlFor="qa-steps" className="block text-sm font-medium text-[#2D1B22] mb-1">
                  Cộng thêm bước chân
                </label>
                <p className="text-xs text-[#6F545F] mb-2 tabular-nums">
                  Hiện có: {currentSteps.toLocaleString('vi-VN')} bước
                </p>
                <input
                  id="qa-steps"
                  type="number"
                  min={0}
                  max={50000}
                  value={deltaSteps}
                  onChange={(e) => setDeltaSteps(e.target.value)}
                  className="w-full rounded-xl border border-[#EED8E2] bg-[#FDF8FA] px-3.5 py-2.5 text-sm text-[#2D1B22] tabular-nums focus:bg-white"
                />
                <div className="flex flex-wrap gap-2 mt-2">
                  {[250, 500, 1000, 2000].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setDeltaSteps(String(val))}
                      className="px-3 py-1.5 rounded-lg bg-[#FAF0F4] hover:bg-[#F5E5EC] text-xs font-medium text-[#2D1B22] tabular-nums cursor-pointer"
                    >
                      +{val.toLocaleString('vi-VN')}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="qa-water" className="block text-sm font-medium text-[#2D1B22] mb-1">
                  Cộng thêm nước uống (ml)
                </label>
                <p className="text-xs text-[#6F545F] mb-2 tabular-nums">
                  Hiện có: {currentWaterMl.toLocaleString('vi-VN')} ml
                </p>
                <input
                  id="qa-water"
                  type="number"
                  min={0}
                  max={3000}
                  step={50}
                  value={deltaWater}
                  onChange={(e) => setDeltaWater(e.target.value)}
                  className="w-full rounded-xl border border-[#EED8E2] bg-[#FDF8FA] px-3.5 py-2.5 text-sm text-[#2D1B22] tabular-nums focus:bg-white"
                />
              </div>
            </>
          )}

          {mode === 'workout' && (
            <>
              <div>
                <label htmlFor="qa-w-title" className="block text-sm font-medium text-[#2D1B22] mb-1.5">
                  Tên bài tập
                </label>
                <input
                  id="qa-w-title"
                  type="text"
                  maxLength={FIELD_LIMITS.titleMax}
                  placeholder="Ví dụ: Pilates buổi sáng"
                  value={wTitle}
                  onChange={(e) => setWTitle(e.target.value)}
                  className="w-full rounded-xl border border-[#EED8E2] bg-[#FDF8FA] px-3.5 py-2.5 text-sm text-[#2D1B22] focus:bg-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="qa-w-cat" className="block text-sm font-medium text-[#2D1B22] mb-1.5">
                    Nhóm bài tập
                  </label>
                  <select
                    id="qa-w-cat"
                    value={wCategory}
                    onChange={(e) => setWCategory(e.target.value as WorkoutCategory)}
                    className="w-full rounded-xl border border-[#EED8E2] bg-[#FDF8FA] px-3 py-2.5 text-sm text-[#2D1B22] focus:bg-white"
                  >
                    {(Object.keys(WORKOUT_CATEGORY_LABELS) as WorkoutCategory[]).map((c) => (
                      <option key={c} value={c}>
                        {WORKOUT_CATEGORY_LABELS[c]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="qa-w-dur" className="block text-sm font-medium text-[#2D1B22] mb-1.5">
                    Thời lượng (phút)
                  </label>
                  <input
                    id="qa-w-dur"
                    type="number"
                    min={1}
                    max={FIELD_LIMITS.durationMax}
                    value={wDuration}
                    onChange={(e) => setWDuration(e.target.value)}
                    className="w-full rounded-xl border border-[#EED8E2] bg-[#FDF8FA] px-3.5 py-2.5 text-sm text-[#2D1B22] tabular-nums focus:bg-white"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="qa-w-int" className="block text-sm font-medium text-[#2D1B22] mb-1.5">
                  Cường độ
                </label>
                <select
                  id="qa-w-int"
                  value={wIntensity}
                  onChange={(e) => setWIntensity(e.target.value as WorkoutIntensity)}
                  className="w-full rounded-xl border border-[#EED8E2] bg-[#FDF8FA] px-3 py-2.5 text-sm text-[#2D1B22] focus:bg-white"
                >
                  {(Object.keys(INTENSITY_LABELS) as WorkoutIntensity[]).map((i) => (
                    <option key={i} value={i}>
                      {INTENSITY_LABELS[i]}
                    </option>
                  ))}
                </select>
              </div>
              <p className="text-xs text-[#6F545F] tabular-nums">
                Ước tính tiêu hao:{' '}
                <strong className="text-[#2D1B22]">
                  {estimateWorkoutCalories(wCategory, Math.max(1, Number(wDuration) || 20), wIntensity)} kcal
                </strong>
              </p>
            </>
          )}

          {mode === 'meal' && (
            <>
              <div>
                <label htmlFor="qa-m-name" className="block text-sm font-medium text-[#2D1B22] mb-1.5">
                  Tên món ăn
                </label>
                <input
                  id="qa-m-name"
                  type="text"
                  maxLength={FIELD_LIMITS.mealNameMax}
                  placeholder="Ví dụ: Salad cá hồi"
                  value={mName}
                  onChange={(e) => setMName(e.target.value)}
                  className="w-full rounded-xl border border-[#EED8E2] bg-[#FDF8FA] px-3.5 py-2.5 text-sm text-[#2D1B22] focus:bg-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="qa-m-type" className="block text-sm font-medium text-[#2D1B22] mb-1.5">
                    Bữa ăn
                  </label>
                  <select
                    id="qa-m-type"
                    value={mType}
                    onChange={(e) => setMType(e.target.value as MealType)}
                    className="w-full rounded-xl border border-[#EED8E2] bg-[#FDF8FA] px-3 py-2.5 text-sm text-[#2D1B22] focus:bg-white"
                  >
                    {(Object.keys(MEAL_TYPE_LABELS) as MealType[]).map((t) => (
                      <option key={t} value={t}>
                        {MEAL_TYPE_LABELS[t]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="qa-m-cal" className="block text-sm font-medium text-[#2D1B22] mb-1.5">
                    Năng lượng (kcal)
                  </label>
                  <input
                    id="qa-m-cal"
                    type="number"
                    min={0}
                    max={FIELD_LIMITS.mealCalMax}
                    value={mCalories}
                    onChange={(e) => setMCalories(e.target.value)}
                    className="w-full rounded-xl border border-[#EED8E2] bg-[#FDF8FA] px-3.5 py-2.5 text-sm text-[#2D1B22] tabular-nums focus:bg-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label htmlFor="qa-m-p" className="block text-xs text-[#6F545F] mb-1">
                    Đạm (g)
                  </label>
                  <input
                    id="qa-m-p"
                    type="number"
                    min={0}
                    max={FIELD_LIMITS.proteinMax}
                    value={mProtein}
                    onChange={(e) => setMProtein(e.target.value)}
                    className="w-full rounded-xl border border-[#EED8E2] bg-[#FDF8FA] px-3 py-2 text-sm text-[#2D1B22] tabular-nums focus:bg-white"
                  />
                </div>
                <div>
                  <label htmlFor="qa-m-c" className="block text-xs text-[#6F545F] mb-1">
                    Tinh bột (g)
                  </label>
                  <input
                    id="qa-m-c"
                    type="number"
                    min={0}
                    max={FIELD_LIMITS.carbsMax}
                    value={mCarbs}
                    onChange={(e) => setMCarbs(e.target.value)}
                    className="w-full rounded-xl border border-[#EED8E2] bg-[#FDF8FA] px-3 py-2 text-sm text-[#2D1B22] tabular-nums focus:bg-white"
                  />
                </div>
                <div>
                  <label htmlFor="qa-m-f" className="block text-xs text-[#6F545F] mb-1">
                    Chất béo (g)
                  </label>
                  <input
                    id="qa-m-f"
                    type="number"
                    min={0}
                    max={FIELD_LIMITS.fatMax}
                    value={mFat}
                    onChange={(e) => setMFat(e.target.value)}
                    className="w-full rounded-xl border border-[#EED8E2] bg-[#FDF8FA] px-3 py-2 text-sm text-[#2D1B22] tabular-nums focus:bg-white"
                  />
                </div>
              </div>
            </>
          )}

          {error && <p className="text-sm text-[#A9324F]">{error}</p>}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-full text-sm font-medium text-[#6F545F] hover:bg-[#FAF0F4] transition-colors cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={busy}
              className="px-6 py-2.5 rounded-full bg-[#C95B7F] hover:bg-[#B2486B] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {busy ? 'Đang lưu...' : 'Lưu ngay'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
