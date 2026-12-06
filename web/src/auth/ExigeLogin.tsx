import { ShieldOff, WifiOff } from 'lucide-react';
import type { ReactNode } from 'react';
import { Navigate } from 'react-router';
import { TelaCarregando } from '@/componentes/TelaCarregando';
import { Botao } from '@/componentes/ui/Botao';
import { mensagemDeErro } from '@/lib/erros';
import { useAutenticacao } from './Autenticacao';

export function ExigeLogin({ children }: { children: ReactNode }) {
  const { carregando, sessao, perfil, erroPerfil, recarregarPerfil, sair } = useAutenticacao();

  if (carregando) return <TelaCarregando />;
  if (!sessao) return <Navigate to="/login" replace />;

  if (erroPerfil) {
    return (
      <Aviso icone={<WifiOff className="mx-auto size-10 text-tinta-suave" aria-hidden />} titulo="Não foi possível conectar">
        <p className="mt-2 text-sm text-tinta-suave">{mensagemDeErro(erroPerfil)}</p>
        <Botao className="mt-6" onClick={recarregarPerfil}>
          Tentar de novo
        </Botao>
      </Aviso>
    );
  }

  if (!perfil) {
    return (
      <Aviso icone={<ShieldOff className="mx-auto size-10 text-perigo" aria-hidden />} titulo="Conta sem acesso">
        <p className="mt-2 text-sm text-tinta-suave">Esta conta não faz parte da família no app.</p>
        <Botao variante="secundario" className="mt-6" onClick={sair}>
          Sair
        </Botao>
      </Aviso>
    );
  }

  return children;
}

function Aviso({ icone, titulo, children }: { icone: ReactNode; titulo: string; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh items-center justify-center p-6">
      <div className="max-w-sm text-center">
        {icone}
        <h1 className="mt-4 text-lg font-semibold">{titulo}</h1>
        {children}
      </div>
    </div>
  );
}
