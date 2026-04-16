import { useState, useMemo, useEffect } from 'react';
import { useOptimization } from '@/hooks/useOptimization';
import type { FoodItem } from '@/lib/utils/optimization';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import {
  Search,
  X,
  Check,
  Flame,
  Beef,
  Leaf,
  Droplets,
  AlertTriangle,
  CheckCircle,
  RefreshCw,
} from 'lucide-react';
import { useExternalFoodSearch } from '@/hooks/useFoodItems';
import type { SelectedItem } from '@/lib/utils/optimization';

/** Unified food item type for display in the grid — covers both DB and external items */
interface SelectableFood {
  id: string;
  name: string;
  category: string | null;
  calories: number;
  protein: number;
  fiber: number;
  fats: number;
  carbs: number;
  servingSize: number;
  isDivisible: boolean | null;
  isExternal: boolean;
}

const CATEGORIES = [
  'cereal', 'pulse', 'vegetable', 'fruit',
  'dairy', 'meat', 'oil', 'snack', 'beverage',
];

const SEARCH_SUGGESTIONS = [
  'high protein',
  'low calorie',
  'high fiber',
  'low carb',
  'high protein breakfast',
  'low calorie snack',
  'protein rich',
];

export function MealsPage() {
  const {
    foodItems,
    isLoadingFoods,
    externalFoodItems,
    setExternalFoodItems,
    mealPlan,
    generateMealPlan,
    clearMealPlan,
    getTodayCalories,
  } = useOptimization();

  const [search, setSearch] = useState('');
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState('all');
  const [externalSearchQuery, setExternalSearchQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);

  const { data: externalResults, isLoading: isSearchingExternal } = useExternalFoodSearch(externalSearchQuery);

  // Sync external search results into the optimization context
  useEffect(() => {
    if (externalResults && externalResults.length > 0) {
      const extItems: FoodItem[] = externalResults.map(r => ({
        id: `ext_${r.id}`,
        name: r.name,
        category: 'api',
        servingSize: r.servingSize,
        calories: r.calories,
        protein: r.protein,
        carbs: r.carbs,
        fats: r.fats,
        fiber: r.fiber,
        isDivisible: true,
      }));
      setExternalFoodItems(extItems);
    }
  }, [externalResults, setExternalFoodItems]);

  // Build unified food list: DB items + searched external items
  const allFoods = useMemo<SelectableFood[]>(() => {
    const dbItems: SelectableFood[] = foodItems.map(item => ({
      id: item.id,
      name: item.name,
      category: item.category,
      calories: item.calories,
      protein: item.protein,
      fiber: item.fiber,
      fats: item.fats,
      carbs: item.carbs,
      servingSize: item.servingSize,
      isDivisible: item.isDivisible,
      isExternal: false,
    }));

    const dbIds = new Set(dbItems.map(i => i.id));
    const extItems: SelectableFood[] = externalFoodItems
      .filter(item => !dbIds.has(item.id))
      .map(item => ({
        id: item.id,
        name: item.name,
        category: item.category,
        calories: item.calories,
        protein: item.protein,
        fiber: item.fiber,
        fats: item.fats,
        carbs: item.carbs,
        servingSize: item.servingSize,
        isDivisible: item.isDivisible,
        isExternal: true,
      }));

    return [...dbItems, ...extItems];
  }, [foodItems, externalFoodItems]);

  const filteredItems = useMemo<SelectableFood[]>(() => {
    return allFoods.filter(item => {
      const matchesCategory = activeTab === 'all' || item.category === activeTab;
      if (!matchesCategory) return false;
      if (!search.trim()) return true;
      return item.name.toLowerCase().includes(search.toLowerCase());
    });
  }, [allFoods, search, activeTab]);

  const toggleItem = (id: string) => {
    setSelectedItemIds(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleGenerate = () => {
    if (selectedItemIds.length === 0) return;
    generateMealPlan(selectedItemIds);
  };

  const handleClear = () => {
    setSelectedItemIds([]);
    clearMealPlan();
  };

  const handleSearchExternal = (e: React.FormEvent) => {
    e.preventDefault();
    if (externalSearchQuery.length >= 2) {
      // Trigger the external food search via the hook
    }
  };

  const handleSuggestionClick = (suggestion: string) => {
    setSearch(suggestion);
    setShowSuggestions(false);
  };

  const todayCalories = getTodayCalories();

  const calorieProgress = mealPlan
    ? Math.min(100, (mealPlan.usedCalories / todayCalories) * 100)
    : 0;

  const proteinProgress = mealPlan
    ? Math.min(100, (mealPlan.totalProtein / 200) * 100)
    : 0;

  const allItems: SelectedItem[] = mealPlan
    ? [...mealPlan.divisibleStage, ...mealPlan.indivisibleStage]
    : [];

  const fiberProgress = mealPlan
    ? Math.min(100, (mealPlan.totalFiber / 30) * 100)
    : 0;

  const fatsProgress = mealPlan
    ? Math.min(100, (mealPlan.totalFats / 70) * 100)
    : 0;

  return (
    <div className="space-y-8 pb-24 lg:pb-10">
      {/* Header */}
      <div>
        <h1 className="text-4xl font-bold tracking-tight">Meal Planner</h1>
        <p className="text-lg text-muted-foreground mt-2">
          Multi-Stage Optimization with HARD Nutritional Floor Constraints
        </p>
      </div>

      {/* Algorithm Status */}
      {mealPlan && (
        <Card className={`text-lg ${mealPlan.success ? 'border-green-500' : 'border-destructive'}`}>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              {mealPlan.success ? (
                <CheckCircle className="h-10 w-10 text-green-500 shrink-0" />
              ) : (
                <AlertTriangle className="h-10 w-10 text-destructive shrink-0" />
              )}
              <div className="flex-1">
                <p className={`text-xl font-semibold ${mealPlan.success ? 'text-green-700' : 'text-destructive'}`}>
                  {mealPlan.success ? 'Optimization Successful' : 'Constraint Warning'}
                </p>
                <p className="text-base text-muted-foreground mt-1">{mealPlan.message}</p>
              </div>
              <Badge variant={mealPlan.success ? 'default' : 'destructive'} className="text-base px-4 py-2">
                Score: {mealPlan.optimizationScore.toFixed(1)}
              </Badge>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Current Stats */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card className="text-lg">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <Flame className="h-10 w-10 text-orange-500 shrink-0" />
              <div className="flex-1">
                <p className="text-base text-muted-foreground">Calories</p>
                <p className="text-2xl font-bold">
                  {mealPlan ? `${Math.round(mealPlan.usedCalories)}` : '0'} / {todayCalories}
                </p>
              </div>
            </div>
            <Progress value={calorieProgress} className="mt-4 h-3" />
          </CardContent>
        </Card>

        <Card className="text-lg">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <Beef className="h-10 w-10 text-red-500 shrink-0" />
              <div className="flex-1">
                <p className="text-base text-muted-foreground">Protein (Maximize)</p>
                <p className="text-2xl font-bold">{mealPlan ? `${mealPlan.totalProtein.toFixed(0)}g` : '0g'}</p>
              </div>
            </div>
            <Progress value={proteinProgress} className="mt-4 h-3" />
          </CardContent>
        </Card>

        <Card className={`text-lg ${mealPlan && mealPlan.fiberDeficit > 0 ? 'border-destructive' : ''}`}>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <Leaf className="h-10 w-10 text-green-500 shrink-0" />
              <div className="flex-1">
                <p className="text-base text-muted-foreground">Fiber (Min Daily Intake: 30g)</p>
                <p className="text-2xl font-bold">
                  {mealPlan ? `${mealPlan.totalFiber.toFixed(0)}g` : '0g'}
                  {mealPlan && mealPlan.fiberDeficit > 0 && (
                    <span className="text-destructive text-lg ml-2">(-{mealPlan.fiberDeficit.toFixed(0)}g)</span>
                  )}
                </p>
              </div>
            </div>
            <Progress value={fiberProgress} className="mt-4 h-3" />
          </CardContent>
        </Card>

        <Card className={`text-lg ${mealPlan && mealPlan.fatsDeficit > 0 ? 'border-destructive' : ''}`}>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <Droplets className="h-10 w-10 text-yellow-500 shrink-0" />
              <div className="flex-1">
                <p className="text-base text-muted-foreground">Fats (Min Daily Intake: 70g)</p>
                <p className="text-2xl font-bold">
                  {mealPlan ? `${mealPlan.totalFats.toFixed(0)}g` : '0g'}
                  {mealPlan && mealPlan.fatsDeficit > 0 && (
                    <span className="text-destructive text-lg ml-2">(-{mealPlan.fatsDeficit.toFixed(0)}g)</span>
                  )}
                </p>
              </div>
            </div>
            <Progress value={fatsProgress} className="mt-4 h-3" />
          </CardContent>
        </Card>
      </div>

      {/* Algorithm Explanation */}
      <Card className="bg-muted text-lg">
        <CardContent className="p-6">
          <div className="flex gap-4">
            <RefreshCw className="h-8 w-8 text-muted-foreground shrink-0 mt-1" />
            <div className="text-base text-muted-foreground">
              <p className="font-semibold text-foreground text-xl mb-3">How it works</p>
              <p className="leading-relaxed">
                <strong className="text-foreground">Stage 1 (Divisible):</strong> Greedy by protein/calorie, but FIBER and FATS floors are enforced FIRST.
                The algorithm reserves calories to meet nutritional floors before maximizing protein.
              </p>
              <p className="mt-3 leading-relaxed">
                <strong className="text-foreground">Stage 2 (Indivisible):</strong> 0/1 Dynamic Programming for whole items (eggs, bananas).
                Uses remaining calorie budget to add more protein.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Selected Items Summary */}
      {allItems.length > 0 && (
        <Card className="text-lg">
          <CardHeader className="p-6 pb-4">
            <CardTitle className="text-2xl">Optimized Selection</CardTitle>
            <CardDescription className="text-base">
              {mealPlan?.success ? 'All nutritional floors met!' : 'Some floors could not be satisfied'}
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6 pt-0">
            <div className="mb-5 flex flex-wrap gap-3">
              <Badge variant="outline" className="text-base px-3 py-1">
                Stage 1 (Greedy): {mealPlan?.divisibleStage.length || 0} items
              </Badge>
              <Badge variant="outline" className="text-base px-3 py-1">
                Stage 2 (0/1 DP): {mealPlan?.indivisibleStage.length || 0} items
              </Badge>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {allItems.map((si: SelectedItem, i: number) => (
                <div key={i} className="flex items-center justify-between rounded-xl border-2 p-4">
                  <div>
                    <p className="font-semibold text-lg">{si.item.name}</p>
                    <p className="text-base text-muted-foreground mt-1">
                      x{si.quantity.toFixed(si.stage === 'divisible' ? 1 : 0)} = {si.calories.toFixed(0)} kcal
                    </p>
                    <Badge className="mt-2 text-sm" variant={si.stage === 'divisible' ? 'default' : 'secondary'}>
                      {si.stage}
                    </Badge>
                  </div>
                  <span className="text-xl font-bold">{si.protein.toFixed(0)}g</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Actions */}
      <div className="flex gap-4">
        <Button onClick={handleGenerate} disabled={selectedItemIds.length === 0} className="text-lg px-8 py-4 h-auto">
          <Check className="mr-3 h-5 w-5" />
          Generate Optimized Plan
        </Button>
        <Button variant="outline" onClick={handleClear} className="text-lg px-8 py-4 h-auto">
          <X className="mr-3 h-5 w-5" />
          Clear
        </Button>
      </div>

      {/* Food Search */}
      <Card className="border-primary/30 bg-primary/[0.03] text-lg">
        <CardHeader className="p-6 pb-4">
          <div className="flex items-center gap-3">
            <Search className="h-8 w-8 text-primary" />
            <CardTitle className="text-2xl">Search Foods</CardTitle>
          </div>
          <CardDescription className="text-base mt-2">
            Type to search through local and external food database
          </CardDescription>
        </CardHeader>
        <CardContent className="p-6 pt-0 space-y-4">
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-4 top-1/2 h-6 w-6 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search foods by name..."
              value={search}
              onChange={e => {
                setSearch(e.target.value);
                setShowSuggestions(true);
              }}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
              className="pl-12 pr-12 text-lg h-14"
            />
            {search && (
              <Button
                variant="ghost"
                className="absolute right-2 top-1/2 -translate-y-1/2 h-10 w-10 p-0"
                onClick={() => setSearch('')}
              >
                <X className="h-5 w-5" />
              </Button>
            )}
          </div>

          {/* Quick Suggestions */}
          {showSuggestions && !search && (
            <div className="flex flex-wrap gap-3">
              {SEARCH_SUGGESTIONS.map(suggestion => (
                <Button
                  key={suggestion}
                  variant="outline"
                  className="text-base px-4 py-2"
                  onClick={() => handleSuggestionClick(suggestion)}
                >
                  {suggestion}
                </Button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* External API Search */}
      <Card className="text-lg">
        <CardHeader className="p-6 pb-4">
          <CardTitle className="text-2xl">Search External Database (Open Food Facts)</CardTitle>
          <CardDescription className="text-base">
            Expand beyond Indian hostel foods - search 2M+ global food products
          </CardDescription>
        </CardHeader>
        <CardContent className="p-6 pt-0">
          <form onSubmit={handleSearchExternal} className="flex gap-4">
            <Input
              placeholder="Search global foods (e.g., chicken breast, oats)..."
              value={externalSearchQuery}
              onChange={e => setExternalSearchQuery(e.target.value)}
              className="text-lg h-14"
            />
            <Button type="submit" disabled={externalSearchQuery.length < 2 || isSearchingExternal} className="text-lg px-6">
              {isSearchingExternal ? 'Searching...' : 'Search'}
            </Button>
          </form>

          {externalResults && externalResults.length > 0 && (
            <div className="mt-6">
              <p className="text-lg font-medium mb-4">Found {externalResults.length} items:</p>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 max-h-80 overflow-y-auto">
                {externalResults.slice(0, 20).map((item, i) => (
                  <div
                    key={i}
                    className="rounded-xl border-2 p-4 text-base hover:bg-muted cursor-pointer transition-colors"
                    onClick={() => {
                      const itemId = `ext_${item.id}`;
                      if (!selectedItemIds.includes(itemId)) {
                        setSelectedItemIds(prev => [...prev, itemId]);
                      }
                    }}
                  >
                    <p className="font-semibold text-lg truncate">{item.name}</p>
                    <p className="text-base text-muted-foreground mt-1">
                      {item.calories} kcal | P: {item.protein}g | F: {item.fiber}g | Fat: {item.fats}g
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Food Items Grid */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="flex flex-wrap h-auto gap-2 mb-6">
          <TabsTrigger value="all" className="text-lg px-5 py-3">All</TabsTrigger>
          {CATEGORIES.map(cat => (
            <TabsTrigger key={cat} value={cat} className="text-lg px-5 py-3">
              {cat.charAt(0).toUpperCase() + cat.slice(1)}
            </TabsTrigger>
          ))}
          <TabsTrigger value="api" className="text-lg px-5 py-3">External API</TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab}>
          {isLoadingFoods ? (
            <div className="py-12 text-center text-xl text-muted-foreground">Loading food database...</div>
          ) : filteredItems.length === 0 ? (
            <div className="py-12 text-center text-xl text-muted-foreground">
              {search ? 'No foods match your search. Try different keywords.' : 'No food items found'}
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredItems.map(item => {
                const isSelected = selectedItemIds.includes(item.id);

                return (
                  <Card
                    key={item.id}
                    className={`cursor-pointer transition-all text-lg ${
                      isSelected ? 'ring-4 ring-primary bg-primary/10' : ''
                    }`}
                    onClick={() => toggleItem(item.id)}
                  >
                    <CardContent className="p-5">
                      <div className="flex items-start justify-between">
                        <div className="space-y-2">
                          <p className="font-semibold text-xl">{item.name}</p>
                          <p className="text-lg text-muted-foreground">
                            {item.calories} kcal | {item.protein}g protein
                          </p>
                          <div className="flex gap-3 text-base text-muted-foreground">
                            <span>F: {item.fiber}g</span>
                            <span>Fat: {item.fats}g</span>
                            <span>C: {item.carbs}g</span>
                          </div>
                        </div>
                        {isSelected && (
                          <div className="rounded-full bg-primary p-2">
                            <Check className="h-6 w-6 text-primary-foreground" />
                          </div>
                        )}
                      </div>
                      <div className="mt-4 flex items-center justify-between">
                        <p className="text-base text-muted-foreground">
                          {item.servingSize}g | {item.isDivisible ? 'Divisible' : 'Whole'}
                        </p>
                        {(item.category === 'api' || item.isExternal) && (
                          <Badge variant="outline" className="text-base px-2">External</Badge>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
