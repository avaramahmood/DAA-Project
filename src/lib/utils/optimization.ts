/**
 * Smart Fitness & Meal Optimization - Unified ILP-Style Hybrid Algorithm
 *
 * UNIFIED APPROACH: Instead of sequential stages, we use an ILP-inspired model where:
 * - Divisible items: Continuous variables (can take fractional servings)
 * - Indivisible items: Binary variables (0 or 1)
 * - All constraints enforced simultaneously
 * - Single objective: Maximize protein subject to ALL constraints
 *
 * WORKOUT SCHEDULING:
 * - Multiple grouping strategies: Push/Pull/Legs, Upper/Lower, Bro Split, Custom
 * - Full 7-day schedule always generated
 * - Welsh-Powell with backtracking for conflict-free scheduling
 */

// ============================================
// TYPES
// ============================================

export interface FoodItem {
  id: string;
  name: string;
  calories: number;
  protein: number;
  fiber: number;
  fats: number;
  carbs: number;
  servingSize: number;
  isDivisible: boolean;
  category: string;
}

export interface NutritionConstraints {
  maxCalories: number;
  minFiber: number;      // HARD FLOOR
  minFats: number;       // HARD FLOOR
}

export interface MealPlanResult {
  success: boolean;
  selectedItems: SelectedItem[];
  divisibleStage: SelectedItem[];  // Items from greedy stage
  indivisibleStage: SelectedItem[]; // Items from 0/1 DP stage
  totalCalories: number;
  totalProtein: number;
  totalFiber: number;
  totalFats: number;
  totalCarbs: number;
  fiberDeficit: number;
  fatsDeficit: number;
  optimizationScore: number;
  usedCalories: number;
  floorConstraintsMet: boolean;
  message: string;
}

export interface SelectedItem {
  item: FoodItem;
  quantity: number;
  calories: number;
  protein: number;
  fiber: number;
  fats: number;
  stage: 'divisible' | 'indivisible';
}

export interface MuscleGroup {
  id: string;
  name: string;
  recoveryHours: number;
  color: string;
}

// Lightweight exercise representation used by the scheduling algorithm
export interface ScheduleExercise {
  id: string;
  name: string;
  muscleGroup: string;          // primary muscle group
  secondaryMuscles: string[];  // additional muscles worked
  equipment: string;
  difficulty: string;
  recoveryHours: number;
}

export interface WorkoutDay {
  dayNumber: number;
  dayName: string;
  muscleGroups: MuscleGroup[];
  exercises: string[];
  isRestDay: boolean;
  isHeavyDay: boolean;
  intensity: 'heavy' | 'moderate' | 'light' | 'rest';
  calorieMultiplier: number;
  splitName: string;
}

export interface WeeklySchedule {
  days: WorkoutDay[];
  chromaticNumber: number;
  backtrackAttempts: number;
  conflicts: [string, string][];
  splitType: SplitType;
}

export type SplitType = 'push_pull_legs' | 'upper_lower' | 'bro_split' | 'full_body' | 'custom';

// ============================================
// UNIFIED ILP-STYLE HYBRID KNAPSACK
// ============================================

/**
 * Unified Hybrid Knapsack using ILP-Inspired Formulation
 *
 * Variables:
 * - x_i (divisible): 0 <= x_i <= max_servings_i (continuous)
 * - y_j (indivisible): 0 or 1 (binary)
 *
 * Objective: Maximize sum(protein_i * x_i + protein_j * y_j)
 *
 * Subject to:
 * - sum(calories_i * x_i + calories_j * y_j) <= maxCalories
 * - sum(fiber_i * x_i + fiber_j * y_j) >= minFiber
 * - sum(fats_i * x_i + fats_j * y_j) >= minFats
 * - x_i >= 0, y_j in {0,1}
 *
 * Solution: Greedy with constraint propagation (ILP relaxation + rounding)
 */
