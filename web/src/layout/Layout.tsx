import { NavLink, Outlet, useLocation } from 'react-router';
import { useAutenticacao } from '@/auth/Autenticacao';
import { useChatVistoEm } from '@/lib/chatVisto';
import { cn } from '@/lib/cn';
import { NOME_CRIANCA } from '@/lib/config';
import { useMensagens, usePerfis } from '@/lib/consultas';
import { useTeclado } from '@/lib/useTeclado';
import { MenuConta } from './MenuConta';
import { NAVEGACAO } from './navegacao';
import { useTempoReal } from './useTempoReal';

export function Layout() {
  const { perfil } = useAutenticacao();
  const perfis = usePerfis();
  useTempoReal(perfil!.id, perfis.data);
  const tecladoAberto = useTeclado();
  const naoLidas = useNaoLidas(perfil!.id);
  const { pathname } = useLocation();
  const noChat = pathname === '/chat';

  return (
    <div className="min-h-dvh">
      {/* ── Topo ──────────────────────────────────────────────────────── */}
      <header className="fixed inset-x-0 top-0 z-20 border-b border-borda/70 bg-fundo/85 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
        <div className="mx-auto flex h-15 max-w-lg items-center justify-between gap-3 px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <img src="/simbolo.svg" alt="" className="size-8 shrink-0 rounded-[0.6rem]" />
            <span className="truncate text-lg font-bold tracking-tight">{NOME_CRIANCA}</span>
          </div>
          <MenuConta />
        </div>
      </header>

      <main
        className={cn(
          'mx-auto max-w-lg px-4 pt-[calc(var(--topo)+1rem)]',
          noChat ? 'pb-0' : 'pb-[calc(var(--abas)+1.5rem)]',
        )}
      >
        <Outlet />
      </main>

      {/* ── Abas ──────────────────────────────────────────────────────── */}
      <nav
        className={cn(
          'fixed inset-x-0 bottom-0 z-20 border-t border-borda/70 bg-cartao/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl',
          tecladoAberto && 'hidden',
        )}
      >
        <div className="mx-auto grid h-16 max-w-lg grid-cols-3">
          {NAVEGACAO.map(({ para, rotulo, icone: Icone }) => (
            <NavLink
              key={para}
              to={para}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center justify-center gap-1 text-[11px] font-semibold',
                  isActive ? 'text-marca' : 'text-tinta-suave',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={cn(
                      'relative rounded-full px-5 py-1 transition-colors',
                      isActive && 'bg-marca-clara',
                    )}
                  >
                    <Icone className="size-[22px]" strokeWidth={isActive ? 2.4 : 2} aria-hidden />
                    {para === '/chat' && naoLidas > 0 && (
                      <span className="absolute -top-0.5 right-2 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-perigo px-1 text-[10px] font-bold text-white">
                        {naoLidas > 9 ? '9+' : naoLidas}
                        <span className="sr-only"> mensagens não lidas</span>
                      </span>
                    )}
                  </span>
                  {rotulo}
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}

function useNaoLidas(meuId: string): number {
  const { data } = useMensagens();
  const vistoEm = useChatVistoEm();
  if (!data) return 0;
  return data.filter((m) => m.autor !== meuId && m.criado_em > vistoEm).length;
}
