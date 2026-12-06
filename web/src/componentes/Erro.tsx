import { WifiOff } from 'lucide-react';
import { mensagemDeErro } from '@/lib/erros';
import { Botao } from './ui/Botao';

export function ErroCarregar({ erro, tentar }: { erro: unknown; tentar: () => void }) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      <WifiOff className="size-9 text-tinta-suave" aria-hidden />
      <p className="mt-3 font-semibold">Não foi possível carregar</p>
      <p className="mt-1 text-sm text-tinta-suave">{mensagemDeErro(erro)}</p>
      <Botao variante="secundario" className="mt-5" onClick={tentar}>
        Tentar de novo
      </Botao>
    </div>
  );
}
