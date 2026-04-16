import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';

const steps = [
  { id: 'welcome', title: 'Welcome' },
  { id: 'profile', title: 'Your Profile' },
  { id: 'nutrition', title: 'Nutrition Goals' },
  { id: 'workout', title: 'Workout Preferences' },
];

export function OnboardingPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [currentStep, setCurrentStep] = useState(0);

  const [formData, setFormData] = useState<{
    display_name: string;
    weight: number;
    height: number;
    age: number;
    biological_sex: 'male' | 'female' | 'other';
    activity_level: 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
    daily_calorie_budget: number;
    protein_goal: number;
    fiber_goal: number;
    fats_goal: number;
    workout_frequency: number;
    workout_duration: number;
  }>({
    display_name: '',
    weight: 70,
    height: 170,
    age: 22,
    biological_sex: 'male',
    activity_level: 'moderate',
    daily_calorie_budget: 2500,
    protein_goal: 150,
    fiber_goal: 30,
    fats_goal: 70,
    workout_frequency: 4,
    workout_duration: 60,
  });

  const updateField = <K extends keyof typeof formData>(key: K, value: typeof formData[K]) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handleNext = async () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep((prev) => prev + 1);
    } else {
      await handleComplete();
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  const handleComplete = async () => {
    if (!user) return;

    const { error } = await supabase.from('profiles').upsert({
      id: user.id,
      ...formData,
      display_name: formData.display_name || user.email?.split('@')[0],
      onboarding_completed: true,
    });

    if (!error) {
      navigate('/dashboard');
    }
  };

  const progress = ((currentStep + 1) / steps.length) * 100;

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="mb-2">
            <Progress value={progress} className="h-2" />
          </div>
          <CardTitle>{steps[currentStep].title}</CardTitle>
          <CardDescription>Step {currentStep + 1} of {steps.length}</CardDescription>
        </CardHeader>
        <CardContent>
          {currentStep === 0 && (
            <div className="space-y-4">
              <p className="text-muted-foreground">
                Welcome to <span className="font-bold text-foreground">FitNest</span>! Let's set up your
                personalized fitness and nutrition plan.
              </p>
              <div className="space-y-2">
                <Label htmlFor="display_name">Your Name (optional)</Label>
                <Input
                  id="display_name"
                  value={formData.display_name}
                  onChange={(e) => updateField('display_name', e.target.value)}
                  placeholder="Enter your name"
                />
              </div>
            </div>
          )}

          {currentStep === 1 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Weight: {formData.weight} kg</Label>
                <Slider
                  value={formData.weight}
                  onChange={(v) => updateField('weight', v)}
                  min={30}
                  max={200}
                  step={1}
                />
              </div>
              <div className="space-y-2">
                <Label>Height: {formData.height} cm</Label>
                <Slider
                  value={formData.height}
                  onChange={(v) => updateField('height', v)}
                  min={100}
                  max={220}
                  step={1}
                />
              </div>
              <div className="space-y-2">
                <Label>Age: {formData.age}</Label>
                <Slider
                  value={formData.age}
                  onChange={(v) => updateField('age', v)}
                  min={15}
                  max={80}
                  step={1}
                />
              </div>
              <div className="space-y-2">
                <Label>Biological Sex</Label>
                <div className="flex gap-2">
                  {(['male', 'female', 'other'] as const).map((sex) => (
                    <Button
                      key={sex}
                      variant={formData.biological_sex === sex ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => updateField('biological_sex', sex)}
                      type="button"
                    >
                      {sex.charAt(0).toUpperCase() + sex.slice(1)}
                    </Button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <Label>Activity Level</Label>
                <div className="flex flex-wrap gap-2">
                  {(['sedentary', 'light', 'moderate', 'active', 'very_active'] as const).map((level) => (
                    <Button
                      key={level}
                      variant={formData.activity_level === level ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => updateField('activity_level', level)}
                      type="button"
                    >
                      {level.replace('_', ' ')}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {currentStep === 2 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Daily Calories: {formData.daily_calorie_budget} kcal</Label>
                <Slider
                  value={formData.daily_calorie_budget}
                  onChange={(v) => updateField('daily_calorie_budget', v)}
                  min={1200}
                  max={5000}
                  step={50}
                />
              </div>
              <div className="space-y-2">
                <Label>Protein Goal: {formData.protein_goal}g</Label>
                <Slider
                  value={formData.protein_goal}
                  onChange={(v) => updateField('protein_goal', v)}
                  min={50}
                  max={300}
                  step={5}
                />
              </div>
              <div className="space-y-2">
                <Label>Fiber Goal: {formData.fiber_goal}g</Label>
                <Slider
                  value={formData.fiber_goal}
                  onChange={(v) => updateField('fiber_goal', v)}
                  min={10}
                  max={60}
                  step={1}
                />
              </div>
              <div className="space-y-2">
                <Label>Fats Goal: {formData.fats_goal}g</Label>
                <Slider
                  value={formData.fats_goal}
                  onChange={(v) => updateField('fats_goal', v)}
                  min={20}
                  max={150}
                  step={5}
                />
              </div>
            </div>
          )}

          {currentStep === 3 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Workout Frequency: {formData.workout_frequency} days/week</Label>
                <Slider
                  value={formData.workout_frequency}
                  onChange={(v) => updateField('workout_frequency', v)}
                  min={1}
                  max={7}
                  step={1}
                />
              </div>
              <div className="space-y-2">
                <Label>Workout Duration: {formData.workout_duration} minutes</Label>
                <Slider
                  value={formData.workout_duration}
                  onChange={(v) => updateField('workout_duration', v)}
                  min={20}
                  max={120}
                  step={5}
                />
              </div>
            </div>
          )}

          <div className="mt-6 flex gap-2">
            {currentStep > 0 && (
              <Button variant="outline" onClick={handleBack} type="button" className="flex-1">
                Back
              </Button>
            )}
            <Button onClick={handleNext} type="button" className="flex-1">
              {currentStep === steps.length - 1 ? 'Complete' : 'Next'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
