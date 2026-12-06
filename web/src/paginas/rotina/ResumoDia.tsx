import { Moon, Shapes, UtensilsCrossed } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { duracaoCurta, haQuanto, horaDe } from '@/lib/datas';
import type { ResumoDia as Resumo } from '@/lib/resumo';

/** Três quadros no topo: refeições, sono e atividades do dia. */
export function ResumoDia({ resumo, ehHoje, agora }: { resumo: Resumo; ehHoje: boolean; agora: Date }) {
  const quando = (iso: string) => (ehHoje ? haQuanto(iso, agora) : `às ${horaDe(iso)}`);

  let detalheSono = resumo.sonos === 0 ? 'nenhum' : resumo.sonos === 1 ? '1 vez' : `${resumo.sonos} vezes`;
  if (resumo.dormindoDesde) detalheSono = 'dormindo agora';
  else if (ehHoje && resumo.acordouEm) detalheSono = `acordou ${haQuanto(resumo.acordouEm, agora)}`;

  return (
    <div className="grid grid-cols-3 gap-2.5">
      <Quadro
        icone={<UtensilsCrossed className="size-4" aria-hidden />}
        cor="text-refeicao"
        titulo="Refeições"
        valor={String(resumo.refeicoes)}
        detalhe={resumo.ultimaRefeicao ? `última ${quando(resumo.ultimaRefeicao)}` : 'nenhuma'}
      />
      <Quadro
        icone={<Moon className="size-4" aria-hidden />}
        cor="text-sono"
        titulo="Sono"
        valor={resumo.minutosSono > 0 ? duracaoCurta(resumo.minutosSono) : '0h'}
        detalhe={detalheSono}
        destaque={Boolean(resumo.dormindoDesde)}
      />
      <Quadro
        icone={<Shapes className="size-4" aria-hidden />}
        cor="text-atividade"
        titulo="Atividades"
        valor={String(resumo.atividades)}
        detalhe={resumo.atividades === 0 ? 'nenhuma' : 'no dia'}
      />
    </div>
  );
}

function Quadro({
  icone,
  cor,
  titulo,
  valor,
  detalhe,
  destaque,
}: {
  icone: ReactNode;
  cor: string;
  titulo: string;
  valor: string;
  detalhe: string;
  destaque?: boolean;
}) {
  return (
    <div
      className={cn(
        'flex min-w-0 flex-col rounded-2xl border border-borda bg-cartao px-3 py-3',
        destaque && 'border-sono/40 bg-sono-clara',
      )}
    >
      <span className={cn('flex items-center gap-1.5 text-xs font-semibold', cor)}>
        {icone}
        {titulo}
      </span>
      <span className="mt-1.5 truncate text-[22px] leading-tight font-bold tracking-tight">{valor}</span>
      <span className={cn('mt-0.5 truncate text-[11px] text-tinta-suave', destaque && 'font-semibold text-sono')}>
        {detalhe}
      </span>
    </div>
  );
}
