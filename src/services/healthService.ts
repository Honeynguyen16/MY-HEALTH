import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  DATE_KEY_PATTERN,
  DEFAULT_GOALS,
  FIELD_LIMITS,
  TIME_STR_PATTERN,
  type DailyLog,
  type MealEntry,
  type MealType,
  type UserProfile,
  type WorkoutCategory,
  type WorkoutEntry,
  type WorkoutIntensity,
} from '../types/health';
import { addDays, clampNumber, getTodayKey } from '../utils/date';

function sanitizeString(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export async function ensureUserProfile(uid: string, rawDisplayName?: string | null): Promise<UserProfile> {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }

    const displayName = sanitizeString(rawDisplayName || 'Bạn mới', FIELD_LIMITS.displayNameMax) || 'Bạn mới';
    const profilePayload = {
      ownerId: uid,
      displayName,
      dailyStepGoal: DEFAULT_GOALS.dailyStepGoal,
      dailyWaterGoalMl: DEFAULT_GOALS.dailyWaterGoalMl,
      dailyCalorieGoal: DEFAULT_GOALS.dailyCalorieGoal,
      dailyWorkoutGoalMin: DEFAULT_GOALS.dailyWorkoutGoalMin,
      proteinGoalG: DEFAULT_GOALS.proteinGoalG,
      carbsGoalG: DEFAULT_GOALS.carbsGoalG,
      fatGoalG: DEFAULT_GOALS.fatGoalG,
      demoSeeded: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, profilePayload);
    return {
      ownerId: uid,
      displayName,
      ...DEFAULT_GOALS,
      demoSeeded: false,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserGoals(
  uid: string,
  goals: {
    displayName: string;
    dailyStepGoal: number;
    dailyWaterGoalMl: number;
    dailyCalorieGoal: number;
    dailyWorkoutGoalMin: number;
    proteinGoalG: number;
    carbsGoalG: number;
    fatGoalG: number;
  }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const cleanName = sanitizeString(goals.displayName, FIELD_LIMITS.displayNameMax) || 'Bạn mới';
    await updateDoc(ref, {
      displayName: cleanName,
      dailyStepGoal: clampNumber(goals.dailyStepGoal, FIELD_LIMITS.stepGoalMin, FIELD_LIMITS.stepGoalMax),
      dailyWaterGoalMl: clampNumber(goals.dailyWaterGoalMl, FIELD_LIMITS.waterGoalMin, FIELD_LIMITS.waterGoalMax),
      dailyCalorieGoal: clampNumber(goals.dailyCalorieGoal, FIELD_LIMITS.calorieGoalMin, FIELD_LIMITS.calorieGoalMax),
      dailyWorkoutGoalMin: clampNumber(
        goals.dailyWorkoutGoalMin,
        FIELD_LIMITS.workoutGoalMin,
        FIELD_LIMITS.workoutGoalMax
      ),
      proteinGoalG: clampNumber(goals.proteinGoalG, FIELD_LIMITS.proteinGoalMin, FIELD_LIMITS.proteinGoalMax),
      carbsGoalG: clampNumber(goals.carbsGoalG, FIELD_LIMITS.carbsGoalMin, FIELD_LIMITS.carbsGoalMax),
      fatGoalG: clampNumber(goals.fatGoalG, FIELD_LIMITS.fatGoalMin, FIELD_LIMITS.fatGoalMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchAllHealthData(uid: string): Promise<{
  dailyLogs: Record<string, DailyLog>;
  workouts: WorkoutEntry[];
  meals: MealEntry[];
}> {
  const logsPath = `users/${uid}/dailyLogs`;
  const workoutsPath = `users/${uid}/workouts`;
  const mealsPath = `users/${uid}/meals`;

  try {
    const [logsSnap, workoutsSnap, mealsSnap] = await Promise.all([
      getDocs(query(collection(db, logsPath), where('ownerId', '==', uid), limit(60))),
      getDocs(query(collection(db, workoutsPath), where('ownerId', '==', uid), limit(120))),
      getDocs(query(collection(db, mealsPath), where('ownerId', '==', uid), limit(150))),
    ]);

    const dailyLogs: Record<string, DailyLog> = {};
    logsSnap.forEach((docSnap) => {
      const data = docSnap.data() as DailyLog;
      dailyLogs[docSnap.id] = data;
    });

    const workouts: WorkoutEntry[] = [];
    workoutsSnap.forEach((docSnap) => {
      workouts.push({ id: docSnap.id, ...(docSnap.data() as Omit<WorkoutEntry, 'id'>) });
    });
    workouts.sort((a, b) => (b.date !== a.date ? b.date.localeCompare(a.date) : b.title.localeCompare(a.title)));

    const meals: MealEntry[] = [];
    mealsSnap.forEach((docSnap) => {
      meals.push({ id: docSnap.id, ...(docSnap.data() as Omit<MealEntry, 'id'>) });
    });
    meals.sort((a, b) => (b.date !== a.date ? b.date.localeCompare(a.date) : a.time.localeCompare(b.time)));

    return { dailyLogs, workouts, meals };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, logsPath);
  }
}

export async function upsertDailyLog(
  uid: string,
  dateKey: string,
  existsAlready: boolean,
  data: { steps: number; waterMl: number; note: string }
): Promise<void> {
  if (!DATE_KEY_PATTERN.test(dateKey)) {
    throw new Error('Ngày không hợp lệ.');
  }
  const path = `users/${uid}/dailyLogs/${dateKey}`;
  const safeSteps = clampNumber(data.steps, 0, FIELD_LIMITS.stepsMax);
  const safeWater = clampNumber(data.waterMl, 0, FIELD_LIMITS.waterMlMax);
  const safeNote = sanitizeString(data.note, FIELD_LIMITS.dailyNoteMax);

  try {
    const ref = doc(db, 'users', uid, 'dailyLogs', dateKey);
    if (existsAlready) {
      await updateDoc(ref, {
        steps: safeSteps,
        waterMl: safeWater,
        note: safeNote,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        date: dateKey,
        steps: safeSteps,
        waterMl: safeWater,
        note: safeNote,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, existsAlready ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export interface WorkoutInput {
  date: string;
  title: string;
  category: WorkoutCategory;
  durationMin: number;
  intensity: WorkoutIntensity;
  calories: number;
  note: string;
}

export async function createWorkout(uid: string, input: WorkoutInput): Promise<string> {
  const path = `users/${uid}/workouts`;
  const title = sanitizeString(input.title, FIELD_LIMITS.titleMax);
  if (!title) throw new Error('Vui lòng nhập tên bài tập.');
  const safeDate = DATE_KEY_PATTERN.test(input.date) ? input.date : getTodayKey();

  try {
    const docRef = await addDoc(collection(db, path), {
      ownerId: uid,
      date: safeDate,
      title,
      category: input.category,
      durationMin: clampNumber(input.durationMin, FIELD_LIMITS.durationMin, FIELD_LIMITS.durationMax),
      intensity: input.intensity,
      calories: clampNumber(input.calories, 0, FIELD_LIMITS.workoutCalMax),
      note: sanitizeString(input.note, FIELD_LIMITS.entryNoteMax),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateWorkout(uid: string, workoutId: string, input: WorkoutInput): Promise<void> {
  const path = `users/${uid}/workouts/${workoutId}`;
  const title = sanitizeString(input.title, FIELD_LIMITS.titleMax);
  if (!title) throw new Error('Vui lòng nhập tên bài tập.');
  const safeDate = DATE_KEY_PATTERN.test(input.date) ? input.date : getTodayKey();

  try {
    await updateDoc(doc(db, 'users', uid, 'workouts', workoutId), {
      date: safeDate,
      title,
      category: input.category,
      durationMin: clampNumber(input.durationMin, FIELD_LIMITS.durationMin, FIELD_LIMITS.durationMax),
      intensity: input.intensity,
      calories: clampNumber(input.calories, 0, FIELD_LIMITS.workoutCalMax),
      note: sanitizeString(input.note, FIELD_LIMITS.entryNoteMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteWorkout(uid: string, workoutId: string): Promise<void> {
  const path = `users/${uid}/workouts/${workoutId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'workouts', workoutId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface MealInput {
  date: string;
  name: string;
  mealType: MealType;
  time: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  note: string;
}

export async function createMeal(uid: string, input: MealInput): Promise<string> {
  const path = `users/${uid}/meals`;
  const name = sanitizeString(input.name, FIELD_LIMITS.mealNameMax);
  if (!name) throw new Error('Vui lòng nhập tên món ăn.');
  const safeDate = DATE_KEY_PATTERN.test(input.date) ? input.date : getTodayKey();
  const safeTime = TIME_STR_PATTERN.test(input.time) ? input.time : '12:00';

  try {
    const docRef = await addDoc(collection(db, path), {
      ownerId: uid,
      date: safeDate,
      name,
      mealType: input.mealType,
      time: safeTime,
      calories: clampNumber(input.calories, 0, FIELD_LIMITS.mealCalMax),
      proteinG: clampNumber(input.proteinG, 0, FIELD_LIMITS.proteinMax),
      carbsG: clampNumber(input.carbsG, 0, FIELD_LIMITS.carbsMax),
      fatG: clampNumber(input.fatG, 0, FIELD_LIMITS.fatMax),
      note: sanitizeString(input.note, FIELD_LIMITS.entryNoteMax),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateMeal(uid: string, mealId: string, input: MealInput): Promise<void> {
  const path = `users/${uid}/meals/${mealId}`;
  const name = sanitizeString(input.name, FIELD_LIMITS.mealNameMax);
  if (!name) throw new Error('Vui lòng nhập tên món ăn.');
  const safeDate = DATE_KEY_PATTERN.test(input.date) ? input.date : getTodayKey();
  const safeTime = TIME_STR_PATTERN.test(input.time) ? input.time : '12:00';

  try {
    await updateDoc(doc(db, 'users', uid, 'meals', mealId), {
      date: safeDate,
      name,
      mealType: input.mealType,
      time: safeTime,
      calories: clampNumber(input.calories, 0, FIELD_LIMITS.mealCalMax),
      proteinG: clampNumber(input.proteinG, 0, FIELD_LIMITS.proteinMax),
      carbsG: clampNumber(input.carbsG, 0, FIELD_LIMITS.carbsMax),
      fatG: clampNumber(input.fatG, 0, FIELD_LIMITS.fatMax),
      note: sanitizeString(input.note, FIELD_LIMITS.entryNoteMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMeal(uid: string, mealId: string): Promise<void> {
  const path = `users/${uid}/meals/${mealId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'meals', mealId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * One-time user-triggered sample seed (strictly 10 writes: 5 dailyLogs,
 * 2 workouts, 2 meals, and 1 profile flag update) so new users can preview
 * charts with realistic pastel wellness trends.
 */
export async function seedSampleWeek(uid: string, existingLogDates: Set<string>): Promise<boolean> {
  const profilePath = `users/${uid}`;
  try {
    const profileRef = doc(db, 'users', uid);
    const snap = await getDoc(profileRef);
    if (!snap.exists() || (snap.data() as UserProfile).demoSeeded) {
      return false;
    }

    const batch = writeBatch(db);
    const today = getTodayKey();

    const sampleDays = [
      { offset: -4, steps: 6420, waterMl: 1750, note: 'Khởi đầu nhẹ nhàng với đi bộ chiều.' },
      { offset: -3, steps: 8350, waterMl: 2000, note: 'Đạt mục tiêu bước chân và ngủ sớm.' },
      { offset: -2, steps: 7180, waterMl: 1500, note: 'Buổi chiều tập giãn cơ thư giãn vai gáy.' },
      { offset: -1, steps: 9240, waterMl: 2250, note: 'Tràn đầy năng lượng sau buổi Pilates.' },
      { offset: 0, steps: 5680, waterMl: 1250, note: 'Còn buổi đi bộ nhẹ buổi tối là hoàn thành!' },
    ];

    for (const day of sampleDays) {
      const dateKey = addDays(today, day.offset);
      const logRef = doc(db, 'users', uid, 'dailyLogs', dateKey);
      if (existingLogDates.has(dateKey)) {
        batch.update(logRef, {
          steps: day.steps,
          waterMl: day.waterMl,
          note: day.note,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(logRef, {
          ownerId: uid,
          date: dateKey,
          steps: day.steps,
          waterMl: day.waterMl,
          note: day.note,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    const workout1Ref = doc(db, 'users', uid, 'workouts', 'sample_workout_1');
    batch.set(workout1Ref, {
      ownerId: uid,
      date: addDays(today, -1),
      title: 'Pilates giữ dáng',
      category: 'yoga',
      durationMin: 35,
      intensity: 'moderate',
      calories: 175,
      note: 'Tập trung cơ bụng và tư thế thẳng.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const workout2Ref = doc(db, 'users', uid, 'workouts', 'sample_workout_2');
    batch.set(workout2Ref, {
      ownerId: uid,
      date: today,
      title: 'Đi bộ nhanh buổi sáng',
      category: 'walking',
      durationMin: 30,
      intensity: 'light',
      calories: 125,
      note: 'Đi quanh công viên mát mẻ.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const meal1Ref = doc(db, 'users', uid, 'meals', 'sample_meal_1');
    batch.set(meal1Ref, {
      ownerId: uid,
      date: today,
      name: 'Sữa chua Hy Lạp & dâu tây',
      mealType: 'breakfast',
      time: '07:45',
      calories: 320,
      proteinG: 18,
      carbsG: 42,
      fatG: 9,
      note: 'Thêm hạt chia và chuối thái lát.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const meal2Ref = doc(db, 'users', uid, 'meals', 'sample_meal_2');
    batch.set(meal2Ref, {
      ownerId: uid,
      date: today,
      name: 'Cơm gạo lứt, ức gà & rau luộc',
      mealType: 'lunch',
      time: '12:15',
      calories: 520,
      proteinG: 42,
      carbsG: 56,
      fatG: 12,
      note: 'Ăn vừa no, ít dầu mỡ.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.update(profileRef, {
      demoSeeded: true,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, profilePath);
  }
}
