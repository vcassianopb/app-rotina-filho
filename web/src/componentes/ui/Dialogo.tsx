import * as RadixDialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

type Props = {
  aberto: boolean;
  aoMudar: (aberto: boolean) => void;
  titulo: string;
  descricao?: ReactNode;
  /** Ícone ao lado do título. */
  icone?: ReactNode;
  children?: ReactNode;
};

/**
 * Painel que sobe de baixo (celular). Fica acima do teclado: a base segue
 * --vv-base, que useTeclado() atualiza.
 */
export function Dialogo({ aberto, aoMudar, titulo, descricao, icone, children }: Props) {
  return (
    <RadixDialog.Root open={aberto} onOpenChange={aoMudar}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="veu fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]" />
        <RadixDialog.Content
          className={cn(
            'painel fixed inset-x-0 z-50 mx-auto w-full max-w-lg overflow-y-auto overscroll-contain',
            'rounded-t-3xl bg-cartao-elevado px-5 pt-2 shadow-2xl',
            'bottom-[var(--vv-base)] max-h-[calc(var(--vv-altura)-1.5rem)]',
            'pb-[calc(1.25rem+env(safe-area-inset-bottom))]',
          )}
        >
          <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-borda" aria-hidden />
          <div className="flex items-center gap-3 pr-10">
            {icone}
            <div className="min-w-0">
              <RadixDialog.Title className="text-lg font-bold tracking-tight">{titulo}</RadixDialog.Title>
              <RadixDialog.Description className={descricao ? 'text-sm text-tinta-suave' : 'sr-only'}>
                {descricao ?? titulo}
              </RadixDialog.Description>
            </div>
          </div>
          {children}
          <RadixDialog.Close
            className="absolute top-4 right-4 flex size-9 items-center justify-center rounded-full bg-fundo text-tinta-suave"
            aria-label="Fechar"
          >
            <X className="size-5" aria-hidden />
          </RadixDialog.Close>
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
