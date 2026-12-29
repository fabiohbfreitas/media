import type { VideoStatus } from '@media/shared';

const STATUS_STYLES: Record<VideoStatus, string> = {
  UPLOADING: 'border-sky-800/80 bg-sky-950/60 text-sky-200',
  QUEUED: 'border-amber-800/80 bg-amber-950/60 text-amber-200',
  PROCESSING: 'border-indigo-800/80 bg-indigo-950/60 text-indigo-200',
  READY: 'border-emerald-800/80 bg-emerald-950/60 text-emerald-200',
  FAILED: 'border-red-800/80 bg-red-950/60 text-red-200',
};

interface StatusBadgeProps {
  status: VideoStatus;
  label: string;
}

export function StatusBadge({ status, label }: StatusBadgeProps) {
  const isAnimated = status === 'UPLOADING' || status === 'QUEUED' || status === 'PROCESSING';

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLES[status]}`}
    >
      {isAnimated && (
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" aria-hidden="true" />
      )}
      {label}
    </span>
  );
}
