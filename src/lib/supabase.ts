import { createClient } from '@supabase/supabase-js';

const configuredUrl = import.meta.env.VITE_SUPABASE_URL;
const configuredKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

/**
 * Безопасный fallback для превью и локальной разработки без .env.
 * Лендинг остаётся доступным, а действия с аккаунтом возвращают ошибку.
 */
const supabaseUrl = configuredUrl || 'https://placeholder.supabase.co';
const supabaseAnonKey = configuredKey || 'placeholder-anon-key';

if (!configuredUrl || !configuredKey) {
  console.warn(
    '[EduCompass] Supabase env не настроен. Укажите VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY.'
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});
