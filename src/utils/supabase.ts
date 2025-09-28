import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Database } from '../types/database.types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

function createSupabaseClient(): SupabaseClient<Database> | null {
    const isValidSupabaseUrl = (url: string | undefined): url is string => {
        if (!url) return false;
        try {
            const parsedUrl = new URL(url);
            // A valid Supabase URL must use https and have a hostname longer than just ".supabase.co"
            return parsedUrl.protocol === 'https:' && parsedUrl.hostname.endsWith('.supabase.co') && parsedUrl.hostname.length > '.supabase.co'.length;
        } catch (e) {
            return false;
        }
    }

    if (isValidSupabaseUrl(supabaseUrl) && supabaseAnonKey) {
        try {
            return createClient<Database>(supabaseUrl, supabaseAnonKey);
        } catch (error) {
            console.error("Failed to create Supabase client:", error);
            return null;
        }
    }
    
    console.warn(
        `Supabase client not initialized due to invalid configuration. The app will run in a limited, offline mode. Please ensure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set correctly in your .env file.`
    );
    return null;
}

export const supabase = createSupabaseClient();
