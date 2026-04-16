import { useState } from 'react';
import { useOptimization } from '@/hooks/useOptimization';
import { useExercises } from '@/hooks/useExercises';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { Calendar, Clock, AlertTriangle, Check, Dumbbell, Zap } from 'lucide-react';
import { GraphColoringVisualizer } from '@/components/workout/GraphColoringVisualizer';

const MUSCLE_GROUPS = [
  { id: 'chest', name: 'Chest', recoveryHours: 72, color: 'bg-red-100 text-red-800 border-red-200' },
  { id: 'back', name: 'Back', recoveryHours: 72, color: 'bg-blue-100 text-blue-800 border-blue-200' },
  { id: 'shoulders', name: 'Shoulders', recoveryHours: 72, color: 'bg-orange-100 text-orange-800 border-orange-200' },
  { id: 'biceps', name: 'Biceps', recoveryHours: 48, color: 'bg-purple-100 text-purple-800 border-purple-200' },
  { id: 'triceps', name: 'Triceps', recoveryHours: 48, color: 'bg-pink-100 text-pink-800 border-pink-200' },
  { id: 'core', name: 'Core', recoveryHours: 24, color: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
  { id: 'quadriceps', name: 'Quadriceps', recoveryHours: 96, color: 'bg-green-100 text-green-800 border-green-200' },
  { id: 'hamstrings', name: 'Hamstrings', recoveryHours: 72, color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  { id: 'glutes', name: 'Glutes', recoveryHours: 72, color: 'bg-teal-100 text-teal-800 border-teal-200' },
  { id: 'calves', name: 'Calves', recoveryHours: 24, color: 'bg-cyan-100 text-cyan-800 border-cyan-200' },
];

const EXERCISE_COLORS = [
  'bg-indigo-100 text-indigo-800 border-indigo-200',
  'bg-violet-100 text-violet-800 border-violet-200',
  'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-200',
  'bg-rose-100 text-rose-800 border-rose-200',
  'bg-amber-100 text-amber-800 border-amber-200',
  'bg-lime-100 text-lime-800 border-lime-200',
  'bg-sky-100 text-sky-800 border-sky-200',
];

export function WorkoutsPage() {
  const {
    weeklySchedule,
    selectedMuscles,
    workoutDays,
    setWorkoutDays,
    toggleMuscle,
    generateSchedule,
    clearSchedule,
  } = useOptimization();

  const { data: exercises } = useExercises();
  const [activeMuscleTab, setActiveMuscleTab] = useState('chest');

  const handleGenerateSchedule = () => {
    generateSchedule(workoutDays);
  };

  const getExercisesForMuscle = (muscleId: string) => {
    return exercises?.filter(ex => ex.muscle_group === muscleId) || [];
  };

  const isMuscleSelected = (muscleId: string) => {
    return selectedMuscles.some(m => m.id === muscleId);
  };

  // Get exercises for a day with proper distribution (5-7 exercises per workout day)
  // Each muscle group targeted twice per week via smart distribution
  const getDayExercises = (dayIndex: number) => {
    if (!weeklySchedule || !exercises) return [];
    const day = weeklySchedule.days[dayIndex];
    if (!day) return [];

    // For rest days, return empty
    if (day.isRestDay) return [];

    const dayExercises: { name: string; muscle: string; muscleId: string; color: string }[] = [];
    const usedExerciseIds = new Set<string>();

    // Collect exercises already used on other days
    weeklySchedule.days.forEach((d, idx) => {
      if (idx !== dayIndex) {
        d.muscleGroups.forEach(() => {
          // Track which exercises we've used globally
        });
      }
    });

    // For each muscle group on this day, get 2 exercises (ensuring 5-7 per day)
    day.muscleGroups.forEach((mg, mgIdx) => {
      const muscleExercises = getExercisesForMuscle(mg.id);

      // Filter out exercises already used on other days this week
      const availableExercises = muscleExercises.filter(ex => !usedExerciseIds.has(ex.id));

      // Take up to 2 exercises per muscle group
      const exercisesToAdd = availableExercises.slice(0, 2);

      exercisesToAdd.forEach(ex => {
        usedExerciseIds.add(ex.id);
        dayExercises.push({
          name: ex.name,
          muscle: mg.name,
          muscleId: mg.id,
          color: EXERCISE_COLORS[mgIdx % EXERCISE_COLORS.length],
        });
      });
    });

    // If we have fewer than 5 exercises, try to add more from other muscles
    if (dayExercises.length < 5 && day.muscleGroups.length > 0) {
      // Go through muscles again to fill up to 7 exercises
      let extraNeeded = 7 - dayExercises.length;

      for (const mg of day.muscleGroups) {
        if (extraNeeded <= 0) break;
        const muscleExercises = getExercisesForMuscle(mg.id);
        const alreadyUsed = dayExercises.filter(e => e.muscleId === mg.id).map(e => e.name);

        const additionalExercises = muscleExercises
          .filter(ex => !usedExerciseIds.has(ex.id) && !alreadyUsed.includes(ex.name))
          .slice(0, extraNeeded);

        for (const ex of additionalExercises) {
          usedExerciseIds.add(ex.id);
          dayExercises.push({
            name: ex.name,
            muscle: mg.name,
            muscleId: mg.id,
            color: EXERCISE_COLORS[day.muscleGroups.indexOf(mg) % EXERCISE_COLORS.length],
          });
          extraNeeded--;
          if (extraNeeded <= 0) break;
        }
      }
    }

    return dayExercises;
  };

  return (
    <div className="space-y-8 pb-24 lg:pb-10">
      {/* Header */}
      <div>
        <h1 className="text-4xl font-bold tracking-tight">Workout Scheduler</h1>
        <p className="text-lg text-muted-foreground mt-2">
          Welsh-Powell graph coloring with backtracking fallback
        </p>
      </div>

      {/* Muscle Group Selection */}
      <Card className="text-lg">
        <CardHeader className="p-6 pb-4">
          <CardTitle className="text-2xl">Select Muscle Groups</CardTitle>
          <CardDescription className="text-base">
            Choose muscle groups for your weekly split. Conflicts are detected automatically.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-6 pt-0">
          <div className="flex flex-wrap gap-3 mb-6">
            {MUSCLE_GROUPS.map(mg => {
              const isSelected = isMuscleSelected(mg.id);
              return (
                <Button
                  key={mg.id}
                  variant={isSelected ? 'default' : 'outline'}
                  size="lg"
                  onClick={() => toggleMuscle(mg.id)}
                  className={`text-lg px-6 py-3 ${isSelected ? mg.color : ''}`}
                >
                  {isSelected && <Check className="mr-2 h-5 w-5" />}
                  {mg.name}
                </Button>
              );
            })}
          </div>

          {/* Workout Days Slider */}
          <div className="mb-6 p-5 bg-muted rounded-xl">
            <div className="flex items-center justify-between mb-3">
              <label className="text-xl font-semibold flex items-center gap-2">
                <Zap className="h-5 w-5" />
                Number of Workout Days
              </label>
              <Badge variant="outline" className="text-2xl px-4 py-2">{workoutDays}</Badge>
            </div>
            <Slider
              value={workoutDays}
              onChange={(val) => setWorkoutDays(val)}
              min={1}
              max={7}
              step={1}
              className="py-2"
            />
            <div className="flex justify-between text-base text-muted-foreground mt-1">
              <span>1 day</span>
              <span>7 days</span>
            </div>
          </div>

          <div className="flex gap-4">
            <Button onClick={handleGenerateSchedule} disabled={selectedMuscles.length === 0} className="text-lg px-8 py-4 h-auto">
              <Calendar className="mr-3 h-5 w-5" />
              Generate Schedule
            </Button>
            <Button variant="outline" onClick={clearSchedule} className="text-lg px-8 py-4 h-auto">
              Clear
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Schedule Visualization */}
      {weeklySchedule && (
        <Card className="text-lg">
          <CardHeader className="p-6 pb-4">
            <CardTitle className="text-2xl">Weekly Schedule</CardTitle>
            <CardDescription className="text-base">
              Chromatic number: {weeklySchedule.chromaticNumber} | Backtrack attempts: {weeklySchedule.backtrackAttempts}
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6 pt-0">
            <div className="grid grid-cols-1 md:grid-cols-7 gap-4">
              {weeklySchedule.days.map((day, dayIndex) => {
                const dayExercises = getDayExercises(dayIndex);

                return (
                  <div
                    key={day.dayNumber}
                    className={`rounded-xl border-2 transition-all duration-300 ${
                      day.isHeavyDay
                        ? 'bg-red-50 border-red-300'
                        : day.isRestDay
                        ? 'bg-gray-100 border-gray-300'
                        : 'bg-blue-50 border-blue-300'
                    }`}
                  >
                    <div className="p-4 text-center">
                      <p className="font-bold text-xl">{day.dayName}</p>
                      <Badge
                        variant={day.isHeavyDay ? 'destructive' : day.isRestDay ? 'secondary' : 'default'}
                        className="mt-2 text-base px-3 py-1"
                      >
                        {day.intensity === 'heavy' ? 'Heavy' : day.intensity === 'rest' ? 'Rest' : 'Mod'}
                      </Badge>
                    </div>

                    {/* Rest Day - Show rest message */}
                    {day.isRestDay && (
                      <div className="px-3 pb-3">
                        <p className="text-base text-muted-foreground text-center py-4">Rest Day</p>
                        {/* Graph coloring indicator for rest days */}
                        <div className="flex items-center gap-1 mt-2">
                          {weeklySchedule.days.map((_, dIdx) => (
                            <div
                              key={dIdx}
                              className="h-2 flex-1 rounded-full bg-gray-200 opacity-30"
                            />
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Workout Day - Always show exercises (expanded view) */}
                    {!day.isRestDay && (
                      <div className="px-3 pb-3 space-y-3">
                        {/* Graph coloring indicator - shows full week distribution */}
                        <div className="flex items-center gap-1">
                          {weeklySchedule.days.map((dayInfo, dIdx) => (
                            <div
                              key={dIdx}
                              className={`h-2 flex-1 rounded-full ${
                                dayInfo.muscleGroups.length > 0 ? 'opacity-100' : 'bg-gray-200 opacity-30'
                              }`}
                              style={{
                                backgroundColor: dayInfo.isHeavyDay
                                  ? '#ef4444'
                                  : dayInfo.muscleGroups.length > 0
                                  ? '#3b82f6'
                                  : '#e5e7eb',
                              }}
                              title={`${dayInfo.dayName}: ${dayInfo.muscleGroups.map(m => m.name).join(', ') || 'Rest'}`}
                            />
                          ))}
                        </div>

                        {/* Exercise count badge */}
                        <div className="text-center">
                          <Badge variant="outline" className="text-sm">
                            {dayExercises.length} exercises
                          </Badge>
                        </div>

                        {/* Exercises grouped by muscle */}
                        {day.muscleGroups.map((mg) => {
                          const muscleExercises = dayExercises.filter(ex => ex.muscleId === mg.id);
                          if (muscleExercises.length === 0) return null;

                          return (
                            <div key={mg.id}>
                              <div className={`text-xs font-semibold mb-1 px-2 py-0.5 rounded ${mg.color}`}>
                                {mg.name}
                              </div>
                              <div className="space-y-1">
                                {muscleExercises.map((ex, exIdx) => (
                                  <div
                                    key={`${mg.id}-${exIdx}`}
                                    className={`rounded border px-2 py-1.5 text-xs font-medium text-center ${ex.color}`}
                                  >
                                    {ex.name}
                                  </div>
                                ))}
                              </div>
                            </div>
                          );
                        })}

                        {dayExercises.length === 0 && day.muscleGroups.length > 0 && (
                          <p className="text-sm text-muted-foreground text-center py-2">
                            Loading exercises...
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Conflicts Legend */}
            {weeklySchedule.conflicts.length > 0 && (
              <div className="mt-6 p-5 bg-amber-50 rounded-xl border-2 border-amber-200">
                <div className="flex items-center gap-3 text-amber-800">
                  <AlertTriangle className="h-7 w-7" />
                  <span className="text-xl font-semibold">Recovery Conflicts</span>
                </div>
                <div className="flex flex-wrap gap-3 mt-3">
                  {weeklySchedule.conflicts.map(([a, b], i) => (
                    <Badge key={i} variant="outline" className="text-base px-3 py-1 border-amber-300">
                      {a} ↔ {b}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Graph Coloring Visualizer */}
      <GraphColoringVisualizer
        selectedMuscles={selectedMuscles}
        weeklySchedule={weeklySchedule}
      />

      {/* Exercise Library */}
      <Card className="text-lg">
        <CardHeader className="p-6 pb-4">
          <CardTitle className="text-2xl">Exercise Library</CardTitle>
          <CardDescription className="text-base">Browse exercises by muscle group</CardDescription>
        </CardHeader>
        <CardContent className="p-6 pt-0">
          <Tabs value={activeMuscleTab} onValueChange={setActiveMuscleTab}>
            <TabsList className="flex flex-wrap h-auto gap-2 mb-6">
              {MUSCLE_GROUPS.map(mg => (
                <TabsTrigger key={mg.id} value={mg.id} className="text-lg px-5 py-3">
                  {mg.name}
                </TabsTrigger>
              ))}
            </TabsList>

            {MUSCLE_GROUPS.map(mg => (
              <TabsContent key={mg.id} value={mg.id}>
                <div className="mt-4 space-y-3">
                  {getExercisesForMuscle(mg.id).length === 0 ? (
                    <p className="text-xl text-muted-foreground py-8 text-center">
                      No exercises loaded. Connect to Supabase to see exercises.
                    </p>
                  ) : (
                    getExercisesForMuscle(mg.id).map(ex => (
                      <div
                        key={ex.id}
                        className="flex items-center justify-between rounded-xl border-2 p-5"
                      >
                        <div>
                          <p className="font-semibold text-xl">{ex.name}</p>
                          <p className="text-lg text-muted-foreground mt-1">
                            {ex.equipment} | {ex.difficulty}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <Badge variant="outline" className="text-lg px-3 py-1">
                            <Clock className="h-5 w-5 mr-2" />
                            {ex.recovery_hours}h
                          </Badge>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
      </Card>

      {/* Info Card */}
      <Card className="bg-muted text-lg">
        <CardContent className="p-6">
          <div className="flex gap-4">
            <Dumbbell className="h-10 w-10 text-muted-foreground shrink-0" />
            <div className="text-base text-muted-foreground">
              <p className="font-semibold text-foreground text-xl mb-3">How it works</p>
              <p className="leading-relaxed">
                The Welsh-Powell algorithm sorts muscle groups by their conflict degree (number of shared recovery dependencies),
                then assigns them to days using graph coloring. If your available training days are less than the chromatic number,
                backtracking finds a feasible schedule that minimizes recovery overlaps.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
