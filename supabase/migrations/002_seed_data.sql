-- ============================================
-- SEED FOOD ITEMS (Indian Hostel Mess)
-- ============================================
INSERT INTO food_items (name, category, serving_size, is_divisible, calories, protein, carbs, fats, fiber, source, is_verified) VALUES
-- Cereals
('Steamed Rice', 'cereal', 150, TRUE, 195, 4.5, 45, 0.5, 0.6, 'seeded', TRUE),
('Roti (Whole Wheat)', 'cereal', 30, TRUE, 85, 2.5, 15, 1.5, 2.0, 'seeded', TRUE),
('Paratha', 'cereal', 60, TRUE, 180, 4.0, 22, 8.0, 1.5, 'seeded', TRUE),
('Idli', 'cereal', 40, TRUE, 58, 2.5, 12, 0.3, 0.5, 'seeded', TRUE),
('Dosa', 'cereal', 80, TRUE, 120, 3.0, 18, 4.0, 1.0, 'seeded', TRUE),
('Upma', 'cereal', 120, TRUE, 170, 4.5, 28, 5.0, 1.5, 'seeded', TRUE),
('Poha', 'cereal', 130, TRUE, 160, 3.5, 30, 3.0, 1.0, 'seeded', TRUE),
('Jeera Rice', 'cereal', 140, TRUE, 210, 4.0, 38, 4.5, 0.5, 'seeded', TRUE),
('Biryani', 'cereal', 200, TRUE, 350, 8.0, 50, 12.0, 1.5, 'seeded', TRUE),

-- Pulses
('Dal (Lentils)', 'pulse', 100, TRUE, 115, 7.5, 20, 0.5, 4.0, 'seeded', TRUE),
('Rajma (Kidney Beans)', 'pulse', 100, TRUE, 125, 8.5, 22, 0.5, 5.0, 'seeded', TRUE),
('Chole (Chickpeas)', 'pulse', 100, TRUE, 130, 7.5, 20, 3.0, 5.0, 'seeded', TRUE),
('Moong Dal', 'pulse', 100, TRUE, 105, 7.0, 18, 0.5, 3.5, 'seeded', TRUE),
('Urad Dal', 'pulse', 100, TRUE, 110, 7.5, 19, 0.5, 3.5, 'seeded', TRUE),

-- Vegetables
('Mixed Vegetable Sabzi', 'vegetable', 100, TRUE, 75, 2.5, 10, 3.0, 2.5, 'seeded', TRUE),
('Aloo Gobi', 'vegetable', 100, TRUE, 85, 2.0, 12, 3.5, 2.0, 'seeded', TRUE),
('Palak Paneer', 'vegetable', 100, TRUE, 120, 6.0, 8, 8.0, 2.0, 'seeded', TRUE),
('Paneer Butter Masala', 'vegetable', 100, TRUE, 180, 8.0, 10, 14.0, 1.5, 'seeded', TRUE),
('Bhindi (Okra)', 'vegetable', 80, TRUE, 55, 2.0, 8, 2.0, 3.0, 'seeded', TRUE),
('Baingan Bharta', 'vegetable', 100, TRUE, 90, 2.0, 12, 4.0, 2.5, 'seeded', TRUE),
('Dal Makhani', 'vegetable', 100, TRUE, 130, 6.0, 15, 6.0, 3.0, 'seeded', TRUE),
('Aloo Paratha', 'vegetable', 80, TRUE, 200, 5.0, 28, 9.0, 2.0, 'seeded', TRUE),

-- Fruits
('Banana', 'fruit', 100, TRUE, 90, 1.2, 23, 0.3, 2.6, 'seeded', TRUE),
('Apple', 'fruit', 150, TRUE, 75, 0.5, 20, 0.3, 3.0, 'seeded', TRUE),
('Orange', 'fruit', 130, TRUE, 60, 1.2, 15, 0.2, 3.0, 'seeded', TRUE),
('Papaya', 'fruit', 150, TRUE, 70, 0.8, 18, 0.4, 2.5, 'seeded', TRUE),
('Guava', 'fruit', 100, TRUE, 55, 2.0, 12, 0.8, 5.0, 'seeded', TRUE),
('Mango', 'fruit', 150, TRUE, 90, 1.0, 22, 0.5, 2.5, 'seeded', TRUE),

