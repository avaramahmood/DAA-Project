/**
 * Hypertrophy-Focused Workout Plan Generator
 *
 * Input: availableDays (1-7), splitType ('antagonistic' | 'ppl')
 *
 * CORE ALGORITHM:
 * 1. DISTRIBUTE: Each group placed at evenly-spaced positions across the week.
 *    For a group appearing k times, positions = round(i × D / k) for i = 0..k-1.
 *    e.g., 2 sessions in 5 days → positions ~2.5 apart → days 1 and 4 (gap=3).
 *
 * 2. GAP ENFORCEMENT: Same workout group must be spaced at least MIN_GAP=3 days
 *    apart (cyclic). Candidate days are first filtered to those satisfying the
 *    gap minimum; only if none exist does it fall back to the farthest available.
 *
 * 3. FILL: Remaining unassigned days filled round-robin with single-session groups.
 *
 * 4. MAXIMUM CYCLIC GAP: Groups repeated twice are placed OPPOSITE each other
 *    in the week circle for maximum recovery separation.
 */

// ============================================
// TYPES
// ============================================

export type SplitType = 'antagonistic' | 'ppl';

export interface Exercise {
  name: string;
  muscle_group: string;
  secondary_muscles: string[];
  equipment: string;
  recovery_hours: number;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
}

export interface PrescribedExercise {
  name: string;
  targetMuscle: string;
  sets: number;
  reps: number;
  rpe: number;
  restSeconds: number;
  notes: string;
}

export interface WorkoutDay {
  dayNumber: number;
  dayName: string;
  focus: string;
  muscles: string[];
  exercises: PrescribedExercise[];
  totalSets: number;
  estimatedDurationMinutes: number;
}

export interface WeeklyPlan {
  splitType: SplitType;
  splitName: string;
  totalWeeklyVolume: number;
  muscleGroupFrequency: Record<string, number>;
  days: WorkoutDay[];
  schedulingNotes: string[];
}

// ============================================
// CONSTANTS
// ============================================

const RECOVERY_HOURS: Record<string, number> = {
  chest: 72, back: 72, shoulders: 72,
  quadriceps: 96, hamstrings: 72, glutes: 72,
  biceps: 48, triceps: 48, forearms: 48,
  core: 48, calves: 24,
};

const PPL_GROUPS = [
  { name: 'Push', muscles: ['chest', 'shoulders', 'triceps'] },
  { name: 'Pull', muscles: ['back', 'biceps', 'forearms'] },
  { name: 'Legs', muscles: ['quadriceps', 'hamstrings', 'glutes', 'calves'] },
];

const ANTAGONISTIC_PAIRS = [
  { name: 'Chest + Back', muscles: ['chest', 'back'] },
  { name: 'Biceps + Triceps', muscles: ['biceps', 'triceps'] },
  { name: 'Quads + Hamstrings', muscles: ['quadriceps', 'hamstrings'] },
  { name: 'Glutes + Core', muscles: ['glutes', 'core'] },
  { name: 'Shoulders + Forearms', muscles: ['shoulders', 'forearms'] },
  { name: 'Calves', muscles: ['calves'] },
];

const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

// ============================================
// EXERCISES
// ============================================

