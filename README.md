# Media

Plataforma de vídeo sob demanda na AWS com upload multipart direto para S3, transcodificação assíncrona para HLS (FFmpeg + SQS), acompanhamento de status em tempo real via SSE e streaming adaptativo via CloudFront.

---

## O que a plataforma resolve

- **Envios resilientes de arquivos grandes:** o upload é dividido em partes de `5 MiB` enviadas diretamente do navegador para o S3 via _presigned URLs_, com barra de progresso byte-a-byte, pausa/retomada, cancelamento e persistência do envio mesmo ao navegar entre páginas.
- **Processamento assíncrono sem travar a interface:** ao concluir o upload, o BFF publica um evento na fila SQS e o worker FFmpeg gera a playlist HLS (`.m3u8` + segmentos `.ts`) e a thumbnail (`.jpg`) no bucket de mídia, com retry automático e _Dead Letter Queue_ (DLQ) para falhas.
- **Status ao vivo sem recarregar a página:** a página do vídeo (`/videos/[id]`) acompanha as transições (`Enviando` → `Na fila` → `Processando` → `Pronto` / `Falhou`) via Server-Sent Events (SSE) e carrega o player automaticamente assim que a transcodificação termina.
- **Reprodução adaptativa e acessível:** player baseado em `hls.js` com seletor de qualidade, atalhos de teclado (`Espaço`/`K`, `M`, `F`, `←`/`→`) e fallback nativo no Safari.
- **Catálogo rápido para grandes volumes:** listagem virtualizada (`@tanstack/react-virtual`) com busca por título/descrição, filtros por status, thumbnails com _lazy loading_ via CloudFront e coleta de Web Vitals integrada ao Sentry.
- **Idioma adaptado (`PT-BR` e `EN`):** detecção automática pelo navegador com seletor persistente em cookie.

---

## Arquitetura (AWS + SST)

```mermaid
flowchart LR
  Browser["Browser (Next.js App Router + hls.js)"]
  Next["Web / BFF (sst.aws.Nextjs — CloudFront + Lambda)"]
  Uploads["S3 UploadsBucket (CORS + ETag)"]
  Dynamo["DynamoDB MediaTable"]
  SQS["SQS TranscodeQueue (+ DLQ)"]
  Worker["Worker FFmpeg (SQS Lambda Subscriber)"]
  MediaBucket["S3 MediaBucket (HLS + Thumbnails)"]
  CDN["CloudFront MediaCdn (sst.aws.Router)"]

  Browser -- "1. POST /api/videos & /parts" --> Next
  Next -- "Metadados (UPLOADING)" --> Dynamo
  Browser -- "2. PUT multipart (Presigned URL)" --> Uploads
  Browser -- "3. POST /complete" --> Next
  Next -- "Status QUEUED + Job" --> SQS
  SQS -- "Trigger assíncrono" --> Worker
  Worker -- "Download vídeo" --> Uploads
  Worker -- "Upload .m3u8 / .ts / .jpg" --> MediaBucket
  Worker -- "Status PROCESSING -> READY/FAILED" --> Dynamo
  Browser -- "4. SSE /api/videos/:id/events" --> Next
  Browser -- "5. Streaming HLS + Thumbnails" --> CDN
  CDN --> MediaBucket
```

### Estrutura do monorepo

- **`apps/web`** — Next.js 15 (App Router + Route Handlers como BFF), React 19, TypeScript, Tailwind CSS v4, `hls.js`, `@tanstack/react-virtual`, `web-vitals`, i18n (`pt-BR` / `en`) e Sentry.
- **`apps/worker`** — Worker Node.js/TypeScript (`sqs-handler.ts`) com FFmpeg para HLS + thumbnail, adapters AWS (S3/DynamoDB/SQS) e Sentry.
- **`packages/shared`** — Schemas Zod e contratos compartilhados (`VideoRecord`, `CreateVideoUploadSchema`, `TranscodeJobMessageSchema`, `ProblemDetails`).
- **`sst.config.ts`** — Infraestrutura como código completa na AWS.

---

## Desenvolvimento e Deploy na AWS (SST)

Pré-requisitos:

- Node.js 22+, `pnpm` 10+
- Credenciais AWS configuradas (`aws configure` ou variáveis `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` / `AWS_REGION`)
- `ffmpeg` instalado localmente para execução em modo _Live Lambda_

### Desenvolvimento conectado à AWS (`sst dev`)

```bash
pnpm install
npx sst dev
```

O `sst dev` provisiona um _stage_ isolado na sua conta AWS, configura automaticamente CORS no `UploadsBucket` (`PUT` + `exposeHeaders: ['ETag']`), expõe o `MediaBucket` via CloudFront (`MediaCdn`), injeta todas as variáveis de ambiente no `Web` e executa o `apps/worker` em modo _Live Lambda_ reagindo às mensagens reais do SQS.

Se preferir rodar o Next.js em um terminal separado conectado aos mesmos recursos:

```bash
npx sst shell -- pnpm dev
```

### Deploy em produção e remoção

```bash
# Publicar ambiente de produção na AWS
npx sst deploy --stage production

# Remover todos os recursos de um stage (evita custos ociosos)
npx sst remove --stage <seu-stage>
```

> Em `stage === 'production'`, o `sst.config.ts` usa `removal: 'retain'` para evitar exclusão acidental de dados; nos demais stages usa `removal: 'remove'`.

---

## Validação automatizada (sem Docker e sem AWS)

```bash
# Lint (Oxlint), formatação (Oxfmt), typecheck, testes unitários/integração/RTL e build
pnpm verify

# Testes E2E (Playwright) contra o servidor Next.js em modo de teste
pnpm --filter @media/web test:e2e
```

---

## Variáveis de ambiente

Consulte [`.env.example`](./.env.example). Todas as variáveis dos recursos AWS são injetadas automaticamente pelo `sst.config.ts` tanto no `sst dev` quanto no `sst deploy`.

| Variável                                      | Obrigatória   | Descrição                                                                                                                         |
| --------------------------------------------- | ------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `MEDIA_UPLOADS_BUCKET`                        | Sim (via SST) | Bucket S3 de entrada para uploads multipart                                                                                       |
| `MEDIA_PUBLIC_BUCKET`                         | Sim (via SST) | Bucket S3 de saída para playlists HLS e thumbnails                                                                                |
| `MEDIA_CDN_URL` / `NEXT_PUBLIC_MEDIA_CDN_URL` | Sim (via SST) | URL pública do CloudFront (`MediaCdn`)                                                                                            |
| `MEDIA_TABLE_NAME`                            | Sim (via SST) | Tabela DynamoDB de metadados e status                                                                                             |
| `MEDIA_QUEUE_URL`                             | Sim (via SST) | URL da fila SQS de transcodificação                                                                                               |
| `FFMPEG_BIN`                                  | Opcional      | Caminho explícito do binário `ffmpeg` (auto-detectado em `/opt/homebrew/bin/ffmpeg`, `/usr/local/bin/ffmpeg` e `/usr/bin/ffmpeg`) |
| `SENTRY_DSN` / `NEXT_PUBLIC_SENTRY_DSN`       | Opcional      | Observabilidade de erros e Web Vitals no Sentry                                                                                   |