-- Dairy
('Plain Dahi (Curd)', 'dairy', 100, TRUE, 60, 3.0, 5.0, 3.0, 0.0, 'seeded', TRUE),
('Lassi', 'dairy', 200, TRUE, 120, 4.0, 18, 4.0, 0.0, 'seeded', TRUE),
('Milk', 'dairy', 200, TRUE, 130, 7.0, 10, 7.0, 0.0, 'seeded', TRUE),
('Paneer', 'dairy', 60, TRUE, 130, 10.0, 3.0, 9.0, 0.0, 'seeded', TRUE),
('Cheese', 'dairy', 30, TRUE, 110, 7.0, 1.0, 9.0, 0.0, 'seeded', TRUE),

-- Meat/Fish
('Grilled Chicken Breast', 'meat', 120, TRUE, 165, 31.0, 0.0, 4.0, 0.0, 'seeded', TRUE),
('Fish Curry', 'meat', 150, TRUE, 180, 22.0, 8.0, 8.0, 1.0, 'seeded', TRUE),
('Egg Curry', 'meat', 120, TRUE, 150, 14.0, 6.0, 9.0, 0.5, 'seeded', TRUE),
('Boiled Eggs', 'meat', 50, FALSE, 78, 6.0, 0.5, 5.0, 0.0, 'seeded', TRUE),
('Tandoori Chicken', 'meat', 120, TRUE, 180, 28.0, 2.0, 7.0, 0.0, 'seeded', TRUE),

-- Oils & Fats
('Ghee', 'oil', 10, TRUE, 90, 0.0, 0.0, 10.0, 0.0, 'seeded', TRUE),
('Cooking Oil', 'oil', 10, TRUE, 90, 0.0, 0.0, 10.0, 0.0, 'seeded', TRUE),
('Butter', 'oil', 10, TRUE, 75, 0.1, 0.0, 8.5, 0.0, 'seeded', TRUE),
('Coconut Oil', 'oil', 10, TRUE, 85, 0.0, 0.0, 9.5, 0.0, 'seeded', TRUE),

-- Snacks
('Peanuts', 'snack', 30, TRUE, 170, 7.5, 5.0, 15.0, 2.0, 'seeded', TRUE),
('Murukku', 'snack', 30, TRUE, 120, 2.5, 18, 4.5, 1.0, 'seeded', TRUE),
('Banana Chips', 'snack', 30, TRUE, 150, 1.0, 18, 8.5, 1.5, 'seeded', TRUE),
('Samosa', 'snack', 60, TRUE, 200, 4.0, 25, 10.0, 2.0, 'seeded', TRUE),

-- Beverages
('Masala Chai', 'beverage', 200, TRUE, 100, 3.0, 14, 3.5, 0.0, 'seeded', TRUE),
('Sweet Lassi', 'beverage', 200, TRUE, 140, 4.5, 22, 4.5, 0.0, 'seeded', TRUE),
('Buttermilk (Chaas)', 'beverage', 200, TRUE, 40, 2.0, 6.0, 1.0, 0.0, 'seeded', TRUE),
('Nimbu Pani', 'beverage', 250, TRUE, 50, 0.5, 12, 0.2, 0.5, 'seeded', TRUE);

-- ============================================
-- SEED EXERCISES
-- ============================================
INSERT INTO exercises (name, muscle_group, secondary_muscles, equipment, recovery_hours, difficulty) VALUES
-- Chest
('Bench Press', 'chest', ARRAY['triceps', 'shoulders'], 'Barbell', 72, 'intermediate'),
('Incline Dumbbell Press', 'chest', ARRAY['triceps', 'shoulders'], 'Dumbbells', 72, 'intermediate'),
('Push-ups', 'chest', ARRAY['triceps', 'core'], 'Bodyweight', 48, 'beginner'),
('Cable Flyes', 'chest', ARRAY['biceps'], 'Cable Machine', 48, 'intermediate'),
('Dips', 'chest', ARRAY['triceps', 'shoulders'], 'Parallel Bars', 72, 'advanced'),

-- Back
('Deadlift', 'back', ARRAY['hamstrings', 'glutes', 'core'], 'Barbell', 96, 'advanced'),
('Pull-ups', 'back', ARRAY['biceps', 'forearms'], 'Pull-up Bar', 72, 'intermediate'),
('Barbell Rows', 'back', ARRAY['biceps', 'core'], 'Barbell', 72, 'intermediate'),
('Lat Pulldown', 'back', ARRAY['biceps'], 'Cable Machine', 48, 'beginner'),
('Seated Cable Row', 'back', ARRAY['biceps', 'forearms'], 'Cable Machine', 48, 'beginner'),

