# Media — Plataforma de Vídeo sob Demanda

Plataforma de vídeo sob demanda com upload direto para S3 via presigned URLs multipart, transcodificação assíncrona para HLS (FFmpeg), acompanhamento de status em tempo real via SSE e streaming adaptativo via CloudFront.

## Arquitetura

- **`apps/web`:** Next.js (App Router + Route Handlers como BFF), React 19, TypeScript, Tailwind CSS v4, TanStack Query e Sentry.
- **`apps/worker`:** Worker Node.js/TypeScript consumindo SQS para transcodificação FFmpeg → HLS + thumbnail e Sentry.
- **`packages/shared`:** Schemas Zod e contratos compartilhados entre web/BFF e worker.
- **`sst.config.ts`:** Infraestrutura como código na AWS com SST (Next.js + CloudFront, S3, SQS + DLQ e DynamoDB).

## Desenvolvimento local

```bash
pnpm install
pnpm dev
```

## Validação automatizada (sem Docker)

```bash
pnpm verify
```

Executa Oxlint + Oxfmt (`vp check`), typecheck (`tsc --noEmit`), testes unitários e de componentes (`vitest`) e build de produção do Next.js.

## Variáveis de ambiente

Consulte [`.env.example`](./.env.example). Em produção na AWS, os recursos (`UploadsBucket`, `MediaBucket`, `MediaTable`, `TranscodeQueue`) são provisionados e vinculados automaticamente pelo SST.

## Status do desenvolvimento

- [x] **Etapa 0:** Bootstrap do monorepo (`pnpm` + Vite+), Next.js App Router com i18n (`pt-BR` / `en`), Worker, `packages/shared`, Sentry, `sst.config.ts` e CI no GitHub Actions.
- [x] **Etapa 1:** Upload multipart (S3 Presigned URLs + fallback local sem AWS), metadados no DynamoDB (+ adapter em memória), erros RFC 9457 (Problem Details) e UI com progresso, pausa/retomada e cancelamento.
- [x] **Etapa 2:** Fila SQS (+ fallback em memória) publicada ao finalizar o upload e worker FFmpeg gerando playlist HLS (`.m3u8` + `.ts`) e thumbnail com estados `PROCESSING` → `READY` / `FAILED` e suporte a DLQ.
- [x] **Etapa 3:** Stream SSE (`/api/videos/[id]/events`) para status em tempo real e player HLS acessível (`hls.js` com qualidade adaptativa, atalhos de teclado e fallback Safari) em `/videos/[id]`.
- [ ] **Etapa 4:** Catálogo, busca, virtualização e Web Vitals.
- [ ] **Etapa 5:** Testes E2E (Playwright) e deploy na AWS com SST.
