import { useEffect, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import {
  FIELD_LIMITS,
  MEAL_PRESETS,
  MEAL_TYPE_LABELS,
  WELLNESS_IMAGES,
  type MealEntry,
  type MealType,
  type UserProfile,
} from '../types/health';
import { formatNumber, getCurrentTimeStr, getDayMonthLabel } from '../utils/date';
import type { MealInput } from '../services/healthService';
import { WellnessImage } from './WellnessImage';

interface NutritionViewProps {
  profile: UserProfile;
  selectedDate: string;
  meals: MealEntry[];
  onCreate: (input: MealInput) => Promise<void>;
  onUpdate: (id: string, input: MealInput) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const MEAL_ORDER: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack'];

export function NutritionView({
  profile,
  selectedDate,
  meals,
  onCreate,
  onUpdate,
  onDelete,
}: NutritionViewProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [mealType, setMealType] = useState<MealType>('breakfast');
  const [time, setTime] = useState(getCurrentTimeStr());
  const [calories, setCalories] = useState('350');
  const [proteinG, setProteinG] = useState('20');
  const [carbsG, setCarbsG] = useState('40');
  const [fatG, setFatG] = useState('10');
  const [date, setDate] = useState(selectedDate);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!editingId) setDate(selectedDate);
  }, [selectedDate, editingId]);

  const dayMeals = meals.filter((m) => m.date === selectedDate);
  const totalCalories = dayMeals.reduce((acc, m) => acc + m.calories, 0);
  const totalProtein = dayMeals.reduce((acc, m) => acc + m.proteinG, 0);
  const totalCarbs = dayMeals.reduce((acc, m) => acc + m.carbsG, 0);
  const totalFat = dayMeals.reduce((acc, m) => acc + m.fatG, 0);

  const caloriePct = Math.min(100, Math.round((totalCalories / Math.max(1, profile.dailyCalorieGoal)) * 100));
  const proteinPct = Math.min(100, Math.round((totalProtein / Math.max(1, profile.proteinGoalG)) * 100));
  const carbsPct = Math.min(100, Math.round((totalCarbs / Math.max(1, profile.carbsGoalG)) * 100));
  const fatPct = Math.min(100, Math.round((totalFat / Math.max(1, profile.fatGoalG)) * 100));

  function resetForm() {
    setEditingId(null);
    setName('');
    setMealType('breakfast');
    setTime(getCurrentTimeStr());
    setCalories('350');
    setProteinG('20');
    setCarbsG('40');
    setFatG('10');
    setDate(selectedDate);
    setNote('');
    setError(null);
  }

  function startEdit(entry: MealEntry) {
    setEditingId(entry.id);
    setName(entry.name);
    setMealType(entry.mealType);
    setTime(entry.time);
    setCalories(String(entry.calories));
    setProteinG(String(entry.proteinG));
    setCarbsG(String(entry.carbsG));
    setFatG(String(entry.fatG));
    setDate(entry.date);
    setNote(entry.note);
    setError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError('Vui lòng nhập tên món ăn.');
      return;
    }
    setSaving(true);
    try {
      const payload: MealInput = {
        date,
        name: name.trim(),
        mealType,
        time,
        calories: Math.max(0, Number(calories) || 0),
        proteinG: Math.max(0, Number(proteinG) || 0),
        carbsG: Math.max(0, Number(carbsG) || 0),
        fatG: Math.max(0, Number(fatG) || 0),
        note: note.trim(),
      };
      if (editingId) {
        await onUpdate(editingId, payload);
      } else {
        await onCreate(payload);
      }
      resetForm();
    } catch {
      setError('Không thể lưu bữa ăn. Vui lòng thử lại.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Nutrition Editorial Summary Banner */}
      <section className="bg-white border border-[#EED8E2] rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div>
            <p className="text-sm text-[#6F545F] mb-1">Dinh dưỡng ngày {getDayMonthLabel(selectedDate)}</p>
            <h1 className="font-display text-3xl font-bold text-[#2D1B22] tracking-tight mb-2">
              Chế độ ăn uống cân bằng
            </h1>
            <div className="flex items-baseline gap-2 mt-3">
              <span className="text-3xl font-bold text-[#2D1B22] tabular-nums">
                {formatNumber(totalCalories)}
              </span>
              <span className="text-sm text-[#6F545F] tabular-nums">
                / {formatNumber(profile.dailyCalorieGoal)} kcal ({caloriePct}%)
              </span>
            </div>
            <div className="w-full h-3 rounded-full bg-[#FAF0F4] overflow-hidden mt-3">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${caloriePct}%`,
                  backgroundColor: totalCalories > profile.dailyCalorieGoal ? '#CF7455' : '#C95B7F',
                  transition: 'width 350ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              />
            </div>
            <p className="text-xs text-[#6F545F] mt-2 tabular-nums">
              {totalCalories > profile.dailyCalorieGoal
                ? `Vượt mục tiêu ${formatNumber(totalCalories - profile.dailyCalorieGoal)} kcal`
                : `Còn lại ${formatNumber(profile.dailyCalorieGoal - totalCalories)} kcal cho hôm nay`}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-[#EED8E2]">
            <div>
              <p className="text-xs text-[#6F545F]">Đạm (Protein)</p>
              <p className="text-base font-bold text-[#2D1B22] tabular-nums mt-0.5">
                {totalProtein}g <span className="text-xs font-normal text-[#6F545F]">/ {profile.proteinGoalG}g</span>
              </p>
              <div className="w-full h-1.5 rounded-full bg-[#FAF0F4] overflow-hidden mt-2">
                <div className="h-full rounded-full bg-[#C95B7F]" style={{ width: `${proteinPct}%` }} />
              </div>
            </div>

            <div>
              <p className="text-xs text-[#6F545F]">Tinh bột (Carbs)</p>
              <p className="text-base font-bold text-[#2D1B22] tabular-nums mt-0.5">
                {totalCarbs}g <span className="text-xs font-normal text-[#6F545F]">/ {profile.carbsGoalG}g</span>
              </p>
              <div className="w-full h-1.5 rounded-full bg-[#EDF5F1] overflow-hidden mt-2">
                <div className="h-full rounded-full bg-[#4E8A72]" style={{ width: `${carbsPct}%` }} />
              </div>
            </div>

            <div>
              <p className="text-xs text-[#6F545F]">Chất béo (Fat)</p>
              <p className="text-base font-bold text-[#2D1B22] tabular-nums mt-0.5">
                {totalFat}g <span className="text-xs font-normal text-[#6F545F]">/ {profile.fatGoalG}g</span>
              </p>
              <div className="w-full h-1.5 rounded-full bg-[#FBF1ED] overflow-hidden mt-2">
                <div className="h-full rounded-full bg-[#CF7455]" style={{ width: `${fatPct}%` }} />
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[190px] lg:min-h-full">
          <WellnessImage
            src={WELLNESS_IMAGES.mealBowl}
            alt="Bát sữa chua Hy Lạp cùng dâu tây và hạt granola trong bát gốm hồng pastel"
            fallbackLabel="Bữa ăn lành mạnh"
            className="w-full h-full object-cover"
          />
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Meal Input Form */}
        <section className="lg:col-span-5 bg-white border border-[#EED8E2] rounded-3xl p-6">
          <h2 className="text-lg font-semibold text-[#2D1B22] mb-4">
            {editingId ? 'Chỉnh sửa bữa ăn' : 'Ghi lại món ăn'}
          </h2>

          {!editingId && (
            <div className="mb-4">
              <p className="text-xs text-[#6F545F] mb-2">Món gợi ý chọn nhanh</p>
              <div className="flex flex-wrap gap-2">
                {MEAL_PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => {
                      setName(preset.name);
                      setMealType(preset.mealType);
                      setTime(preset.time);
                      setCalories(String(preset.calories));
                      setProteinG(String(preset.proteinG));
                      setCarbsG(String(preset.carbsG));
                      setFatG(String(preset.fatG));
                    }}
                    className="px-3 py-1.5 rounded-xl bg-[#FAF0F4] hover:bg-[#F5E5EC] text-xs font-medium text-[#2D1B22] transition-colors cursor-pointer"
                  >
                    {preset.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="m-name" className="block text-sm font-medium text-[#2D1B22] mb-1.5">
                Tên món ăn
              </label>
              <input
                id="m-name"
                type="text"
                maxLength={FIELD_LIMITS.mealNameMax}
                placeholder="Ví dụ: Cơm gạo lứt ức gà"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-[#EED8E2] bg-[#FDF8FA] px-3.5 py-2.5 text-sm text-[#2D1B22] focus:bg-white"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label htmlFor="m-date" className="block text-sm font-medium text-[#2D1B22] mb-1.5">
                  Ngày
                </label>
                <input
                  id="m-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-xl border border-[#EED8E2] bg-[#FDF8FA] px-2.5 py-2.5 text-sm text-[#2D1B22] tabular-nums focus:bg-white"
                />
              </div>

              <div>
                <label htmlFor="m-type" className="block text-sm font-medium text-[#2D1B22] mb-1.5">
                  Bữa ăn
                </label>
                <select
                  id="m-type"
                  value={mealType}
                  onChange={(e) => setMealType(e.target.value as MealType)}
                  className="w-full rounded-xl border border-[#EED8E2] bg-[#FDF8FA] px-2.5 py-2.5 text-sm text-[#2D1B22] focus:bg-white"
                >
                  {MEAL_ORDER.map((type) => (
                    <option key={type} value={type}>
                      {MEAL_TYPE_LABELS[type]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="m-time" className="block text-sm font-medium text-[#2D1B22] mb-1.5">
                  Giờ ăn
                </label>
                <input
                  id="m-time"
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full rounded-xl border border-[#EED8E2] bg-[#FDF8FA] px-2.5 py-2.5 text-sm text-[#2D1B22] tabular-nums focus:bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div>
                <label htmlFor="m-cal" className="block text-xs text-[#6F545F] mb-1">
                  Calo (kcal)
                </label>
                <input
                  id="m-cal"
                  type="number"
                  min={0}
                  max={FIELD_LIMITS.mealCalMax}
                  value={calories}
                  onChange={(e) => setCalories(e.target.value)}
                  className="w-full rounded-xl border border-[#EED8E2] bg-[#FDF8FA] px-3 py-2 text-sm text-[#2D1B22] tabular-nums focus:bg-white"
                />
              </div>
              <div>
                <label htmlFor="m-pro" className="block text-xs text-[#6F545F] mb-1">
                  Đạm (g)
                </label>
                <input
                  id="m-pro"
                  type="number"
                  min={0}
                  max={FIELD_LIMITS.proteinMax}
                  value={proteinG}
                  onChange={(e) => setProteinG(e.target.value)}
                  className="w-full rounded-xl border border-[#EED8E2] bg-[#FDF8FA] px-3 py-2 text-sm text-[#2D1B22] tabular-nums focus:bg-white"
                />
              </div>
              <div>
                <label htmlFor="m-carb" className="block text-xs text-[#6F545F] mb-1">
                  Tinh bột (g)
                </label>
                <input
                  id="m-carb"
                  type="number"
                  min={0}
                  max={FIELD_LIMITS.carbsMax}
                  value={carbsG}
                  onChange={(e) => setCarbsG(e.target.value)}
                  className="w-full rounded-xl border border-[#EED8E2] bg-[#FDF8FA] px-3 py-2 text-sm text-[#2D1B22] tabular-nums focus:bg-white"
                />
              </div>
              <div>
                <label htmlFor="m-fat" className="block text-xs text-[#6F545F] mb-1">
                  Béo (g)
                </label>
                <input
                  id="m-fat"
                  type="number"
                  min={0}
                  max={FIELD_LIMITS.fatMax}
                  value={fatG}
                  onChange={(e) => setFatG(e.target.value)}
                  className="w-full rounded-xl border border-[#EED8E2] bg-[#FDF8FA] px-3 py-2 text-sm text-[#2D1B22] tabular-nums focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label htmlFor="m-note" className="block text-sm font-medium text-[#2D1B22] mb-1.5">
                Ghi chú (không bắt buộc)
              </label>
              <textarea
                id="m-note"
                rows={2}
                maxLength={FIELD_LIMITS.entryNoteMax}
                placeholder="Khẩu phần, cách chế biến hoặc cảm giác sau khi ăn..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full rounded-xl border border-[#EED8E2] bg-[#FDF8FA] px-3.5 py-2.5 text-sm text-[#2D1B22] resize-none focus:bg-white"
              />
            </div>

            {error && <p className="text-sm text-[#A9324F]">{error}</p>}

            <div className="flex items-center gap-3 pt-1">
              <button
                type="submit"
                disabled={saving}
                className="flex-1 py-2.5 px-5 rounded-full bg-[#C95B7F] hover:bg-[#B2486B] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer min-h-[44px]"
              >
                {saving ? 'Đang lưu...' : editingId ? 'Cập nhật món ăn' : 'Lưu bữa ăn'}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="py-2.5 px-5 rounded-full text-sm font-medium text-[#6F545F] hover:bg-[#FAF0F4] cursor-pointer min-h-[44px]"
                >
                  Hủy
                </button>
              )}
            </div>
          </form>
        </section>

        {/* Meals Grouped by Slot */}
        <section className="lg:col-span-7 bg-white border border-[#EED8E2] rounded-3xl p-6 space-y-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold text-[#2D1B22]">
              Thực đơn ngày {getDayMonthLabel(selectedDate)}
            </h2>
            <span className="text-xs text-[#6F545F] tabular-nums">{dayMeals.length} món đã ghi</span>
          </div>

          {MEAL_ORDER.map((slot) => {
            const slotMeals = dayMeals.filter((m) => m.mealType === slot);
            const slotCal = slotMeals.reduce((acc, m) => acc + m.calories, 0);
            return (
              <div key={slot} className="pt-4 first:pt-0 border-t first:border-t-0 border-[#F4E6EC]">
                <div className="flex items-center justify-between gap-3 mb-2">
                  <h3 className="text-sm font-semibold text-[#2D1B22]">{MEAL_TYPE_LABELS[slot]}</h3>
                  <span className="text-xs font-medium text-[#6F545F] tabular-nums">{slotCal} kcal</span>
                </div>
                {slotMeals.length === 0 ? (
                  <p className="text-xs text-[#967885] py-2">Chưa có món ăn cho bữa này.</p>
                ) : (
                  <ul className="divide-y divide-[#F7ECF1]">
                    {slotMeals.map((m) => (
                      <li key={m.id} className="py-3 flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#2D1B22] truncate">{m.name}</p>
                          <p className="text-xs text-[#6F545F] mt-0.5 tabular-nums">
                            {m.time} · {m.calories} kcal · Đạm {m.proteinG}g · Tinh bột {m.carbsG}g · Béo {m.fatG}g
                          </p>
                          {m.note && (
                            <p className="text-xs text-[#6F545F] mt-1 leading-relaxed">{m.note}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEdit(m)}
                            aria-label={`Chỉnh sửa ${m.name}`}
                            className="w-9 h-9 rounded-full hover:bg-[#FAF0F4] text-[#6F545F] hover:text-[#2D1B22] flex items-center justify-center cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(m.id)}
                            aria-label={`Xóa ${m.name}`}
                            className="w-9 h-9 rounded-full hover:bg-[#FDEEF2] text-[#6F545F] hover:text-[#A9324F] flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </section>
      </div>
    </div>
  );
}
