import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowUp, ImagePlus, LoaderCircle, MessageCircleHeart, X } from 'lucide-react';
import { Fragment, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { useAutenticacao } from '@/auth/Autenticacao';
import { ErroCarregar } from '@/componentes/Erro';
import { Vazio } from '@/componentes/Vazio';
import { marcarChatVisto } from '@/lib/chatVisto';
import { cn } from '@/lib/cn';
import { CHAVES, useMensagens, usePerfis } from '@/lib/consultas';
import { enviarFoto, reduzirFoto } from '@/lib/fotos';
import { diaDe, hoje, horaDe, minutosEntre, rotuloDia } from '@/lib/datas';
import { mensagemDeErro } from '@/lib/erros';
import { supabase } from '@/lib/supabase';
import type { Mensagem } from '@/lib/tipos';
import { useTeclado } from '@/lib/useTeclado';
import { FotoMensagem, Visualizador } from './Fotos';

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

      <Escrever meuId={meuId} />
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
  const [aberta, setAberta] = useState<Mensagem | null>(null);

  return (
    <>
      <ol className="flex flex-col">
        {mensagens.map((m, i) => {
          const anterior = mensagens[i - 1];
          const novoDia = !anterior || diaDe(anterior.criado_em) !== diaDe(m.criado_em);
          // Mensagens seguidas da mesma pessoa ficam juntas
          const emSequencia =
            !novoDia && anterior?.autor === m.autor && minutosEntre(anterior.criado_em, m.criado_em) < 5;
          const minha = m.autor === meuId;
          const soFoto = Boolean(m.foto && !m.texto);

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
                    'relative max-w-[82%] rounded-[1.25rem] text-[15px] leading-snug',
                    m.foto ? 'p-1' : 'px-3.5 py-2',
                    minha
                      ? 'rounded-br-md bg-bolha-minha text-white'
                      : 'rounded-bl-md border border-borda bg-bolha-outro text-tinta',
                  )}
                >
                  {m.foto && (
                    <FotoMensagem
                      caminho={m.foto}
                      largura={m.foto_largura}
                      altura={m.foto_altura}
                      aoAbrir={() => setAberta(m)}
                    />
                  )}
                  {m.texto && (
                    <p className={cn('break-words whitespace-pre-wrap', m.foto && 'px-2.5 pt-1.5')}>{m.texto}</p>
                  )}
                  <time
                    dateTime={m.criado_em}
                    className={cn(
                      'block text-right text-[11px] tabular-nums',
                      soFoto
                        ? 'absolute right-3 bottom-2.5 rounded-full bg-black/45 px-1.5 py-0.5 text-white'
                        : m.foto
                          ? 'px-2.5 pb-1'
                          : 'mt-0.5',
                      !soFoto && (minha ? 'text-white/70' : 'text-tinta-suave'),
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
      <Visualizador
        mensagem={aberta}
        autor={aberta?.autor ? nomeDe(aberta.autor) : undefined}
        aoFechar={() => setAberta(null)}
      />
    </>
  );
}

const MAX_FOTOS = 6;
type Anexo = { id: string; arquivo: File; previa: string };

function Escrever({ meuId }: { meuId: string }) {
  const queryClient = useQueryClient();
  const [texto, setTexto] = useState('');
  const [anexos, setAnexos] = useState<Anexo[]>([]);
  const [progresso, setProgresso] = useState<string | null>(null);
  const campo = useRef<HTMLTextAreaElement>(null);
  const seletor = useRef<HTMLInputElement>(null);

  // O campo cresce até 5 linhas conforme o texto
  useLayoutEffect(() => {
    const el = campo.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
  }, [texto]);

  // Libera as prévias da memória ao sair
  const anexosAtuais = useRef(anexos);
  anexosAtuais.current = anexos;
  useEffect(() => () => anexosAtuais.current.forEach((a) => URL.revokeObjectURL(a.previa)), []);

  function escolher(arquivos: FileList | null) {
    if (!arquivos?.length) return;
    const novos = [...arquivos]
      .filter((f) => f.type.startsWith('image/') || f.type === '')
      .map((arquivo) => ({ id: crypto.randomUUID(), arquivo, previa: URL.createObjectURL(arquivo) }));
    setAnexos((atuais) => {
      const juntos = [...atuais, ...novos];
      if (juntos.length > MAX_FOTOS) {
        toast.info(`Dá para mandar até ${MAX_FOTOS} fotos de uma vez.`);
        juntos.slice(MAX_FOTOS).forEach((a) => URL.revokeObjectURL(a.previa));
      }
      return juntos.slice(0, MAX_FOTOS);
    });
  }

  function tirar(id: string) {
    setAnexos((atuais) => {
      const a = atuais.find((x) => x.id === id);
      if (a) URL.revokeObjectURL(a.previa);
      return atuais.filter((x) => x.id !== id);
    });
  }

  const enviar = useMutation({
    mutationFn: async ({ conteudo, fotos }: { conteudo: string; fotos: Anexo[] }) => {
      if (fotos.length === 0) {
        const { error } = await supabase.from('mensagens').insert({ texto: conteudo });
        if (error) throw error;
        return;
      }
      // Uma mensagem por foto; a legenda vai na primeira.
      for (const [i, anexo] of fotos.entries()) {
        setProgresso(fotos.length > 1 ? `Enviando ${i + 1} de ${fotos.length}…` : 'Enviando foto…');
        const pronta = await reduzirFoto(anexo.arquivo);
        const caminho = await enviarFoto(pronta, meuId);
        const { error } = await supabase.from('mensagens').insert({
          texto: i === 0 && conteudo ? conteudo : null,
          foto: caminho,
          foto_largura: pronta.largura,
          foto_altura: pronta.altura,
        });
        if (error) throw error;
        URL.revokeObjectURL(anexo.previa);
        setAnexos((atuais) => atuais.filter((x) => x.id !== anexo.id));
        if (i === 0) setTexto((atual) => (atual === conteudo ? '' : atual));
        void queryClient.invalidateQueries({ queryKey: CHAVES.mensagens });
      }
    },
    onSuccess: () => {
      navigator.vibrate?.(10);
      void queryClient.invalidateQueries({ queryKey: CHAVES.mensagens });
    },
    onError: (e, { conteudo }) => {
      setTexto((atual) => atual || conteudo);
      toast.error('Não foi enviado', { description: mensagemDeErro(e) });
    },
    onSettled: () => setProgresso(null),
  });

  const temAlgo = Boolean(texto.trim()) || anexos.length > 0;

  function aoEnviar(e?: FormEvent) {
    e?.preventDefault();
    const conteudo = texto.trim();
    if (!temAlgo || enviar.isPending) return;
    // Texto puro sai do campo na hora; com fotos, sai quando a primeira for enviada.
    if (anexos.length === 0) setTexto('');
    enviar.mutate({ conteudo, fotos: anexos });
  }

  return (
    <div className="px-3 pt-1">
      {anexos.length > 0 && (
        <div className="mb-1 flex gap-2 overflow-x-auto pt-2 pr-2 pb-1">
          {anexos.map((a) => (
            <div key={a.id} className="relative size-16 shrink-0">
              <img src={a.previa} alt="" className="size-16 rounded-xl border border-borda object-cover" />
              {!enviar.isPending && (
                <button
                  type="button"
                  onClick={() => tirar(a.id)}
                  aria-label="Tirar esta foto"
                  className="absolute -top-1.5 -right-1.5 flex size-6 items-center justify-center rounded-full bg-tinta text-fundo shadow"
                >
                  <X className="size-3.5" strokeWidth={3} aria-hidden />
                </button>
              )}
            </div>
          ))}
          {progresso && (
            <span className="flex items-center gap-2 self-center px-2 text-sm whitespace-nowrap text-tinta-suave">
              <LoaderCircle className="size-4 animate-spin" aria-hidden />
              {progresso}
            </span>
          )}
        </div>
      )}

      <form onSubmit={aoEnviar} className="flex items-end gap-2">
        <input
          ref={seletor}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            escolher(e.target.files);
            e.target.value = '';
          }}
        />
        <button
          type="button"
          aria-label="Anexar foto"
          onClick={() => seletor.current?.click()}
          disabled={enviar.isPending}
          className="pressionar flex size-11 shrink-0 items-center justify-center rounded-full text-marca disabled:opacity-40"
        >
          <ImagePlus className="size-6" aria-hidden />
        </button>
        <label htmlFor="mensagem" className="sr-only">
          Mensagem
        </label>
        <textarea
          id="mensagem"
          ref={campo}
          rows={1}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder={anexos.length ? 'Legenda (opcional)' : 'Mensagem'}
          maxLength={2000}
          enterKeyHint="enter"
          className="max-h-[132px] min-h-11 min-w-0 flex-1 resize-none rounded-[1.4rem] border border-borda bg-cartao px-4 py-2.5 leading-snug text-tinta placeholder:text-tinta-suave/70 focus:border-marca focus:outline-none"
        />
        <button
          type="submit"
          aria-label="Enviar"
          disabled={!temAlgo || enviar.isPending}
          // Não tira o foco do campo: o teclado continua aberto depois de enviar
          onPointerDown={(e) => e.preventDefault()}
          className="pressionar flex size-11 shrink-0 items-center justify-center rounded-full bg-marca text-white disabled:opacity-40"
        >
          {enviar.isPending ? (
            <LoaderCircle className="size-5 animate-spin" aria-hidden />
          ) : (
            <ArrowUp className="size-5" strokeWidth={2.6} aria-hidden />
          )}
        </button>
      </form>
    </div>
  );
}
