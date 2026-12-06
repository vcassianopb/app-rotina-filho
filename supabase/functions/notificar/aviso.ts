// Monta o texto da notificação a partir do que foi criado no banco.
// Sem dependências: roda na Edge Function (Deno) e nos testes (Node).

export type Aviso = { titulo: string; corpo: string; url: string; tag?: string };

type Registro = Record<string, unknown>;

/** Fuso da família (Natal/RN). */
const FUSO = 'America/Fortaleza';

const formatoHora = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, hour: '2-digit', minute: '2-digit' });
const hora = (iso: unknown) => formatoHora.format(new Date(String(iso)));

function duracao(de: unknown, ate: unknown): string {
  const min = Math.round((Date.parse(String(ate)) - Date.parse(String(de))) / 60_000);
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m}min`;
  return m === 0 ? `${h}h` : `${h}h ${m}min`;
}

const QUANTIDADE: Record<string, string> = { POUCO: 'comeu pouco', REGULAR: 'comeu bem', MUITO: 'comeu muito' };

const texto = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null);

function dataEvento(data: string): string {
  // "2026-12-11" → "sex., 11/12" (meio-dia evita virar o dia por causa do fuso)
  const d = new Date(`${data}T12:00:00Z`);
  const semana = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', timeZone: 'UTC' }).format(d);
  const [, mes, dia] = data.split('-');
  return `${semana} ${dia}/${mes}`;
}

export function montarAviso(tabela: string, r: Registro, autor: string): Aviso | null {
  if (tabela === 'mensagens') {
    const t = texto(r.texto);
    const corpo = r.foto ? (t ? `📷 ${t}` : '📷 Foto') : (t ?? '');
    return { titulo: `💬 ${autor}`, corpo, url: '/chat' };
  }

  if (tabela === 'registros') {
    const descricao = texto(r.descricao);
    if (r.tipo === 'REFEICAO') {
      const partes = [descricao ?? 'Refeição', r.quantidade ? QUANTIDADE[String(r.quantidade)] : null, `às ${hora(r.inicio)}`];
      return { titulo: '🍽️ Refeição', corpo: `${autor}: ${partes.filter(Boolean).join(' · ')}`, url: '/rotina' };
    }
    if (r.tipo === 'SONO') {
      const nome = descricao ?? 'Sono';
      const corpo = r.fim
        ? `${autor}: ${nome} das ${hora(r.inicio)} às ${hora(r.fim)} (${duracao(r.inicio, r.fim)})`
        : `${autor}: ${nome} · dormindo desde ${hora(r.inicio)}`;
      return { titulo: '🌙 Sono', corpo, url: '/rotina' };
    }
    if (r.tipo === 'ATIVIDADE') {
      return { titulo: '🧩 Atividade', corpo: `${autor}: ${descricao ?? 'Atividade'} · às ${hora(r.inicio)}`, url: '/rotina' };
    }
    return null;
  }

  if (tabela === 'eventos') {
    const quando = [dataEvento(String(r.data)), r.hora ? `às ${String(r.hora).slice(0, 5)}` : 'o dia todo'].join(' ');
    return { titulo: '📅 Agenda', corpo: `${autor} marcou: ${texto(r.titulo) ?? 'compromisso'} · ${quando}`, url: '/agenda' };
  }

  return null;
}
