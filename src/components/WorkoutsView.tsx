import { useEffect, useState } from 'react';
import { Pause, Pencil, Play, RotateCcw, Trash2 } from 'lucide-react';
import {
  FIELD_LIMITS,
  INTENSITY_LABELS,
  WELLNESS_IMAGES,
  WORKOUT_CATEGORY_COLORS,
  WORKOUT_CATEGORY_LABELS,
  WORKOUT_PRESETS,
  type WorkoutCategory,
  type WorkoutEntry,
  type WorkoutIntensity,
} from '../types/health';
import {
  estimateWorkoutCalories,
  formatDurationSeconds,
  formatNumber,
  getDayMonthLabel,
} from '../utils/date';
import type { WorkoutInput } from '../services/healthService';
import { WellnessImage } from './WellnessImage';

interface WorkoutsViewProps {
  selectedDate: string;
  workouts: WorkoutEntry[];
  workoutGoalMin: number;
  onCreate: (input: WorkoutInput) => Promise<void>;
  onUpdate: (id: string, input: WorkoutInput) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function WorkoutsView({
  selectedDate,
  workouts,
  workoutGoalMin,
  onCreate,
  onUpdate,
  onDelete,
}: WorkoutsViewProps) {
  const [filter, setFilter] = useState<'all' | WorkoutCategory>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<WorkoutCategory>('yoga');
  const [durationMin, setDurationMin] = useState('30');
  const [intensity, setIntensity] = useState<WorkoutIntensity>('moderate');
  const [calories, setCalories] = useState('114');
  const [calManual, setCalManual] = useState(false);
  const [date, setDate] = useState(selectedDate);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Built-in workout stopwatch (client-side state)
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);

  useEffect(() => {
    if (!editingId) setDate(selectedDate);
  }, [selectedDate, editingId]);

  useEffect(() => {
    if (!calManual) {
      const dur = Math.max(1, Number(durationMin) || 1);
      setCalories(String(estimateWorkoutCalories(category, dur, intensity)));
    }
  }, [category, durationMin, intensity, calManual]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => setTimerSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  function resetForm() {
    setEditingId(null);
    setTitle('');
    setCategory('yoga');
    setDurationMin('30');
    setIntensity('moderate');
    setCalManual(false);
    setDate(selectedDate);
    setNote('');
    setError(null);
  }

  function startEdit(entry: WorkoutEntry) {
    setEditingId(entry.id);
    setTitle(entry.title);
    setCategory(entry.category);
    setDurationMin(String(entry.durationMin));
    setIntensity(entry.intensity);
    setCalories(String(entry.calories));
    setCalManual(true);
    setDate(entry.date);
    setNote(entry.note);
    setError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError('Vui lòng nhập tên bài tập.');
      return;
    }
    setSaving(true);
    try {
      const payload: WorkoutInput = {
        date,
        title: title.trim(),
        category,
        durationMin: Math.max(1, Number(durationMin) || 1),
        intensity,
        calories: Math.max(0, Number(calories) || 0),
        note: note.trim(),
      };
      if (editingId) {
        await onUpdate(editingId, payload);
      } else {
        await onCreate(payload);
      }
      resetForm();
    } catch {
      setError('Không thể lưu bài tập. Vui lòng thử lại.');
    } finally {
      setSaving(false);
    }
  }

  function applyTimerToForm() {
    const mins = Math.max(1, Math.round(timerSeconds / 60));
    setDurationMin(String(mins));
    setCalManual(false);
    setTimerRunning(false);
  }

  const todayMinutes = workouts
    .filter((w) => w.date === selectedDate)
    .reduce((acc, w) => acc + w.durationMin, 0);
  const filtered = filter === 'all' ? workouts : workouts.filter((w) => w.category === filter);
  const totalFilteredMin = filtered.reduce((acc, w) => acc + w.durationMin, 0);
  const totalFilteredCal = filtered.reduce((acc, w) => acc + w.calories, 0);

