import { LoaderCircle } from 'lucide-react';
import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

const VARIANTES = {
  primario: 'bg-marca text-white active:bg-marca-escura disabled:opacity-50',
  secundario: 'bg-cartao text-tinta border border-borda active:bg-fundo disabled:text-tinta-suave',
  perigoSuave:'bg-perigo-clara text-perigo active:opacity-80 disabled:opacity-50',
  perigo: 'bg-perigo text-white active:opacity-90 disabled:opacity-50',
  fantasma: 'text-tinta-suave active:bg-fundo',
} as const;

const TAMANHOS = {
  normal: 'h-12 px-4 text-[15px]',
  grande: 'h-14 px-5 text-base',
  pequeno: 'h-9 px-3 text-sm',
} as const;

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variante?: keyof typeof VARIANTES;
  tamanho?: keyof typeof TAMANHOS;
  carregando?: boolean;
};

export function Botao({
  variante = 'primario',
  tamanho = 'normal',
  carregando = false,
  className,
  children,
  disabled,
  type = 'button',
  ...resto
}: Props) {
  return (
    <button
      type={type}
      disabled={disabled || carregando}
      className={cn(
        'pressionar inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors',
        'disabled:cursor-not-allowed',
        VARIANTES[variante],
        TAMANHOS[tamanho],
        className,
      )}
      {...resto}
    >
      {carregando && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}
