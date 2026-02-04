import { createClient } from '@supabase/supabase-js';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

type SupabaseExtra = {
    url?: string;
    anonKey?: string;
    bucket?: string;
};

const extra = (Constants.expoConfig?.extra ??
    (Constants as any).manifest?.extra ??
    {}) as { supabase?: SupabaseExtra };

const supabaseExtra = extra.supabase ?? {};

const SUPABASE_URL = supabaseExtra.url ?? '';
const SUPABASE_ANON_KEY = supabaseExtra.anonKey ?? '';
export const SUPABASE_BUCKET = supabaseExtra.bucket ?? 'listing-images';

export const isSupabaseConfigured = () =>
    Boolean(SUPABASE_URL && SUPABASE_ANON_KEY && SUPABASE_BUCKET);

if (!isSupabaseConfigured()) {
    console.warn(
        'Supabase config missing. Set expo.extra.supabase in app.json (url, anonKey, bucket).'
    );
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
    },
});

export const ensureAnonSession = async () => {
    const { data: sessionData } = await supabase.auth.getSession();
    if (sessionData.session) {
        return sessionData.session;
    }

    const { data, error } = await supabase.auth.signInAnonymously();
    if (error) {
        throw error;
    }
    return data.session;
};

export const getCurrentUserId = async (): Promise<string> => {
    const session = await ensureAnonSession();
    const userId = session?.user?.id ?? '';
    if (!userId) {
        throw new Error('No authenticated user ID found.');
    }
    return userId;
};
