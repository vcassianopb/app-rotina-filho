import { useEffect, useState } from 'react';

/** Hora atual, atualizada a cada minuto (para "há 2h", sono em andamento etc.). */
export function useAgora(intervalo = 30_000): Date {
  const [agora, setAgora] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setAgora(new Date()), intervalo);
    const aoVoltar = () => document.visibilityState === 'visible' && setAgora(new Date());
    document.addEventListener('visibilitychange', aoVoltar);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', aoVoltar);
    };
  }, [intervalo]);
  return agora;
}
