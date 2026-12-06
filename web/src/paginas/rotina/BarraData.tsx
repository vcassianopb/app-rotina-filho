import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { dataLonga, hoje, rotuloDia, somarDias, type Dia } from '@/lib/datas';

/** ◀ Hoje ▶ — tocar no meio abre o calendário do celular. */
export function BarraData({ dia, aoMudar }: { dia: Dia; aoMudar: (dia: Dia) => void }) {
  const hojeDia = hoje();
  const ehHoje = dia === hojeDia;
  const rotulo = rotuloDia(dia, hojeDia);
  const extenso = dataLonga(dia);

  return (
    <div className="flex items-center gap-2">
      <BotaoSeta rotulo="Dia anterior" onClick={() => aoMudar(somarDias(dia, -1))}>
        <ChevronLeft className="size-5" />
      </BotaoSeta>

      <label className="relative flex min-w-0 flex-1 flex-col items-center justify-center">
        <span className="truncate text-xl font-bold tracking-tight" aria-live="polite">
          {rotulo === extenso ? extenso.split(',')[0] : rotulo}
        </span>
        <span className="truncate text-xs text-tinta-suave">
          {rotulo === extenso ? extenso.split(', ')[1] : extenso}
        </span>
        <input
          type="date"
          aria-label="Escolher dia"
          value={dia}
          max={hojeDia}
          onChange={(e) => e.target.value && aoMudar(e.target.value)}
          className="absolute inset-0 opacity-0"
        />
      </label>

      <BotaoSeta rotulo="Próximo dia" onClick={() => aoMudar(somarDias(dia, 1))} desativado={ehHoje}>
        <ChevronRight className="size-5" />
      </BotaoSeta>

      {!ehHoje && (
        <button
          type="button"
          onClick={() => aoMudar(hojeDia)}
          className="pressionar h-10 rounded-full bg-marca px-4 text-sm font-semibold text-white"
        >
          Hoje
        </button>
      )}
    </div>
  );
}

function BotaoSeta({
  rotulo,
  onClick,
  desativado,
  children,
}: {
  rotulo: string;
  onClick: () => void;
  desativado?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={desativado}
      aria-label={rotulo}
      className={cn(
        'pressionar flex size-10 shrink-0 items-center justify-center rounded-full border border-borda bg-cartao text-tinta-suave',
        'disabled:opacity-30',
      )}
    >
      {children}
    </button>
  );
}
