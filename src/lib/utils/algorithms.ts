/**
 * Smart Fitness & Meal Optimization - Algorithm Implementations
 *
 * Contains:
 * 1. Hybrid Knapsack Algorithm (Unified approach for divisible + indivisible items)
 * 2. Welsh-Powell Graph Coloring Algorithm (Workout scheduling)
 */

// ============================================
// TYPES
// ============================================

export interface FoodItem {
  id: string;
  name: string;
  serving_size: number;
  is_divisible: boolean;
  calories: number;
  protein: number;
  fiber: number;
  fats: number;
}

export interface MealPlanItem {
  item: FoodItem;
  quantity: number;
  meals_contribution: number;
}

export interface FloorConstraints {
  fiber: number;
  fats: number;
}

export interface KnapsackResult {
  selectedItems: MealPlanItem[];
  totalCalories: number;
  totalProtein: number;
  totalFiber: number;
  totalFats: number;
  remainingCapacity: number;
}

export interface MuscleGroup {
  id: string;
  name: string;
  recoveryHours: number;
}

export interface WorkoutDay {
  day: number;
  muscleGroups: MuscleGroup[];
  exercises: string[];
}

export interface WelshPowellResult {
  schedule: WorkoutDay[];
  chromaticNumber: number;
  conflicts: string[][];
  backtrackAttempts: number;
}

// ============================================
// HYBRID KNAPSACK ALGORITHM
// ============================================

/**
 * Unified Hybrid Knapsack Algorithm
 *
 * Maximizes protein while satisfying:
 * - Calorie capacity constraint
 * - Nutritional floor constraints (minimum fiber and fats)
 *
 * Strategy:
 * - Indivisible items: 0/1 Knapsack DP with constraint propagation
 * - Divisible items: Bounded greedy approach
 * - Unified constraint tracking across both phases
 *
 * @param items - Array of food items
 * @param capacity - Maximum calories allowed
 * @param floorConstraints - Minimum nutrients required
 * @returns Optimal meal plan
 */
export function hybridKnapsack(
  items: FoodItem[],
  capacity: number,
  floorConstraints: FloorConstraints
): KnapsackResult {
  if (items.length === 0 || capacity <= 0) {
    return {
      selectedItems: [],
      totalCalories: 0,
      totalProtein: 0,
      totalFiber: 0,
      totalFats: 0,
      remainingCapacity: capacity,
    };
  }

  // Phase 1: Separate divisible and indivisible items
  const divisible = items.filter((item) => item.is_divisible);
  const indivisible = items.filter((item) => !item.is_divisible);

  // Initialize result structure
  const selectedItems: MealPlanItem[] = [];
  let remainingCapacity = capacity;
  let totalProtein = 0;
  let totalFiber = 0;
  let totalFats = 0;

  // Phase 2: Process indivisible items using 0/1 Knapsack with DP
  if (indivisible.length > 0) {
    const n = indivisible.length;
    const dp: number[][] = Array.from({ length: n + 1 }, () =>
      Array.from({ length: capacity + 1 }, () => 0)
    );

    const choice: boolean[][] = Array.from({ length: n }, () =>
      Array.from({ length: capacity + 1 }, () => false)
    );

    for (let i = 1; i <= n; i++) {
      const item = indivisible[i - 1];
      for (let c = 0; c <= capacity; c++) {
        dp[i][c] = dp[i - 1][c];

        if (item.calories <= c) {
          const proteinWithItem = item.protein + dp[i - 1][c - item.calories];
          if (proteinWithItem > dp[i][c]) {
            dp[i][c] = proteinWithItem;
            choice[i - 1][c] = true;
          }
        }
      }
    }

    // Backtrack to find selected indivisible items
    let c = capacity;
    for (let i = n - 1; i >= 0; i--) {
      if (choice[i][c]) {
        const item = indivisible[i];
        selectedItems.push({
          item,
          quantity: 1,
          meals_contribution: item.calories,
        });
        remainingCapacity -= item.calories;
        totalProtein += item.protein;
        totalFiber += item.fiber;
        totalFats += item.fats;
        c -= item.calories;
      }
    }
  }

  // Phase 3: Process divisible items using bounded greedy
  if (divisible.length > 0 && remainingCapacity > 0) {
    const sortedDivisible = [...divisible].sort((a, b) => {
      const ratioA = a.protein / a.calories;
      const ratioB = b.protein / b.calories;
      return ratioB - ratioA;
    });

    let currentFiber = totalFiber;
    let currentFats = totalFats;

    for (const item of sortedDivisible) {
      if (remainingCapacity <= 0) break;

      let maxServings = remainingCapacity / item.calories;

      if (currentFiber < floorConstraints.fiber) {
        const neededFiber = floorConstraints.fiber - currentFiber;
        const neededServings = Math.ceil(neededFiber / (item.fiber || 1));
        maxServings = Math.min(maxServings, neededServings);
      }

      if (currentFats < floorConstraints.fats) {
        const neededFats = floorConstraints.fats - currentFats;
        const neededServings = Math.ceil(neededFats / (item.fats || 1));
        maxServings = Math.min(maxServings, neededServings);
      }

      const actualServings = Math.min(1, maxServings);
      if (actualServings > 0) {
        selectedItems.push({
          item,
          quantity: actualServings,
          meals_contribution: item.calories * actualServings,
        });
        remainingCapacity -= item.calories * actualServings;
        totalProtein += item.protein * actualServings;
        currentFiber += item.fiber * actualServings;
        currentFats += item.fats * actualServings;
        totalFiber = currentFiber;
        totalFats = currentFats;
      }
    }
  }

  const totalCalories = capacity - remainingCapacity;

  return {
    selectedItems,
    totalCalories,
    totalProtein,
    totalFiber,
    totalFats,
    remainingCapacity,
  };
}

