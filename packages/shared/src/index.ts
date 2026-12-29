import { z } from 'zod';

export const VideoStatusSchema = z.enum(['UPLOADING', 'QUEUED', 'PROCESSING', 'READY', 'FAILED']);

export type VideoStatus = z.infer<typeof VideoStatusSchema>;

export const VideoRecordSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).max(160),
  description: z.string().max(2000).default(''),
  status: VideoStatusSchema,
  contentType: z.string().min(1),
  sizeBytes: z.number().int().positive(),
  durationSeconds: z.number().nonnegative().optional(),
  hlsManifestKey: z.string().optional(),
  thumbnailKey: z.string().optional(),
  errorMessage: z.string().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type VideoRecord = z.infer<typeof VideoRecordSchema>;

export const ProblemDetailsSchema = z.object({
  type: z.string().url().default('about:blank'),
  title: z.string(),
  status: z.number().int(),
  detail: z.string().optional(),
  instance: z.string().optional(),
});

export type ProblemDetails = z.infer<typeof ProblemDetailsSchema>;
