/**
 * Semantic Food Search Engine
 *
 * Uses TF-IDF with nutritional awareness for intelligent food search.
 * Supports:
 * - Natural language queries ("high protein breakfast", "low calorie snacks")
 * - Nutritional filters ("high protein", "low carb", "fiber rich")
 * - Category matching
 * - Fuzzy matching for typos
 */

// Pre-computed IDF values for common food/nutrition terms
const IDF_VALUES: Record<string, number> = {
  // General
  food: 1.0, meal: 1.0, item: 1.5, dish: 1.2,

  // Categories
  cereal: 2.5, rice: 2.0, wheat: 2.5, pulse: 2.5, legume: 2.3,
  vegetable: 1.8, fruit: 1.8, dairy: 2.0, milk: 2.0,
  meat: 2.0, chicken: 2.2, egg: 2.3, fish: 2.2,
  oil: 2.5, snack: 1.8, beverage: 2.0, drink: 2.0,

  // Nutritional keywords
  protein: 1.5, high_protein: 1.3, low_protein: 1.8,
  carb: 1.5, carbohydrate: 1.5, high_carb: 1.3, low_carb: 1.3,
  fiber: 1.8, fibrous: 2.0, rich_fiber: 1.5,
  fat: 1.5, fatty: 1.8, low_fat: 1.3, fat_free: 1.5,
  calories: 1.3, low_calorie: 1.3, high_calorie: 1.3,

  // Meal times
  breakfast: 2.0, lunch: 2.0, dinner: 2.0,

  // Health goals
  weight_loss: 1.5, muscle: 1.8, gym: 2.0, diet: 1.5,
  healthy: 1.5, nutritious: 1.8,

  // Cooking methods
  cooked: 2.0, raw: 2.2, fried: 2.0, boiled: 2.2, baked: 2.2,
};

// Pre-computed nutritional category mappings
const NUTRITIONAL_KEYWORDS: Record<string, { property: string; min?: number; max?: number }[]> = {
  'high protein': [{ property: 'protein', min: 15 }],
  'very high protein': [{ property: 'protein', min: 25 }],
  'low protein': [{ property: 'protein', max: 5 }],
  'protein rich': [{ property: 'protein', min: 15 }],
  'high fiber': [{ property: 'fiber', min: 5 }],
  'very high fiber': [{ property: 'fiber', min: 10 }],
  'fiber rich': [{ property: 'fiber', min: 5 }],
  'low carb': [{ property: 'carbs', max: 10 }],
  'very low carb': [{ property: 'carbs', max: 5 }],
  'low fat': [{ property: 'fats', max: 3 }],
  'fat free': [{ property: 'fats', max: 1 }],
  'low calorie': [{ property: 'calories', max: 100 }],
  'very low calorie': [{ property: 'calories', max: 50 }],
  'high calorie': [{ property: 'calories', min: 300 }],
  'zero calorie': [{ property: 'calories', max: 5 }],
  'high carb': [{ property: 'carbs', min: 40 }],
  'low calories': [{ property: 'calories', max: 100 }],
};

export interface FoodSearchItem {
  id: string;
  name: string;
  category: string;
  calories: number;
  protein: number;
  fiber: number;
  fats: number;
  carbs: number;
  isDivisible: boolean;
}

export interface SearchResult {
  item: FoodSearchItem;
  score: number;
  matchType: 'exact' | 'semantic' | 'nutritional' | 'category';
  matchedTerms: string[];
}

interface SearchOptions {
  limit?: number;
  threshold?: number;
  boostVerified?: boolean;
}

/**
 * Tokenize and normalize search query
 */
function tokenizeQuery(query: string): string[] {
  return query
    .toLowerCase()
    .replace(/[^a-z0-9\s\-]/g, ' ')
    .split(/\s+/)
    .filter(token => token.length > 1);
}

/**
 * Check if query matches nutritional criteria
 */
function matchNutritionalQuery(
  item: FoodSearchItem,
  query: string
): { matches: boolean; score: number } {
  const normalizedQuery = query.toLowerCase().replace(/\s+/g, ' ').trim();

  for (const [key, criteria] of Object.entries(NUTRITIONAL_KEYWORDS)) {
    if (normalizedQuery.includes(key)) {
      const met = criteria.every(c => {
        const value = item[c.property as keyof FoodSearchItem] as number;
        if (c.min !== undefined && value < c.min) return false;
        if (c.max !== undefined && value > c.max) return false;
        return true;
      });
      if (met) {
        return { matches: true, score: key.includes('very') ? 3.0 : 2.0 };
      }
    }
  }

  return { matches: false, score: 0 };
}

/**
 * Calculate TF-IDF score for a term against a document
 */
function calculateTermScore(term: string, documentTokens: string[]): number {
  const idf = IDF_VALUES[term] || 2.0;
  const tf = documentTokens.filter(t => t === term).length;
  return tf > 0 ? (1 + Math.log(tf)) * idf : 0;
}

/**
 * Fuzzy match - allows partial matches for typos
 */
