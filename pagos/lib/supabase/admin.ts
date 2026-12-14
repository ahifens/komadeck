import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Cliente con la clave secreta: se salta las reglas de acceso (RLS).
 * SOLO en rutas del servidor y después de haber comprobado quién llama.
 */
export function supabaseAdmin(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error('Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SECRET_KEY');
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
