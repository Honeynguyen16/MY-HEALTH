import type { Timestamp } from 'firebase/firestore';

export type WorkoutCategory = 'cardio' | 'yoga' | 'strength' | 'walking' | 'other';
export type WorkoutIntensity = 'light' | 'moderate' | 'high';
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export type AppTab = 'overview' | 'workouts' | 'nutrition' | 'progress';

export interface UserProfile {
  ownerId: string;
  displayName: string;
  dailyStepGoal: number;
  dailyWaterGoalMl: number;
  dailyCalorieGoal: number;
  dailyWorkoutGoalMin: number;
  proteinGoalG: number;
  carbsGoalG: number;
  fatGoalG: number;
  demoSeeded: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface DailyLog {
  ownerId: string;
  date: string;
  steps: number;
  waterMl: number;
  note: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface WorkoutEntry {
  id: string;
  ownerId: string;
  date: string;
  title: string;
  category: WorkoutCategory;
  durationMin: number;
  intensity: WorkoutIntensity;
  calories: number;
  note: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface MealEntry {
  id: string;
  ownerId: string;
  date: string;
  name: string;
  mealType: MealType;
  time: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  note: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export const FIELD_LIMITS = {
  displayNameMax: 60,
  stepGoalMin: 1000,
  stepGoalMax: 50000,
  waterGoalMin: 500,
  waterGoalMax: 10000,
  calorieGoalMin: 800,
  calorieGoalMax: 6000,
  workoutGoalMin: 10,
  workoutGoalMax: 300,
  proteinGoalMin: 20,
  proteinGoalMax: 400,
  carbsGoalMin: 20,
  carbsGoalMax: 700,
  fatGoalMin: 15,
  fatGoalMax: 250,
  stepsMax: 200000,
  waterMlMax: 15000,
  dailyNoteMax: 300,
  titleMax: 80,
  durationMin: 1,
  durationMax: 480,
  workoutCalMax: 5000,
  mealNameMax: 80,
  mealCalMax: 4000,
  proteinMax: 300,
  carbsMax: 500,
  fatMax: 250,
  entryNoteMax: 240,
} as const;

export const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
export const TIME_STR_PATTERN = /^\d{2}:\d{2}$/;

export const DEFAULT_GOALS = {
  dailyStepGoal: 8000,
  dailyWaterGoalMl: 2000,
  dailyCalorieGoal: 1800,
  dailyWorkoutGoalMin: 40,
  proteinGoalG: 80,
  carbsGoalG: 200,
  fatGoalG: 60,
};

export const WORKOUT_CATEGORY_LABELS: Record<WorkoutCategory, string> = {
  cardio: 'Cardio',
  yoga: 'Yoga & Pilates',
  strength: 'Sức mạnh',
  walking: 'Đi bộ',
  other: 'Khác',
};

export const WORKOUT_CATEGORY_COLORS: Record<WorkoutCategory, string> = {
  cardio: '#C95B7F',
  yoga: '#B482C2',
  strength: '#CF7455',
  walking: '#4E8A72',
  other: '#967885',
};

export const INTENSITY_LABELS: Record<WorkoutIntensity, string> = {
  light: 'Nhẹ nhàng',
  moderate: 'Vừa phải',
  high: 'Cường độ cao',
};

export const MEAL_TYPE_LABELS: Record<MealType, string> = {
  breakfast: 'Bữa sáng',
  lunch: 'Bữa trưa',
  dinner: 'Bữa tối',
  snack: 'Bữa phụ',
};

export interface WorkoutPreset {
  title: string;
  category: WorkoutCategory;
  durationMin: number;
  intensity: WorkoutIntensity;
  calories: number;
}

export const WORKOUT_PRESETS: WorkoutPreset[] = [
  { title: 'Pilates giữ dáng', category: 'yoga', durationMin: 30, intensity: 'moderate', calories: 165 },
  { title: 'Chạy bộ nhẹ buổi sáng', category: 'cardio', durationMin: 25, intensity: 'moderate', calories: 220 },
  { title: 'Đi bộ nhanh công viên', category: 'walking', durationMin: 40, intensity: 'light', calories: 160 },
  { title: 'Tập tạ tay & cơ lõi', category: 'strength', durationMin: 35, intensity: 'high', calories: 245 },
  { title: 'Giãn cơ thư giãn tối', category: 'yoga', durationMin: 15, intensity: 'light', calories: 55 },
];

export interface MealPreset {
  name: string;
  mealType: MealType;
  time: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export const MEAL_PRESETS: MealPreset[] = [
  {
    name: 'Sữa chua Hy Lạp & dâu tây',
    mealType: 'breakfast',
    time: '07:30',
    calories: 320,
    proteinG: 18,
    carbsG: 42,
    fatG: 9,
  },
  {
    name: 'Cơm gạo lứt, ức gà & rau luộc',
    mealType: 'lunch',
    time: '12:15',
    calories: 520,
    proteinG: 42,
    carbsG: 56,
    fatG: 12,
  },
  {
    name: 'Salad cá hồi bơ tươi',
    mealType: 'dinner',
    time: '18:30',
    calories: 460,
    proteinG: 32,
    carbsG: 18,
    fatG: 28,
  },
  {
    name: 'Sinh tố chuối yến mạch',
    mealType: 'snack',
    time: '15:30',
    calories: 240,
    proteinG: 8,
    carbsG: 40,
    fatG: 5,
  },
  {
    name: 'Phở gà bỏ da ít bánh',
    mealType: 'breakfast',
    time: '08:00',
    calories: 380,
    proteinG: 28,
    carbsG: 48,
    fatG: 8,
  },
];

export const WELLNESS_IMAGES = {
  heroMorning: '/src/assets/images/hero_wellness_morning_1797699536757.jpg',
  mealBowl: '/src/assets/images/meal_healthy_bowl_1797699536197.jpg',
  workoutGear: '/src/assets/images/workout_pilates_gear_1797699537778.jpg',
} as const;
