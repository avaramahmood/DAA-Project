import { useState } from 'react';
import { useProfile, useUpdateProfile } from '@/hooks/useProfile';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useNavigate } from 'react-router-dom';

export function ProfilePage() {
  const navigate = useNavigate();
  const { data: profile, isLoading } = useProfile();
  const updateProfile = useUpdateProfile();

  const [formData, setFormData] = useState({
    display_name: '',
    weight: 70,
    height: 170,
    daily_calorie_budget: 2500,
    protein_goal: 150,
    fiber_goal: 30,
    fats_goal: 70,
    workout_frequency: 4,
    workout_duration: 60,
  });

  useState(() => {
    if (profile) {
      setFormData({
        display_name: profile.display_name || '',
        weight: profile.weight || 70,
        height: profile.height || 170,
        daily_calorie_budget: profile.daily_calorie_budget || 2500,
        protein_goal: profile.protein_goal || 150,
        fiber_goal: profile.fiber_goal || 30,
        fats_goal: profile.fats_goal || 70,
        workout_frequency: profile.workout_frequency || 4,
        workout_duration: profile.workout_duration || 60,
      });
    }
  });

  const updateField = <K extends keyof typeof formData>(key: K, value: typeof formData[K]) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    await updateProfile.mutateAsync(formData);
    navigate('/dashboard');
  };

  if (isLoading) {
    return <div className="py-8 text-center">Loading profile...</div>;
  }

  return (
    <div className="space-y-6 pb-20 lg:pb-6">
      <div>
        <h1 className="text-2xl font-bold">Profile Settings</h1>
        <p className="text-muted-foreground">Update your personal information and goals</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Personal Information</CardTitle>
          <CardDescription>Your basic physical data</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="display_name">Display Name</Label>
            <Input
              id="display_name"
              value={formData.display_name}
              onChange={(e) => updateField('display_name', e.target.value)}
            />
          </div>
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
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Nutrition Goals</CardTitle>
          <CardDescription>Your daily nutritional targets</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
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
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Workout Preferences</CardTitle>
          <CardDescription>How often and how long you train</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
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
        </CardContent>
      </Card>

      <div className="flex gap-2">
        <Button onClick={handleSave} disabled={updateProfile.isPending}>
          {updateProfile.isPending ? 'Saving...' : 'Save Changes'}
        </Button>
        <Button variant="outline" onClick={() => navigate('/dashboard')}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