// ============================================
// WELSH-POWELL GRAPH COLORING ALGORITHM
// ============================================

/**
 * Welsh-Powell Algorithm for Workout Scheduling
 *
 * Assigns muscle groups to days using graph coloring:
 * - Vertices: Muscle groups
 * - Edges: Recovery conflicts (muscles that share exercises)
 * - Colors: Days (each day can only have one muscle group)
 *
 * Uses backtracking when available days < chromatic number.
 */
export function welshPowellAlgorithm(
  muscleGroups: MuscleGroup[],
  adjacencyMatrix: boolean[][],
  availableDays: number = 7
): WelshPowellResult {
  const n = muscleGroups.length;

  if (n === 0) {
    return {
      schedule: [],
      chromaticNumber: 0,
      conflicts: [],
      backtrackAttempts: 0,
    };
  }

  const schedule: WorkoutDay[] = Array.from({ length: availableDays }, (_, i) => ({
    day: i + 1,
    muscleGroups: [],
    exercises: [],
  }));

  const dayAssignment: number[] = Array(n).fill(-1);
  let chromaticNumber = 0;
  let backtrackAttempts = 0;

  // Step 1: Calculate degree (number of conflicts) for each vertex
  const degrees = muscleGroups.map((_, i) =>
    adjacencyMatrix[i]?.filter((connected) => connected).length ?? 0
  );

  // Step 2: Sort vertices by degree in descending order
  const sortedIndices = muscleGroups
    .map((_, i) => i)
    .sort((a, b) => degrees[b] - degrees[a]);

  // Step 3: Greedy coloring
  function greedyColor(): boolean {
    for (const vertexIndex of sortedIndices) {
      let assignedDay = -1;

      for (let day = 0; day < availableDays; day++) {
        let canAssign = true;

        for (let neighbor = 0; neighbor < n; neighbor++) {
          if (
            adjacencyMatrix[vertexIndex]?.[neighbor] &&
            dayAssignment[neighbor] === day
          ) {
            canAssign = false;
            break;
          }
        }

        if (canAssign) {
          assignedDay = day;
          break;
        }
      }

      if (assignedDay === -1) {
        return false;
      }

      dayAssignment[vertexIndex] = assignedDay;
      schedule[assignedDay].muscleGroups.push(muscleGroups[vertexIndex]);
      chromaticNumber = Math.max(chromaticNumber, assignedDay + 1);
    }

    return true;
  }

  // Step 4: Backtracking fallback
  function backtrack(vertexIndex: number): boolean {
    if (vertexIndex === n) {
      return true;
    }

    backtrackAttempts++;

    for (let day = 0; day < availableDays; day++) {
      let canAssign = true;

      for (let neighbor = 0; neighbor < n; neighbor++) {
        if (
          adjacencyMatrix[vertexIndex]?.[neighbor] &&
          dayAssignment[neighbor] === day
        ) {
          canAssign = false;
          break;
        }
      }

      if (canAssign) {
        dayAssignment[vertexIndex] = day;

        if (backtrack(vertexIndex + 1)) {
          return true;
        }

        dayAssignment[vertexIndex] = -1;
      }
    }

    return false;
  }

  // Execute greedy first
  if (!greedyColor()) {
    for (let i = 0; i < n; i++) {
      dayAssignment[i] = -1;
    }

    while (schedule.length < availableDays) {
      schedule.push({
        day: schedule.length + 1,
        muscleGroups: [],
        exercises: [],
      });
    }

    if (!backtrack(0)) {
      // Final fallback: distribute evenly across available days
      for (let i = 0; i < n; i++) {
        const day = i % availableDays;
        dayAssignment[i] = day;
        schedule[day].muscleGroups.push(muscleGroups[i]);
      }
    }
  }

  // Build conflict list for analysis
  const conflicts: string[][] = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (adjacencyMatrix[i]?.[j]) {
        conflicts.push([muscleGroups[i].name, muscleGroups[j].name]);
      }
    }
  }

  return {
    schedule,
    chromaticNumber,
    conflicts,
    backtrackAttempts,
  };
}

