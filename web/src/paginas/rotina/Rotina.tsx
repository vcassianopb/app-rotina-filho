import { CalendarDays, ClipboardList } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { ErroCarregar } from '@/componentes/Erro';
import { ConviteNotificacoes } from '@/componentes/Notificacoes';
import { Vazio } from '@/componentes/Vazio';
import { cn } from '@/lib/cn';
import { useEventos, usePerfis, useRegistros } from '@/lib/consultas';
import { hoje, horaCurta } from '@/lib/datas';
import { registrosDoDia, resumirDia } from '@/lib/resumo';
import type { TipoRegistro } from '@/lib/tipos';
import { useAgora } from '@/lib/useAgora';
import { BarraData } from './BarraData';
import { CATEGORIA } from './categorias';
import { FormRegistro, type AlvoRegistro } from './FormRegistro';
import { ItemRegistro } from './ItemRegistro';
import { ResumoDia } from './ResumoDia';

const TIPOS: TipoRegistro[] = ['REFEICAO', 'SONO', 'ATIVIDADE'];

export function PaginaRotina() {
  const agora = useAgora();
  const hojeDia = hoje(agora);
  const [dia, setDia] = useState(hojeDia);
  const [alvo, setAlvo] = useState<AlvoRegistro | null>(null);
  const ehHoje = dia === hojeDia;

  const registros = useRegistros(dia);
  const perfis = usePerfis();
  const eventos = useEventos(hojeDia);

  const doDia = useMemo(() => registrosDoDia(registros.data ?? [], dia, agora), [registros.data, dia, agora]);
  const resumo = useMemo(() => resumirDia(registros.data ?? [], dia, agora), [registros.data, dia, agora]);
  const agendaDoDia = (eventos.data ?? []).filter((e) => e.data === dia);

  return (
    <div className="flex flex-col gap-5">
      <ConviteNotificacoes />

      <BarraData dia={dia} aoMudar={setDia} />

      {/* Ações rápidas */}
      <div className="grid grid-cols-3 gap-2.5">
        {TIPOS.map((tipo) => {
          const { icone: Icone, botao, texto } = CATEGORIA[tipo];
          return (
            <button
              key={tipo}
              type="button"
              onClick={() => setAlvo({ tipo })}
              className={cn(
                'pressionar flex h-24 flex-col items-center justify-center gap-2 rounded-3xl font-semibold shadow-lg',
                botao,
              )}
            >
              <Icone className="size-7" strokeWidth={2.2} aria-hidden />
              {texto}
            </button>
          );
        })}
      </div>

      <ResumoDia resumo={resumo} ehHoje={ehHoje} agora={agora} />

      {agendaDoDia.length > 0 && (
        <Link
          to="/agenda"
          className="pressionar flex items-center gap-3 rounded-2xl border border-agenda/30 bg-agenda-clara px-3.5 py-3"
        >
          <CalendarDays className="size-5 shrink-0 text-agenda" aria-hidden />
          <p className="min-w-0 flex-1 truncate text-sm">
            <span className="font-semibold">Agenda: </span>
            {agendaDoDia.map((e) => (e.hora ? `${horaCurta(e.hora)} ${e.titulo}` : e.titulo)).join(' · ')}
          </p>
        </Link>
      )}

      <section aria-labelledby="titulo-linha">
        <h2 id="titulo-linha" className="mb-2.5 px-1 text-sm font-semibold text-tinta-suave">
          Linha do tempo
        </h2>
        {registros.isPending ? (
          <ul className="flex flex-col gap-2" aria-label="Carregando">
            {[0, 1, 2].map((i) => (
              <li key={i} className="h-[70px] animate-pulse rounded-2xl bg-cartao" />
            ))}
          </ul>
        ) : registros.isError ? (
          <ErroCarregar erro={registros.error} tentar={() => void registros.refetch()} />
        ) : doDia.length === 0 ? (
          <Vazio icone={ClipboardList} titulo={ehHoje ? 'Nada registrado hoje' : 'Nada registrado neste dia'}>
            {ehHoje ? 'Use os botões acima para registrar refeição, sono ou atividade.' : undefined}
          </Vazio>
        ) : (
          <ul className="flex flex-col gap-2">
            {doDia.map((r) => (
              <ItemRegistro
                key={r.id}
                registro={r}
                dia={dia}
                ehHoje={ehHoje}
                agora={agora}
                perfis={perfis.data}
                aoTocar={() => setAlvo({ tipo: r.tipo, registro: r })}
              />
            ))}
          </ul>
        )}
      </section>

      <FormRegistro alvo={alvo} dia={dia} aoFechar={() => setAlvo(null)} />
    </div>
  );
}
