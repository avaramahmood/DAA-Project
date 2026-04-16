import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase/client';
import { fetchExternalFoods, expandFoodDatabase, type ExternalFoodItem } from '@/lib/utils/optimization';
import type { FoodItem } from '@/types/database.types';

export function useFoodItems(category?: string) {
  return useQuery({
    queryKey: ['foodItems', category],
    queryFn: async () => {
      let query = supabase.from('food_items').select('*');

      if (category) {
        query = query.eq('category', category);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as FoodItem[];
    },
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Combined food items from local database AND external API
 */
export function useAllFoodItems() {
  return useQuery({
    queryKey: ['allFoodItems'],
    queryFn: async () => {
      // Fetch from local database
      let query = supabase.from('food_items').select('*');
      const { data: localData, error: localError } = await query;
      if (localError) throw localError;

      // Try to fetch from external API (Open Food Facts)
      let externalItems: ExternalFoodItem[] = [];
      try {
        externalItems = await expandFoodDatabase();
      } catch (e) {
        console.warn('External API unavailable, using local database only');
      }

      // Combine and deduplicate
      const localItems = (localData as FoodItem[]) || [];
      const combined = [...localItems];

      // Add external items that don't duplicate local ones
      const localNames = new Set(localItems.map(i => i.name.toLowerCase()));
      for (const ext of externalItems) {
        if (!localNames.has(ext.name.toLowerCase())) {
          combined.push({
            id: `ext_${ext.id}`,
            created_by: null,
            name: ext.name,
            brand: null,
            category: 'api',
            serving_size: ext.servingSize,
            serving_unit: 'g',
            is_divisible: true,
            pieces_per_serving: null,
            calories: ext.calories,
            protein: ext.protein,
            carbs: ext.carbs,
            fats: ext.fats,
            fiber: ext.fiber,
            sodium: null,
            is_verified: false,
            source: 'api',
            created_at: new Date().toISOString(),
          });
        }
      }

      return combined;
    },
    staleTime: 30 * 60 * 1000, // Cache for 30 minutes
    enabled: true,
  });
}

/**
 * Search external food database only
 */
export function useExternalFoodSearch(query: string) {
  return useQuery({
    queryKey: ['externalFoods', query],
    queryFn: async () => {
      if (!query || query.length < 2) return [];
      try {
        const results = await fetchExternalFoods(query);
        // If API returns empty results, fall back to built-in database
        if (results.length === 0) {
          const fallback = await expandFoodDatabase();
          return fallback.filter(item =>
            item.name.toLowerCase().includes(query.toLowerCase())
          );
        }
        return results;
      } catch (error) {
        // On error, fall back to built-in database
        console.warn('External API unavailable, using built-in database');
        const fallback = await expandFoodDatabase();
        return fallback.filter(item =>
          item.name.toLowerCase().includes(query.toLowerCase())
        );
      }
    },
    staleTime: 10 * 60 * 1000,
    enabled: query.length >= 2,
  });
}

export function useAddFoodItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (item: Partial<FoodItem>) => {
      const { data, error } = await supabase
        .from('food_items')
        .insert(item)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['foodItems'] });
      queryClient.invalidateQueries({ queryKey: ['allFoodItems'] });
    },
  });
}
