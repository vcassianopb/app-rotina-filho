import { useId, type ComponentProps, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export const ESTILO_ENTRADA =
  'w-full rounded-xl border border-borda bg-cartao px-3.5 text-tinta placeholder:text-tinta-suave/60 ' +
  'transition-colors focus:border-marca focus:outline-none focus:ring-2 focus:ring-marca/25 ' +
  'aria-invalid:border-perigo aria-invalid:ring-perigo/20';

type Moldura = {
  rotulo: string;
  dica?: ReactNode;
  erro?: string;
  className?: string;
};

function MolduraCampo({ id, rotulo, dica, erro, className, children }: Moldura & { id: string; children: ReactNode }) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-sm font-medium text-tinta-suave">
        {rotulo}
      </label>
      {children}
      {erro ? (
        <p id={`${id}-msg`} className="text-sm text-perigo">
          {erro}
        </p>
      ) : (
        dica && (
          <p id={`${id}-msg`} className="text-xs text-tinta-suave">
            {dica}
          </p>
        )
      )}
    </div>
  );
}

type PropsCampo = Moldura & Omit<ComponentProps<'input'>, 'className'>;

export function Campo({ rotulo, dica, erro, className, id, type, ...entrada }: PropsCampo) {
  const automatico = useId();
  const idCampo = id ?? automatico;
  return (
    <MolduraCampo id={idCampo} {...{ rotulo, dica, erro, className }}>
      <input
        id={idCampo}
        type={type}
        aria-invalid={erro ? true : undefined}
        aria-describedby={erro || dica ? `${idCampo}-msg` : undefined}
        className={cn(
          ESTILO_ENTRADA,
          'h-12',
          // Data e hora nativas: centraliza o texto no iPhone e no Android
          (type === 'time' || type === 'date') && 'appearance-none text-left [&::-webkit-date-and-time-value]:text-left',
        )}
        {...entrada}
      />
    </MolduraCampo>
  );
}

type PropsArea = Moldura & Omit<ComponentProps<'textarea'>, 'className'>;

export function CampoTexto({ rotulo, dica, erro, className, id, ...entrada }: PropsArea) {
  const automatico = useId();
  const idCampo = id ?? automatico;
  return (
    <MolduraCampo id={idCampo} {...{ rotulo, dica, erro, className }}>
      <textarea
        id={idCampo}
        aria-invalid={erro ? true : undefined}
        aria-describedby={erro || dica ? `${idCampo}-msg` : undefined}
        className={cn(ESTILO_ENTRADA, 'min-h-[5rem] resize-none py-3')}
        {...entrada}
      />
    </MolduraCampo>
  );
}
