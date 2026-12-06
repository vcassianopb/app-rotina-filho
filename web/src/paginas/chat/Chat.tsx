import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowUp, MessageCircleHeart } from 'lucide-react';
import { Fragment, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { useAutenticacao } from '@/auth/Autenticacao';
import { ErroCarregar } from '@/componentes/Erro';
import { Vazio } from '@/componentes/Vazio';
import { marcarChatVisto } from '@/lib/chatVisto';
import { cn } from '@/lib/cn';
import { CHAVES, useMensagens, usePerfis } from '@/lib/consultas';
import { diaDe, hoje, horaDe, minutosEntre, rotuloDia } from '@/lib/datas';
import { mensagemDeErro } from '@/lib/erros';
import { supabase } from '@/lib/supabase';
import type { Mensagem } from '@/lib/tipos';
import { useTeclado } from '@/lib/useTeclado';

/**
 * A conversa ocupa exatamente a área visível da tela (acima do teclado),
 * com o campo de texto sempre embaixo.
 */
export function PaginaChat() {
  const { perfil } = useAutenticacao();
  const meuId = perfil!.id;
  const mensagens = useMensagens();
  const perfis = usePerfis();
  const tecladoAberto = useTeclado();
  const lista = useRef<HTMLDivElement>(null);
  const ultimaId = mensagens.data?.at(-1)?.id;

  // A página de trás não rola enquanto a conversa está aberta.
  useEffect(() => {
    const html = document.documentElement;
    html.style.overflow = 'hidden';
    return () => {
      html.style.overflow = '';
    };
  }, []);

  // Desce até a última mensagem quando chega uma nova ou o teclado abre.
  useLayoutEffect(() => {
    const el = lista.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [ultimaId, tecladoAberto]);

  useEffect(() => {
    toast.dismiss('mensagem-nova');
    const ultima = mensagens.data?.at(-1);
    if (ultima) marcarChatVisto(ultima.criado_em);
  }, [mensagens.data]);

  return (
    <div
      className={cn(
        'fixed inset-x-0 top-[var(--vv-topo)] z-10 mx-auto flex h-[var(--vv-altura)] max-w-lg flex-col bg-fundo',
        'pt-[max(calc(var(--topo)-var(--vv-topo)),env(safe-area-inset-top))]',
        tecladoAberto ? 'pb-2' : 'pb-[calc(var(--abas)+0.5rem)]',
      )}
    >
      <div ref={lista} className="flex-1 overflow-y-auto overscroll-contain px-4 pt-3 pb-2">
        {mensagens.isPending ? (
          <p className="py-10 text-center text-sm text-tinta-suave">Carregando…</p>
        ) : mensagens.isError ? (
          <ErroCarregar erro={mensagens.error} tentar={() => void mensagens.refetch()} />
        ) : mensagens.data.length === 0 ? (
          <Vazio icone={MessageCircleHeart} titulo="Nenhuma mensagem ainda">
            Recados entre vocês dois aparecem aqui, nos dois celulares.
          </Vazio>
        ) : (
          <Mensagens mensagens={mensagens.data} meuId={meuId} nomeDe={(id) => perfis.data?.get(id)?.nome} />
        )}
      </div>

      <Escrever />
    </div>
  );
}

function Mensagens({
  mensagens,
  meuId,
  nomeDe,
}: {
  mensagens: Mensagem[];
  meuId: string;
  nomeDe: (id: string) => string | undefined;
}) {
  const hojeDia = hoje();
  return (
    <ol className="flex flex-col">
      {mensagens.map((m, i) => {
        const anterior = mensagens[i - 1];
        const novoDia = !anterior || diaDe(anterior.criado_em) !== diaDe(m.criado_em);
        // Mensagens seguidas da mesma pessoa ficam juntas
        const emSequencia =
          !novoDia && anterior?.autor === m.autor && minutosEntre(anterior.criado_em, m.criado_em) < 5;
        const minha = m.autor === meuId;

        return (
          <Fragment key={m.id}>
            {novoDia && (
              <li className="my-3 flex justify-center">
                <span className="rounded-full bg-cartao px-3 py-1 text-xs font-semibold text-tinta-suave shadow-sm">
                  {rotuloDia(diaDe(m.criado_em), hojeDia)}
                </span>
              </li>
            )}
            <li className={cn('flex flex-col', minha ? 'items-end' : 'items-start', emSequencia ? 'mt-1' : 'mt-3')}>
              {!minha && !emSequencia && (
                <span className="mb-1 ml-3 text-xs font-semibold text-tinta-suave">
                  {(m.autor && nomeDe(m.autor)) ?? '—'}
                </span>
              )}
              <div
                className={cn(
                  'max-w-[82%] rounded-[1.25rem] px-3.5 py-2 text-[15px] leading-snug',
                  minha
                    ? 'rounded-br-md bg-bolha-minha text-white'
                    : 'rounded-bl-md border border-borda bg-bolha-outro text-tinta',
                )}
              >
                <p className="break-words whitespace-pre-wrap">{m.texto}</p>
                <time
                  dateTime={m.criado_em}
                  className={cn(
                    'mt-0.5 block text-right text-[11px] tabular-nums',
                    minha ? 'text-white/70' : 'text-tinta-suave',
                  )}
                >
                  {horaDe(m.criado_em)}
                </time>
              </div>
            </li>
          </Fragment>
        );
      })}
    </ol>
  );
}

function Escrever() {
  const queryClient = useQueryClient();
  const [texto, setTexto] = useState('');
  const campo = useRef<HTMLTextAreaElement>(null);

  // O campo cresce até 5 linhas conforme o texto
  useLayoutEffect(() => {
    const el = campo.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
  }, [texto]);

  const enviar = useMutation({
    mutationFn: async (conteudo: string) => {
      const { error } = await supabase.from('mensagens').insert({ texto: conteudo });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CHAVES.mensagens }),
    onError: (e, conteudo) => {
      setTexto((atual) => atual || conteudo);
      toast.error('Mensagem não enviada', { description: mensagemDeErro(e) });
    },
  });

  function aoEnviar(e?: FormEvent) {
    e?.preventDefault();
    const conteudo = texto.trim();
    if (!conteudo || enviar.isPending) return;
    setTexto('');
    enviar.mutate(conteudo);
  }

  return (
    <form onSubmit={aoEnviar} className="flex items-end gap-2 px-3 pt-1">
      <label htmlFor="mensagem" className="sr-only">
        Mensagem
      </label>
      <textarea
        id="mensagem"
        ref={campo}
        rows={1}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        placeholder="Mensagem"
        maxLength={2000}
        enterKeyHint="enter"
        className="max-h-[132px] min-h-11 flex-1 resize-none rounded-[1.4rem] border border-borda bg-cartao px-4 py-2.5 leading-snug text-tinta placeholder:text-tinta-suave/70 focus:border-marca focus:outline-none"
      />
      <button
        type="submit"
        aria-label="Enviar"
        disabled={!texto.trim()}
        // Não tira o foco do campo: o teclado continua aberto depois de enviar
        onPointerDown={(e) => e.preventDefault()}
        className="pressionar flex size-11 shrink-0 items-center justify-center rounded-full bg-marca text-white disabled:opacity-40"
      >
        <ArrowUp className="size-5" strokeWidth={2.6} aria-hidden />
      </button>
    </form>
  );
}