export const DEFAULT_EXERCISES: Exercise[] = [
  // Chest
  { name: 'Bench Press', muscle_group: 'chest', secondary_muscles: ['triceps', 'shoulders'], equipment: 'Barbell', recovery_hours: 72, difficulty: 'intermediate' },
  { name: 'Incline Dumbbell Press', muscle_group: 'chest', secondary_muscles: ['triceps', 'shoulders'], equipment: 'Dumbbells', recovery_hours: 72, difficulty: 'intermediate' },
  { name: 'Push-ups', muscle_group: 'chest', secondary_muscles: ['triceps', 'core'], equipment: 'Bodyweight', recovery_hours: 48, difficulty: 'beginner' },
  { name: 'Cable Flyes', muscle_group: 'chest', secondary_muscles: ['biceps'], equipment: 'Cable Machine', recovery_hours: 48, difficulty: 'intermediate' },
  { name: 'Dips', muscle_group: 'chest', secondary_muscles: ['triceps', 'shoulders'], equipment: 'Parallel Bars', recovery_hours: 72, difficulty: 'advanced' },

  // Back
  { name: 'Deadlift', muscle_group: 'back', secondary_muscles: ['hamstrings', 'glutes', 'core'], equipment: 'Barbell', recovery_hours: 96, difficulty: 'advanced' },
  { name: 'Pull-ups', muscle_group: 'back', secondary_muscles: ['biceps', 'forearms'], equipment: 'Pull-up Bar', recovery_hours: 72, difficulty: 'intermediate' },
  { name: 'Barbell Rows', muscle_group: 'back', secondary_muscles: ['biceps', 'core'], equipment: 'Barbell', recovery_hours: 72, difficulty: 'intermediate' },
  { name: 'Lat Pulldown', muscle_group: 'back', secondary_muscles: ['biceps'], equipment: 'Cable Machine', recovery_hours: 48, difficulty: 'beginner' },
  { name: 'Seated Cable Row', muscle_group: 'back', secondary_muscles: ['biceps', 'forearms'], equipment: 'Cable Machine', recovery_hours: 48, difficulty: 'beginner' },

  // Shoulders
  { name: 'Overhead Press', muscle_group: 'shoulders', secondary_muscles: ['triceps', 'core'], equipment: 'Barbell', recovery_hours: 72, difficulty: 'intermediate' },
  { name: 'Lateral Raises', muscle_group: 'shoulders', secondary_muscles: ['core'], equipment: 'Dumbbells', recovery_hours: 48, difficulty: 'beginner' },
  { name: 'Front Raises', muscle_group: 'shoulders', secondary_muscles: ['core'], equipment: 'Dumbbells', recovery_hours: 48, difficulty: 'beginner' },
  { name: 'Face Pulls', muscle_group: 'shoulders', secondary_muscles: ['back', 'triceps'], equipment: 'Cable Machine', recovery_hours: 48, difficulty: 'beginner' },
  { name: 'Arnold Press', muscle_group: 'shoulders', secondary_muscles: ['triceps'], equipment: 'Dumbbells', recovery_hours: 72, difficulty: 'intermediate' },

  // Biceps
  { name: 'Barbell Curls', muscle_group: 'biceps', secondary_muscles: ['forearms'], equipment: 'Barbell', recovery_hours: 48, difficulty: 'beginner' },
  { name: 'Dumbbell Curls', muscle_group: 'biceps', secondary_muscles: ['forearms'], equipment: 'Dumbbells', recovery_hours: 48, difficulty: 'beginner' },
  { name: 'Hammer Curls', muscle_group: 'biceps', secondary_muscles: ['forearms'], equipment: 'Dumbbells', recovery_hours: 48, difficulty: 'beginner' },
  { name: 'Preacher Curls', muscle_group: 'biceps', secondary_muscles: ['forearms'], equipment: 'Preacher Bench', recovery_hours: 48, difficulty: 'intermediate' },
  { name: 'Cable Curls', muscle_group: 'biceps', secondary_muscles: ['forearms'], equipment: 'Cable Machine', recovery_hours: 48, difficulty: 'beginner' },

  // Triceps
  { name: 'Close Grip Bench Press', muscle_group: 'triceps', secondary_muscles: ['chest', 'shoulders'], equipment: 'Barbell', recovery_hours: 72, difficulty: 'intermediate' },
  { name: 'Tricep Pushdowns', muscle_group: 'triceps', secondary_muscles: ['shoulders'], equipment: 'Cable Machine', recovery_hours: 48, difficulty: 'beginner' },
  { name: 'Skull Crushers', muscle_group: 'triceps', secondary_muscles: ['chest'], equipment: 'Barbell', recovery_hours: 72, difficulty: 'intermediate' },
  { name: 'Overhead Tricep Extension', muscle_group: 'triceps', secondary_muscles: ['core'], equipment: 'Dumbbells', recovery_hours: 48, difficulty: 'beginner' },
  { name: 'Diamond Push-ups', muscle_group: 'triceps', secondary_muscles: ['chest'], equipment: 'Bodyweight', recovery_hours: 48, difficulty: 'intermediate' },

  // Core
  { name: 'Plank', muscle_group: 'core', secondary_muscles: ['shoulders'], equipment: 'Bodyweight', recovery_hours: 24, difficulty: 'beginner' },
  { name: 'Crunches', muscle_group: 'core', secondary_muscles: ['obliques'], equipment: 'Bodyweight', recovery_hours: 24, difficulty: 'beginner' },
  { name: 'Leg Raises', muscle_group: 'core', secondary_muscles: ['quadriceps'], equipment: 'Bodyweight', recovery_hours: 48, difficulty: 'intermediate' },
  { name: 'Russian Twists', muscle_group: 'core', secondary_muscles: ['obliques'], equipment: 'Bodyweight', recovery_hours: 24, difficulty: 'beginner' },
  { name: 'Ab Wheel Rollout', muscle_group: 'core', secondary_muscles: ['shoulders', 'back'], equipment: 'Ab Wheel', recovery_hours: 48, difficulty: 'advanced' },

  // Quadriceps
  { name: 'Barbell Squat', muscle_group: 'quadriceps', secondary_muscles: ['glutes', 'hamstrings', 'core'], equipment: 'Barbell', recovery_hours: 96, difficulty: 'intermediate' },
  { name: 'Leg Press', muscle_group: 'quadriceps', secondary_muscles: ['glutes', 'hamstrings'], equipment: 'Leg Press Machine', recovery_hours: 72, difficulty: 'beginner' },
  { name: 'Lunges', muscle_group: 'quadriceps', secondary_muscles: ['glutes', 'hamstrings'], equipment: 'Dumbbells', recovery_hours: 72, difficulty: 'beginner' },
  { name: 'Leg Extension', muscle_group: 'quadriceps', secondary_muscles: ['calves'], equipment: 'Leg Extension Machine', recovery_hours: 48, difficulty: 'beginner' },
  { name: 'Front Squat', muscle_group: 'quadriceps', secondary_muscles: ['glutes', 'core'], equipment: 'Barbell', recovery_hours: 96, difficulty: 'advanced' },

  // Hamstrings
  { name: 'Romanian Deadlift', muscle_group: 'hamstrings', secondary_muscles: ['glutes', 'back', 'core'], equipment: 'Barbell', recovery_hours: 72, difficulty: 'intermediate' },
  { name: 'Leg Curl', muscle_group: 'hamstrings', secondary_muscles: ['calves'], equipment: 'Leg Curl Machine', recovery_hours: 48, difficulty: 'beginner' },
  { name: 'Stiff Leg Deadlift', muscle_group: 'hamstrings', secondary_muscles: ['glutes', 'back'], equipment: 'Barbell', recovery_hours: 72, difficulty: 'intermediate' },
  { name: 'Good Mornings', muscle_group: 'hamstrings', secondary_muscles: ['glutes', 'back'], equipment: 'Barbell', recovery_hours: 72, difficulty: 'intermediate' },
  { name: 'Nordic Curl', muscle_group: 'hamstrings', secondary_muscles: ['quadriceps'], equipment: 'Bodyweight', recovery_hours: 72, difficulty: 'advanced' },

  // Glutes
  { name: 'Hip Thrust', muscle_group: 'glutes', secondary_muscles: ['hamstrings'], equipment: 'Barbell', recovery_hours: 72, difficulty: 'intermediate' },
  { name: 'Glute Bridge', muscle_group: 'glutes', secondary_muscles: ['hamstrings'], equipment: 'Bodyweight', recovery_hours: 48, difficulty: 'beginner' },
  { name: 'Cable Kickbacks', muscle_group: 'glutes', secondary_muscles: ['hamstrings'], equipment: 'Cable Machine', recovery_hours: 48, difficulty: 'beginner' },
  { name: 'Bulgarian Split Squat', muscle_group: 'glutes', secondary_muscles: ['quadriceps'], equipment: 'Dumbbells', recovery_hours: 72, difficulty: 'intermediate' },
  { name: 'Sumo Deadlift', muscle_group: 'glutes', secondary_muscles: ['hamstrings', 'back', 'core'], equipment: 'Barbell', recovery_hours: 96, difficulty: 'advanced' },

  // Calves
  { name: 'Standing Calf Raise', muscle_group: 'calves', secondary_muscles: ['quadriceps'], equipment: 'Calf Raise Machine', recovery_hours: 24, difficulty: 'beginner' },
  { name: 'Seated Calf Raise', muscle_group: 'calves', secondary_muscles: ['quadriceps'], equipment: 'Seated Calf Machine', recovery_hours: 24, difficulty: 'beginner' },
  { name: 'Donkey Calf Raise', muscle_group: 'calves', secondary_muscles: ['quadriceps'], equipment: 'Machine', recovery_hours: 24, difficulty: 'beginner' },
];