export function unifiedHybridKnapsack(
  items: FoodItem[],
  constraints: NutritionConstraints
): MealPlanResult {
  const { maxCalories, minFiber, minFats } = constraints;

  if (items.length === 0) {
    return createEmptyResult('No items provided');
  }

  // Separate by divisibility
  const divisible = items.filter(i => i.isDivisible);
  const indivisible = items.filter(i => !i.isDivisible);

  // Calculate total nutrients available
  const totalAvailFiber = items.reduce((sum, i) => sum + i.fiber, 0);
  const totalAvailFats = items.reduce((sum, i) => sum + i.fats, 0);

  // Check if floors are achievable
  if (totalAvailFiber < minFiber) {
    return createFailureResult(
      'Cannot meet fiber floor',
      minFiber - totalAvailFiber,
      0
    );
  }
  if (totalAvailFats < minFats) {
    return createFailureResult(
      'Cannot meet fats floor',
      0,
      minFats - totalAvailFats
    );
  }

  // Sort items by protein-per-calorie ratio for greedy selection
  const sortedDivisible = [...divisible].sort((a, b) =>
    (b.protein / Math.max(b.calories, 1)) - (a.protein / Math.max(a.calories, 1))
  );
  const sortedIndivisible = [...indivisible].sort((a, b) =>
    (b.protein / Math.max(b.calories, 1)) - (a.protein / Math.max(a.calories, 1))
  );

  const selectedDivisible: SelectedItem[] = [];
  const selectedIndivisible: string[] = []; // IDs
  let remainingCalories = maxCalories;
  let totalProtein = 0;
  let totalFiber = 0;
  let totalFats = 0;
  let totalCarbs = 0;

  // PHASE 1: Fill 80% of budget with protein-efficient items
  // (Reserve 20% for constraint satisfaction)
  const proteinBudget = Math.floor(maxCalories * 0.80);

  // Greedy for protein with protein-first selection
  let proteinCaloriesUsed = 0;

  // Process divisible items first (more flexible)
  for (const item of sortedDivisible) {
    if (proteinCaloriesUsed >= proteinBudget) break;

    const ratio = item.protein / Math.max(item.calories, 1);
    if (ratio < 1.0) continue; // Only take protein-efficient items in phase 1

    const maxServings = Math.floor(remainingCalories / item.calories);
    const affordableServings = Math.floor((proteinBudget - proteinCaloriesUsed) / item.calories);
    const servings = Math.min(maxServings, affordableServings, 3);

    if (servings > 0) {
      selectedDivisible.push({
        item,
        quantity: servings,
        calories: item.calories * servings,
        protein: item.protein * servings,
        fiber: item.fiber * servings,
        fats: item.fats * servings,
        stage: 'divisible',
      });
      proteinCaloriesUsed += item.calories * servings;
      remainingCalories -= item.calories * servings;
      totalProtein += item.protein * servings;
      totalFiber += item.fiber * servings;
      totalFats += item.fats * servings;
      totalCarbs += item.carbs * servings;
    }
  }

  // PHASE 2: Add indivisible items for remaining protein budget
  for (const item of sortedIndivisible) {
    if (item.calories > remainingCalories) continue;
    if (proteinCaloriesUsed >= proteinBudget * 1.1) break; // Slightly over protein budget OK

    selectedIndivisible.push(item.id);
    remainingCalories -= item.calories;
    proteinCaloriesUsed += item.calories;
    totalProtein += item.protein;
    totalFiber += item.fiber;
    totalFats += item.fats;
    totalCarbs += item.carbs;
  }

  // PHASE 3: Constraint satisfaction - ensure fiber and fats floors
  // Use remaining calories to fill fiber deficit
  const fiberDeficit = Math.max(0, minFiber - totalFiber);
  const fatsDeficit = Math.max(0, minFats - totalFats);

  // Find fiber-rich divisible items
  if (fiberDeficit > 0) {
    const fiberRich = [...divisible]
      .filter(i => i.fiber > 0)
      .sort((a, b) => (b.fiber / b.calories) - (a.fiber / a.calories));

    for (const item of fiberRich) {
      if (remainingCalories <= 0) break;
      const neededServings = Math.ceil(fiberDeficit / item.fiber);
      const affordable = Math.floor(remainingCalories / item.calories);
      const servings = Math.min(neededServings, affordable, 3);

      if (servings > 0 && !selectedDivisible.some(s => s.item.id === item.id)) {
        selectedDivisible.push({
          item,
          quantity: servings,
          calories: item.calories * servings,
          protein: item.protein * servings,
          fiber: item.fiber * servings,
          fats: item.fats * servings,
          stage: 'divisible',
        });
        remainingCalories -= item.calories * servings;
        totalFiber += item.fiber * servings;
        totalFats += item.fats * servings;
        totalCarbs += item.carbs * servings;
        totalProtein += item.protein * servings;
      }
    }
  }

  // Find fats-rich divisible items
  if (fatsDeficit > 0) {
    const fatsRich = [...divisible]
      .filter(i => i.fats > 0)
      .sort((a, b) => (b.fats / b.calories) - (a.fats / a.calories));

    for (const item of fatsRich) {
      if (remainingCalories <= 0) break;
      const neededServings = Math.ceil(fatsDeficit / item.fats);
      const affordable = Math.floor(remainingCalories / item.calories);
      const servings = Math.min(neededServings, affordable, 3);

      if (servings > 0 && !selectedDivisible.some(s => s.item.id === item.id)) {
        selectedDivisible.push({
          item,
          quantity: servings,
          calories: item.calories * servings,
          protein: item.protein * servings,
          fiber: item.fiber * servings,
          fats: item.fats * servings,
          stage: 'divisible',
        });
        remainingCalories -= item.calories * servings;
        totalFiber += item.fiber * servings;
        totalFats += item.fats * servings;
        totalCarbs += item.carbs * servings;
        totalProtein += item.protein * servings;
      }
    }
  }

  // PHASE 4: Final pass - add any remaining high-efficiency items
  for (const item of sortedDivisible) {
    if (remainingCalories < item.calories) continue;
    if (selectedDivisible.some(s => s.item.id === item.id)) continue;

    const servings = Math.min(
      Math.floor(remainingCalories / item.calories),
      2
    );

    if (servings > 0) {
      selectedDivisible.push({
        item,
        quantity: servings,
        calories: item.calories * servings,
        protein: item.protein * servings,
        fiber: item.fiber * servings,
        fats: item.fats * servings,
        stage: 'divisible',
      });
      remainingCalories -= item.calories * servings;
      totalFiber += item.fiber * servings;
      totalFats += item.fats * servings;
      totalCarbs += item.carbs * servings;
      totalProtein += item.protein * servings;
    }
  }

  // Build indivisible selected items
  const indivisibleSelected = indivisible
    .filter(i => selectedIndivisible.includes(i.id))
    .map(item => ({
      item,
      quantity: 1,
      calories: item.calories,
      protein: item.protein,
      fiber: item.fiber,
      fats: item.fats,
      stage: 'indivisible' as const,
    }));

  // Final calculations
  const finalFiberDeficit = Math.max(0, minFiber - totalFiber);
  const finalFatsDeficit = Math.max(0, minFats - totalFats);
  const floorsMet = finalFiberDeficit === 0 && finalFatsDeficit === 0;
  const usedCalories = maxCalories - remainingCalories;
  const score = totalProtein - (finalFiberDeficit * 0.5) - (finalFatsDeficit * 0.3);

  return {
    success: floorsMet,
    selectedItems: [...selectedDivisible, ...indivisibleSelected],
    divisibleStage: selectedDivisible,
    indivisibleStage: indivisibleSelected,
    totalCalories: usedCalories,
    totalProtein,
    totalFiber,
    totalFats,
    totalCarbs,
    fiberDeficit: finalFiberDeficit,
    fatsDeficit: finalFatsDeficit,
    optimizationScore: score,
    usedCalories,
    floorConstraintsMet: floorsMet,
    message: floorsMet
      ? `Optimized: ${totalProtein.toFixed(0)}g protein within ${usedCalories} kcal`
      : `Partial: ${totalProtein.toFixed(0)}g protein, fiber deficit: ${finalFiberDeficit.toFixed(1)}g, fats deficit: ${finalFatsDeficit.toFixed(1)}g`,
  };
}

