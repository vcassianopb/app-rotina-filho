import { ChevronRight } from 'lucide-react';
import { duracao, haQuanto, horaDe, horaRelativa, minutosEntre, type Dia } from '@/lib/datas';
import { ROTULO_QUANTIDADE, ROTULO_TIPO, type Perfil, type Registro } from '@/lib/tipos';
import { IconeCategoria } from './categorias';

type Props = {
  registro: Registro;
  dia: Dia;
  ehHoje: boolean;
  agora: Date;
  perfis: Map<string, Perfil> | undefined;
  aoTocar: () => void;
};

export function ItemRegistro({ registro: r, dia, ehHoje, agora, perfis, aoTocar }: Props) {
  const autor = r.criado_por ? perfis?.get(r.criado_por)?.nome : undefined;

  const detalhes: string[] = [];
  if (r.tipo === 'REFEICAO' && r.quantidade) detalhes.push(ROTULO_QUANTIDADE[r.quantidade]);
  if (r.tipo === 'SONO') {
    if (r.fim) detalhes.push(`até ${horaRelativa(r.fim, dia)} · ${duracao(minutosEntre(r.inicio, r.fim))}`);
    else if (ehHoje) detalhes.push(`dormindo · ${haQuanto(r.inicio, agora).replace('há ', '')}`);
    else detalhes.push('sem hora de acordar');
  }
  if (autor) detalhes.push(autor);

  const titulo = r.descricao?.trim() || ROTULO_TIPO[r.tipo];
  const hora = horaRelativa(r.inicio, dia);

  return (
    <li>
      <button
        type="button"
        onClick={aoTocar}
        className="pressionar flex w-full items-center gap-3 rounded-2xl border border-borda bg-cartao px-3 py-3 text-left"
      >
        <IconeCategoria tipo={r.tipo} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{titulo}</p>
          <p className="truncate text-sm text-tinta-suave">{detalhes.join(' · ')}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <time dateTime={r.inicio} className="text-right text-sm leading-tight font-semibold whitespace-pre-line tabular-nums">
            {hora === horaDe(r.inicio) ? hora : hora.replace(' ', '\n')}
          </time>
          <ChevronRight className="size-4 text-tinta-suave/60" aria-hidden />
        </div>
      </button>
    </li>
  );
}
