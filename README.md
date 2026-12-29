# Media — Plataforma de Vídeo sob Demanda

Plataforma de vídeo sob demanda na AWS com upload multipart direto para S3 via presigned URLs, transcodificação assíncrona para HLS (FFmpeg + SQS), acompanhamento de status em tempo real via SSE e streaming adaptativo via CloudFront.

## Arquitetura

- **`apps/web`:** Next.js (App Router + Route Handlers como BFF), React 19, TypeScript, Tailwind CSS v4, `hls.js`, `@tanstack/react-virtual`, `web-vitals`, i18n (`pt-BR` / `en`) e Sentry.
- **`apps/worker`:** Worker Node.js/TypeScript (SQS Lambda subscriber) com FFmpeg → HLS (`.m3u8` + `.ts`) + thumbnail no S3 e Sentry.
- **`packages/shared`:** Schemas Zod e contratos compartilhados entre web/BFF e worker.
- **`sst.config.ts`:** Infraestrutura como código na AWS com SST (`Nextjs`, `Bucket` de uploads com CORS + `ETag`, `Bucket` de mídia servido via `Router`/CloudFront, `Dynamo`, `Queue` + `DLQ` e subscriber do worker).

## Desenvolvimento (AWS via SST)

Com credenciais AWS configuradas (`aws configure`) e `ffmpeg` disponível no ambiente:

```bash
pnpm install
npx sst dev
```

O `sst dev` provisiona seu stage isolado na AWS, injeta automaticamente as variáveis dos recursos no Next.js e executa o worker de transcodificação em modo _Live Lambda_ reagindo às mensagens reais do SQS.

## Validação automatizada (sem Docker e sem AWS)

```bash
pnpm verify
```

Executa Oxlint + Oxfmt (`vp check`), typecheck (`tsc --noEmit`), testes unitários/integração/componentes (`vp test run` usando adapters em memória apenas em ambiente de teste) e build de produção.

## Variáveis de ambiente

Consulte [`.env.example`](./.env.example). Todas as variáveis dos recursos AWS (`MEDIA_UPLOADS_BUCKET`, `MEDIA_PUBLIC_BUCKET`, `MEDIA_CDN_URL`, `NEXT_PUBLIC_MEDIA_CDN_URL`, `MEDIA_TABLE_NAME`, `MEDIA_QUEUE_URL`) são injetadas automaticamente pelo `sst.config.ts`.
