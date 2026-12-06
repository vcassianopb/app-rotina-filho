import { Moon, Shapes, UtensilsCrossed, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { TipoRegistro } from '@/lib/tipos';

/** Cor e ícone de cada tipo de registro (classes completas para o Tailwind achar). */
export const CATEGORIA: Record<
  TipoRegistro,
  { icone: LucideIcon; cor: string; fundo: string; botao: string; texto: string }
> = {
  REFEICAO: {
    icone: UtensilsCrossed,
    cor: 'text-refeicao',
    fundo: 'bg-refeicao-clara',
    botao: 'bg-refeicao-botao text-white shadow-refeicao-botao/30',
    texto: 'Refeição',
  },
  SONO: {
    icone: Moon,
    cor: 'text-sono',
    fundo: 'bg-sono-clara',
    botao: 'bg-sono-botao text-white shadow-sono-botao/30',
    texto: 'Sono',
  },
  ATIVIDADE: {
    icone: Shapes,
    cor: 'text-atividade',
    fundo: 'bg-atividade-clara',
    botao: 'bg-atividade-botao text-white shadow-atividade-botao/30',
    texto: 'Atividade',
  },
};

export function IconeCategoria({ tipo, className }: { tipo: TipoRegistro; className?: string }) {
  const { icone: Icone, cor, fundo } = CATEGORIA[tipo];
  return (
    <span className={cn('flex size-11 shrink-0 items-center justify-center rounded-2xl', fundo, cor, className)}>
      <Icone className="size-5" strokeWidth={2.2} aria-hidden />
    </span>
  );
}