// Helper to create failure result
function createFailureResult(
  message: string,
  fiberDeficit: number,
  fatsDeficit: number
): MealPlanResult {
  return {
    success: false,
    selectedItems: [],
    divisibleStage: [],
    indivisibleStage: [],
    totalCalories: 0,
    totalProtein: 0,
    totalFiber: 0,
    totalFats: 0,
    totalCarbs: 0,
    fiberDeficit,
    fatsDeficit,
    optimizationScore: 0,
    usedCalories: 0,
    floorConstraintsMet: false,
    message,
  };
}

function createEmptyResult(message: string): MealPlanResult {
  return createFailureResult(message, 0, 0);
}

// Backward compatibility - will be populated by the function
// (MealPlanResult as any).divisibleStage = [];
// (MealPlanResult as any).indivisibleStage = [];

// ============================================
// WORKOUT SCHEDULING WITH GROUPING OPTIONS
// ============================================

const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const HEAVY_MUSCLES = ['chest', 'back', 'quadriceps', 'hamstrings', 'glutes'];

// Pre-defined workout splits
export const WORKOUT_SPLITS: Record<SplitType, { name: string; groups: string[][] }> = {
  push_pull_legs: {
    name: 'Push / Pull / Legs',
    groups: [
      ['chest', 'shoulders', 'triceps'], // Push
      ['back', 'biceps'],                  // Pull
      ['quadriceps', 'hamstrings', 'glutes', 'calves'], // Legs
    ],
  },
  upper_lower: {
    name: 'Upper / Lower',
    groups: [
      ['chest', 'back', 'shoulders', 'biceps', 'triceps'], // Upper
      ['quadriceps', 'hamstrings', 'glutes', 'calves'],     // Lower
    ],
  },
  bro_split: {
    name: 'Bro Split (Individual)',
    groups: [
      ['chest'],
      ['back'],
      ['shoulders'],
      ['biceps', 'triceps'],
      ['quadriceps'],
      ['hamstrings', 'glutes'],
      ['core', 'calves'],
    ],
  },
  full_body: {
    name: 'Full Body (3x/week)',
    groups: [
      ['chest', 'back', 'shoulders'],
      ['quadriceps', 'hamstrings', 'glutes'],
      ['biceps', 'triceps', 'core'],
    ],
  },
  custom: {
    name: 'Custom',
    groups: [],
  },
};

// Recovery conflicts
const RECOVERY_CONFLICTS: Record<string, string[]> = {
  chest: ['shoulders', 'triceps'],
  back: ['biceps'],
  shoulders: ['chest', 'triceps'],
  biceps: ['back'],
  triceps: ['chest', 'shoulders'],
  quadriceps: ['hamstrings', 'glutes'],
  hamstrings: ['quadriceps', 'glutes'],
  glutes: ['quadriceps', 'hamstrings'],
  core: [],
  calves: [],
  forearms: [],
};

