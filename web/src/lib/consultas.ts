import { useQuery } from '@tanstack/react-query';
import { inicioDoDia, somarDias, type Dia } from './datas';
import { supabase } from './supabase';
import type { Evento, Mensagem, Perfil, Registro } from './tipos';

export const CHAVES = {
  perfis: ['perfis'] as const,
  registros: (dia: Dia) => ['registros', dia] as const,
  eventos: ['eventos'] as const,
  mensagens: ['mensagens'] as const,
};

/** Pai e Mãe, para mostrar o nome de quem registrou. */
export function usePerfis() {
  return useQuery({
    queryKey: CHAVES.perfis,
    staleTime: 10 * 60_000,
    queryFn: async (): Promise<Map<string, Perfil>> => {
      const { data, error } = await supabase.from('perfis').select('*');
      if (error) throw error;
      return new Map(data.map((p) => [p.id, p]));
    },
  });
}

/**
 * Registros que começaram no dia ou nas 24h antes (para pegar o sono da noite
 * anterior). O filtro fino do que aparece no dia fica em registrosDoDia().
 */
export function useRegistros(dia: Dia) {
  return useQuery({
    queryKey: CHAVES.registros(dia),
    queryFn: async (): Promise<Registro[]> => {
      const de = inicioDoDia(somarDias(dia, -1)).toISOString();
      const ate = inicioDoDia(somarDias(dia, 1)).toISOString();
      const { data, error } = await supabase
        .from('registros')
        .select('*')
        .gte('inicio', de)
        .lt('inicio', ate)
        .order('inicio', { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

/** Agenda: dos últimos 90 dias em diante. */
export function useEventos(hojeDia: Dia) {
  return useQuery({
    queryKey: CHAVES.eventos,
    queryFn: async (): Promise<Evento[]> => {
      const { data, error } = await supabase
        .from('eventos')
        .select('*')
        .gte('data', somarDias(hojeDia, -90))
        .order('data')
        .order('hora', { nullsFirst: true });
      if (error) throw error;
      return data;
    },
  });
}

/** As 300 mensagens mais recentes, da mais antiga para a mais nova. */
export function useMensagens() {
  return useQuery({
    queryKey: CHAVES.mensagens,
    queryFn: async (): Promise<Mensagem[]> => {
      const { data, error } = await supabase
        .from('mensagens')
        .select('*')
        .order('criado_em', { ascending: false })
        .limit(300);
      if (error) throw error;
      return data.reverse();
    },
  });
}
