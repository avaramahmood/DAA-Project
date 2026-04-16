export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          display_name: string | null;
          created_at: string;
          updated_at: string;
          weight: number | null;
          height: number | null;
          age: number | null;
          biological_sex: 'male' | 'female' | 'other' | null;
          activity_level: 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active' | null;
          daily_calorie_budget: number | null;
          protein_goal: number | null;
          fiber_goal: number | null;
          fats_goal: number | null;
          workout_frequency: number | null;
          workout_duration: number | null;
          preferred_workout_time: string | null;
          onboarding_completed: boolean | null;
        };
        Insert: Omit<Profile, 'created_at' | 'updated_at'>;
        Update: Partial<Profile>;
      };
      food_items: {
        Row: FoodItem;
        Insert: Omit<FoodItem, 'id' | 'created_at'>;
        Update: Partial<FoodItem>;
      };
      exercises: {
        Row: Exercise;
        Insert: Omit<Exercise, 'id' | 'created_at'>;
        Update: Partial<Exercise>;
      };
      user_plans: {
        Row: UserPlan;
        Insert: Omit<UserPlan, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<UserPlan>;
      };
    };
  };
}

export interface Profile {
  id: string;
  email: string;
  display_name: string | null;
  created_at: string;
  updated_at: string;
  weight: number | null;
  height: number | null;
  age: number | null;
  biological_sex: 'male' | 'female' | 'other' | null;
  activity_level: 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active' | null;
  daily_calorie_budget: number | null;
  protein_goal: number | null;
  fiber_goal: number | null;
  fats_goal: number | null;
  workout_frequency: number | null;
  workout_duration: number | null;
  preferred_workout_time: string | null;
  onboarding_completed: boolean | null;
}

export interface FoodItem {
  id: string;
  created_by: string | null;
  name: string;
  brand: string | null;
  category: string | null;
  serving_size: number;
  serving_unit: string | null;
  is_divisible: boolean | null;
  pieces_per_serving: number | null;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  fiber: number;
  sodium: number | null;
  is_verified: boolean | null;
  source: string | null;
  created_at: string;
}

export interface Exercise {
  id: string;
  created_by: string | null;
  name: string;
  muscle_group: string;
  secondary_muscles: string[] | null;
  equipment: string | null;
  recovery_hours: number | null;
  difficulty: 'beginner' | 'intermediate' | 'advanced' | null;
  instructions: string | null;
  is_verified: boolean | null;
  source: string | null;
  created_at: string;
}

export interface UserPlan {
  id: string;
  user_id: string;
  name: string;
  plan_type: 'meal' | 'workout' | 'combined';
  start_date: string | null;
  end_date: string | null;
  plan_data: Json;
  is_active: boolean | null;
  generation_params: Json | null;
  created_at: string;
  updated_at: string;
}

export type MuscleGroup =
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'core'
  | 'quadriceps'
  | 'hamstrings'
  | 'glutes'
  | 'calves';
