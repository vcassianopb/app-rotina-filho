import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export function Cartao({ className, ...resto }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('rounded-2xl border border-borda bg-cartao shadow-[0_1px_2px_rgb(0_0_0/0.04)]', className)}
      {...resto}
    />
  );
}
