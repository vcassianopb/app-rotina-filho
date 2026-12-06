import { useEffect, useState } from 'react';

/**
 * Acompanha a área visível da tela quando o teclado abre.
 *
 * iPhone e Android (Chrome) encolhem só a "área visível" e deixam o resto da
 * página atrás do teclado. Aqui essa área vira variáveis CSS (--vv-topo,
 * --vv-altura, --vv-base) para o chat e os painéis ficarem acima do teclado.
 * Devolve true enquanto o teclado está aberto (para esconder as abas).
 */
export function useTeclado(): boolean {
  const [aberto, setAberto] = useState(false);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const raiz = document.documentElement;

    const atualizar = () => {
      const base = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      raiz.style.setProperty('--vv-topo', `${vv.offsetTop}px`);
      raiz.style.setProperty('--vv-altura', `${vv.height}px`);
      raiz.style.setProperty('--vv-base', `${base}px`);
      setAberto(window.innerHeight - vv.height > 150);
    };

    atualizar();
    vv.addEventListener('resize', atualizar);
    vv.addEventListener('scroll', atualizar);
    return () => {
      vv.removeEventListener('resize', atualizar);
      vv.removeEventListener('scroll', atualizar);
    };
  }, []);

  return aberto;
}
