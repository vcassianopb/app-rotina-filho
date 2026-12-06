import { cn } from '@/lib/cn';

/** Liga/desliga (estilo iOS) com o texto ao lado. */
export function Interruptor({
  rotulo,
  ligado,
  aoMudar,
}: {
  rotulo: string;
  ligado: boolean;
  aoMudar: (ligado: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ligado}
      onClick={() => aoMudar(!ligado)}
      className="flex h-12 w-full items-center justify-between gap-3 rounded-xl border border-borda bg-cartao px-3.5 text-left"
    >
      <span className="text-[15px] font-medium">{rotulo}</span>
      <span
        className={cn(
          'relative h-7 w-12 shrink-0 rounded-full transition-colors',
          ligado ? 'bg-marca' : 'bg-borda',
        )}
        aria-hidden
      >
        <span
          className={cn(
            'absolute top-0.5 left-0.5 size-6 rounded-full bg-white shadow transition-transform',
            ligado && 'translate-x-5',
          )}
        />
      </span>
    </button>
  );
}
