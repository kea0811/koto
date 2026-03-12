import { useEffect } from 'react';
import { useSupabaseClient, useUser } from '@supabase/auth-helpers-react';
import { apiClient, handleApiResponse } from '@/lib/utils/api-client';

/**
 * Hook to sync authenticated user to MongoDB
 * This ensures the user exists in MongoDB for team features
 */
export function useAuthSync() {
  const user = useUser();
  const supabase = useSupabaseClient();

  useEffect(() => {
    if (!user) return;

    // Sync user to MongoDB
    const syncUser = async () => {
      try {
        const response = await apiClient.post('/api/auth/sync');
        const data = await handleApiResponse(response);
        console.log('User synced:', data.message);
      } catch (error) {
        console.error('Failed to sync user:', error);
      }
    };

    syncUser();
  }, [user?.id]); // Only sync when user ID changes

  // Also listen for auth state changes
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'SIGNED_IN' && session?.user) {
          // Sync user on sign in
          try {
            const response = await apiClient.post('/api/auth/sync');
            await handleApiResponse(response);
          } catch (error) {
            console.error('Failed to sync user on sign in:', error);
          }
        }
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, [supabase]);
}