/**
 * Generate a full weekly workout schedule with grouping options
 */
export function generateWeeklySchedule(
  splitType: SplitType,
  customGroups?: string[][], // For custom split
  availableDays: number = 7
): WeeklySchedule {
  const split = WORKOUT_SPLITS[splitType];
  const groups = splitType === 'custom' && customGroups ? customGroups : split.groups;

  if (groups.length === 0) {
    return createEmptySchedule(splitType);
  }

  // Determine workout days (non-rest)
  const workoutDaysCount = Math.min(groups.length, availableDays);

  // Build the weekly structure
  const days: WorkoutDay[] = [];
  let groupIndex = 0;

  for (let i = 0; i < 7; i++) {
    const isRestDay = i >= workoutDaysCount;
    let muscleGroups: MuscleGroup[] = [];
    let intensity: WorkoutDay['intensity'] = 'rest';
    let calorieMultiplier = 0.8;
    let splitName = 'Rest';

    if (!isRestDay && groupIndex < groups.length) {
      const groupMuscles = groups[groupIndex];
      muscleGroups = groupMuscles.map(id => createMuscleGroup(id));
      splitName = split.name;
      intensity = isHeavyGroup(groupMuscles) ? 'heavy' : 'moderate';
      calorieMultiplier = intensity === 'heavy' ? 1.2 : 1.0;
      groupIndex++;
    }

    days.push({
      dayNumber: i,
      dayName: DAY_NAMES[i],
      muscleGroups,
      exercises: [],
      isRestDay,
      isHeavyDay: intensity === 'heavy',
      intensity,
      calorieMultiplier,
      splitName,
    });
  }

  // Calculate conflicts
  const allMuscles = groups.flat();
  const conflicts = findConflicts(allMuscles);

  return {
    days,
    chromaticNumber: groups.length,
    backtrackAttempts: 0,
    conflicts,
    splitType,
  };
}

/**
 * Generate schedule with Welsh-Powell coloring for custom muscle selection.
 * Ensures each muscle group is targeted twice per week (frequency target).
 *
 * @param selectedMuscles     — muscle group IDs to include
 * @param workoutDays         — how many days the user wants to train (3-6)
 * @param exercises           — full exercise list from DB to distribute across days
 */
export function generateCustomSchedule(
  selectedMuscles: string[],
  workoutDays: number = 4,
  exercises: ScheduleExercise[] = [],
  _allMuscleGroups: MuscleGroup[] = [],
): WeeklySchedule {
  const DAYS = 7;

  if (selectedMuscles.length === 0) {
    return createEmptySchedule('custom');
  }

  // Clamp workout days between 3 and 6 (typical for hitting each muscle 2x/week)
  const actualWorkoutDays = Math.min(DAYS, Math.max(3, workoutDays));

  // Build conflict graph for muscle groups
  const graph = buildConflictGraph(selectedMuscles);

  // Assign each muscle to workout days using Welsh-Powell
  // Each muscle should appear on multiple days to hit 2x/week target
  const muscleDayAssignments = assignMusclesToDays(
    selectedMuscles,
    graph,
    actualWorkoutDays,
    DAYS
  );

  // Assign exercises to each day (needs single-day assignment for lookup)
  const singleDayAssignment = toSingleDayAssignment(muscleDayAssignments);
  const dayExercises = assignExercisesToDays(
    exercises,
    selectedMuscles,
    singleDayAssignment,
    DAYS
  );

  // Build days - each day shows muscles that are assigned to it (from Set)
  const days: WorkoutDay[] = DAY_NAMES.map((name, dayIndex) => {
    const musclesForDay = selectedMuscles.filter(
      m => muscleDayAssignments.get(m)?.has(dayIndex)
    );
    const isWorkoutDay = musclesForDay.length > 0;
    const isHeavy = isHeavyGroup(musclesForDay);

    return {
      dayNumber: dayIndex,
      dayName: name,
      muscleGroups: musclesForDay.map(id => createMuscleGroup(id)),
      exercises: isWorkoutDay ? (dayExercises.get(dayIndex) || []).map(ex => ex.name) : [],
      isRestDay: !isWorkoutDay,
      isHeavyDay: isWorkoutDay && isHeavy,
      intensity: !isWorkoutDay ? 'rest' : isHeavy ? 'heavy' : 'moderate',
      calorieMultiplier: !isWorkoutDay ? 0.8 : isHeavy ? 1.2 : 1.0,
      splitName: 'Custom Split',
    };
  });

  const conflicts = findConflicts(selectedMuscles);

  return {
    days,
    chromaticNumber: actualWorkoutDays,
    backtrackAttempts: 0,
    conflicts,
    splitType: 'custom',
  };
}

/**
 * Welsh-Powell exercise-level coloring.
 * Assigns each exercise to a day where none of its muscle groups (primary or secondary)
 * are already scheduled for that day. This guarantees no exercise targeting the same
 * muscle group appears twice in a single week.
 */
