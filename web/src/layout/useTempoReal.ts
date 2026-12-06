import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { CHAVES } from '@/lib/consultas';
import { resumoMensagem } from '@/lib/fotos';
import { supabase } from '@/lib/supabase';
import type { Mensagem, Perfil } from '@/lib/tipos';

/**
 * Quando o outro celular registra, agenda ou manda mensagem, a tela deste
 * se atualiza sozinha. Mensagem nova fora da Conversa vira um aviso no topo.
 */
export function useTempoReal(meuId: string, perfis: Map<string, Perfil> | undefined) {
  const queryClient = useQueryClient();
  const { pathname } = useLocation();
  const navegar = useNavigate();
  const contexto = useRef({ pathname, perfis, navegar });
  contexto.current = { pathname, perfis, navegar };

  useEffect(() => {
    const canal = supabase
      .channel('familia')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'registros' }, () =>
        queryClient.invalidateQueries({ queryKey: ['registros'] }),
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'eventos' }, () =>
        queryClient.invalidateQueries({ queryKey: CHAVES.eventos }),
      )
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'mensagens' }, (carga) => {
        queryClient.invalidateQueries({ queryKey: CHAVES.mensagens });
        const m = carga.new as Mensagem;
        if (m.autor && m.autor !== meuId && contexto.current.pathname !== '/chat') {
          const nome = contexto.current.perfis?.get(m.autor)?.nome ?? 'Nova mensagem';
          toast(nome, {
            id: 'mensagem-nova',
            description: resumir(resumoMensagem(m)),
            action: { label: 'Abrir', onClick: () => contexto.current.navegar('/chat') },
          });
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(canal);
    };
  }, [queryClient, meuId]);
}

const resumir = (texto: string) => (texto.length > 90 ? `${texto.slice(0, 90)}…` : texto);
