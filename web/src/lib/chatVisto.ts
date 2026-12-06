import { useSyncExternalStore } from 'react';

/** Até quando o chat já foi lido neste celular (para o contador de não lidas). */
const CHAVE = 'chat-visto-em';
const ouvintes = new Set<() => void>();

function ler(): string {
  try {
    return localStorage.getItem(CHAVE) ?? '';
  } catch {
    return '';
  }
}

export function marcarChatVisto(ate: string) {
  if (ate <= ler()) return;
  try {
    localStorage.setItem(CHAVE, ate);
  } catch {
    // Modo privado sem armazenamento: o contador só não fica salvo.
  }
  ouvintes.forEach((f) => f());
}

export function useChatVistoEm(): string {
  return useSyncExternalStore(
    (f) => {
      ouvintes.add(f);
      return () => ouvintes.delete(f);
    },
    ler,
  );
}
