import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Junta classes do Tailwind resolvendo conflitos ("px-2" + "px-4" → "px-4"). */
export function cn(...classes: ClassValue[]) {
  return twMerge(clsx(classes));
}
