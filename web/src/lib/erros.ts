/** Texto amigável para mostrar ao usuário a partir de qualquer erro. */
export function mensagemDeErro(erro: unknown): string {
  const msg =
    typeof erro === 'object' && erro !== null && 'message' in erro
      ? String((erro as { message: unknown }).message)
      : String(erro);

  if (/failed to fetch|networkerror|load failed|network request failed/i.test(msg)) {
    return 'Sem conexão com a internet. Verifique a rede e tente de novo.';
  }
  if (/invalid login credentials/i.test(msg)) {
    return 'E-mail ou senha incorretos.';
  }
  if (/jwt expired|invalid jwt|refresh token/i.test(msg)) {
    return 'Sua sessão expirou. Entre de novo.';
  }
  if (/password should be at least/i.test(msg)) {
    return 'A senha precisa ter pelo menos 8 caracteres.';
  }
  if (/same.*password|different from the old/i.test(msg)) {
    return 'A nova senha precisa ser diferente da atual.';
  }
  if (/fim_depois_do_inicio/i.test(msg)) {
    return 'A hora de acordar precisa ser depois da hora de dormir.';
  }
  if (/sono_de_ate_24h/i.test(msg)) {
    return 'Um sono não pode passar de 24 horas.';
  }
  if (/row-level security|permission denied/i.test(msg)) {
    return 'Sua conta não tem acesso a esses dados.';
  }
  return msg || 'Algo deu errado. Tente de novo.';
}
