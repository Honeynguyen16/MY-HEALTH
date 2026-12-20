import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  WORKOUT_CATEGORY_COLORS,
  WORKOUT_CATEGORY_LABELS,
  type DailyLog,
  type MealEntry,
  type UserProfile,
  type WorkoutCategory,
  type WorkoutEntry,
} from '../types/health';
import { formatNumber, getDateRange, getDayMonthLabel, getTodayKey } from '../utils/date';

interface ProgressViewProps {
  profile: UserProfile;
  dailyLogs: Record<string, DailyLog>;
  workouts: WorkoutEntry[];
  meals: MealEntry[];
}

export function ProgressView({ profile, dailyLogs, workouts, meals }: ProgressViewProps) {
  const [rangeDays, setRangeDays] = useState<7 | 14 | 30>(7);
  const todayKey = getTodayKey();

  const { dailySeries, stats, categoryBreakdown, macroData } = useMemo(() => {
    const keys = getDateRange(todayKey, rangeDays);

    const series = keys.map((dateKey) => {
      const log = dailyLogs[dateKey];
      const dayWorkouts = workouts.filter((w) => w.date === dateKey);
      const dayMeals = meals.filter((m) => m.date === dateKey);
      return {
        dateKey,
        label: getDayMonthLabel(dateKey),
        steps: log?.steps ?? 0,
        waterMl: log?.waterMl ?? 0,
        workoutMin: dayWorkouts.reduce((acc, w) => acc + w.durationMin, 0),
        workoutCal: dayWorkouts.reduce((acc, w) => acc + w.calories, 0),
        mealCal: dayMeals.reduce((acc, m) => acc + m.calories, 0),
        protein: dayMeals.reduce((acc, m) => acc + m.proteinG, 0),
        carbs: dayMeals.reduce((acc, m) => acc + m.carbsG, 0),
        fat: dayMeals.reduce((acc, m) => acc + m.fatG, 0),
      };
    });

    const activeStepDays = series.filter((d) => d.steps > 0);
    const avgSteps =
      activeStepDays.length > 0
        ? Math.round(activeStepDays.reduce((acc, d) => acc + d.steps, 0) / activeStepDays.length)
        : 0;
    const goalHitDays = series.filter((d) => d.steps >= profile.dailyStepGoal).length;
    const totalWorkoutMin = series.reduce((acc, d) => acc + d.workoutMin, 0);
    const activeMealDays = series.filter((d) => d.mealCal > 0);
    const avgMealCal =
      activeMealDays.length > 0
        ? Math.round(activeMealDays.reduce((acc, d) => acc + d.mealCal, 0) / activeMealDays.length)
        : 0;

    // Streak of consecutive logged days with steps > 0 ending at today (or yesterday)
    let streak = 0;
    for (let i = series.length - 1; i >= 0; i--) {
      if (series[i].steps > 0 || series[i].workoutMin > 0) {
        streak += 1;
      } else if (i < series.length - 1) {
        break;
      }
    }

    const inRangeSet = new Set(keys);
    const catTotals: Record<WorkoutCategory, number> = {
      cardio: 0,
      yoga: 0,
      strength: 0,
      walking: 0,
      other: 0,
    };
    for (const w of workouts) {
      if (inRangeSet.has(w.date)) {
        catTotals[w.category] += w.durationMin;
      }
    }
    const breakdown = (Object.keys(catTotals) as WorkoutCategory[])
      .map((cat) => ({
        category: cat,
        label: WORKOUT_CATEGORY_LABELS[cat],
        minutes: catTotals[cat],
        color: WORKOUT_CATEGORY_COLORS[cat],
      }))
      .filter((item) => item.minutes > 0)
      .sort((a, b) => b.minutes - a.minutes);

    const totalProtein = series.reduce((acc, d) => acc + d.protein, 0);
    const totalCarbs = series.reduce((acc, d) => acc + d.carbs, 0);
    const totalFat = series.reduce((acc, d) => acc + d.fat, 0);
    const macros = [
      { name: 'Đạm', value: totalProtein, color: '#C95B7F' },
      { name: 'Tinh bột', value: totalCarbs, color: '#4E8A72' },
      { name: 'Chất béo', value: totalFat, color: '#CF7455' },
    ].filter((m) => m.value > 0);

    return {
      dailySeries: series,
      stats: { avgSteps, goalHitDays, totalWorkoutMin, avgMealCal, streak },
      categoryBreakdown: breakdown,
      macroData: macros,
    };
  }, [dailyLogs, meals, profile.dailyStepGoal, rangeDays, todayKey, workouts]);

  const totalCategoryMin = categoryBreakdown.reduce((acc, c) => acc + c.minutes, 0);
  const totalMacroGrams = macroData.reduce((acc, m) => acc + m.value, 0);

  return (
    <div className="space-y-6">
      {/* Header + Range Toggle */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-sm text-[#6F545F] mb-1">Phân tích từ dữ liệu thật của bạn</p>
          <h1 className="font-display text-3xl font-bold text-[#2D1B22] tracking-tight">
            Biểu đồ thống kê tiến độ
          </h1>
        </div>
        <div className="inline-flex items-center gap-1 p-1 bg-white border border-[#EED8E2] rounded-xl self-start">
          {([7, 14, 30] as const).map((days) => (
            <button
              key={days}
              type="button"
              onClick={() => setRangeDays(days)}
              className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer min-h-[36px] ${
                rangeDays === days ? 'bg-[#C95B7F] text-white' : 'text-[#6F545F] hover:text-[#2D1B22]'
              }`}
            >
              {days} ngày
            </button>
          ))}
        </div>
      </section>

      {/* Summary KPI Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#EED8E2] rounded-2xl p-5">
          <p className="text-xs text-[#6F545F] mb-1.5">Trung bình bước/ngày</p>
          <p className="text-2xl font-bold text-[#2D1B22] tabular-nums">{formatNumber(stats.avgSteps)}</p>
          <p className="text-xs text-[#6F545F] mt-1 tabular-nums">
            Đạt mục tiêu {stats.goalHitDays}/{rangeDays} ngày
          </p>
        </div>

        <div className="bg-white border border-[#EED8E2] rounded-2xl p-5">
          <p className="text-xs text-[#6F545F] mb-1.5">Tổng phút tập luyện</p>
          <p className="text-2xl font-bold text-[#2D1B22] tabular-nums">
            {formatNumber(stats.totalWorkoutMin)} phút
          </p>
          <p className="text-xs text-[#6F545F] mt-1 tabular-nums">Trong {rangeDays} ngày qua</p>
        </div>

        <div className="bg-white border border-[#EED8E2] rounded-2xl p-5">
          <p className="text-xs text-[#6F545F] mb-1.5">Trung bình calo nạp</p>
          <p className="text-2xl font-bold text-[#2D1B22] tabular-nums">
            {formatNumber(stats.avgMealCal)} kcal
          </p>
          <p className="text-xs text-[#6F545F] mt-1 tabular-nums">
            Mục tiêu {formatNumber(profile.dailyCalorieGoal)} kcal
          </p>
        </div>

        <div className="bg-white border border-[#EED8E2] rounded-2xl p-5">
          <p className="text-xs text-[#6F545F] mb-1.5">Chuỗi ngày hoạt động</p>
          <p className="text-2xl font-bold text-[#2D1B22] tabular-nums">{stats.streak} ngày</p>
          <p className="text-xs text-[#6F545F] mt-1">Liên tiếp gần đây</p>
        </div>
      </section>

      {/* Primary Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Steps Bar Chart */}
        <div className="bg-white border border-[#EED8E2] rounded-3xl p-6">
          <div className="flex items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-lg font-semibold text-[#2D1B22]">Số bước chân hằng ngày</h2>
              <p className="text-xs text-[#6F545F] mt-0.5 tabular-nums">
                Đường nét đứt: mục tiêu {formatNumber(profile.dailyStepGoal)} bước
              </p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailySeries} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="4 4" stroke="#F0DDE5" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#6F545F', fontSize: 11 }}
                  axisLine={{ stroke: '#EED8E2' }}
                  tickLine={false}
                  interval={rangeDays === 30 ? 4 : rangeDays === 14 ? 1 : 0}
                />
                <YAxis
                  tick={{ fill: '#6F545F', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => (v >= 1000 ? `${v / 1000}k` : String(v))}
                />
                <Tooltip
                  cursor={{ fill: '#FAF0F4' }}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #EED8E2',
                    borderRadius: '14px',
                    fontSize: '12px',
                    color: '#2D1B22',
                  }}
                  formatter={(value) => [`${formatNumber(Number(value))} bước`, 'Bước chân']}
                />
                <ReferenceLine
                  y={profile.dailyStepGoal}
                  stroke="#C95B7F"
                  strokeDasharray="4 4"
                  strokeWidth={1.5}
                />
                <Bar dataKey="steps" radius={[8, 8, 2, 2]} maxBarSize={36}>
                  {dailySeries.map((entry) => (
                    <Cell
                      key={entry.dateKey}
                      fill={entry.steps >= profile.dailyStepGoal ? '#C95B7F' : '#F4C7D6'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Calorie Intake Area Chart */}
        <div className="bg-white border border-[#EED8E2] rounded-3xl p-6">
          <div className="mb-5">
            <h2 className="text-lg font-semibold text-[#2D1B22]">Năng lượng nạp vào (kcal)</h2>
            <p className="text-xs text-[#6F545F] mt-0.5 tabular-nums">
              So với mục tiêu {formatNumber(profile.dailyCalorieGoal)} kcal/ngày
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailySeries} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="roseCalGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#CF7455" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#CF7455" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="4 4" stroke="#F0DDE5" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#6F545F', fontSize: 11 }}
                  axisLine={{ stroke: '#EED8E2' }}
                  tickLine={false}
                  interval={rangeDays === 30 ? 4 : rangeDays === 14 ? 1 : 0}
                />
                <YAxis tick={{ fill: '#6F545F', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #EED8E2',
                    borderRadius: '14px',
                    fontSize: '12px',
                    color: '#2D1B22',
                  }}
                  formatter={(value) => [`${formatNumber(Number(value))} kcal`, 'Năng lượng nạp']}
                />
                <ReferenceLine
                  y={profile.dailyCalorieGoal}
                  stroke="#CF7455"
                  strokeDasharray="4 4"
                  strokeWidth={1.5}
                />
                <Area
                  type="monotone"
                  dataKey="mealCal"
                  stroke="#CF7455"
                  strokeWidth={2.2}
                  fill="url(#roseCalGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Secondary Charts: Workout Breakdown & Macro Split */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#EED8E2] rounded-3xl p-6">
          <div className="mb-5">
            <h2 className="text-lg font-semibold text-[#2D1B22]">Phân bổ nhóm bài tập</h2>
            <p className="text-xs text-[#6F545F] mt-0.5 tabular-nums">
              Tổng {formatNumber(totalCategoryMin)} phút trong {rangeDays} ngày
            </p>
          </div>
          {categoryBreakdown.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#6F545F]">
              Chưa có dữ liệu bài tập trong khoảng thời gian này.
            </div>
          ) : (
            <div className="space-y-4">
              {categoryBreakdown.map((item) => {
                const pct = Math.round((item.minutes / Math.max(1, totalCategoryMin)) * 100);
                return (
                  <div key={item.category}>
                    <div className="flex items-center justify-between text-sm mb-1.5">
                      <span className="font-medium text-[#2D1B22]">{item.label}</span>
                      <span className="text-xs text-[#6F545F] tabular-nums">
                        {item.minutes} phút · {pct}%
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-[#FAF0F4] overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${pct}%`, backgroundColor: item.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-white border border-[#EED8E2] rounded-3xl p-6">
          <div className="mb-4">
            <h2 className="text-lg font-semibold text-[#2D1B22]">Tỷ lệ dinh dưỡng (gram)</h2>
            <p className="text-xs text-[#6F545F] mt-0.5">
              Cơ cấu Đạm · Tinh bột · Chất béo trong {rangeDays} ngày
            </p>
          </div>
          {macroData.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#6F545F]">
              Chưa có dữ liệu bữa ăn trong khoảng thời gian này.
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center gap-6">
              <div className="w-44 h-44 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={macroData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={48}
                      outerRadius={72}
                      paddingAngle={3}
                    >
                      {macroData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #EED8E2',
                        borderRadius: '14px',
                        fontSize: '12px',
                      }}
                      formatter={(value) => [`${formatNumber(Number(value))}g`, 'Tổng lượng']}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex-1 w-full space-y-3">
                {macroData.map((m) => {
                  const pct = Math.round((m.value / Math.max(1, totalMacroGrams)) * 100);
                  return (
                    <div key={m.name} className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: m.color }}
                          aria-hidden="true"
                        />
                        <span className="text-sm font-medium text-[#2D1B22]">{m.name}</span>
                      </div>
                      <span className="text-sm text-[#6F545F] tabular-nums">
                        {formatNumber(m.value)}g · {pct}%
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
