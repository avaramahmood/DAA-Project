import React, { createContext, useContext, useState, useCallback, useMemo, useEffect } from 'react';
import {
  unifiedHybridKnapsack,
  generateCustomSchedule,
  adjustCaloriesForWorkout,
  getTodayWorkout,
  type FoodItem,
  type MealPlanResult,
  type WeeklySchedule,
  type WorkoutDay,
  type MuscleGroup,
  type ScheduleExercise,
} from '@/lib/utils/optimization';
import { useAllFoodItems } from './useFoodItems';
import { useProfile } from './useProfile';
import { useExercises } from './useExercises';

// ============================================
// TYPES
// ============================================

interface OptimizationContextType {
  // Food items
  foodItems: FoodItem[];
  isLoadingFoods: boolean;

  // External food items (from Open Food Facts API)
  externalFoodItems: FoodItem[];
  setExternalFoodItems: (items: FoodItem[]) => void;

  // Meal planning - Multi-Stage Optimization
  mealPlan: MealPlanResult | null;
  weeklyMealPlan: Record<string, MealPlanResult> | null;
  generateMealPlan: (selectedItemIds: string[]) => void;
  generateWeeklyMealPlan: () => void;
  clearMealPlan: () => void;

  // Workout scheduling - Conflict-Aware Grid
  weeklySchedule: WeeklySchedule | null;
  selectedMuscles: MuscleGroup[];
  workoutDays: number;
  setWorkoutDays: (days: number) => void;
  toggleMuscle: (muscleId: string) => void;
  generateSchedule: (workoutDays: number, exercises?: ScheduleExercise[]) => void;
  clearSchedule: () => void;

  // Integration
  getTodayCalories: () => number;
  currentIntensity: WorkoutDay['intensity'];
  todayWorkout: WorkoutDay | null;
}

const OptimizationContext = createContext<OptimizationContextType | null>(null);

// ============================================
// PROVIDER
// ============================================

