import type { Session } from '@supabase/supabase-js';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { desativarNotificacoes } from '@/lib/notificacoes';
import { supabase } from '@/lib/supabase';
import type { Perfil } from '@/lib/tipos';

type EstadoAutenticacao = {
  /** Ainda descobrindo se há sessão salva ou carregando o perfil. */
  carregando: boolean;
  sessao: Session | null;
  perfil: Perfil | null;
  /** Falha ao carregar o perfil (ex.: sem internet) — não é o mesmo que acesso negado. */
  erroPerfil: Error | null;
  recarregarPerfil: () => void;
  sair: () => Promise<void>;
};

const Contexto = createContext<EstadoAutenticacao | null>(null);

export function ProvedorAutenticacao({ children }: { children: ReactNode }) {
  const [sessao, setSessao] = useState<Session | null>(null);
  const [sessaoLida, setSessaoLida] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSessao(data.session);
      setSessaoLida(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_evento, nova) => setSessao(nova));
    return () => data.subscription.unsubscribe();
  }, []);

  const idUsuario = sessao?.user.id;
  const perfil = useQuery({
    queryKey: ['perfil', idUsuario],
    enabled: Boolean(idUsuario),
    staleTime: Infinity,
    queryFn: async () => {
      const { data, error } = await supabase.from('perfis').select('*').eq('id', idUsuario!).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const valor: EstadoAutenticacao = {
    carregando: !sessaoLida || (Boolean(idUsuario) && perfil.isPending),
    sessao,
    perfil: perfil.data ?? null,
    erroPerfil: perfil.error,
    recarregarPerfil: () => void perfil.refetch(),
    sair: async () => {
      // Quem sai deste celular não deve continuar recebendo os avisos da família.
      await desativarNotificacoes().catch(() => {});
      await supabase.auth.signOut();
      queryClient.clear();
    },
  };

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useAutenticacao() {
  const ctx = useContext(Contexto);
  if (!ctx) throw new Error('useAutenticacao precisa estar dentro de <ProvedorAutenticacao>');
  return ctx;
}
