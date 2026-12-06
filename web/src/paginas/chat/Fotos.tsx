import * as RadixDialog from '@radix-ui/react-dialog';
import { ImageOff, LoaderCircle, Share, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { cn } from '@/lib/cn';
import { horaDe, rotuloDia, diaDe } from '@/lib/datas';
import { useUrlFoto } from '@/lib/fotos';
import type { Mensagem } from '@/lib/tipos';

/** Proporção da miniatura: a da foto, sem deixar panorâmicas finas demais. */
function proporcao(largura: number | null, altura: number | null): number {
  if (!largura || !altura) return 4 / 3;
  return Math.min(1.8, Math.max(0.65, largura / altura));
}

/** Foto dentro do balão. O espaço já fica reservado: a conversa não "pula" ao carregar. */
export function FotoMensagem({
  caminho,
  largura,
  altura,
  aoAbrir,
}: {
  caminho: string;
  largura: number | null;
  altura: number | null;
  aoAbrir: () => void;
}) {
  const url = useUrlFoto(caminho);
  const [carregada, setCarregada] = useState(false);

  return (
    <button
      type="button"
      onClick={aoAbrir}
      aria-label="Ver foto"
      className="relative block w-[min(64vw,260px)] overflow-hidden rounded-[1rem] bg-black/10"
      style={{ aspectRatio: proporcao(largura, altura) }}
    >
      {url.data && (
        <img
          src={url.data}
          alt=""
          loading="lazy"
          onLoad={() => setCarregada(true)}
          className={cn('size-full object-cover transition-opacity', carregada ? 'opacity-100' : 'opacity-0')}
        />
      )}
      {url.isError ? (
        <span className="absolute inset-0 flex items-center justify-center text-current/60">
          <ImageOff className="size-7" aria-hidden />
        </span>
      ) : (
        !carregada && <span className="absolute inset-0 animate-pulse bg-white/10" aria-hidden />
      )}
    </button>
  );
}

/** Foto em tela cheia, com botão para salvar/compartilhar. */
export function Visualizador({
  mensagem,
  autor,
  aoFechar,
}: {
  mensagem: Mensagem | null;
  autor?: string;
  aoFechar: () => void;
}) {
  // Mantém a foto enquanto fecha
  const ultima = useRef(mensagem);
  if (mensagem) ultima.current = mensagem;
  const m = mensagem ?? ultima.current;

  return (
    <RadixDialog.Root open={mensagem !== null} onOpenChange={(a) => !a && aoFechar()}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="veu fixed inset-0 z-50 bg-black" />
        <RadixDialog.Content className="veu fixed inset-0 z-50 flex flex-col text-white outline-none">
          <RadixDialog.Title className="sr-only">Foto</RadixDialog.Title>
          <RadixDialog.Description className="sr-only">Foto enviada na conversa</RadixDialog.Description>
          {m?.foto && <Conteudo mensagem={m} caminho={m.foto} autor={autor} />}
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}

function Conteudo({ mensagem: m, caminho, autor }: { mensagem: Mensagem; caminho: string; autor?: string }) {
  const url = useUrlFoto(caminho);
  const [compartilhando, setCompartilhando] = useState(false);
  const podeCompartilhar = typeof navigator.canShare === 'function';

  async function compartilhar() {
    if (!url.data) return;
    setCompartilhando(true);
    try {
      const blob = await (await fetch(url.data)).blob();
      const arquivo = new File([blob], `foto-${diaDe(m.criado_em)}.jpg`, { type: 'image/jpeg' });
      if (navigator.canShare({ files: [arquivo] })) await navigator.share({ files: [arquivo] });
      else toast.info('Toque e segure na foto para salvar.');
    } catch (e) {
      // Fechar a janela de compartilhar não é erro
      if ((e as Error).name !== 'AbortError') toast.error('Não deu para compartilhar a foto.');
    } finally {
      setCompartilhando(false);
    }
  }

  return (
    <>
      <div className="flex items-center gap-3 px-4 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-3">
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{autor ?? 'Foto'}</p>
          <p className="text-xs text-white/70">
            {rotuloDia(diaDe(m.criado_em))}, {horaDe(m.criado_em)}
          </p>
        </div>
        <RadixDialog.Close
          className="flex size-10 items-center justify-center rounded-full bg-white/15"
          aria-label="Fechar"
        >
          <X className="size-5" aria-hidden />
        </RadixDialog.Close>
      </div>

      <div className="flex min-h-0 flex-1 items-center justify-center">
        {url.data ? (
          <img src={url.data} alt={m.texto ?? 'Foto'} className="max-h-full max-w-full object-contain" />
        ) : url.isError ? (
          <ImageOff className="size-10 text-white/50" aria-label="Foto indisponível" />
        ) : (
          <LoaderCircle className="size-6 animate-spin text-white/70" aria-label="Carregando" />
        )}
      </div>

      <div className="flex flex-col gap-3 px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+1rem)]">
        {m.texto && <p className="text-center text-[15px] break-words whitespace-pre-wrap">{m.texto}</p>}
        {podeCompartilhar && (
          <button
            type="button"
            onClick={compartilhar}
            disabled={!url.data || compartilhando}
            className="pressionar mx-auto flex h-11 items-center gap-2 rounded-full bg-white/15 px-5 font-semibold disabled:opacity-50"
          >
            {compartilhando ? (
              <LoaderCircle className="size-5 animate-spin" aria-hidden />
            ) : (
              <Share className="size-5" aria-hidden />
            )}
            Salvar ou compartilhar
          </button>
        )}
      </div>
    </>
  );
}