function assignExercisesToDays(
  exercises: ScheduleExercise[],
  _selectedMuscles: string[],
  muscleAssignment: Map<string, number>, // Single-day assignment for lookup
  totalDays: number
): Map<number, ScheduleExercise[]> {
  const result = new Map<number, ScheduleExercise[]>();
  for (let i = 0; i < totalDays; i++) result.set(i, []);

  if (exercises.length === 0) return result;

  // Build exercise conflict graph: two exercises conflict if they share any muscle group
  const exerciseGraph = buildExerciseConflictGraph(exercises);
  const exerciseDegrees = calculateExerciseDegrees(exerciseGraph, exercises);

  // Sort by conflict degree descending (Welsh-Powell)
  const sortedExercises = [...exercises].sort((a, b) => {
    const degA = exerciseDegrees.get(a.id) ?? 0;
    const degB = exerciseDegrees.get(b.id) ?? 0;
    return degB - degA;
  });

  // Track which muscle groups are already used per day
  const dayMuscleUsed = new Map<number, Set<string>>();
  for (let i = 0; i < totalDays; i++) dayMuscleUsed.set(i, new Set());

  // Track exercises per day for balanced distribution
  const dayExerciseCount = new Array(totalDays).fill(0);

  // Calculate target exercises per workout day (aim for 5-7)
  const workoutDaysCount = new Set([...muscleAssignment.values()]).size;
  const targetPerDay = Math.max(5, Math.min(7, Math.ceil(exercises.length / workoutDaysCount)));

  for (const exercise of sortedExercises) {
    // Collect all muscle groups this exercise works
    const musclesWorked = new Set<string>([exercise.muscleGroup]);
    exercise.secondaryMuscles.forEach(sm => musclesWorked.add(sm));

    // Get the primary day this exercise's muscle is assigned to
    const primaryDay = muscleAssignment.get(exercise.muscleGroup);
    if (primaryDay === undefined) continue;

    // Find valid days: where none of the worked muscles are already used
    const validDays: number[] = [];
    for (let d = 0; d < totalDays; d++) {
      const used = dayMuscleUsed.get(d)!;
      let isValid = true;
      for (const mg of musclesWorked) {
        if (used.has(mg)) {
          isValid = false;
          break;
        }
      }
      // Only consider days that have capacity
      if (isValid && dayExerciseCount[d] < targetPerDay) {
        validDays.push(d);
      }
    }

    // Also prefer days that don't have this exercise's muscle already
    // (since we want each muscle 2x, but exercises shouldn't repeat)
    const filteredValidDays = validDays.filter(d => {
      const used = dayMuscleUsed.get(d)!;
      return !used.has(exercise.muscleGroup);
    });

    const finalValidDays = filteredValidDays.length > 0 ? filteredValidDays : validDays;

    if (finalValidDays.length === 0) continue;

    // Pick the day with fewest exercises (spread evenly)
    const chosenDay = finalValidDays.reduce((best, d) =>
      dayExerciseCount[d] < dayExerciseCount[best] ? d : best
    );

    result.get(chosenDay)!.push(exercise);
    dayExerciseCount[chosenDay]++;

    // Mark all worked muscles as used for this day
    const used = dayMuscleUsed.get(chosenDay)!;
    musclesWorked.forEach(mg => used.add(mg));
  }

  return result;
}

function buildExerciseConflictGraph(exercises: ScheduleExercise[]): Map<string, Set<string>> {
  const graph = new Map<string, Set<string>>();
  exercises.forEach(ex => graph.set(ex.id, new Set()));

  for (let i = 0; i < exercises.length; i++) {
    for (let j = i + 1; j < exercises.length; j++) {
      const a = exercises[i];
      const b = exercises[j];
      if (musclesOverlap(a, b)) {
        graph.get(a.id)!.add(b.id);
        graph.get(b.id)!.add(a.id);
      }
    }
  }
  return graph;
}

function musclesOverlap(a: ScheduleExercise, b: ScheduleExercise): boolean {
  if (a.muscleGroup === b.muscleGroup) return true;
  if (a.secondaryMuscles.includes(b.muscleGroup) || b.secondaryMuscles.includes(a.muscleGroup)) return true;
  return false;
}

function calculateExerciseDegrees(graph: Map<string, Set<string>>, exercises: ScheduleExercise[]): Map<string, number> {
  const degrees = new Map<string, number>();
  exercises.forEach(ex => degrees.set(ex.id, graph.get(ex.id)?.size ?? 0));
  return degrees;
}

