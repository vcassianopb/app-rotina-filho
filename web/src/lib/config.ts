/** Nome que aparece no topo do app (web/.env.production → VITE_NOME_CRIANCA). */
export const NOME_CRIANCA = (import.meta.env.VITE_NOME_CRIANCA as string | undefined)?.trim() || 'Rotina do Bebê';
