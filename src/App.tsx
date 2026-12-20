import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { BarChart3, Dumbbell, Home, Plus, Utensils } from 'lucide-react';
import { auth, googleProvider } from './lib/firebase';
import {
  createMeal,
  createWorkout,
  deleteMeal,
  deleteWorkout,
  ensureUserProfile,
  fetchAllHealthData,
  seedSampleWeek,
  updateMeal,
  updateUserGoals,
  updateWorkout,
  upsertDailyLog,
  type MealInput,
  type WorkoutInput,
} from './services/healthService';
import type { AppTab, DailyLog, MealEntry, UserProfile, WorkoutEntry } from './types/health';
import { getTodayKey } from './utils/date';
import { AuthWelcome } from './components/AuthWelcome';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GoalsModal } from './components/GoalsModal';
import { NutritionView } from './components/NutritionView';
import { OverviewView } from './components/OverviewView';
import { ProgressView } from './components/ProgressView';
import { QuickAddSheet } from './components/QuickAddSheet';
import { WorkoutsView } from './components/WorkoutsView';

const NAV_ITEMS: { id: AppTab; label: string; icon: typeof Home }[] = [
  { id: 'overview', label: 'Tổng quan', icon: Home },
  { id: 'workouts', label: 'Bài tập', icon: Dumbbell },
  { id: 'nutrition', label: 'Dinh dưỡng', icon: Utensils },
  { id: 'progress', label: 'Tiến độ', icon: BarChart3 },
];

function HealthTrackerApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [dailyLogs, setDailyLogs] = useState<Record<string, DailyLog>>({});
  const [workouts, setWorkouts] = useState<WorkoutEntry[]>([]);
  const [meals, setMeals] = useState<MealEntry[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const [activeTab, setActiveTab] = useState<AppTab>('overview');
  const [selectedDate, setSelectedDate] = useState<string>(getTodayKey());
  const [showGoals, setShowGoals] = useState(false);
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2600);
  }, []);

  const loadUserWorkspace = useCallback(async (currentUser: User) => {
    setLoadingData(true);
    try {
      const userProfile = await ensureUserProfile(currentUser.uid, currentUser.displayName);
      setProfile(userProfile);
      const data = await fetchAllHealthData(currentUser.uid);
      setDailyLogs(data.dailyLogs);
      setWorkouts(data.workouts);
      setMeals(data.meals);
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setProfile(null);
        setDailyLogs({});
        setWorkouts([]);
        setMeals([]);
      }
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!authReady || !user) return;
    void loadUserWorkspace(user);
  }, [authReady, user, loadUserWorkspace]);

  async function handleSignIn() {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error('Sign in failed:', err);
      setAuthError('Không thể đăng nhập bằng Google. Vui lòng thử lại hoặc cho phép cửa sổ bật lên.');
    } finally {
      setSigningIn(false);
    }
  }

  async function handleSignOut() {
    await signOut(auth);
  }

  async function handleSaveDailyLog(data: { steps: number; waterMl: number; note: string }) {
    if (!user) return;
    const existsAlready = Boolean(dailyLogs[selectedDate]);
    await upsertDailyLog(user.uid, selectedDate, existsAlready, data);
    setDailyLogs((prev) => ({
      ...prev,
      [selectedDate]: {
        ownerId: user.uid,
        date: selectedDate,
        steps: data.steps,
        waterMl: data.waterMl,
        note: data.note,
      },
    }));
    notify('Đã lưu nhật ký ngày.');
  }

  async function handleAddStepsAndWater(deltaSteps: number, deltaWaterMl: number) {
    if (!user) return;
    const existingLog = dailyLogs[selectedDate];
    const nextSteps = Math.max(0, (existingLog?.steps ?? 0) + deltaSteps);
    const nextWater = Math.max(0, (existingLog?.waterMl ?? 0) + deltaWaterMl);
    await upsertDailyLog(user.uid, selectedDate, Boolean(existingLog), {
      steps: nextSteps,
      waterMl: nextWater,
      note: existingLog?.note ?? '',
    });
    setDailyLogs((prev) => ({
      ...prev,
      [selectedDate]: {
        ownerId: user.uid,
        date: selectedDate,
        steps: nextSteps,
        waterMl: nextWater,
        note: existingLog?.note ?? '',
      },
    }));
    notify('Đã cập nhật bước chân & nước uống.');
  }

  async function handleCreateWorkout(input: WorkoutInput) {
    if (!user) return;
    const id = await createWorkout(user.uid, input);
    const newItem: WorkoutEntry = { id, ownerId: user.uid, ...input };
    setWorkouts((prev) => [newItem, ...prev].sort((a, b) => b.date.localeCompare(a.date)));
    notify('Đã thêm bài tập mới.');
  }

  async function handleUpdateWorkout(id: string, input: WorkoutInput) {
    if (!user) return;
    await updateWorkout(user.uid, id, input);
    setWorkouts((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...input } : item)).sort((a, b) => b.date.localeCompare(a.date))
    );
    notify('Đã cập nhật bài tập.');
  }

  async function handleDeleteWorkout(id: string) {
    if (!user) return;
    await deleteWorkout(user.uid, id);
    setWorkouts((prev) => prev.filter((item) => item.id !== id));
    notify('Đã xóa bài tập.');
  }

  async function handleCreateMeal(input: MealInput) {
    if (!user) return;
    const id = await createMeal(user.uid, input);
    const newItem: MealEntry = { id, ownerId: user.uid, ...input };
    setMeals((prev) =>
      [newItem, ...prev].sort((a, b) => (b.date !== a.date ? b.date.localeCompare(a.date) : a.time.localeCompare(b.time)))
    );
    notify('Đã ghi nhận bữa ăn.');
  }

  async function handleUpdateMeal(id: string, input: MealInput) {
    if (!user) return;
    await updateMeal(user.uid, id, input);
    setMeals((prev) =>
      prev
        .map((item) => (item.id === id ? { ...item, ...input } : item))
        .sort((a, b) => (b.date !== a.date ? b.date.localeCompare(a.date) : a.time.localeCompare(b.time)))
    );
    notify('Đã cập nhật món ăn.');
  }

  async function handleDeleteMeal(id: string) {
    if (!user) return;
    await deleteMeal(user.uid, id);
    setMeals((prev) => prev.filter((item) => item.id !== id));
    notify('Đã xóa món ăn.');
  }

  async function handleSaveGoals(goals: {
    displayName: string;
    dailyStepGoal: number;
    dailyWaterGoalMl: number;
    dailyCalorieGoal: number;
    dailyWorkoutGoalMin: number;
    proteinGoalG: number;
    carbsGoalG: number;
    fatGoalG: number;
  }) {
    if (!user || !profile) return;
    await updateUserGoals(user.uid, goals);
    setProfile({ ...profile, ...goals });
    notify('Đã cập nhật mục tiêu cá nhân.');
  }

  async function handleSeedDemo() {
    if (!user || !profile || profile.demoSeeded) return;
    setSeeding(true);
    try {
      const seeded = await seedSampleWeek(user.uid, new Set(Object.keys(dailyLogs)));
      if (seeded) {
        const refreshed = await fetchAllHealthData(user.uid);
        setDailyLogs(refreshed.dailyLogs);
        setWorkouts(refreshed.workouts);
        setMeals(refreshed.meals);
        setProfile((prev) => (prev ? { ...prev, demoSeeded: true } : prev));
        notify('Đã tải dữ liệu mẫu để bạn xem biểu đồ.');
      }
    } finally {
      setSeeding(false);
    }
  }

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#FDF8FA] flex items-center justify-center p-6">
        <div className="text-center">
          <p className="font-display text-2xl font-bold text-[#2D1B22] mb-2">Hồng Nhịp</p>
          <p className="text-sm text-[#6F545F]">Đang khởi động nhật ký sức khoẻ...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthWelcome onSignIn={handleSignIn} signingIn={signingIn} authError={authError} />;
  }

  const dayWorkouts = workouts.filter((w) => w.date === selectedDate);
  const dayMeals = meals.filter((m) => m.date === selectedDate);

  return (
    <div className="min-h-screen bg-[#FDF8FA] flex flex-col">
      {/* Desktop & Mobile Top Navigation Bar (3-zone contract) */}
      <header className="sticky top-0 z-30 bg-[#FDF8FA]/92 backdrop-blur-md border-b border-[#EED8E2]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-[56px] md:h-[64px] flex items-center justify-between gap-8">
          {/* Zone 1: Brand wordmark only */}
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#2D1B22] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Hồng Nhịp
          </button>

          {/* Zone 2: Clean single-line nav links (desktop) */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium" aria-label="Điều hướng chính">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1.5 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'text-[#2D1B22] border-[#C95B7F]'
                      : 'text-[#6F545F] border-transparent hover:text-[#2D1B22]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action button */}
          <button
            type="button"
            onClick={() => setShowQuickAdd(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#C95B7F] hover:bg-[#B2486B] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
          >
            <Plus className="w-4 h-4" />
            <span>Ghi nhanh</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-6 pb-24 md:pb-14">
        {loadingData || !profile ? (
          <div className="space-y-6 animate-pulse">
            <div className="h-44 rounded-3xl bg-[#F4E6EC]" />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 h-72 rounded-3xl bg-[#F4E6EC]" />
              <div className="lg:col-span-5 h-72 rounded-3xl bg-[#F4E6EC]" />
            </div>
          </div>
        ) : (
          <>
            {activeTab === 'overview' && (
              <OverviewView
                profile={profile}
                selectedDate={selectedDate}
                onSelectDate={setSelectedDate}
                dailyLog={dailyLogs[selectedDate]}
                dayWorkouts={dayWorkouts}
                dayMeals={dayMeals}
                onSaveDailyLog={handleSaveDailyLog}
                onNavigateTab={setActiveTab}
                onOpenGoals={() => setShowGoals(true)}
                onSignOut={handleSignOut}
                onSeedDemo={handleSeedDemo}
                seeding={seeding}
              />
            )}
            {activeTab === 'workouts' && (
              <WorkoutsView
                selectedDate={selectedDate}
                workouts={workouts}
                workoutGoalMin={profile.dailyWorkoutGoalMin}
                onCreate={handleCreateWorkout}
                onUpdate={handleUpdateWorkout}
                onDelete={handleDeleteWorkout}
              />
            )}
            {activeTab === 'nutrition' && (
              <NutritionView
                profile={profile}
                selectedDate={selectedDate}
                meals={meals}
                onCreate={handleCreateMeal}
                onUpdate={handleUpdateMeal}
                onDelete={handleDeleteMeal}
              />
            )}
            {activeTab === 'progress' && (
              <ProgressView
                profile={profile}
                dailyLogs={dailyLogs}
                workouts={workouts}
                meals={meals}
              />
            )}
          </>
        )}
      </main>

      {/* Mobile Fixed Bottom Tab Bar (56px header + 60px bottom = 116px <= 15% of viewport) */}
      <nav
        aria-label="Điều hướng di động"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#EED8E2] grid grid-cols-4 h-[60px]"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                active ? 'text-[#C95B7F]' : 'text-[#6F545F]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] font-medium whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Modals */}
      {showGoals && profile && (
        <GoalsModal
          profile={profile}
          onClose={() => setShowGoals(false)}
          onSave={handleSaveGoals}
        />
      )}

      {showQuickAdd && profile && (
        <QuickAddSheet
          selectedDate={selectedDate}
          currentSteps={dailyLogs[selectedDate]?.steps ?? 0}
          currentWaterMl={dailyLogs[selectedDate]?.waterMl ?? 0}
          onClose={() => setShowQuickAdd(false)}
          onAddStepsAndWater={handleAddStepsAndWater}
          onCreateWorkout={handleCreateWorkout}
          onCreateMeal={handleCreateMeal}
        />
      )}

      {/* Non-blocking Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full bg-[#2D1B22] text-white text-sm font-medium shadow-md whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <HealthTrackerApp />
    </ErrorBoundary>
  );
}