function fuzzyMatch(term: string, text: string, threshold: number = 0.6): boolean {
  const normalizedTerm = term.toLowerCase();
  const normalizedText = text.toLowerCase();

  // Direct substring
  if (normalizedText.includes(normalizedTerm)) return true;

  // Word-level fuzzy matching
  const textWords = normalizedText.split(/\s+/);
  for (const word of textWords) {
    if (word.length < 3) continue;
    if (levenshteinSimilarity(normalizedTerm, word) >= threshold) {
      return true;
    }
  }

  return false;
}

/**
 * Levenshtein similarity for fuzzy matching
 */
function levenshteinSimilarity(a: string, b: string): number {
  if (a.length === 0) return b.length === 0 ? 1 : 0;
  if (b.length === 0) return 0;

  const matrix: number[][] = [];

  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }

  const maxLen = Math.max(a.length, b.length);
  return 1 - matrix[b.length][a.length] / maxLen;
}

/**
 * Calculate semantic similarity between query and food item
 */
function calculateSemanticScore(
  queryTokens: string[],
  item: FoodSearchItem
): { score: number; matchType: SearchResult['matchType']; matchedTerms: string[] } {
  const itemText = `${item.name} ${item.category}`.toLowerCase();
  const itemTokens = tokenizeQuery(itemText);
  const matchedTerms: string[] = [];
  let score = 0;
  let matchType: SearchResult['matchType'] = 'semantic';

  // Check for nutritional query matches first
  const fullQuery = queryTokens.join(' ');
  const nutritionalMatch = matchNutritionalQuery(item, fullQuery);
  if (nutritionalMatch.matches) {
    score += nutritionalMatch.score * 3; // Strong boost for nutritional matches
    matchedTerms.push(...queryTokens);
    matchType = 'nutritional';
  }

  // TF-IDF scoring for each query term
  for (const term of queryTokens) {
    // Exact name match
    if (item.name.toLowerCase().includes(term)) {
      score += 2.0;
      matchedTerms.push(term);
      continue;
    }

    // Category match
    if (item.category.toLowerCase().includes(term)) {
      score += 1.5;
      matchedTerms.push(term);
      continue;
    }

    // Fuzzy match
    if (fuzzyMatch(term, itemText)) {
      score += 0.8;
      matchedTerms.push(term);
      continue;
    }

    // TF-IDF contribution
    const termScore = calculateTermScore(term, itemTokens);
    if (termScore > 0) {
      score += termScore;
      matchedTerms.push(term);
    }
  }

  // Boost for multiple term matches (semantic coherence)
  const uniqueMatchedTerms = matchedTerms.filter(t => queryTokens.includes(t));
  if (uniqueMatchedTerms.length >= 2) {
    score *= 1.2; // 20% boost for multi-term matches
  }

  return { score, matchType, matchedTerms: [...new Set(matchedTerms)] };
}

/**
 * Main semantic search function
 */
export function semanticFoodSearch(
  items: FoodSearchItem[],
  query: string,
  options: SearchOptions = {}
): SearchResult[] {
  const { limit = 20, threshold = 0.3 } = options;

  if (!query || query.trim().length < 1) {
    return items.slice(0, limit).map(item => ({
      item,
      score: 1,
      matchType: 'exact' as const,
      matchedTerms: [],
    }));
  }

  const queryTokens = tokenizeQuery(query);
  const results: SearchResult[] = [];

  for (const item of items) {
    const { score, matchType, matchedTerms } = calculateSemanticScore(queryTokens, item);

    if (score > threshold) {
      results.push({
        item,
        score,
        matchType,
        matchedTerms,
      });
    }
  }

  // Sort by score descending
  results.sort((a, b) => b.score - a.score);

  return results.slice(0, limit);
}

/**
 * Build search index for faster repeated searches (optional optimization)
 */
export class FoodSearchIndex {
  private items: FoodSearchItem[];
  private nameIndex: Map<string, FoodSearchItem[]>;
  private categoryIndex: Map<string, FoodSearchItem[]>;

  constructor(items: FoodSearchItem[]) {
    this.items = items;
    this.nameIndex = new Map();
    this.categoryIndex = new Map();
    this.buildIndices();
  }

  private buildIndices(): void {
    for (const item of this.items) {
      // Name index (first word -> items)
      const firstWord = item.name.split(/\s+/)[0]?.toLowerCase();
      if (firstWord) {
        if (!this.nameIndex.has(firstWord)) {
          this.nameIndex.set(firstWord, []);
        }
        this.nameIndex.get(firstWord)!.push(item);
      }

      // Category index
      if (!this.categoryIndex.has(item.category)) {
        this.categoryIndex.set(item.category, []);
      }
      this.categoryIndex.get(item.category)!.push(item);
    }
  }

  search(query: string, options?: SearchOptions): SearchResult[] {
    // Quick category filter first
    const tokens = tokenizeQuery(query);

    // Check if query is just a category
    for (const token of tokens) {
      if (this.categoryIndex.has(token)) {
        const categoryItems = this.categoryIndex.get(token)!;
        return semanticFoodSearch(categoryItems, query, options);
      }
    }

    // Fall back to full search
    return semanticFoodSearch(this.items, query, options);
  }
}