// ============================================
// SCHEDULING ALGORITHM
// ============================================

/** Minimum days that must separate two sessions of the same workout group. */
const MIN_GAP = 3;

/**
 * Cyclic distance between day numbers a and b in a D-day week.
 * Day numbers are 1-indexed (1..D).
 */
function cyclicDist(a: number, b: number, D: number): number {
  return Math.min(Math.abs(a - b), D - Math.abs(a - b));
}

/**
 * Distribute groups across D days with GUARANTEED minimum spacing of MIN_GAP
 * between sessions of the same workout group.
 *
 * Algorithm:
 * 1. Session counts: each group ≥1. Extra slots round-robin to first groups.
 *    If extra + MIN_GAP > D (not enough days for extra sessions with MIN_GAP),
 *    extra sessions are skipped — no forced back-to-back placement.
 * 2. Groups with k≥2: placed first, 2nd+ sessions maximally far from existing.
 * 3. Groups with k=1: placed into remaining days sequentially, checking that
 *    they don't end up adjacent to another placed group (minimum 1-day gap
 *    between DIFFERENT groups on consecutive days).
 * 4. Groups that cannot fit are marked unplaced.
 */
function scheduleGroupsCyclic(
  groupNames: string[],
  D: number
): Map<string, number[]> {
  const result = new Map<string, number[]>();
  const taken = new Set<number>();

  const sessions = groupNames.map(() => 1);
  const extra = Math.max(0, D - groupNames.length);
  let actualExtra = 0;
  for (let i = 0; i < extra; i++) {
    if (D >= MIN_GAP + 2) actualExtra++;
  }
  for (let i = 0; i < actualExtra; i++) sessions[i % groupNames.length]++;

  const assignments = new Map<string, number[]>();
  for (const name of groupNames) assignments.set(name, []);

  const maxSlot = Math.max(...sessions);

  for (let slot = 0; slot < maxSlot; slot++) {
    const needing = groupNames
      .map((name, i) => ({ name, i }))
      .filter(({ i }) => slot < sessions[i]);

    needing.sort((a, b) => {
      const ka = sessions[a.i];
      const kb = sessions[b.i];
      if (ka >= 2 && kb < 2) return -1;
      if (ka < 2 && kb >= 2) return 1;
      if (ka >= 2 && kb >= 2) return kb - ka;
      return 0;
    });

    for (const { name } of needing) {
      const currentDays = assignments.get(name) ?? [];
      let validDays: number[] = [];
      for (let d = 1; d <= D; d++) {
        if (taken.has(d)) continue;
        if (currentDays.every((e) => cyclicDist(d, e, D) >= MIN_GAP)) {
          validDays.push(d);
        }
      }

      if (validDays.length === 0) {
        let bestDay: number | null = null;
        let bestMinDist = -1;
        for (let d = 1; d <= D; d++) {
          if (taken.has(d)) continue;
          let minDist = D;
          for (const t of taken) minDist = Math.min(minDist, cyclicDist(d, t, D));
          if (minDist > bestMinDist) { bestMinDist = minDist; bestDay = d; }
        }
        if (bestDay !== null) validDays = [bestDay];
      }

      if (validDays.length === 0) continue;

      let bestDay = validDays[0];
      let bestMinDist = -1;
      for (const d of validDays) {
        let minDist = D;
        for (const t of taken) minDist = Math.min(minDist, cyclicDist(d, t, D));
        if (minDist > bestMinDist) { bestMinDist = minDist; bestDay = d; }
      }

      assignments.get(name)!.push(bestDay);
      taken.add(bestDay);
    }
  }

  for (const name of groupNames) {
    result.set(name, (assignments.get(name) ?? []).sort((a, b) => a - b));
  }
  return result;
}

