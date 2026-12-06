import { KeyRound, LogOut } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { useAutenticacao } from '@/auth/Autenticacao';
import { OpcaoNotificacoes } from '@/componentes/Notificacoes';
import { Botao } from '@/componentes/ui/Botao';
import { Campo } from '@/componentes/ui/Campo';
import { Confirmacao } from '@/componentes/ui/Confirmacao';
import { Dialogo } from '@/componentes/ui/Dialogo';
import { mensagemDeErro } from '@/lib/erros';
import { supabase } from '@/lib/supabase';

export function Avatar({ nome, className = 'size-9 text-sm' }: { nome: string; className?: string }) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full bg-marca font-bold text-white ${className}`}
      aria-hidden
    >
      {nome.trim().charAt(0).toUpperCase()}
    </span>
  );
}

/** Botão com a inicial no topo: mostra quem está usando, troca a senha e sai. */
export function MenuConta() {
  const { perfil, sessao, sair } = useAutenticacao();
  const [aberto, setAberto] = useState(false);
  const [trocando, setTrocando] = useState(false);
  const [confirmarSaida, setConfirmarSaida] = useState(false);
  const nome = perfil?.nome ?? '';

  return (
    <>
      <button
        type="button"
        onClick={() => setAberto(true)}
        className="pressionar rounded-full"
        aria-label={`Conta de ${nome}`}
      >
        <Avatar nome={nome} />
      </button>

      <Dialogo
        aberto={aberto}
        aoMudar={(a) => {
          setAberto(a);
          if (!a) setTrocando(false);
        }}
        titulo={nome}
        descricao={sessao?.user.email}
        icone={<Avatar nome={nome} className="size-11 text-lg" />}
      >
        {trocando ? (
          <TrocarSenha
            aoTerminar={() => {
              setTrocando(false);
              setAberto(false);
            }}
          />
        ) : (
          <div className="mt-6 flex flex-col gap-2">
            <OpcaoNotificacoes />
            <div className="h-2" />
            <Botao variante="secundario" className="justify-start" onClick={() => setTrocando(true)}>
              <KeyRound className="size-5 text-tinta-suave" aria-hidden />
              Trocar senha
            </Botao>
            <Botao variante="perigoSuave" className="justify-start" onClick={() => setConfirmarSaida(true)}>
              <LogOut className="size-5" aria-hidden />
              Sair deste celular
            </Botao>
            <p className="mt-2 text-center text-[11px] text-tinta-suave/70">Versão de {__VERSAO__}</p>
          </div>
        )}
      </Dialogo>

      <Confirmacao
        aberto={confirmarSaida}
        aoMudar={setConfirmarSaida}
        titulo="Sair deste celular?"
        mensagem="Para usar de novo, vai precisar do e-mail e da senha."
        textoConfirmar="Sair"
        variante="perigo"
        aoConfirmar={() => {
          setConfirmarSaida(false);
          setAberto(false);
          void sair();
        }}
      />
    </>
  );
}

function TrocarSenha({ aoTerminar }: { aoTerminar: () => void }) {
  const [senha, setSenha] = useState('');
  const [repetir, setRepetir] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const curta = senha.length > 0 && senha.length < 8;
  const diferente = repetir.length > 0 && repetir !== senha;

  async function salvar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setSalvando(true);
    const { error } = await supabase.auth.updateUser({ password: senha });
    setSalvando(false);
    if (error) {
      setErro(mensagemDeErro(error));
      return;
    }
    toast.success('Senha trocada');
    aoTerminar();
  }

  return (
    <form onSubmit={salvar} className="mt-6 flex flex-col gap-4" noValidate>
      <Campo
        rotulo="Nova senha"
        type="password"
        autoComplete="new-password"
        value={senha}
        onChange={(e) => setSenha(e.target.value)}
        erro={curta ? 'Pelo menos 8 caracteres.' : undefined}
      />
      <Campo
        rotulo="Repita a nova senha"
        type="password"
        autoComplete="new-password"
        value={repetir}
        onChange={(e) => setRepetir(e.target.value)}
        erro={diferente ? 'As senhas não são iguais.' : undefined}
      />
      {erro && (
        <p role="alert" className="rounded-xl bg-perigo-clara px-3.5 py-2.5 text-sm text-perigo">
          {erro}
        </p>
      )}
      <Botao type="submit" carregando={salvando} disabled={senha.length < 8 || senha !== repetir}>
        Salvar nova senha
      </Botao>
    </form>
  );
}
