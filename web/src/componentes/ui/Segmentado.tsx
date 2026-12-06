import { useId } from 'react';
import { cn } from '@/lib/cn';

type Props<T extends string> = {
  rotulo: string;
  opcoes: { valor: T; texto: string }[];
  valor: T;
  aoMudar: (valor: T) => void;
  /** Cor do item escolhido (classes do Tailwind). */
  corAtiva?: string;
};

/** Escolha entre poucas opções, em botões lado a lado (estilo iOS). */
export function Segmentado<T extends string>({
  rotulo,
  opcoes,
  valor,
  aoMudar,
  corAtiva = 'bg-cartao text-tinta shadow-sm',
}: Props<T>) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <span id={id} className="text-sm font-medium text-tinta-suave">
        {rotulo}
      </span>
      <div role="radiogroup" aria-labelledby={id} className="flex gap-1 rounded-xl bg-fundo p-1">
        {opcoes.map((o) => (
          <button
            key={o.valor}
            type="button"
            role="radio"
            aria-checked={valor === o.valor}
            onClick={() => aoMudar(o.valor)}
            className={cn(
              'h-10 flex-1 rounded-lg px-2 text-sm font-semibold transition-colors',
              valor === o.valor ? corAtiva : 'text-tinta-suave',
            )}
          >
            {o.texto}
          </button>
        ))}
      </div>
    </div>
  );
}
