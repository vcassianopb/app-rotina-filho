import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { useAutenticacao } from '@/auth/Autenticacao';
import { Botao } from '@/componentes/ui/Botao';
import { Campo } from '@/componentes/ui/Campo';
import { NOME_CRIANCA } from '@/lib/config';
import { mensagemDeErro } from '@/lib/erros';
import { supabase } from '@/lib/supabase';

export function PaginaLogin() {
  const { sessao, carregando } = useAutenticacao();
  const navegar = useNavigate();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [entrando, setEntrando] = useState(false);

  if (!carregando && sessao) return <Navigate to="/" replace />;

  async function entrar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setEntrando(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: senha });
    setEntrando(false);
    if (error) {
      setErro(mensagemDeErro(error));
      return;
    }
    navegar('/', { replace: true });
  }

  return (
    <main className="flex min-h-dvh flex-col justify-center px-6 pt-[env(safe-area-inset-top)] pb-[calc(2rem+env(safe-area-inset-bottom))]">
      <div className="mx-auto w-full max-w-sm">
        <img src="/simbolo.svg" alt="" className="size-20 rounded-[1.4rem] shadow-lg shadow-marca/20" />
        <h1 className="mt-6 text-3xl font-bold tracking-tight">{NOME_CRIANCA}</h1>
        <p className="mt-1 text-tinta-suave">Rotina, agenda e conversa da família.</p>

        <form onSubmit={entrar} className="mt-8 flex flex-col gap-4" noValidate>
          <Campo
            rotulo="E-mail"
            type="email"
            autoComplete="username"
            inputMode="email"
            autoCapitalize="none"
            autoCorrect="off"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <Campo
            rotulo="Senha"
            type="password"
            autoComplete="current-password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            required
          />
          {erro && (
            <p role="alert" className="rounded-xl bg-perigo-clara px-3.5 py-2.5 text-sm text-perigo">
              {erro}
            </p>
          )}
          <Botao type="submit" tamanho="grande" carregando={entrando} disabled={!email || !senha} className="mt-2">
            Entrar
          </Botao>
        </form>
        <p className="mt-6 text-center text-xs text-tinta-suave">Você só precisa entrar uma vez neste celular.</p>
      </div>
    </main>
  );
}
