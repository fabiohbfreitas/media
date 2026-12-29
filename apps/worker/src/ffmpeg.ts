import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

function resolveFfmpegBin(): string {
  if (process.env.FFMPEG_BIN) return process.env.FFMPEG_BIN;
  for (const candidate of [
    '/opt/homebrew/bin/ffmpeg',
    '/usr/local/bin/ffmpeg',
    '/usr/bin/ffmpeg',
  ]) {
    if (existsSync(candidate)) return candidate;
  }
  return 'ffmpeg';
}

export interface TranscodeOutput {
  manifestPath: string;
  thumbnailPath: string;
  segmentPaths: string[];
  durationSeconds?: number;
}

export interface MediaTranscoder {
  transcodeToHls(inputPath: string, outputDir: string): Promise<TranscodeOutput>;
}

export class FfmpegTranscoder implements MediaTranscoder {
  constructor(private readonly ffmpegBin: string = resolveFfmpegBin()) {}

  async transcodeToHls(inputPath: string, outputDir: string): Promise<TranscodeOutput> {
    const manifestPath = path.join(outputDir, 'index.m3u8');
    const segmentPattern = path.join(outputDir, 'segment_%03d.ts');
    const thumbnailPath = path.join(outputDir, 'thumb.jpg');

    await execFileAsync(this.ffmpegBin, [
      '-y',
      '-i',
      inputPath,
      '-codec:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '23',
      '-codec:a',
      'aac',
      '-hls_time',
      '6',
      '-hls_playlist_type',
      'vod',
      '-hls_segment_filename',
      segmentPattern,
      manifestPath,
    ]);

    await execFileAsync(this.ffmpegBin, [
      '-y',
      '-ss',
      '00:00:01',
      '-i',
      inputPath,
      '-frames:v',
      '1',
      '-q:v',
      '2',
      thumbnailPath,
    ]);

    const entries = await fs.readdir(outputDir);
    const segmentPaths = entries
      .filter((name) => name.endsWith('.ts'))
      .sort()
      .map((name) => path.join(outputDir, name));

    return {
      manifestPath,
      thumbnailPath,
      segmentPaths,
    };
  }
}