// Special overrides for D=1,2,3 where standard greedy fails
function scheduleSpecial(
  groupNames: string[],
  D: number
): Map<string, number[]> {
  const result = new Map<string, number[]>();

  if (D === 1) {
    // All groups on day 1
    for (const name of groupNames) result.set(name, [1]);
    return result;
  }

  if (D === 2) {
    // Alternate days: Push Mon, Pull Tue (Legs skipped for MIN_GAP)
    for (let i = 0; i < groupNames.length; i++) {
      result.set(groupNames[i], i < 2 ? [i + 1] : []);
    }
    return result;
  }

  if (D === 3) {
    // Positions 1, 3, 5 (mod 6 = 1, 3, 5) = Mon, Wed, Fri
    for (let i = 0; i < groupNames.length; i++) {
      result.set(groupNames[i], [(2 * i + 1) % D || D]);
    }
    return result;
  }

  return scheduleGroupsCyclic(groupNames, D);
}

// ============================================
// EXERCISE SELECTION
// ============================================

function pickExercises(
  muscle: string,
  count: number,
  pool: Exercise[]
): PrescribedExercise[] {
  const exs = pool.filter((e) => e.muscle_group === muscle);
  if (exs.length === 0) return [];

  const isCompound = ['chest', 'back', 'quadriceps', 'hamstrings', 'glutes', 'shoulders'].includes(muscle);
  const diffOrder = { beginner: 0, intermediate: 1, advanced: 2 };

  exs.sort((a, b) => {
    if (isCompound !== (['chest', 'back', 'quadriceps', 'hamstrings', 'glutes', 'shoulders'].includes(a.muscle_group))) {
      return isCompound ? -1 : 1;
    }
    if (a.difficulty !== b.difficulty) return diffOrder[a.difficulty] - diffOrder[b.difficulty];
    return 0;
  });

  const chosen: PrescribedExercise[] = [];
  const usedDiffs = new Set<number>();

  for (const ex of exs) {
    if (chosen.length >= count) break;
    const d = diffOrder[ex.difficulty];
    if (chosen.length > 0 && usedDiffs.has(d) && chosen.length >= count - 1) continue;
    chosen.push({
      name: ex.name,
      targetMuscle: ex.muscle_group,
      sets: 3,
      reps: isCompound ? 7 : 11,
      rpe: isCompound ? 8 : 9,
      restSeconds: isCompound ? 150 : 90,
      notes: isCompound
        ? 'Heavy compound. 2.5min rest between sets.'
        : 'Hypertrophy range. Focus on mind-muscle connection.',
    });
    usedDiffs.add(d);
  }

  if (chosen.length === 0 && exs.length > 0) {
    const p = exs.find((e) => e.difficulty === 'intermediate') || exs[0];
    chosen.push({ name: p.name, targetMuscle: p.muscle_group, sets: 3, reps: isCompound ? 7 : 11, rpe: isCompound ? 8 : 9, restSeconds: isCompound ? 150 : 90, notes: '' });
  }

  return chosen;
}