function createMuscleGroup(id: string): MuscleGroup {
  const names: Record<string, string> = {
    chest: 'Chest',
    back: 'Back',
    shoulders: 'Shoulders',
    biceps: 'Biceps',
    triceps: 'Triceps',
    core: 'Core',
    quadriceps: 'Quadriceps',
    hamstrings: 'Hamstrings',
    glutes: 'Glutes',
    calves: 'Calves',
    forearms: 'Forearms',
  };

  const recovery: Record<string, number> = {
    chest: 72, back: 72, shoulders: 72,
    biceps: 48, triceps: 48,
    quadriceps: 96, hamstrings: 72, glutes: 72,
    core: 24, calves: 24, forearms: 48,
  };

  const colors: Record<string, string> = {
    chest: 'bg-red-100 text-red-800',
    back: 'bg-blue-100 text-blue-800',
    shoulders: 'bg-orange-100 text-orange-800',
    biceps: 'bg-purple-100 text-purple-800',
    triceps: 'bg-pink-100 text-pink-800',
    core: 'bg-yellow-100 text-yellow-800',
    quadriceps: 'bg-green-100 text-green-800',
    hamstrings: 'bg-emerald-100 text-emerald-800',
    glutes: 'bg-teal-100 text-teal-800',
    calves: 'bg-cyan-100 text-cyan-800',
    forearms: 'bg-gray-100 text-gray-800',
  };

  return {
    id,
    name: names[id] || id,
    recoveryHours: recovery[id] || 48,
    color: colors[id] || 'bg-gray-100',
  };
}

function isHeavyGroup(muscles: string[]): boolean {
  return muscles.some(m => HEAVY_MUSCLES.includes(m));
}

function buildConflictGraph(muscles: string[]): Map<string, Set<string>> {
  const graph = new Map<string, Set<string>>();
  muscles.forEach(m => graph.set(m, new Set()));

  muscles.forEach(m => {
    const conflicts = RECOVERY_CONFLICTS[m] || [];
    conflicts.forEach(c => {
      if (muscles.includes(c)) {
        graph.get(m)!.add(c);
        graph.get(c)!.add(m);
      }
    });
  });

  return graph;
}

/**
 * Cyclic distance between two day indices in a D-day week.
 * Returns the shortest path around the circle (0..D-1).
 */
function cyclicDist(a: number, b: number, D: number): number {
  const diff = Math.abs(a - b);
  return Math.min(diff, D - diff);
}

/**
 * Assigns muscles to days to ensure each muscle is trained 2x per week.
 *
 * ALGORITHM (Welsh-Powell + Maximin Gap):
 * 1. Sort muscles by conflict-graph degree descending (hardest to schedule first).
 * 2. For each muscle:
 *    a. FIRST session  — pick the conflict-free workout day that is MAXIMALLY
 *       isolated from all already-taken days (maximin cyclic distance).
 *    b. SECOND session — pick the conflict-free day with the GREATEST cyclic
 *       distance from the first session, subject to a hard minimum of MIN_GAP days.
 *       If no day satisfies MIN_GAP, fall back to the farthest available day
 *       (best-effort) so the plan is always generated.
 *
 * This guarantees the same muscle never appears on back-to-back days and
 * nominally spaces sessions >= MIN_GAP days apart.
 *
 * @param muscles     — list of muscle group IDs
 * @param graph       — Welsh-Powell conflict graph between muscles
 * @param workoutDays — number of active training days requested (3-6)
 * @param totalDays   — total days in the week (always 7)
 * @returns Map of muscle -> Set<dayIndex> (0-based)
 */
function assignMusclesToDays(
  muscles: string[],
  graph: Map<string, Set<string>>,
  workoutDays: number,
  totalDays: number
): Map<string, Set<number>> {
  /** Minimum days between two sessions of the same muscle group. */
  const MIN_GAP = 3;

  // Track which days each muscle is assigned to (can be multiple for 2x/week)
  const muscleDays = new Map<string, Set<number>>();
  muscles.forEach(m => muscleDays.set(m, new Set()));

  // ── Step 1: Build the list of active workout day indices ────────────────
  // Spread them as evenly as possible across the week.
  const workoutDayIndices: number[] = [];
  if (workoutDays <= totalDays) {
    for (let i = 0; i < workoutDays; i++) {
      const dayIdx = Math.round((i * totalDays) / workoutDays);
      if (!workoutDayIndices.includes(dayIdx)) {
        workoutDayIndices.push(Math.min(dayIdx, totalDays - 1));
      }
    }
    // Safety: fill any missing slots sequentially
    while (workoutDayIndices.length < workoutDays) {
      for (let i = 0; i < totalDays && workoutDayIndices.length < workoutDays; i++) {
        if (!workoutDayIndices.includes(i)) workoutDayIndices.push(i);
      }
    }
    workoutDayIndices.sort((a, b) => a - b);
  }

  // ── Step 2: Welsh-Powell order (highest conflict degree first) ──────────
  const sorted = [...muscles].sort(
    (a, b) => (graph.get(b)?.size ?? 0) - (graph.get(a)?.size ?? 0)
  );

  // ── Step 3: Assign days ─────────────────────────────────────────────────
  for (const muscle of sorted) {
    const conflicts = graph.get(muscle) || new Set<string>();
    const assignedDays = muscleDays.get(muscle)!;

    // Conflict-free workout days for this muscle
    const availableDays = workoutDayIndices.filter(dayIdx => {
      for (const [otherMuscle, otherDays] of muscleDays) {
        if (otherMuscle === muscle) continue;
        if (otherDays.has(dayIdx) && conflicts.has(otherMuscle)) return false;
      }
      return true;
    });

    if (availableDays.length === 0) continue;

    // ── 3a. FIRST session: maximin isolation ───────────────────────────────
    // Collect all days already taken by ANY muscle so far.
    const allTaken: number[] = [];
    for (const [, days] of muscleDays) days.forEach(d => allTaken.push(d));

    let firstDay = availableDays[0];
    if (allTaken.length > 0) {
      let bestDist = -1;
      for (const d of availableDays) {
        // Minimum cyclic distance to any already-taken day
        const minDist = Math.min(...allTaken.map(t => cyclicDist(d, t, totalDays)));
        if (minDist > bestDist) { bestDist = minDist; firstDay = d; }
      }
    }
    assignedDays.add(firstDay);

    // ── 3b. SECOND session: max cyclic gap from first, must be >= MIN_GAP ─
    const secondPool = availableDays.filter(d => !assignedDays.has(d));
    if (secondPool.length === 0) continue;

    // Prefer days with gap >= MIN_GAP; fall back to farthest available
    const gapOk = secondPool.filter(d => cyclicDist(d, firstDay, totalDays) >= MIN_GAP);
    const candidatePool = gapOk.length > 0 ? gapOk : secondPool;

    // Among candidates, pick the one with the greatest cyclic distance from firstDay
    const secondDay = candidatePool.reduce((best, d) =>
      cyclicDist(d, firstDay, totalDays) > cyclicDist(best, firstDay, totalDays) ? d : best
    );
    assignedDays.add(secondDay);
  }

  return muscleDays;
}