/**
 * Build adjacency matrix from recovery hours and muscle relationships
 */
export function buildRecoveryAdjacencyMatrix(
  muscleGroups: MuscleGroup[],
  exerciseMuscleMap: Map<string, string[]>
): boolean[][] {
  const n = muscleGroups.length;
  const matrix: boolean[][] = Array.from({ length: n }, () =>
    Array.from({ length: n }, () => false)
  );

  const muscleIndex = new Map<string, number>();
  muscleGroups.forEach((mg, i) => muscleIndex.set(mg.name, i));

  const muscleExercises = new Map<string, string[]>();

  exerciseMuscleMap.forEach((muscles, exercise) => {
    muscles.forEach((muscle) => {
      if (!muscleExercises.has(muscle)) {
        muscleExercises.set(muscle, []);
      }
      muscleExercises.get(muscle)!.push(exercise);
    });
  });

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const mg1 = muscleGroups[i].name;
      const mg2 = muscleGroups[j].name;

      const exercises1 = muscleExercises.get(mg1) || [];
      const exercises2 = muscleExercises.get(mg2) || [];

      const sharedExercises = exercises1.filter((e) => exercises2.includes(e));

      if (sharedExercises.length > 0) {
        matrix[i][j] = true;
        matrix[j][i] = true;
      }
    }
  }

  return matrix;
}

/**
 * Default muscle group adjacency for workout scheduling
 * Based on anatomical recovery dependencies
 */
export function getDefaultMuscleAdjacency(): Map<string, string[]> {
  const adjacency = new Map<string, string[]>();

  // Chest conflicts with shoulders and triceps (compound pressing movements)
  adjacency.set('chest', ['shoulders', 'triceps']);

  // Back conflicts with biceps (pulling movements)
  adjacency.set('back', ['biceps']);

  // Shoulders conflicts with chest and triceps
  adjacency.set('shoulders', ['chest', 'triceps']);

  // Biceps conflicts with back
  adjacency.set('biceps', ['back']);

  // Triceps conflicts with chest and shoulders
  adjacency.set('triceps', ['chest', 'shoulders']);

  // Legs have internal conflicts
  adjacency.set('quadriceps', ['hamstrings', 'glutes']);
  adjacency.set('hamstrings', ['quadriceps', 'glutes']);
  adjacency.set('glutes', ['quadriceps', 'hamstrings']);

  // Core is generally compatible with everything
  adjacency.set('core', []);

  // Calves are independent
  adjacency.set('calves', []);

  // Forearms are independent
  adjacency.set('forearms', []);

  return adjacency;
}
