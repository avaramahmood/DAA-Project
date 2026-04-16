-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- PROFILES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT NOT NULL,
  display_name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Physical data
  weight DECIMAL(4,1),
  height DECIMAL(4,1),
  age INTEGER,
  biological_sex TEXT CHECK (biological_sex IN ('male', 'female', 'other')),
  activity_level TEXT CHECK (activity_level IN ('sedentary', 'light', 'moderate', 'active', 'very_active')) DEFAULT 'moderate',

  -- Nutritional goals
  daily_calorie_budget INTEGER,
  protein_goal DECIMAL(5,1),
  fiber_goal DECIMAL(4,1),
  fats_goal DECIMAL(4,1),

  -- Workout preferences
  workout_frequency INTEGER,
  workout_duration INTEGER,
  preferred_workout_time TEXT,

  -- Onboarding state
  onboarding_completed BOOLEAN DEFAULT FALSE
);

-- ============================================
-- FOOD_ITEMS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS food_items (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,

  name TEXT NOT NULL,
  brand TEXT,
  category TEXT CHECK (category IN (
    'cereal', 'pulse', 'vegetable', 'fruit',
    'dairy', 'meat', 'oil', 'snack', 'beverage', 'other'
  )),

  -- Serving info
  serving_size DECIMAL(6,2) NOT NULL,
  serving_unit TEXT DEFAULT 'g',
  is_divisible BOOLEAN DEFAULT TRUE,
  pieces_per_serving DECIMAL(4,1),

  -- Nutrition per serving
  calories DECIMAL(6,1) NOT NULL,
  protein DECIMAL(5,1) NOT NULL,
  carbs DECIMAL(5,1) NOT NULL,
  fats DECIMAL(4,1) NOT NULL,
  fiber DECIMAL(4,1) NOT NULL,
  sodium DECIMAL(6,1),

  -- Metadata
  is_verified BOOLEAN DEFAULT FALSE,
  source TEXT DEFAULT 'user',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- EXERCISES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS exercises (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,

  name TEXT NOT NULL,
  muscle_group TEXT NOT NULL CHECK (muscle_group IN (
    'chest', 'back', 'shoulders', 'biceps',
    'triceps', 'forearms', 'core', 'quadriceps',
    'hamstrings', 'glutes', 'calves'
  )),
  secondary_muscles TEXT[],
  equipment TEXT,

  -- Recovery and difficulty
  recovery_hours INTEGER NOT NULL DEFAULT 48,
  difficulty TEXT CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
  instructions TEXT,

  -- Metadata
  is_verified BOOLEAN DEFAULT FALSE,
  source TEXT DEFAULT 'user',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- USER_PLANS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS user_plans (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,

  name TEXT NOT NULL,
  plan_type TEXT NOT NULL CHECK (plan_type IN ('meal', 'workout', 'combined')),

  -- Start and end dates
  start_date DATE,
  end_date DATE,

  -- The generated plan data (JSON)
  plan_data JSONB NOT NULL,

  -- Metadata
  is_active BOOLEAN DEFAULT TRUE,
  generation_params JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- INDEXES
-- ============================================
CREATE INDEX IF NOT EXISTS idx_food_items_category ON food_items(category);
CREATE INDEX IF NOT EXISTS idx_food_items_created_by ON food_items(created_by);
CREATE INDEX IF NOT EXISTS idx_exercises_muscle_group ON exercises(muscle_group);
CREATE INDEX IF NOT EXISTS idx_user_plans_user_id ON user_plans(user_id);
CREATE INDEX IF NOT EXISTS idx_user_plans_active ON user_plans(user_id, is_active);

-- ============================================
-- ROW LEVEL SECURITY POLICIES
-- ============================================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE food_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_plans ENABLE ROW LEVEL SECURITY;

-- PROFILES
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- FOOD_ITEMS
CREATE POLICY "Anyone can read food items" ON food_items
  FOR SELECT USING (TRUE);

CREATE POLICY "Users can insert their own food items" ON food_items
  FOR INSERT WITH CHECK (auth.uid() = created_by OR created_by IS NULL);

CREATE POLICY "Users can update their own food items" ON food_items
  FOR UPDATE USING (auth.uid() = created_by);

CREATE POLICY "Users can delete their own food items" ON food_items
  FOR DELETE USING (auth.uid() = created_by);

-- EXERCISES
CREATE POLICY "Anyone can read exercises" ON exercises
  FOR SELECT USING (TRUE);

CREATE POLICY "Users can insert their own exercises" ON exercises
  FOR INSERT WITH CHECK (auth.uid() = created_by OR created_by IS NULL);

CREATE POLICY "Users can update their own exercises" ON exercises
  FOR UPDATE USING (auth.uid() = created_by);

CREATE POLICY "Users can delete their own exercises" ON exercises
  FOR DELETE USING (auth.uid() = created_by);

-- USER_PLANS
CREATE POLICY "Users can read own plans" ON user_plans
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own plans" ON user_plans
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own plans" ON user_plans
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own plans" ON user_plans
  FOR DELETE USING (auth.uid() = user_id);

-- ============================================
-- FUNCTIONS & TRIGGERS
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_user_plans_updated_at
  BEFORE UPDATE ON user_plans
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