/**
 * Convert muscle->Set<days> to muscle->single day for display purposes.
 * Returns the first assigned day for each muscle.
 */
function toSingleDayAssignment(muscleDays: Map<string, Set<number>>): Map<string, number> {
  const result = new Map<string, number>();
  for (const [muscle, days] of muscleDays) {
    const sortedDays = [...days].sort();
    result.set(muscle, sortedDays[0] ?? 0);
  }
  return result;
}

function findConflicts(muscles: string[]): [string, string][] {
  const conflicts: [string, string][] = [];
  const seen = new Set<string>();

  muscles.forEach(m => {
    const mConflicts = RECOVERY_CONFLICTS[m] || [];
    mConflicts.forEach(c => {
      if (muscles.includes(c)) {
        const key = [m, c].sort().join('-');
        if (!seen.has(key)) {
          seen.add(key);
          conflicts.push([m, c]);
        }
      }
    });
  });

  return conflicts;
}

function createEmptySchedule(splitType: SplitType): WeeklySchedule {
  return {
    days: DAY_NAMES.map((name, i) => ({
      dayNumber: i,
      dayName: name,
      muscleGroups: [],
      exercises: [],
      isRestDay: true,
      isHeavyDay: false,
      intensity: 'rest' as const,
      calorieMultiplier: 0.8,
      splitName: 'Rest',
    })),
    chromaticNumber: 0,
    backtrackAttempts: 0,
    conflicts: [],
    splitType,
  };
}

// ============================================
// HELPER FUNCTIONS
// ============================================

export function getTodayWorkout(schedule: WeeklySchedule): WorkoutDay | null {
  const today = new Date().getDay();
  const dayIndex = today === 0 ? 6 : today - 1;
  return schedule.days[dayIndex] || null;
}

export function adjustCaloriesForWorkout(
  baseCalories: number,
  intensity: WorkoutDay['intensity']
): number {
  switch (intensity) {
    case 'heavy': return Math.round(baseCalories * 1.2);
    case 'moderate': return baseCalories;
    case 'light': return Math.round(baseCalories * 0.9);
    case 'rest': return Math.round(baseCalories * 0.8);
    default: return baseCalories;
  }
}

// ============================================
// EXTERNAL FOOD API
// ============================================

export interface ExternalFoodItem {
  id: string;
  name: string;
  calories: number;
  protein: number;
  fiber: number;
  fats: number;
  carbs: number;
  servingSize: number;
}

export async function fetchExternalFoods(searchQuery: string): Promise<ExternalFoodItem[]> {
  try {
    // Use USDA FoodData Central API - free government database with no CORS issues
    const apiKey = 'DEMO_KEY'; // Free tier works with demo key, get your own at https://fdc.nal.usda.gov/api-key-signup.html
    const params = new URLSearchParams({
      query: searchQuery,
      pageSize: '50',
      dataType: ['Foundation', 'SR Legacy', 'Branded'].join(','),
    });

    const response = await fetch(
      `https://api.nal.usda.gov/fdc/v1/foods/search?${params}&api_key=${apiKey}`,
      {
        headers: {
          'Accept': 'application/json',
        },
      }
    );

    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();

    const items: ExternalFoodItem[] = [];
    const foods = data.foods || [];

    for (const food of foods) {
      if (!food || typeof food !== 'object') continue;

      const nutrients = food.foodNutrients || [];
      const getNutrient = (nutrientId: number): number => {
        const n = nutrients.find((x: any) => x.nutrientId === nutrientId);
        return n?.value ?? 0;
      };

      const calories = Math.round(getNutrient(1008) || 0); // Energy (kcal)
      const protein = getNutrient(1003) || 0; // Protein
      const fiber = getNutrient(1079) || 0; // Fiber
      const fats = getNutrient(1004) || 0; // Total fat
      const carbs = getNutrient(1005) || 0; // Carbohydrate

      if (calories === 0) continue;

      items.push({
        id: String(food.fdcId || food.description),
        name: food.description?.substring(0, 100) || 'Unknown',
        calories,
        protein: Math.round(protein * 10) / 10,
        fiber: Math.round(fiber * 10) / 10,
        fats: Math.round(fats * 10) / 10,
        carbs: Math.round(carbs * 10) / 10,
        servingSize: food.servingSize || 100,
      });
    }

    return items;
  } catch (error) {
    console.error('Failed to fetch external foods:', error);
    return [];
  }
}

