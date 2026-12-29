import { z } from 'zod';

export const ALLOWED_VIDEO_CONTENT_TYPES = [
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/x-matroska',
] as const;

export const MAX_VIDEO_SIZE_BYTES = 2 * 1024 * 1024 * 1024; // 2 GiB
export const MULTIPART_CHUNK_SIZE_BYTES = 5 * 1024 * 1024; // 5 MiB (S3 minimum part size)

export const VideoStatusSchema = z.enum(['UPLOADING', 'QUEUED', 'PROCESSING', 'READY', 'FAILED']);

export type VideoStatus = z.infer<typeof VideoStatusSchema>;

export const VideoRecordSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).max(160),
  description: z.string().max(2000).default(''),
  status: VideoStatusSchema,
  contentType: z.string().min(1),
  sizeBytes: z.number().int().positive(),
  sourceKey: z.string().min(1),
  uploadId: z.string().optional(),
  durationSeconds: z.number().nonnegative().optional(),
  hlsManifestKey: z.string().optional(),
  thumbnailKey: z.string().optional(),
  errorMessage: z.string().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type VideoRecord = z.infer<typeof VideoRecordSchema>;

export const CreateVideoUploadSchema = z.object({
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().max(2000).optional().default(''),
  filename: z.string().trim().min(1).max(255),
  contentType: z.enum(ALLOWED_VIDEO_CONTENT_TYPES),
  sizeBytes: z.number().int().positive().max(MAX_VIDEO_SIZE_BYTES),
});

export type CreateVideoUploadInput = z.infer<typeof CreateVideoUploadSchema>;

export const PresignPartsSchema = z.object({
  partNumbers: z.array(z.number().int().min(1).max(10000)).min(1).max(100),
});

export type PresignPartsInput = z.infer<typeof PresignPartsSchema>;

export const CompletedPartSchema = z.object({
  partNumber: z.number().int().min(1).max(10000),
  etag: z.string().min(1),
});

export type CompletedPart = z.infer<typeof CompletedPartSchema>;

export const CompleteVideoUploadSchema = z.object({
  parts: z.array(CompletedPartSchema).min(1),
});

export type CompleteVideoUploadInput = z.infer<typeof CompleteVideoUploadSchema>;

export const TranscodeJobMessageSchema = z.object({
  videoId: z.string().min(1),
  sourceKey: z.string().min(1),
  contentType: z.string().min(1),
  enqueuedAt: z.string().datetime(),
});

export type TranscodeJobMessage = z.infer<typeof TranscodeJobMessageSchema>;

export const ProblemDetailsSchema = z.object({
  type: z.string().url().default('about:blank'),
  title: z.string(),
  status: z.number().int(),
  detail: z.string().optional(),
  instance: z.string().optional(),
});

export type ProblemDetails = z.infer<typeof ProblemDetailsSchema>;
