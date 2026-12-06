import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const PASTA_MIGRACOES = join(import.meta.dirname, '..', 'migrations');
const SIMULADO = readFileSync(join(import.meta.dirname, 'supabase_simulado.sql'), 'utf8');

export const USUARIOS = {
  pai: '00000000-0000-4000-8000-00000000000a',
  mae: '00000000-0000-4000-8000-00000000000b',
  /** Tem login, mas o perfil foi apagado: não é da família. */
  estranho: '00000000-0000-4000-8000-00000000000c',
} as const;

type Linha = Record<string, any>;

let modelo: Promise<PGlite> | undefined;

async function criarModelo(): Promise<PGlite> {
  const pg = await PGlite.create();
  await pg.exec(SIMULADO);

  const migracoes = readdirSync(PASTA_MIGRACOES).filter((f) => f.endsWith('.sql')).sort();
  for (const arquivo of migracoes) {
    try {
      await pg.exec(readFileSync(join(PASTA_MIGRACOES, arquivo), 'utf8'));
    } catch (e) {
      throw new Error(`Falha ao aplicar ${arquivo}: ${(e as Error).message}`);
    }
  }

  await pg.query(
    `insert into auth.users (id, email, raw_user_meta_data) values
       ($1, 'pai@familia.test', '{"nome": "Pai"}'),
       ($2, 'mae@familia.test', '{"nome": "Mãe"}'),
       ($3, 'estranho@outro.test', '{}')`,
    [USUARIOS.pai, USUARIOS.mae, USUARIOS.estranho],
  );
  await pg.query(`delete from public.perfis where id = $1`, [USUARIOS.estranho]);
  return pg;
}

/** Banco novo, já migrado, com os usuários de teste. */
export async function novoBanco(): Promise<Banco> {
  modelo ??= criarModelo();
  return new Banco(await (await modelo).clone());
}

export class Banco {
  constructor(readonly pg: PGlite) {}

  /** SQL como superusuário (prepara cenários, confere resultados). */
  async sql(texto: string, params: unknown[] = []): Promise<Linha[]> {
    return (await this.pg.query<Linha>(texto, params)).rows;
  }

  /** SQL como o app faria: papel authenticated (ou anon) com o JWT do usuário. */
  async como(usuario: string | null, texto: string, params: unknown[] = []): Promise<Linha[]> {
    return this.pg.transaction(async (tx) => {
      const claims = usuario ? JSON.stringify({ sub: usuario, role: 'authenticated' }) : '';
      await tx.query(`select set_config('request.jwt.claims', $1, true)`, [claims]);
      await tx.exec(usuario ? 'set local role authenticated' : 'set local role anon');
      return (await tx.query<Linha>(texto, params)).rows;
    });
  }

  /** Cria um registro como o usuário (padrão: Pai). */
  async registro(extra: Record<string, unknown> = {}, usuario: string = USUARIOS.pai) {
    const dados = { tipo: 'REFEICAO', inicio: '2026-12-06T12:00:00-03:00', ...extra };
    const colunas = Object.keys(dados);
    const [linha] = await this.como(
      usuario,
      `insert into public.registros (${colunas.join(', ')})
       values (${colunas.map((_, i) => `$${i + 1}`).join(', ')}) returning *`,
      Object.values(dados),
    );
    return linha;
  }
}
