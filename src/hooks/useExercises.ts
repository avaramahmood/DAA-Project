import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase/client';
import type { Exercise } from '@/types/database.types';

export function useExercises(muscleGroup?: string) {
  return useQuery({
    queryKey: ['exercises', muscleGroup],
    queryFn: async () => {
      let query = supabase.from('exercises').select('*');

      if (muscleGroup) {
        query = query.eq('muscle_group', muscleGroup);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as Exercise[];
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useAddExercise() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (exercise: Partial<Exercise>) => {
      const { data, error } = await supabase
        .from('exercises')
        .insert(exercise)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['exercises'] });
    },
  });
}
