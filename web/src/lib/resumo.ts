import { hoje, inicioDoDia, somarDias, type Dia } from './datas';
import type { Registro } from './tipos';

type RegistroDia = Pick<Registro, 'tipo' | 'inicio' | 'fim'>;

/**
 * O que aparece no dia: tudo que começou nele, mais o sono que veio da noite
 * anterior e terminou (ou ainda não terminou) nele.
 */
export function registrosDoDia<R extends RegistroDia>(registros: R[], dia: Dia, agora: Date = new Date()): R[] {
  const ini = inicioDoDia(dia).getTime();
  const fimDia = inicioDoDia(somarDias(dia, 1)).getTime();
  const ehHoje = dia === hoje(agora);

  return registros.filter((r) => {
    const inicio = new Date(r.inicio).getTime();
    if (inicio >= ini && inicio < fimDia) return true;
    if (r.tipo !== 'SONO' || inicio >= ini) return false;
    return r.fim ? new Date(r.fim).getTime() > ini : ehHoje;
  });
}

export type ResumoDia = {
  refeicoes: number;
  ultimaRefeicao: string | null;
  atividades: number;
  /** Minutos dormidos dentro do dia (sono em andamento conta até agora). */
  minutosSono: number;
  sonos: number;
  /** Início do sono em andamento, se estiver dormindo agora. */
  dormindoDesde: string | null;
  /** Fim do último sono do dia. */
  acordouEm: string | null;
};

export function resumirDia(registros: RegistroDia[], dia: Dia, agora: Date = new Date()): ResumoDia {
  const ini = inicioDoDia(dia).getTime();
  const fimDia = inicioDoDia(somarDias(dia, 1)).getTime();
  const ehHoje = dia === hoje(agora);
  const doDia = registrosDoDia(registros, dia, agora);

  const maisRecente = (lista: (string | null)[]) =>
    lista.filter((x): x is string => Boolean(x)).sort((a, b) => Date.parse(b) - Date.parse(a))[0] ?? null;

  const refeicoes = doDia.filter((r) => r.tipo === 'REFEICAO');
  const sonos = doDia.filter((r) => r.tipo === 'SONO');

  let minutosSono = 0;
  for (const s of sonos) {
    const fim = s.fim ? Date.parse(s.fim) : ehHoje ? agora.getTime() : null;
    if (fim === null) continue;
    const de = Math.max(Date.parse(s.inicio), ini);
    const ate = Math.min(fim, fimDia);
    if (ate > de) minutosSono += (ate - de) / 60_000;
  }

  const emAndamento = ehHoje ? sonos.filter((s) => !s.fim && Date.parse(s.inicio) <= agora.getTime()) : [];

  return {
    refeicoes: refeicoes.length,
    ultimaRefeicao: maisRecente(refeicoes.map((r) => r.inicio)),
    atividades: doDia.filter((r) => r.tipo === 'ATIVIDADE').length,
    minutosSono: Math.round(minutosSono),
    sonos: sonos.length,
    dormindoDesde: maisRecente(emAndamento.map((s) => s.inicio)),
    acordouEm: maisRecente(sonos.map((s) => s.fim)),
  };
}
