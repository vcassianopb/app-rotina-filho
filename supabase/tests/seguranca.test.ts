import { describe, expect, it } from 'vitest';
import { novoBanco, USUARIOS } from './banco';

describe('perfis', () => {
  it('nasce sozinho ao cadastrar o usuário, com o nome do cadastro', async () => {
    const db = await novoBanco();
    const perfis = await db.sql('select id, nome from public.perfis order by nome');
    expect(perfis).toEqual([
      { id: USUARIOS.mae, nome: 'Mãe' },
      { id: USUARIOS.pai, nome: 'Pai' },
    ]);
  });

  it('sem nome no cadastro, usa o começo do e-mail', async () => {
    const db = await novoBanco();
    await db.sql(`insert into auth.users (email) values ('vovo@familia.test')`);
    const [p] = await db.sql(`select nome from public.perfis where nome = 'vovo'`);
    expect(p).toBeDefined();
  });
});

describe('quem não é da família não vê nada', () => {
  it('sem login não lê nem grava', async () => {
    const db = await novoBanco();
    await db.registro();
    for (const tabela of ['perfis', 'registros', 'eventos', 'mensagens']) {
      await expect(db.como(null, `select * from public.${tabela}`)).rejects.toThrow(/permission denied/);
    }
    await expect(
      db.como(null, `insert into public.mensagens (texto) values ('oi')`),
    ).rejects.toThrow(/permission denied/);
  });

  it('logado mas sem perfil: listas vazias e não grava', async () => {
    const db = await novoBanco();
    await db.registro();
    await db.como(USUARIOS.pai, `insert into public.mensagens (texto) values ('oi')`);
    await db.como(USUARIOS.pai, `insert into public.eventos (titulo, data) values ('Vacina', '2026-12-10')`);

    for (const tabela of ['perfis', 'registros', 'eventos', 'mensagens']) {
      expect(await db.como(USUARIOS.estranho, `select * from public.${tabela}`)).toEqual([]);
    }
    await expect(db.registro({}, USUARIOS.estranho)).rejects.toThrow(/row-level security/);
    await expect(
      db.como(USUARIOS.estranho, `insert into public.mensagens (texto) values ('oi')`),
    ).rejects.toThrow(/row-level security/);

    const apagados = await db.como(USUARIOS.estranho, `delete from public.registros returning id`);
    expect(apagados).toEqual([]);
  });
});

describe('Pai e Mãe', () => {
  it('veem o que o outro registrou, mas só quem criou edita ou exclui', async () => {
    const db = await novoBanco();
    const r = await db.registro({ descricao: 'Papinha', quantidade: 'POUCO' });
    expect(r.criado_por).toBe(USUARIOS.pai);
    expect(await db.como(USUARIOS.mae, `select id from public.registros`)).toHaveLength(1);

    // Mãe não altera nem apaga o registro do Pai
    const alterados = await db.como(
      USUARIOS.mae,
      `update public.registros set quantidade = 'MUITO' where id = $1 returning id`,
      [r.id],
    );
    expect(alterados).toEqual([]);
    expect(await db.como(USUARIOS.mae, `delete from public.registros where id = $1 returning id`, [r.id])).toEqual([]);
    const [intacto] = await db.sql(`select quantidade from public.registros where id = $1`, [r.id]);
    expect(intacto.quantidade).toBe('POUCO');

    // Pai altera o próprio; não consegue passar o registro para o nome da Mãe
    const [editado] = await db.como(
      USUARIOS.pai,
      `update public.registros set quantidade = 'MUITO', criado_por = $2 where id = $1 returning *`,
      [r.id, USUARIOS.mae],
    );
    expect(editado.quantidade).toBe('MUITO');
    expect(editado.criado_por).toBe(USUARIOS.pai);
    expect(editado.alterado_por).toBe(USUARIOS.pai);
    expect(editado.atualizado_em).not.toBeNull();

    expect(await db.como(USUARIOS.pai, `delete from public.registros where id = $1 returning id`, [r.id])).toHaveLength(1);
  });

  it('agenda: só quem marcou edita ou exclui o compromisso', async () => {
    const db = await novoBanco();
    const [e] = await db.como(
      USUARIOS.mae,
      `insert into public.eventos (titulo, data) values ('Pediatra', '2026-12-11') returning id`,
    );
    expect(
      await db.como(USUARIOS.pai, `update public.eventos set titulo = 'Outro' where id = $1 returning id`, [e.id]),
    ).toEqual([]);
    expect(await db.como(USUARIOS.pai, `delete from public.eventos where id = $1 returning id`, [e.id])).toEqual([]);
    expect(
      await db.como(USUARIOS.mae, `update public.eventos set titulo = 'Pediatra 10h' where id = $1 returning id`, [e.id]),
    ).toHaveLength(1);
    expect(await db.como(USUARIOS.mae, `delete from public.eventos where id = $1 returning id`, [e.id])).toHaveLength(1);
  });

  it('não registram em nome do outro', async () => {
    const db = await novoBanco();
    await expect(db.registro({ criado_por: USUARIOS.mae }, USUARIOS.pai)).rejects.toThrow(/row-level security/);
    await expect(
      db.como(USUARIOS.pai, `insert into public.mensagens (texto, autor) values ('oi', $1)`, [USUARIOS.mae]),
    ).rejects.toThrow(/row-level security/);
  });

  it('mensagem não pode ser alterada nem apagada', async () => {
    const db = await novoBanco();
    await db.como(USUARIOS.pai, `insert into public.mensagens (texto) values ('oi')`);
    await expect(db.como(USUARIOS.pai, `update public.mensagens set texto = 'tchau'`)).rejects.toThrow(
      /permission denied/,
    );
    await expect(db.como(USUARIOS.pai, `delete from public.mensagens`)).rejects.toThrow(/permission denied/);
  });

  it('não chamam as funções internas pela API', async () => {
    const db = await novoBanco();
    await expect(db.como(USUARIOS.pai, `select public.anotar_alteracao()`)).rejects.toThrow();
    const [r] = await db.como(USUARIOS.pai, `select public.eh_da_familia() as ok`);
    expect(r.ok).toBe(true);
  });
});