  return (
    <div className="space-y-6">
      {/* Editorial Top Banner */}
      <section className="bg-white border border-[#EED8E2] rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-5">
          <div>
            <p className="text-sm text-[#6F545F] mb-1">Nhật ký rèn luyện</p>
            <h1 className="font-display text-3xl font-bold text-[#2D1B22] tracking-tight mb-2">
              Bài tập hằng ngày
            </h1>
            <p className="text-sm text-[#6F545F] leading-relaxed max-w-lg">
              Ghi nhận từng buổi tập để theo dõi tổng thời lượng và lượng năng lượng tiêu hao.
              Ngày {getDayMonthLabel(selectedDate)}: <strong className="text-[#2D1B22] tabular-nums">{todayMinutes}</strong> /{' '}
              <span className="tabular-nums">{workoutGoalMin} phút</span>.
            </p>
          </div>

          {/* Built-in stopwatch */}
          <div className="flex flex-wrap items-center justify-between gap-4 bg-[#FAF0F4] rounded-2xl px-4 py-3">
            <div>
              <p className="text-xs text-[#6F545F]">Đồng hồ bấm giờ buổi tập</p>
              <p className="text-2xl font-bold text-[#2D1B22] tabular-nums mt-0.5">
                {formatDurationSeconds(timerSeconds)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTimerRunning((v) => !v)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#C95B7F] hover:bg-[#B2486B] text-white text-xs font-medium cursor-pointer min-h-[38px]"
              >
                {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{timerRunning ? 'Tạm dừng' : 'Bắt đầu'}</span>
              </button>
              {timerSeconds > 0 && (
                <>
                  <button
                    type="button"
                    onClick={applyTimerToForm}
                    className="px-3.5 py-2 rounded-full bg-white border border-[#EED8E2] hover:bg-[#FDF8FA] text-[#2D1B22] text-xs font-medium cursor-pointer min-h-[38px]"
                  >
                    Dùng số phút
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTimerRunning(false);
                      setTimerSeconds(0);
                    }}
                    aria-label="Đặt lại đồng hồ"
                    className="w-9 h-9 rounded-full hover:bg-white text-[#6F545F] flex items-center justify-center cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[180px] lg:min-h-full">
          <WellnessImage
            src={WELLNESS_IMAGES.workoutGear}
            alt="Dụng cụ tập Pilates tông hồng pastel trên kệ sáng"
            fallbackLabel="Dụng cụ tập luyện"
            className="w-full h-full object-cover"
          />
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form */}
        <section className="lg:col-span-5 bg-white border border-[#EED8E2] rounded-3xl p-6">
          <h2 className="text-lg font-semibold text-[#2D1B22] mb-4">
            {editingId ? 'Chỉnh sửa bài tập' : 'Thêm bài tập mới'}
          </h2>

          {/* Quick presets */}
          {!editingId && (
            <div className="mb-4">
              <p className="text-xs text-[#6F545F] mb-2">Gợi ý chọn nhanh</p>
              <div className="flex flex-wrap gap-2">
                {WORKOUT_PRESETS.map((preset) => (
                  <button
                    key={preset.title}
                    type="button"
                    onClick={() => {
                      setTitle(preset.title);
                      setCategory(preset.category);
                      setDurationMin(String(preset.durationMin));
                      setIntensity(preset.intensity);
                      setCalories(String(preset.calories));
                      setCalManual(true);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-[#FAF0F4] hover:bg-[#F5E5EC] text-xs font-medium text-[#2D1B22] transition-colors cursor-pointer"
                  >
                    {preset.title} · {preset.durationMin}p
                  </button>
                ))}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="w-title" className="block text-sm font-medium text-[#2D1B22] mb-1.5">
                Tên bài tập
              </label>
              <input
                id="w-title"
                type="text"
                maxLength={FIELD_LIMITS.titleMax}
                placeholder="Ví dụ: Pilates kéo giãn toàn thân"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border border-[#EED8E2] bg-[#FDF8FA] px-3.5 py-2.5 text-sm text-[#2D1B22] focus:bg-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="w-date" className="block text-sm font-medium text-[#2D1B22] mb-1.5">
                  Ngày tập
                </label>
                <input
                  id="w-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-xl border border-[#EED8E2] bg-[#FDF8FA] px-3 py-2.5 text-sm text-[#2D1B22] tabular-nums focus:bg-white"
                />
              </div>

              <div>
                <label htmlFor="w-category" className="block text-sm font-medium text-[#2D1B22] mb-1.5">
                  Nhóm bài tập
                </label>
                <select
                  id="w-category"
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value as WorkoutCategory);
                    setCalManual(false);
                  }}
                  className="w-full rounded-xl border border-[#EED8E2] bg-[#FDF8FA] px-3 py-2.5 text-sm text-[#2D1B22] focus:bg-white"
                >
                  {(Object.keys(WORKOUT_CATEGORY_LABELS) as WorkoutCategory[]).map((cat) => (
                    <option key={cat} value={cat}>
                      {WORKOUT_CATEGORY_LABELS[cat]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label htmlFor="w-dur" className="block text-sm font-medium text-[#2D1B22] mb-1.5">
                  Số phút
                </label>
                <input
                  id="w-dur"
                  type="number"
                  min={FIELD_LIMITS.durationMin}
                  max={FIELD_LIMITS.durationMax}
                  value={durationMin}
                  onChange={(e) => {
                    setDurationMin(e.target.value);
                    setCalManual(false);
                  }}
                  className="w-full rounded-xl border border-[#EED8E2] bg-[#FDF8FA] px-3 py-2.5 text-sm text-[#2D1B22] tabular-nums focus:bg-white"
                />
              </div>

              <div>
                <label htmlFor="w-int" className="block text-sm font-medium text-[#2D1B22] mb-1.5">
                  Cường độ
                </label>
                <select
                  id="w-int"
                  value={intensity}
                  onChange={(e) => {
                    setIntensity(e.target.value as WorkoutIntensity);
                    setCalManual(false);
                  }}
                  className="w-full rounded-xl border border-[#EED8E2] bg-[#FDF8FA] px-2.5 py-2.5 text-sm text-[#2D1B22] focus:bg-white"
                >
                  {(Object.keys(INTENSITY_LABELS) as WorkoutIntensity[]).map((key) => (
                    <option key={key} value={key}>
                      {INTENSITY_LABELS[key]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="w-cal" className="block text-sm font-medium text-[#2D1B22] mb-1.5">
                  Calo (kcal)
                </label>
                <input
                  id="w-cal"
                  type="number"
                  min={0}
                  max={FIELD_LIMITS.workoutCalMax}
                  value={calories}
                  onChange={(e) => {
                    setCalories(e.target.value);
                    setCalManual(true);
                  }}
                  className="w-full rounded-xl border border-[#EED8E2] bg-[#FDF8FA] px-3 py-2.5 text-sm text-[#2D1B22] tabular-nums focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label htmlFor="w-note" className="block text-sm font-medium text-[#2D1B22] mb-1.5">
                Ghi chú (không bắt buộc)
              </label>
              <textarea
                id="w-note"
                rows={2}
                maxLength={FIELD_LIMITS.entryNoteMax}
                placeholder="Cảm nhận, mức tạ hoặc bài động tác yêu thích..."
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
                {saving ? 'Đang lưu...' : editingId ? 'Cập nhật bài tập' : 'Lưu bài tập'}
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

        {/* Workout History List */}
        <section className="lg:col-span-7 bg-white border border-[#EED8E2] rounded-3xl p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-lg font-semibold text-[#2D1B22]">Lịch sử tập luyện</h2>
              <p className="text-xs text-[#6F545F] mt-0.5 tabular-nums">
                {filtered.length} buổi · {formatNumber(totalFilteredMin)} phút ·{' '}
                {formatNumber(totalFilteredCal)} kcal
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#FAF0F4] rounded-xl overflow-x-auto no-scrollbar mb-5">
            {(
              [
                ['all', 'Tất cả'],
                ['cardio', 'Cardio'],
                ['yoga', 'Yoga'],
                ['strength', 'Sức mạnh'],
                ['walking', 'Đi bộ'],
                ['other', 'Khác'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setFilter(id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  filter === id ? 'bg-white text-[#2D1B22] shadow-xs' : 'text-[#6F545F] hover:text-[#2D1B22]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm text-[#6F545F]">
                Chưa có buổi tập nào trong nhóm này. Hãy ghi lại buổi tập đầu tiên bên cạnh nhé!
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#F4E6EC]">
              {filtered.map((item) => (
                <li key={item.id} className="py-4 flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full mt-2 shrink-0"
                      style={{ backgroundColor: WORKOUT_CATEGORY_COLORS[item.category] }}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#2D1B22] truncate">{item.title}</p>
                      <p className="text-xs text-[#6F545F] mt-0.5 tabular-nums">
                        {getDayMonthLabel(item.date)} · {WORKOUT_CATEGORY_LABELS[item.category]} ·{' '}
                        {INTENSITY_LABELS[item.intensity]} · {item.durationMin} phút · {item.calories} kcal
                      </p>
                      {item.note && (
                        <p className="text-xs text-[#6F545F] mt-1 leading-relaxed">{item.note}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      aria-label={`Chỉnh sửa ${item.title}`}
                      className="w-9 h-9 rounded-full hover:bg-[#FAF0F4] text-[#6F545F] hover:text-[#2D1B22] flex items-center justify-center cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
                      aria-label={`Xóa ${item.title}`}
                      className="w-9 h-9 rounded-full hover:bg-[#FDEEF2] text-[#6F545F] hover:text-[#A9324F] flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
