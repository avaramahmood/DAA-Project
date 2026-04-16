import { useProfile } from '@/hooks/useProfile';
import { useOptimization } from '@/hooks/useOptimization';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { UtensilsCrossed, Dumbbell, Flame, Target, Calendar, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { SelectedItem } from '@/lib/utils/optimization';

export function DashboardPage() {
  const { data: profile } = useProfile();
  const {
    weeklySchedule,
    mealPlan,
    getTodayCalories,
    currentIntensity,
    todayWorkout,
  } = useOptimization();

  const proteinGoal = profile?.protein_goal || 150;
  const todayCalories = getTodayCalories();

  const calorieProgress = mealPlan
    ? Math.min(100, (mealPlan.usedCalories / todayCalories) * 100)
    : 0;

  const proteinProgress = mealPlan
    ? Math.min(100, (mealPlan.totalProtein / proteinGoal) * 100)
    : 0;

  const allItems: SelectedItem[] = mealPlan
    ? [...mealPlan.divisibleStage, ...mealPlan.indivisibleStage]
    : [];

  return (
    <div className="space-y-8 pb-24 lg:pb-10">
      {/* Header */}
      <div>
        <h1 className="text-4xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-xl text-muted-foreground mt-2">
          Welcome back! Here's your fitness overview.
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card className="text-lg">
          <CardHeader className="flex flex-row items-center justify-between p-6 pb-3">
            <CardTitle className="text-lg font-medium">Today's Calories</CardTitle>
            <Flame className="h-8 w-8 text-orange-500" />
          </CardHeader>
          <CardContent className="p-6 pt-0">
            <div className="text-3xl font-bold">{todayCalories}</div>
            <p className="text-base text-muted-foreground mt-1">
              {currentIntensity === 'heavy' ? '+20% heavy day' : currentIntensity === 'rest' ? '-20% rest day' : 'Normal'}
            </p>
            <Progress value={calorieProgress} className="mt-4 h-3" />
          </CardContent>
        </Card>

        <Card className="text-lg">
          <CardHeader className="flex flex-row items-center justify-between p-6 pb-3">
            <CardTitle className="text-lg font-medium">Protein Goal</CardTitle>
            <Target className="h-8 w-8 text-red-500" />
          </CardHeader>
          <CardContent className="p-6 pt-0">
            <div className="text-3xl font-bold">{proteinGoal}g</div>
            <p className="text-base text-muted-foreground mt-1">Daily target</p>
            <Progress value={proteinProgress} className="mt-4 h-3" />
          </CardContent>
        </Card>

        <Card className="text-lg">
          <CardHeader className="flex flex-row items-center justify-between p-6 pb-3">
            <CardTitle className="text-lg font-medium">Today's Workout</CardTitle>
            <Dumbbell className="h-8 w-8 text-blue-500" />
          </CardHeader>
          <CardContent className="p-6 pt-0">
            {todayWorkout && !todayWorkout.isRestDay ? (
              <div>
                <div className="text-3xl font-bold capitalize">{todayWorkout.intensity}</div>
                <div className="flex flex-wrap gap-2 mt-2">
                  {todayWorkout.muscleGroups.map(mg => (
                    <Badge key={mg.id} className="text-base px-3 py-1">
                      {mg.name}
                    </Badge>
                  ))}
                </div>
              </div>
            ) : (
              <div>
                <div className="text-3xl font-bold">Rest</div>
                <p className="text-base text-muted-foreground mt-1">Recovery day</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="text-lg">
          <CardHeader className="flex flex-row items-center justify-between p-6 pb-3">
            <CardTitle className="text-lg font-medium">Weekly Workouts</CardTitle>
            <Calendar className="h-8 w-8 text-green-500" />
          </CardHeader>
          <CardContent className="p-6 pt-0">
            <div className="text-3xl font-bold">
              {weeklySchedule?.days.filter(d => !d.isRestDay).length || 0}/7
            </div>
            <p className="text-base text-muted-foreground mt-1">Training days</p>
          </CardContent>
        </Card>
      </div>

      {/* Today's Plan */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="text-lg">
          <CardHeader className="p-6 pb-4">
            <CardTitle className="text-2xl">Today's Meal Plan</CardTitle>
            <CardDescription className="text-base">
              {currentIntensity === 'heavy' ? 'High calorie for heavy training' : 'Balanced nutrition'}
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6 pt-0">
            {allItems.length > 0 ? (
              <div className="space-y-4">
                {allItems.map((item: SelectedItem, i: number) => (
                  <div key={i} className="flex items-center justify-between rounded-xl border-2 p-4">
                    <div>
                      <p className="font-semibold text-xl">{item.item.name}</p>
                      <p className="text-base text-muted-foreground mt-1">
                        {item.calories.toFixed(0)} kcal | {item.stage === 'divisible' ? 'Divisible' : 'Whole'}
                      </p>
                    </div>
                    <span className="text-xl font-bold text-primary">{item.protein.toFixed(0)}g</span>
                  </div>
                ))}
                <div className="border-t-2 pt-4 mt-4">
                  <div className="flex justify-between text-lg">
                    <span className="text-muted-foreground font-medium">Total</span>
                    <span className="font-bold">
                      {mealPlan?.usedCalories.toFixed(0)} kcal | {mealPlan?.totalProtein.toFixed(0)}g protein
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-3 text-base text-muted-foreground">
                    <div>Fiber: {mealPlan?.totalFiber.toFixed(0)}g</div>
                    <div>Fats: {mealPlan?.totalFats.toFixed(0)}g</div>
                    <div>Carbs: {mealPlan?.totalCarbs.toFixed(0)}g</div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-10">
                <UtensilsCrossed className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                <p className="text-xl text-muted-foreground mb-6">No meal plan generated yet</p>
                <Link
                  to="/meals"
                  className="inline-flex items-center justify-center whitespace-nowrap rounded-lg text-lg font-medium transition-colors bg-primary text-primary-foreground hover:bg-primary/90 h-14 px-10"
                >
                  Generate Meal Plan
                </Link>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="text-lg">
          <CardHeader className="p-6 pb-4">
            <CardTitle className="text-2xl">Today's Workout</CardTitle>
            <CardDescription className="text-base">
              {todayWorkout?.isHeavyDay ? 'Heavy compound movements' : todayWorkout?.isRestDay ? 'Rest & recovery' : 'Moderate training'}
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6 pt-0">
            {todayWorkout && !todayWorkout.isRestDay ? (
              <div className="space-y-3">
                {todayWorkout.muscleGroups.map(mg => (
                  <div key={mg.id} className="rounded-xl border-2 p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-semibold text-xl">{mg.name}</span>
                      <span className="text-base text-muted-foreground">{mg.recoveryHours}h recovery</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-10">
                <Dumbbell className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                <p className="text-xl text-muted-foreground mb-6">Rest day - focus on nutrition</p>
              </div>
            )}

            {weeklySchedule && (
              <Link
                to="/workouts"
                className="flex items-center justify-center whitespace-nowrap rounded-lg text-lg font-medium transition-colors border-2 border-input bg-background hover:bg-accent hover:text-accent-foreground h-14 px-8 w-full mt-6"
              >
                View Full Schedule
              </Link>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="bg-primary/5 text-lg">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <TrendingUp className="h-8 w-8 text-primary shrink-0 mt-1" />
              <div>
                <p className="font-semibold text-xl">Meal-Workout Alignment</p>
                <p className="text-base text-muted-foreground mt-2 leading-relaxed">
                  {currentIntensity === 'heavy'
                    ? 'High-calorie meals aligned with heavy training for optimal glycogen replenishment.'
                    : currentIntensity === 'rest'
                    ? 'Lower calorie meals for rest days to support recovery.'
                    : 'Balanced nutrition for moderate training days.'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-muted text-lg">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <Target className="h-8 w-8 text-muted-foreground shrink-0 mt-1" />
              <div>
                <p className="font-semibold text-xl">Weekly Progress</p>
                <p className="text-base text-muted-foreground mt-2 leading-relaxed">
                  {profile?.workout_frequency || 4} training days scheduled.
                  Your plan optimizes protein intake while meeting fiber and fat minimums.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