describe('regras dos registros', () => {
  it('quantidade só em refeição; fim só em sono', async () => {
    const db = await novoBanco();
    await expect(db.registro({ tipo: 'SONO', quantidade: 'POUCO' })).rejects.toThrow(/quantidade_so_em_refeicao/);
    await expect(db.registro({ tipo: 'ATIVIDADE', fim: '2026-12-06T13:00:00-03:00' })).rejects.toThrow(
      /fim_so_em_sono/,
    );
  });

  it('sono atravessa a meia-noite, mas acaba depois de começar e dura até 24h', async () => {
    const db = await novoBanco();
    const noite = await db.registro({
      tipo: 'SONO',
      inicio: '2026-12-05T21:00:00-03:00',
      fim: '2026-12-06T06:30:00-03:00',
    });
    expect(noite.id).toBeDefined();
    await expect(
      db.registro({ tipo: 'SONO', inicio: '2026-12-06T21:00:00-03:00', fim: '2026-12-06T06:00:00-03:00' }),
    ).rejects.toThrow(/fim_depois_do_inicio/);
    await expect(
      db.registro({ tipo: 'SONO', inicio: '2026-12-04T21:00:00-03:00', fim: '2026-12-06T06:00:00-03:00' }),
    ).rejects.toThrow(/sono_de_ate_24h/);
  });

  it('sono sem fim = ainda dormindo', async () => {
    const db = await novoBanco();
    const r = await db.registro({ tipo: 'SONO', descricao: 'Soneca' });
    expect(r.fim).toBeNull();
  });
});

describe('agenda', () => {
  it('evento sem hora é do dia todo; título vazio não entra', async () => {
    const db = await novoBanco();
    const [e] = await db.como(
      USUARIOS.mae,
      `insert into public.eventos (titulo, data) values ('Aniversário da vovó', '2026-12-20') returning *`,
    );
    expect(e.hora).toBeNull();
    expect(e.criado_por).toBe(USUARIOS.mae);
    await expect(
      db.como(USUARIOS.mae, `insert into public.eventos (titulo, data) values ('   ', '2026-12-20')`),
    ).rejects.toThrow(/check/);
  });
});