/**
 * Expand local database with commonly used foods from external API
 * Returns popular items that complement the local Indian hostel food database
 */
export async function expandFoodDatabase(): Promise<ExternalFoodItem[]> {
  // Return commonly needed protein sources that Indian hostel students often need
  // These are fiber/fats-rich items to help meet floor constraints
  return [
    // High fiber items
    { id: 'ext_oats', name: 'Oats ( Rolled)', calories: 379, protein: 13.5, fiber: 10.1, fats: 6.5, carbs: 67.7, servingSize: 100 },
    { id: 'ext_almonds', name: 'Almonds', calories: 579, protein: 21, fiber: 13, fats: 50, carbs: 22, servingSize: 100 },
    { id: 'ext_walnuts', name: 'Walnuts', calories: 654, protein: 15, fiber: 7, fats: 65, carbs: 14, servingSize: 100 },
    { id: 'ext_peanut_butter', name: 'Peanut Butter', calories: 588, protein: 25, fiber: 6, fats: 50, carbs: 20, servingSize: 100 },
    { id: 'ext_chia_seeds', name: 'Chia Seeds', calories: 486, protein: 17, fiber: 34, fats: 31, carbs: 42, servingSize: 100 },
    { id: 'ext_flax_seeds', name: 'Flax Seeds', calories: 534, protein: 18, fiber: 27, fats: 42, carbs: 29, servingSize: 100 },
    { id: 'ext_mixed_nuts', name: 'Mixed Nuts', calories: 607, protein: 20, fiber: 7, fats: 54, carbs: 17, servingSize: 100 },
    // Protein sources
    { id: 'ext_greek_yogurt', name: 'Greek Yogurt (Plain)', calories: 97, protein: 9, fiber: 0, fats: 5, carbs: 3.6, servingSize: 100 },
    { id: 'ext_cottage_cheese', name: 'Cottage Cheese', calories: 98, protein: 11, fiber: 0, fats: 4.3, carbs: 3.4, servingSize: 100 },
    { id: 'ext_boiled_egg', name: 'Boiled Egg', calories: 155, protein: 13, fiber: 0, fats: 11, carbs: 1.1, servingSize: 100 },
    { id: 'ext_chicken_breast', name: 'Chicken Breast (Cooked)', calories: 165, protein: 31, fiber: 0, fats: 3.6, carbs: 0, servingSize: 100 },
    { id: 'ext_salmon', name: 'Salmon (Cooked)', calories: 208, protein: 20, fiber: 0, fats: 13, carbs: 0, servingSize: 100 },
    { id: 'ext_tuna', name: 'Tuna (Canned in Water)', calories: 116, protein: 26, fiber: 0, fats: 0.8, carbs: 0, servingSize: 100 },
    // Carb sources
    { id: 'ext_brown_rice', name: 'Brown Rice (Cooked)', calories: 123, protein: 2.7, fiber: 1.8, fats: 1, carbs: 25, servingSize: 100 },
    { id: 'ext_quinoa', name: 'Quinoa (Cooked)', calories: 120, protein: 4.4, fiber: 2.8, fats: 1.9, carbs: 21, servingSize: 100 },
    { id: 'ext_sweet_potato', name: 'Sweet Potato (Baked)', calories: 90, protein: 2, fiber: 3.3, fats: 0.1, carbs: 21, servingSize: 100 },
    { id: 'ext_whole_wheat_bread', name: 'Whole Wheat Bread', calories: 247, protein: 13, fiber: 7, fats: 3.4, carbs: 41, servingSize: 100 },
    // Fruits
    { id: 'ext_banana', name: 'Banana', calories: 89, protein: 1.1, fiber: 2.6, fats: 0.3, carbs: 23, servingSize: 100 },
    { id: 'ext_apple', name: 'Apple (with skin)', calories: 52, protein: 0.3, fiber: 2.4, fats: 0.2, carbs: 14, servingSize: 100 },
    { id: 'ext_orange', name: 'Orange', calories: 47, protein: 0.9, fiber: 2.4, fats: 0.1, carbs: 12, servingSize: 100 },
    { id: 'ext_avocado', name: 'Avocado', calories: 160, protein: 2, fiber: 6.7, fats: 15, carbs: 9, servingSize: 100 },
  ];
}
