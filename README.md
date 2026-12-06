# Rotina do Filho

App da família para acompanhar a rotina do bebê, feito para usar no celular
(iPhone e Android), instalado na tela inicial.

- **Rotina:** refeição (o que e quanto comeu), sono (soneca ou noite, com
  "ainda está dormindo") e atividades, numa linha do tempo por dia, com o
  resumo do dia no topo.
- **Agenda:** consultas, vacinas e compromissos, com ou sem hora.
- **Conversa:** recados entre Pai e Mãe.
- Os dois celulares se atualizam na hora; mensagem nova avisa no topo e conta
  na aba. Segue o modo claro/escuro do aparelho.
- **Fotos** na Conversa (reduzidas no celular, bucket privado `fotos`).
- **Notificações** no celular (Web Push): registro, compromisso ou mensagem
  nova avisa o outro. No iPhone, só pelo app da Tela de Início.

## Como funciona

| Parte | Onde |
| --- | --- |
| App (React + Vite + Tailwind, PWA) | `web/` |
| Banco, regras de acesso e tempo real | Supabase, projeto `rotina-filho` (São Paulo) — `supabase/migrations/` |
| Site | Cloudflare Workers (arquivos estáticos, plano gratuito) — `wrangler.jsonc` |

Cada pessoa tem o próprio login (e-mail e senha). O cadastro público fica
desligado: contas novas só pelo painel do Supabase (Authentication → Add user,
com `{"nome": "Pai"}` em *User metadata*). Quem não tem perfil não vê nada —
ver `supabase/migrations/*_seguranca.sql`.

## Notificações

Gatilho `avisar_celulares` (pg_net) → Edge Function `notificar`
(`supabase/functions/notificar`) → Web Push para os celulares em
`assinaturas_push` de quem não criou. Segredos: `VAPID_PUBLICA`,
`VAPID_PRIVADA` e `NOTIFICAR_SEGREDO` nos secrets das Edge Functions;
`notificar_url` e `notificar_segredo` no Vault. As respostas da função ficam
em `net._http_response` (`{"enviados": n, "falhas": [...]}`).

Publicar a função: `npx supabase functions deploy notificar --no-verify-jwt --use-api`.

## Desenvolvimento

Node 24 (`nvm use 24`).

```bash
npm install
npm run dev        # app em http://localhost:5173 (usa o banco de produção)
npm test           # regras do banco (PGlite) + datas/resumo
npm run deploy     # gera o app e publica no Cloudflare
```

Mudanças no banco: crie um arquivo novo em `supabase/migrations/`, rode
`npm run test:db` e aplique com `npx supabase db push --remote`. Depois
atualize os tipos com `npm run tipos -w web`.

O nome que aparece no topo fica em `web/.env.production` (`VITE_NOME_CRIANCA`).