describe('fotos na conversa', () => {
  const foto = (dono: string) => `${dono}/abc.jpg`;

  it('mensagem só com foto, ou com foto e legenda; vazia não entra', async () => {
    const db = await novoBanco();
    const [m] = await db.como(
      USUARIOS.mae,
      `insert into public.mensagens (foto, foto_largura, foto_altura) values ($1, 1200, 1600) returning *`,
      [foto(USUARIOS.mae)],
    );
    expect(m.texto).toBeNull();
    await db.como(USUARIOS.mae, `insert into public.mensagens (texto, foto) values ('Olha ele!', $1)`, [
      foto(USUARIOS.mae),
    ]);
    await expect(db.como(USUARIOS.mae, `insert into public.mensagens (texto) values (null)`)).rejects.toThrow(
      /texto_ou_foto/,
    );
    await expect(db.como(USUARIOS.mae, `insert into public.mensagens (texto) values ('  ')`)).rejects.toThrow(
      /texto_valido/,
    );
  });

  it('não aponta para foto da pasta do outro', async () => {
    const db = await novoBanco();
    await expect(
      db.como(USUARIOS.pai, `insert into public.mensagens (foto) values ($1)`, [foto(USUARIOS.mae)]),
    ).rejects.toThrow(/row-level security/);
  });

  it('arquivos: família envia na própria pasta e vê tudo; estranho não', async () => {
    const db = await novoBanco();
    await db.como(USUARIOS.pai, `insert into storage.objects (bucket_id, name) values ('fotos', $1)`, [
      foto(USUARIOS.pai),
    ]);
    await expect(
      db.como(USUARIOS.pai, `insert into storage.objects (bucket_id, name) values ('fotos', $1)`, [
        foto(USUARIOS.mae),
      ]),
    ).rejects.toThrow(/row-level security/);
    await expect(
      db.como(USUARIOS.estranho, `insert into storage.objects (bucket_id, name) values ('fotos', $1)`, [
        foto(USUARIOS.estranho),
      ]),
    ).rejects.toThrow(/row-level security/);

    expect(await db.como(USUARIOS.mae, `select name from storage.objects`)).toHaveLength(1);
    expect(await db.como(USUARIOS.estranho, `select name from storage.objects`)).toEqual([]);
    expect(await db.como(null, `select name from storage.objects`)).toEqual([]);

    // Ninguém apaga nem troca foto pela API
    expect(await db.como(USUARIOS.pai, `delete from storage.objects returning id`)).toEqual([]);
    expect(await db.como(USUARIOS.pai, `update storage.objects set name = 'x' returning id`)).toEqual([]);
  });

  it('o bucket é privado e só aceita imagem até 5 MB', async () => {
    const db = await novoBanco();
    const [b] = await db.sql(`select * from storage.buckets where id = 'fotos'`);
    expect(b.public).toBe(false);
    expect(Number(b.file_size_limit)).toBe(5 * 1024 * 1024);
    expect(b.allowed_mime_types).toContain('image/jpeg');
  });
});

describe('notificações', () => {
  const aparelho = (endpoint: string) => ({
    p_endpoint: endpoint,
    p_p256dh: 'chave',
    p_auth: 'segredo',
    p_aparelho: 'iPhone',
  });
  const registrar = (db: Awaited<ReturnType<typeof novoBanco>>, usuario: string, endpoint: string) =>
    db.como(usuario, `select public.registrar_aparelho($1, $2, $3, $4)`, Object.values(aparelho(endpoint)));

  it('cada um registra o próprio celular e só vê os seus', async () => {
    const db = await novoBanco();
    await registrar(db, USUARIOS.pai, 'https://push/pai');
    await registrar(db, USUARIOS.mae, 'https://push/mae');
    const doPai = await db.como(USUARIOS.pai, `select endpoint, perfil_id from public.assinaturas_push`);
    expect(doPai).toEqual([{ endpoint: 'https://push/pai', perfil_id: USUARIOS.pai }]);
    await expect(
      db.como(USUARIOS.pai, `insert into public.assinaturas_push (perfil_id, endpoint, p256dh, auth) values ($1, 'x', 'a', 'b')`, [
        USUARIOS.mae,
      ]),
    ).rejects.toThrow(/permission denied/);
  });

  it('mesmo celular com outro login passa a ser de quem entrou; registrar de novo não duplica', async () => {
    const db = await novoBanco();
    await registrar(db, USUARIOS.pai, 'https://push/celular');
    await registrar(db, USUARIOS.pai, 'https://push/celular');
    await registrar(db, USUARIOS.mae, 'https://push/celular');
    const todos = await db.sql(`select perfil_id from public.assinaturas_push`);
    expect(todos).toEqual([{ perfil_id: USUARIOS.mae }]);
  });

  it('remover só tira o próprio; quem não é da família não registra', async () => {
    const db = await novoBanco();
    await registrar(db, USUARIOS.mae, 'https://push/mae');
    await db.como(USUARIOS.pai, `select public.remover_aparelho('https://push/mae')`);
    expect(await db.sql(`select * from public.assinaturas_push`)).toHaveLength(1);
    await db.como(USUARIOS.mae, `select public.remover_aparelho('https://push/mae')`);
    expect(await db.sql(`select * from public.assinaturas_push`)).toHaveLength(0);
    await expect(registrar(db, USUARIOS.estranho, 'https://push/x')).rejects.toThrow(/não tem acesso/);
    await expect(registrar(db, null as unknown as string, 'https://push/x')).rejects.toThrow(/permission denied/);
  });

  it('sem pg_net/Vault o aviso não atrapalha salvar', async () => {
    const db = await novoBanco();
    const r = await db.registro();
    expect(r.id).toBeDefined();
    await db.como(USUARIOS.pai, `insert into public.mensagens (texto) values ('oi')`);
  });
});
