// Edge Function "notificar": chamada pelo banco (gatilho avisar_celulares)
// quando entra registro, compromisso ou mensagem. Avisa os celulares de quem
// NÃO criou. Celular que desinstalou o app é tirado da lista.
import { createClient } from 'npm:@supabase/supabase-js@2.117.2';
import webpush from 'npm:web-push@3.6.7';
import { montarAviso } from './aviso.ts';

const SEGREDO = Deno.env.get('NOTIFICAR_SEGREDO');
webpush.setVapidDetails(
  'https://rotina-filho.victor-cassianobandeira.workers.dev',
  Deno.env.get('VAPID_PUBLICA')!,
  Deno.env.get('VAPID_PRIVADA')!,
);

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false },
});

Deno.serve(async (req) => {
  if (!SEGREDO || req.headers.get('x-segredo') !== SEGREDO) {
    return new Response('não autorizado', { status: 401 });
  }

  const { tabela, registro } = await req.json();
  const autorId: string | null = tabela === 'mensagens' ? registro.autor : registro.criado_por;
  if (!autorId) return Response.json({ enviados: 0 });

  // Contas de teste (e-mail @….invalid) nunca notificam os celulares da família.
  const { data: usuario } = await db.auth.admin.getUserById(autorId);
  if (usuario.user?.email?.endsWith('.invalid')) return Response.json({ enviados: 0, teste: true });

  const { data: autor } = await db.from('perfis').select('nome').eq('id', autorId).maybeSingle();
  const aviso = montarAviso(tabela, registro, autor?.nome ?? 'Alguém');
  if (!aviso) return Response.json({ enviados: 0 });

  const { data: assinaturas, error } = await db
    .from('assinaturas_push')
    .select('id, endpoint, p256dh, auth')
    .neq('perfil_id', autorId);
  if (error) {
    console.error('assinaturas', error);
    return new Response('erro', { status: 500 });
  }

  let enviados = 0;
  const falhas: (number | string)[] = [];
  await Promise.all(
    (assinaturas ?? []).map(async (a) => {
      try {
        await webpush.sendNotification(
          { endpoint: a.endpoint, keys: { p256dh: a.p256dh, auth: a.auth } },
          JSON.stringify(aviso),
          { TTL: 24 * 60 * 60, urgency: 'high' },
        );
        enviados++;
      } catch (e) {
        const status = (e as { statusCode?: number }).statusCode;
        falhas.push(status ?? (e as Error).message);
        if (status === 404 || status === 410) {
          await db.from('assinaturas_push').delete().eq('id', a.id);
        } else {
          console.error('push', status, (e as Error).message);
        }
      }
    }),
  );

  // A resposta fica registrada em net._http_response (útil para conferir).
  return Response.json({ enviados, falhas });
});
