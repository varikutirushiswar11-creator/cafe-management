import { DemoLocalAdapter } from './demoLocalAdapter';
import { SupabaseAdapter } from './supabaseAdapter';
import type { BackendAdapter } from './types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
const cafeSlug = (import.meta.env.VITE_DEFAULT_CAFE_SLUG as string | undefined) || 'the-velvet-cup';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const backend: BackendAdapter = isSupabaseConfigured
  ? new SupabaseAdapter(supabaseUrl!, supabaseAnonKey!, cafeSlug)
  : new DemoLocalAdapter();
