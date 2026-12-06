import { createClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const chave = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

/** Falso enquanto web/.env.local não estiver preenchido. */
export const supabaseConfigurado = Boolean(url && chave && !chave.startsWith('cole-aqui'));

export const supabase = createClient<Database>(url ?? 'http://localhost', chave ?? 'nao-configurado', {
  auth: { persistSession: true, autoRefreshToken: true },
});