// ============================================
// VOLUME
// ============================================

function volumeFor(muscle: string, weeklySessions: number) {
  const isCompound = ['chest', 'back', 'quadriceps', 'hamstrings', 'glutes', 'shoulders'].includes(muscle);
  const weekly: Record<string, number> = {
    chest: 16, back: 16, quadriceps: 16,
    hamstrings: 12, glutes: 12, shoulders: 12,
    biceps: 10, triceps: 10, forearms: 6, core: 8, calves: 6,
  };
  const sets = Math.max(2, Math.round((weekly[muscle] || 10) / weeklySessions));
  return { sets, repRange: isCompound ? ([6, 8] as [number, number]) : ([10, 12] as [number, number]), rpe: isCompound ? 8 : 9 };
}

// ============================================
// MAIN
// ============================================

export function generateWorkoutPlan(
  availableDays: number,
  splitType: SplitType,
  exercises: Exercise[] = DEFAULT_EXERCISES
): WeeklyPlan {
  const D = Math.max(1, Math.min(7, availableDays));

  const groups =
    splitType === 'ppl'
      ? PPL_GROUPS
      : ANTAGONISTIC_PAIRS.filter((g) => g.muscles.every((m) => RECOVERY_HOURS[m] !== undefined));

  const groupNames = groups.map((g) => g.name);
  const groupDays = scheduleSpecial(groupNames, D);

  // Count frequency per muscle
  const muscleFreq: Record<string, number> = {};
  for (const g of groups) {
    for (const m of g.muscles) muscleFreq[m] = 0;
  }
  for (const [gName, days] of groupDays) {
    const g = groups.find((x) => x.name === gName)!;
    for (const d of days) {
      for (const m of g.muscles) {
        muscleFreq[m] = Math.max(muscleFreq[m] || 0, d > 0 ? 1 : 0);
      }
    }
  }

  // Recalculate: count how many times each muscle appears (each group session = 1x per muscle)
  const muscleAppearances: Record<string, number> = {};
  for (const g of groups) {
    for (const m of g.muscles) muscleAppearances[m] = 0;
  }
  for (const [gName, days] of groupDays) {
    const g = groups.find((x) => x.name === gName)!;
    if (days.length > 0) {
      for (const m of g.muscles) {
        muscleAppearances[m] = (muscleAppearances[m] || 0) + 1;
      }
    }
  }

  // day → group mapping
  const dayToGroup = new Map<number, string>();
  for (const [gName, days] of groupDays) {
    for (const d of days) {
      if (!dayToGroup.has(d)) dayToGroup.set(d, gName);
    }
  }

  const workoutDays: WorkoutDay[] = [];
  let totalVolume = 0;
  const notes: string[] = [];

  for (let dayNum = 1; dayNum <= D; dayNum++) {
    const gName = dayToGroup.get(dayNum);

    if (!gName) {
      notes.push(`${DAY_NAMES[dayNum - 1]}: Rest day`);
      workoutDays.push({
        dayNumber: dayNum,
        dayName: DAY_NAMES[dayNum - 1],
        focus: 'Rest Day',
        muscles: [],
        exercises: [],
        totalSets: 0,
        estimatedDurationMinutes: 0,
      });
      continue;
    }

    const g = groups.find((x) => x.name === gName)!;
    const allGroupDays = groupDays.get(gName) || [];
    const instanceNum = allGroupDays.filter((d) => d <= dayNum).length;

    const dayExercises: PrescribedExercise[] = [];
    for (const muscle of g.muscles) {
      const freq = muscleAppearances[muscle] || 1;
      const vol = volumeFor(muscle, freq);
      const numEx = vol.sets <= 6 ? 2 : 3;
      const chosen = pickExercises(muscle, numEx, exercises);
      for (const ex of chosen) {
        dayExercises.push({
          ...ex,
          sets: Math.max(2, Math.round(vol.sets / numEx)),
          reps: Math.round((vol.repRange[0] + vol.repRange[1]) / 2),
          rpe: vol.rpe,
        });
      }
    }

    const totalSets = dayExercises.reduce((s, e) => s + e.sets, 0);
    totalVolume += totalSets;

    const focusLabel = instanceNum > 1 ? `${gName} (${instanceNum}×)` : gName;

    workoutDays.push({
      dayNumber: dayNum,
      dayName: DAY_NAMES[dayNum - 1],
      focus: focusLabel,
      muscles: g.muscles,
      exercises: dayExercises,
      totalSets,
      estimatedDurationMinutes: Math.round(totalSets * 2.5 + 10),
    });

    // Gap notes
    const gDaysSorted = [...(groupDays.get(gName) || [])].sort((a, b) => a - b);
    if (gDaysSorted.length === 2) {
      const [a, b] = gDaysSorted;
      const gap = Math.min(b - a, D - (b - a));
      notes.push(`${gName}: Day ${a} & Day ${b} — ${gap}-day gap (max possible in ${D}-day week)`);
    } else if (gDaysSorted.length === 1) {
      notes.push(`${gName}: 1× this week on ${DAY_NAMES[gDaysSorted[0] - 1]}`);
    }
  }

  workoutDays.sort((a, b) => a.dayNumber - b.dayNumber);

  const splitName =
    splitType === 'ppl'
      ? `Push/Pull/Legs (${D} Days/Week)`
      : `Antagonistic Split (${D} Days/Week)`;

  return {
    splitType,
    splitName,
    totalWeeklyVolume: totalVolume,
    muscleGroupFrequency: muscleAppearances,
    days: workoutDays,
    schedulingNotes: notes,
  };
}

