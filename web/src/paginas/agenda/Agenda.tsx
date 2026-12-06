import { CalendarHeart, ChevronDown, Plus } from 'lucide-react';
import { useState } from 'react';
import { ErroCarregar } from '@/componentes/Erro';
import { Botao } from '@/componentes/ui/Botao';
import { Vazio } from '@/componentes/Vazio';
import { cn } from '@/lib/cn';
import { useEventos, usePerfis } from '@/lib/consultas';
import { hoje, horaCurta, inicioDoDia, rotuloDia, type Dia } from '@/lib/datas';
import type { Evento, Perfil } from '@/lib/tipos';
import { useAgora } from '@/lib/useAgora';
import { FormEvento, type AlvoEvento } from './FormEvento';

export function PaginaAgenda() {
  const hojeDia = hoje(useAgora(60_000));
  const eventos = useEventos(hojeDia);
  const perfis = usePerfis();
  const [alvo, setAlvo] = useState<AlvoEvento>(null);
  const [verAnteriores, setVerAnteriores] = useState(false);

  const todos = eventos.data ?? [];
  const proximos = todos.filter((e) => e.data >= hojeDia);
  const anteriores = todos.filter((e) => e.data < hojeDia).reverse();

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">Agenda</h1>
        <Botao tamanho="pequeno" className="rounded-full px-4" onClick={() => setAlvo({})}>
          <Plus className="size-4" strokeWidth={2.6} aria-hidden />
          Novo
        </Botao>
      </div>

      {eventos.isPending ? (
        <div className="flex flex-col gap-2" aria-label="Carregando">
          {[0, 1].map((i) => (
            <div key={i} className="h-[72px] animate-pulse rounded-2xl bg-cartao" />
          ))}
        </div>
      ) : eventos.isError ? (
        <ErroCarregar erro={eventos.error} tentar={() => void eventos.refetch()} />
      ) : (
        <>
          {proximos.length === 0 ? (
            <Vazio icone={CalendarHeart} titulo="Nada marcado">
              Toque em “Novo” para colocar consultas, vacinas e compromissos.
            </Vazio>
          ) : (
            <ListaPorDia eventos={proximos} hojeDia={hojeDia} perfis={perfis.data} aoTocar={(e) => setAlvo({ evento: e })} />
          )}

          {anteriores.length > 0 && (
            <section>
              <button
                type="button"
                onClick={() => setVerAnteriores((v) => !v)}
                aria-expanded={verAnteriores}
                className="flex w-full items-center justify-center gap-1.5 py-2 text-sm font-semibold text-tinta-suave"
              >
                {verAnteriores ? 'Esconder anteriores' : `Ver anteriores (${anteriores.length})`}
                <ChevronDown className={cn('size-4 transition-transform', verAnteriores && 'rotate-180')} aria-hidden />
              </button>
              {verAnteriores && (
                <div className="mt-3 opacity-75">
                  <ListaPorDia
                    eventos={anteriores}
                    hojeDia={hojeDia}
                    perfis={perfis.data}
                    aoTocar={(e) => setAlvo({ evento: e })}
                  />
                </div>
              )}
            </section>
          )}
        </>
      )}

      <FormEvento alvo={alvo} aoFechar={() => setAlvo(null)} />
    </div>
  );
}

function ListaPorDia({
  eventos,
  hojeDia,
  perfis,
  aoTocar,
}: {
  eventos: Evento[];
  hojeDia: Dia;
  perfis: Map<string, Perfil> | undefined;
  aoTocar: (e: Evento) => void;
}) {
  const grupos = new Map<Dia, Evento[]>();
  for (const e of eventos) grupos.set(e.data, [...(grupos.get(e.data) ?? []), e]);

  return (
    <div className="flex flex-col gap-5">
      {[...grupos].map(([dia, doDia]) => (
        <section key={dia} aria-label={rotuloDia(dia, hojeDia)}>
          <h2 className="mb-2 flex items-baseline justify-between px-1">
            <span className={cn('font-semibold', dia === hojeDia ? 'text-marca' : 'text-tinta')}>
              {rotuloDia(dia, hojeDia)}
            </span>
            <span className="text-xs text-tinta-suave">{distancia(dia, hojeDia)}</span>
          </h2>
          <ul className="flex flex-col gap-2">
            {doDia.map((e) => {
              const autor = e.criado_por ? perfis?.get(e.criado_por)?.nome : undefined;
              return (
                <li key={e.id}>
                  <button
                    type="button"
                    onClick={() => aoTocar(e)}
                    className="pressionar flex w-full items-stretch gap-3 rounded-2xl border border-borda bg-cartao p-3 text-left"
                  >
                    <span className="flex w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-agenda-clara py-2 text-agenda">
                      <span className={cn('font-bold tabular-nums', e.hora ? 'text-base' : 'text-[11px] leading-tight')}>
                        {e.hora ? horaCurta(e.hora) : 'Dia todo'}
                      </span>
                    </span>
                    <span className="min-w-0 flex-1 self-center">
                      <span className="block font-semibold break-words">{e.titulo}</span>
                      {e.observacao && (
                        <span className="mt-0.5 line-clamp-2 block text-sm text-tinta-suave">{e.observacao}</span>
                      )}
                      {autor && <span className="mt-0.5 block text-xs text-tinta-suave">por {autor}</span>}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** "em 5 dias", "há 3 dias" (vazio para hoje, ontem e amanhã, que já dizem isso). */
function distancia(dia: Dia, hojeDia: Dia): string {
  const dias = Math.round((inicioDoDia(dia).getTime() - inicioDoDia(hojeDia).getTime()) / 86_400_000);
  if (Math.abs(dias) <= 1) return '';
  return dias > 0 ? `em ${dias} dias` : `há ${-dias} dias`;
}
