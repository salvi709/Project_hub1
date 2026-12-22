import { getSupabaseClient } from '../lib/supabase';
import type { Profile, ThemePreference } from '../types/database';

export interface ProfileUpdateInput {
  full_name?: string | null;
  role_title?: string | null;
  github_username?: string | null;
  theme_preference?: ThemePreference;
  timezone?: string;
}

export const profileService = {
  async getProfile(userId: string): Promise<{ profile: Profile | null; error: string | null }> {
    const client = await getSupabaseClient();
    if (!client) {
      return { profile: null, error: 'Supabase is not configured.' };
    }
    const { data, error } = await client
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (error) {
      return { profile: null, error: error.message };
    }
    return { profile: data, error: null };
  },

  async updateProfile(
    userId: string,
    updates: ProfileUpdateInput
  ): Promise<{ profile: Profile | null; error: string | null }> {
    const client = await getSupabaseClient();
    if (!client) {
      return { profile: null, error: 'Supabase is not configured.' };
    }
    const { data, error } = await client
      .from('profiles')
      .update(updates)
      .eq('id', userId)
      .select('*')
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return {
          profile: null,
          error:
            'No profile record exists for this account yet. Sign up again or create the profile row via the auth bootstrap trigger.',
        };
      }
      return { profile: null, error: error.message };
    }
    return { profile: data, error: null };
  },
};
