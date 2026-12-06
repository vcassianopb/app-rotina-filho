import { LoaderCircle } from 'lucide-react';

export function TelaCarregando() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-5">
      <img src="/simbolo.svg" alt="" className="size-16 rounded-2xl" />
      <LoaderCircle className="size-5 animate-spin text-marca" aria-label="Carregando" />
    </div>
  );
}