-- Shoulders
('Overhead Press', 'shoulders', ARRAY['triceps', 'core'], 'Barbell', 72, 'intermediate'),
('Lateral Raises', 'shoulders', ARRAY['core'], 'Dumbbells', 48, 'beginner'),
('Front Raises', 'shoulders', ARRAY['core'], 'Dumbbells', 48, 'beginner'),
('Face Pulls', 'shoulders', ARRAY['back', 'triceps'], 'Cable Machine', 48, 'beginner'),
('Arnold Press', 'shoulders', ARRAY['triceps'], 'Dumbbells', 72, 'intermediate'),

-- Biceps
('Barbell Curls', 'biceps', ARRAY['forearms'], 'Barbell', 48, 'beginner'),
('Dumbbell Curls', 'biceps', ARRAY['forearms'], 'Dumbbells', 48, 'beginner'),
('Hammer Curls', 'biceps', ARRAY['forearms'], 'Dumbbells', 48, 'beginner'),
('Preacher Curls', 'biceps', ARRAY['forearms'], 'Preacher Bench', 48, 'intermediate'),
('Cable Curls', 'biceps', ARRAY['forearms'], 'Cable Machine', 48, 'beginner'),

-- Triceps
('Close Grip Bench Press', 'triceps', ARRAY['chest', 'shoulders'], 'Barbell', 72, 'intermediate'),
('Tricep Pushdowns', 'triceps', ARRAY['shoulders'], 'Cable Machine', 48, 'beginner'),
('Skull Crushers', 'triceps', ARRAY['chest'], 'Barbell', 72, 'intermediate'),
('Overhead Tricep Extension', 'triceps', ARRAY['core'], 'Dumbbells', 48, 'beginner'),
('Diamond Push-ups', 'triceps', ARRAY['chest'], 'Bodyweight', 48, 'intermediate'),

-- Core
('Plank', 'core', ARRAY['shoulders'], 'Bodyweight', 24, 'beginner'),
('Crunches', 'core', ARRAY['obliques'], 'Bodyweight', 24, 'beginner'),
('Leg Raises', 'core', ARRAY['quadriceps'], 'Bodyweight', 48, 'intermediate'),
('Russian Twists', 'core', ARRAY['obliques'], 'Bodyweight', 24, 'beginner'),
('Ab Wheel Rollout', 'core', ARRAY['shoulders', 'back'], 'Ab Wheel', 48, 'advanced'),

-- Quadriceps
('Barbell Squat', 'quadriceps', ARRAY['glutes', 'hamstrings', 'core'], 'Barbell', 96, 'intermediate'),
('Leg Press', 'quadriceps', ARRAY['glutes', 'hamstrings'], 'Leg Press Machine', 72, 'beginner'),
('Lunges', 'quadriceps', ARRAY['glutes', 'hamstrings'], 'Dumbbells', 72, 'beginner'),
('Leg Extension', 'quadriceps', ARRAY['calves'], 'Leg Extension Machine', 48, 'beginner'),
('Front Squat', 'quadriceps', ARRAY['glutes', 'core'], 'Barbell', 96, 'advanced'),

-- Hamstrings
('Romanian Deadlift', 'hamstrings', ARRAY['glutes', 'back', 'core'], 'Barbell', 72, 'intermediate'),
('Leg Curl', 'hamstrings', ARRAY['calves'], 'Leg Curl Machine', 48, 'beginner'),
('Stiff Leg Deadlift', 'hamstrings', ARRAY['glutes', 'back'], 'Barbell', 72, 'intermediate'),
('Good Mornings', 'hamstrings', ARRAY['glutes', 'back'], 'Barbell', 72, 'intermediate'),
('Nordic Curl', 'hamstrings', ARRAY['quadriceps'], 'Bodyweight', 72, 'advanced'),

-- Glutes
('Hip Thrust', 'glutes', ARRAY['hamstrings'], 'Barbell', 72, 'intermediate'),
('Glute Bridge', 'glutes', ARRAY['hamstrings'], 'Bodyweight', 48, 'beginner'),
('Cable Kickbacks', 'glutes', ARRAY['hamstrings'], 'Cable Machine', 48, 'beginner'),
('Bulgarian Split Squat', 'glutes', ARRAY['quadriceps'], 'Dumbbells', 72, 'intermediate'),
('Sumo Deadlift', 'glutes', ARRAY['hamstrings', 'back', 'core'], 'Barbell', 96, 'advanced'),

-- Calves
('Standing Calf Raise', 'calves', ARRAY['quadriceps'], 'Calf Raise Machine', 24, 'beginner'),
('Seated Calf Raise', 'calves', ARRAY['quadriceps'], 'Seated Calf Machine', 24, 'beginner'),
('Donkey Calf Raise', 'calves', ARRAY['quadriceps'], 'Machine', 24, 'beginner');