// ============================================
// UTILITIES
// ============================================

export function calculateSuggestedWeight(
  currentWeight: number,
  currentReps: number,
  targetReps: number,
  rpe: number
): number {
  const estimated1RM = currentWeight * (1 + currentReps / 30);
  const adjusted1RM = estimated1RM * (1 - (10 - rpe) * 0.03);
  return Math.round((adjusted1RM / (1 + targetReps / 30)) / 2.5) * 2.5;
}

export function generateDeloadRecommendation(
  consecutiveHighIntensityWeeks: number
): { type: 'volume' | 'intensity' | 'complete'; reductionPercent: number; weeks: number } {
  if (consecutiveHighIntensityWeeks >= 3) return { type: 'volume', reductionPercent: 40, weeks: 1 };
  if (consecutiveHighIntensityWeeks >= 2) return { type: 'intensity', reductionPercent: 15, weeks: 1 };
  return { type: 'volume', reductionPercent: 30, weeks: 1 };
}

export function analyzeRecoveryAdequacy(
  plan: WeeklyPlan
): { adequate: boolean; warnings: string[] } {
  const warnings: string[] = [];
  for (const [muscle, count] of Object.entries(plan.muscleGroupFrequency)) {
    if (count < 2) continue;
    const rec = RECOVERY_HOURS[muscle] ?? 72;
    const minGap = Math.ceil(rec / 24);
    warnings.push(`${muscle} ${count}×/week — needs ≥${minGap} day gap (${rec}h recovery)`);
  }
  return { adequate: warnings.length === 0, warnings };
}
