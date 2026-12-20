import { useState } from 'react';
import { X } from 'lucide-react';
import { FIELD_LIMITS, type UserProfile } from '../types/health';

interface GoalsModalProps {
  profile: UserProfile;
  onClose: () => void;
  onSave: (values: {
    displayName: string;
    dailyStepGoal: number;
    dailyWaterGoalMl: number;
    dailyCalorieGoal: number;
    dailyWorkoutGoalMin: number;
    proteinGoalG: number;
    carbsGoalG: number;
    fatGoalG: number;
  }) => Promise<void>;
}

export function GoalsModal({ profile, onClose, onSave }: GoalsModalProps) {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [dailyStepGoal, setDailyStepGoal] = useState(String(profile.dailyStepGoal));
  const [dailyWaterGoalMl, setDailyWaterGoalMl] = useState(String(profile.dailyWaterGoalMl));
  const [dailyCalorieGoal, setDailyCalorieGoal] = useState(String(profile.dailyCalorieGoal));
  const [dailyWorkoutGoalMin, setDailyWorkoutGoalMin] = useState(String(profile.dailyWorkoutGoalMin));
  const [proteinGoalG, setProteinGoalG] = useState(String(profile.proteinGoalG));
  const [carbsGoalG, setCarbsGoalG] = useState(String(profile.carbsGoalG));
  const [fatGoalG, setFatGoalG] = useState(String(profile.fatGoalG));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!displayName.trim()) {
      setError('Vui lòng nhập tên hiển thị của bạn.');
      return;
    }
    setSaving(true);
    try {
      await onSave({
        displayName: displayName.trim(),
        dailyStepGoal: Number(dailyStepGoal),
        dailyWaterGoalMl: Number(dailyWaterGoalMl),
        dailyCalorieGoal: Number(dailyCalorieGoal),
        dailyWorkoutGoalMin: Number(dailyWorkoutGoalMin),
        proteinGoalG: Number(proteinGoalG),
        carbsGoalG: Number(carbsGoalG),
        fatGoalG: Number(fatGoalG),
      });
      onClose();
    } catch {
      setError('Không thể lưu mục tiêu lúc này. Vui lòng thử lại.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[#2D1B22]/35 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="goals-modal-title"
    >
      <div className="bg-white border border-[#EED8E2] rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 sm:p-7">
        <div className="flex items-center justify-between gap-4 mb-5">
          <div>
            <h2 id="goals-modal-title" className="font-display text-2xl font-semibold text-[#2D1B22]">
              Mục tiêu hằng ngày
            </h2>
            <p className="text-sm text-[#6F545F] mt-0.5">Điều chỉnh phù hợp với thể trạng hiện tại</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="w-10 h-10 rounded-full hover:bg-[#FAF0F4] text-[#6F545F] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="goal-name" className="block text-sm font-medium text-[#2D1B22] mb-1.5">
              Tên hiển thị
            </label>
            <input
              id="goal-name"
              type="text"
              maxLength={FIELD_LIMITS.displayNameMax}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-xl border border-[#EED8E2] bg-[#FDF8FA] px-3.5 py-2.5 text-sm text-[#2D1B22] focus:bg-white transition-colors"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="goal-steps" className="block text-sm font-medium text-[#2D1B22] mb-1.5">
                Bước chân / ngày
              </label>
              <input
                id="goal-steps"
                type="number"
                min={FIELD_LIMITS.stepGoalMin}
                max={FIELD_LIMITS.stepGoalMax}
                value={dailyStepGoal}
                onChange={(e) => setDailyStepGoal(e.target.value)}
                className="w-full rounded-xl border border-[#EED8E2] bg-[#FDF8FA] px-3.5 py-2.5 text-sm text-[#2D1B22] tabular-nums focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="goal-water" className="block text-sm font-medium text-[#2D1B22] mb-1.5">
                Nước uống (ml)
              </label>
              <input
                id="goal-water"
                type="number"
                min={FIELD_LIMITS.waterGoalMin}
                max={FIELD_LIMITS.waterGoalMax}
                step={50}
                value={dailyWaterGoalMl}
                onChange={(e) => setDailyWaterGoalMl(e.target.value)}
                className="w-full rounded-xl border border-[#EED8E2] bg-[#FDF8FA] px-3.5 py-2.5 text-sm text-[#2D1B22] tabular-nums focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="goal-cal" className="block text-sm font-medium text-[#2D1B22] mb-1.5">
                Năng lượng nạp (kcal)
              </label>
              <input
                id="goal-cal"
                type="number"
                min={FIELD_LIMITS.calorieGoalMin}
                max={FIELD_LIMITS.calorieGoalMax}
                step={50}
                value={dailyCalorieGoal}
                onChange={(e) => setDailyCalorieGoal(e.target.value)}
                className="w-full rounded-xl border border-[#EED8E2] bg-[#FDF8FA] px-3.5 py-2.5 text-sm text-[#2D1B22] tabular-nums focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="goal-workout" className="block text-sm font-medium text-[#2D1B22] mb-1.5">
                Tập luyện (phút/ngày)
              </label>
              <input
                id="goal-workout"
                type="number"
                min={FIELD_LIMITS.workoutGoalMin}
                max={FIELD_LIMITS.workoutGoalMax}
                value={dailyWorkoutGoalMin}
                onChange={(e) => setDailyWorkoutGoalMin(e.target.value)}
                className="w-full rounded-xl border border-[#EED8E2] bg-[#FDF8FA] px-3.5 py-2.5 text-sm text-[#2D1B22] tabular-nums focus:bg-white"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-[#EED8E2]">
            <p className="text-sm font-medium text-[#2D1B22] mb-3">Mục tiêu dinh dưỡng (gram/ngày)</p>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label htmlFor="goal-protein" className="block text-xs text-[#6F545F] mb-1">
                  Đạm (g)
                </label>
                <input
                  id="goal-protein"
                  type="number"
                  min={FIELD_LIMITS.proteinGoalMin}
                  max={FIELD_LIMITS.proteinGoalMax}
                  value={proteinGoalG}
                  onChange={(e) => setProteinGoalG(e.target.value)}
                  className="w-full rounded-xl border border-[#EED8E2] bg-[#FDF8FA] px-3 py-2 text-sm text-[#2D1B22] tabular-nums focus:bg-white"
                />
              </div>
              <div>
                <label htmlFor="goal-carbs" className="block text-xs text-[#6F545F] mb-1">
                  Tinh bột (g)
                </label>
                <input
                  id="goal-carbs"
                  type="number"
                  min={FIELD_LIMITS.carbsGoalMin}
                  max={FIELD_LIMITS.carbsGoalMax}
                  value={carbsGoalG}
                  onChange={(e) => setCarbsGoalG(e.target.value)}
                  className="w-full rounded-xl border border-[#EED8E2] bg-[#FDF8FA] px-3 py-2 text-sm text-[#2D1B22] tabular-nums focus:bg-white"
                />
              </div>
              <div>
                <label htmlFor="goal-fat" className="block text-xs text-[#6F545F] mb-1">
                  Chất béo (g)
                </label>
                <input
                  id="goal-fat"
                  type="number"
                  min={FIELD_LIMITS.fatGoalMin}
                  max={FIELD_LIMITS.fatGoalMax}
                  value={fatGoalG}
                  onChange={(e) => setFatGoalG(e.target.value)}
                  className="w-full rounded-xl border border-[#EED8E2] bg-[#FDF8FA] px-3 py-2 text-sm text-[#2D1B22] tabular-nums focus:bg-white"
                />
              </div>
            </div>
          </div>

          {error && <p className="text-sm text-[#A9324F]">{error}</p>}

          <div className="flex items-center justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-full text-sm font-medium text-[#6F545F] hover:bg-[#FAF0F4] transition-colors cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-full bg-[#C95B7F] hover:bg-[#B2486B] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {saving ? 'Đang lưu...' : 'Lưu mục tiêu'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
