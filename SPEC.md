# FitNest Optimizer - Smart Fitness & Meal Optimization SaaS

## Overview

FitNest is a full-stack SaaS application that provides integrated fitness planning through:
- **Hybrid Knapsack Algorithm**: Optimizes meal plans for maximum protein within calorie/fiber/fat constraints
- **Welsh-Powell Graph Coloring**: Schedules workouts across days without muscle group conflicts

## Tech Stack

- **Frontend**: React 19, Vite, TypeScript
- **Styling**: Tailwind CSS with shadcn UI (pure CSS)
- **Icons**: Lucide React
- **Data Fetching**: TanStack Query
- **Backend**: Supabase (Auth, PostgreSQL, Edge Functions)
- **Deployment**: Vercel/Netlify

## Features

### 1. Authentication
- Email/password signup and login via Supabase Auth
- Protected routes for authenticated users

### 2. Onboarding
- Multi-step wizard collecting:
  - Physical data (weight, height, age, sex)
  - Activity level
  - Nutrition goals (calories, protein, fiber, fats)
  - Workout preferences (frequency, duration)

### 3. Meal Planner (Hybrid Knapsack)
- Select from food items database (seeded with Indian hostel mess items)
- Algorithm optimizes for maximum protein
- Respects calorie capacity and nutritional floor constraints (fiber, fats)
- Handles both divisible and indivisible items

### 4. Workout Scheduler (Hypertrophy-Focused Generator)
- Input: only "days available" (1-7 days per week)
- Automatic split strategy selection based on training frequency:
  - 1 day: Full Body
  - 2 days: Upper/Lower Split
  - 3 days: Full Body Split (A/B/C rotation)
  - 4 days: Upper/Lower Split (A/B + accessories)
  - 5-6 days: Push/Pull/Legs with A/B rotation
  - 7 days: PPL + dedicated accessories
- Science-backed volume allocation (10-20 sets/muscle group/week)
- Exercise selection: compounds first, isolation second
- Progressive overload prescription (sets, reps, RPE, rest periods)
- Recovery analysis to prevent overtraining

### 5. Dashboard
- Quick stats (calories, protein, meals, workouts)
- Today's meal plan overview
- Current workout status

## Database Schema

### profiles
Stores user data linked to Supabase auth.users

### food_items
Pre-seeded with Indian hostel mess items (rice, dal, vegetables, etc.)

### exercises
Pre-seeded with common gym exercises by muscle group

### user_plans
Stores generated meal and workout plans

## Algorithms

### Hybrid Knapsack
1. Separates divisible and indivisible items
2. Indivisible: 0/1 DP with constraint propagation
3. Divisible: Bounded greedy by protein-per-calorie ratio
4. Tracks floor constraints (fiber, fats) throughout

### Workout Plan Generator (Even-Spread Cyclic Scheduling)
1. Accepts `availableDays` (1-7) + `splitType` ('antagonistic' | 'ppl')
2. **Two split options**:
   - **Antagonistic**: Chest+Back, Biceps+Triceps, Quads+Hamstrings, Glutes+Core, Shoulders+Forearms, Calves
   - **PPL**: Push (Chest/Shoulders/Triceps), Pull (Back/Biceps/Forearms), Legs (Quads/Hamstrings/Glutes/Calves)
3. **Cyclic even-spread scheduling**:
   - Groups with multiple sessions (e.g., Push×2 in 4-day) placed OPPOSITE each other in the week circle
   - Greedy maximin: each session placed at the day furthest from all existing sessions (cyclic distance)
   - Example 4-day PPL: Push→[1,4] (gap=3,max), Pull→[2], Legs→[3]
   - Example 5-day PPL: Push→[1,4] (gap=3,max), Pull→[2,5] (gap=3,max), Legs→[3]
   - No group is trained on consecutive days — guaranteed by cyclic spacing
4. Extra slots (D-G): round-robin distributed to first groups (Push, then Pull, etc.)
5. Volume: 16 sets/week large muscles, 10-12 medium, 6-8 small; divided per session
6. Exercise selection: compound intermediates first, isolation second
7. Prescribes sets/reps/RPE/rest per exercise
8. Recovery notes show exact day gaps achieved per group

## Project Structure

```
src/
├── components/
│   ├── ui/           # Button, Card, Input, etc.
│   ├── layout/       # AppShell, Sidebar, Header
│   └── ...
├── hooks/            # useAuth, useProfile, useFoodItems, etc.
├── lib/
│   ├── supabase/     # Client configuration
│   └── utils/
│       └── algorithms.ts  # Hybrid Knapsack + Welsh-Powell
├── pages/            # Login, Signup, Onboarding, Dashboard, etc.
├── types/            # TypeScript types
└── styles/           # globals.css with Tailwind
```

## Environment Variables

```
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

## Setup

1. Install dependencies: `npm install`
2. Set up Supabase project and run migrations
3. Configure environment variables
4. Run dev server: `npm run dev`

## Pages

- `/login` - User login
- `/signup` - User registration
- `/onboarding` - Initial profile setup
- `/dashboard` - Main overview
- `/meals` - Meal planning with algorithm
- `/workouts` - Workout scheduling with graph coloring
- `/profile` - User settings
