import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

export function Vazio({ icone: Icone, titulo, children }: { icone: LucideIcon; titulo: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-marca-clara text-marca">
        <Icone className="size-7" aria-hidden />
      </span>
      <p className="mt-4 font-semibold">{titulo}</p>
      {children && <p className="mt-1 text-sm text-tinta-suave">{children}</p>}
    </div>
  );
}