export function OptimizationProvider({ children }: { children: React.ReactNode }) {
  const { data: profile } = useProfile();
  const { data: foodItemsData, isLoading: isLoadingFoods } = useAllFoodItems();
  const { data: exercises } = useExercises();

  // Transform food items for optimization
  const foodItems = useMemo<FoodItem[]>(() => {
    if (!foodItemsData) return [];

    return foodItemsData.map(item => ({
      id: item.id,
      name: item.name,
      calories: item.calories,
      protein: item.protein,
      fiber: item.fiber,
      fats: item.fats,
      carbs: item.carbs,
      servingSize: item.serving_size,
      isDivisible: item.is_divisible ?? true,
      category: item.category || 'other',
    }));
  }, [foodItemsData]);

  // Single day meal plan
  const [mealPlan, setMealPlan] = useState<MealPlanResult | null>(null);

  // Full week meal plan aligned with workout schedule
  const [weeklyMealPlan, setWeeklyMealPlan] = useState<Record<string, MealPlanResult> | null>(null);

  // Workout schedule state
  const [selectedMuscles, setSelectedMuscles] = useState<MuscleGroup[]>([]);
  const [workoutDays, setWorkoutDays] = useState<number>(3);
  const [weeklySchedule, setWeeklySchedule] = useState<WeeklySchedule | null>(null);

  // External food items from Open Food Facts API
  const [externalFoodItems, setExternalFoodItems] = useState<FoodItem[]>([]);

  // Get today's workout info
  const todayWorkout = weeklySchedule ? getTodayWorkout(weeklySchedule) : null;
  const currentIntensity = todayWorkout?.intensity || 'moderate';

  // Calculate today's adjusted calories
  const getTodayCalories = useCallback(() => {
    const baseCalories = profile?.daily_calorie_budget || 2500;
    return adjustCaloriesForWorkout(baseCalories, currentIntensity);
  }, [profile, currentIntensity]);

  // Generate single-day meal plan
  const generateMealPlan = useCallback((selectedItemIds: string[]) => {
    if (selectedItemIds.length === 0) return;

    const allAvailable = [...foodItems, ...externalFoodItems];
    const selectedItems = allAvailable.filter(item => selectedItemIds.includes(item.id));
    const baseCalories = profile?.daily_calorie_budget || 2500;
    const calories = adjustCaloriesForWorkout(baseCalories, currentIntensity);

    const result = unifiedHybridKnapsack(selectedItems, {
      maxCalories: calories,
      minFiber: profile?.fiber_goal || 30,
      minFats: profile?.fats_goal || 70,
    });

    setMealPlan(result);
  }, [foodItems, externalFoodItems, profile, currentIntensity]);

  // Generate full week meal plan aligned with workout schedule
  const generateWeeklyMealPlan = useCallback(() => {
    if (!weeklySchedule || foodItems.length === 0) return;

    const baseCalories = profile?.daily_calorie_budget || 2500;
    const minFiber = profile?.fiber_goal || 30;
    const minFats = profile?.fats_goal || 70;

    // Use all food items for weekly planning
    const weeklyPlan: Record<string, MealPlanResult> = {};

    for (const day of weeklySchedule.days) {
      const calories = adjustCaloriesForWorkout(baseCalories, day.intensity);

      const result = unifiedHybridKnapsack(foodItems, {
        maxCalories: calories,
        minFiber,
        minFats,
      });

      weeklyPlan[day.dayName.toLowerCase()] = result;
    }

    setWeeklyMealPlan(weeklyPlan);
  }, [foodItems, profile, weeklySchedule]);

  // Clear meal plans
  const clearMealPlan = useCallback(() => {
    setMealPlan(null);
    setWeeklyMealPlan(null);
  }, []);

  // Toggle muscle group selection
  const toggleMuscle = useCallback((muscleId: string) => {
    setSelectedMuscles(prev => {
      const exists = prev.find(m => m.id === muscleId);
      if (exists) {
        return prev.filter(m => m.id !== muscleId);
      }
      return [...prev, {
        id: muscleId,
        name: muscleId.charAt(0).toUpperCase() + muscleId.slice(1),
        recoveryHours: 48,
        color: 'bg-gray-100',
      }];
    });
  }, []);

  // Generate workout schedule using Welsh-Powell
  const generateSchedule = useCallback((availableDays: number = 3) => {
    const muscleIds = selectedMuscles.map(m => m.id);

    // Transform exercises for scheduling
    const scheduleExercises = (exercises || []).map(ex => ({
      id: ex.id,
      name: ex.name,
      muscleGroup: ex.muscle_group,
      secondaryMuscles: ex.secondary_muscles || [],
      equipment: ex.equipment || 'none',
      difficulty: ex.difficulty || 'beginner',
      recoveryHours: ex.recovery_hours || 48,
    }));

    const schedule = generateCustomSchedule(
      muscleIds,
      availableDays,
      scheduleExercises,
      selectedMuscles
    );
    setWeeklySchedule(schedule);
  }, [selectedMuscles, exercises]);

  // Clear schedule
  const clearSchedule = useCallback(() => {
    setWeeklySchedule(null);
    setSelectedMuscles([]);
  }, []);

  // Auto-generate schedule when muscles change (if schedule already exists)
  useEffect(() => {
    if (selectedMuscles.length > 0 && weeklySchedule) {
      generateSchedule(workoutDays);
    }
  }, [selectedMuscles, workoutDays, generateSchedule, weeklySchedule]);

  const value: OptimizationContextType = {
    foodItems,
    isLoadingFoods,
    externalFoodItems,
    setExternalFoodItems,
    mealPlan,
    weeklyMealPlan,
    generateMealPlan,
    generateWeeklyMealPlan,
    clearMealPlan,
    weeklySchedule,
    selectedMuscles,
    workoutDays,
    setWorkoutDays,
    toggleMuscle,
    generateSchedule,
    clearSchedule,
    getTodayCalories,
    currentIntensity,
    todayWorkout,
  };

  return (
    <OptimizationContext.Provider value={value}>
      {children}
    </OptimizationContext.Provider>
  );
}

// ============================================
// HOOK
// ============================================

export function useOptimization() {
  const context = useContext(OptimizationContext);
  if (!context) {
    throw new Error('useOptimization must be used within an OptimizationProvider');
  }
  return context;
}
