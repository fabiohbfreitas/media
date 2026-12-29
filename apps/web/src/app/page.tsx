export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col justify-center px-6 py-16">
      <p className="text-xs font-medium uppercase tracking-widest text-zinc-400">Video on Demand</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white">Media</h1>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-zinc-400">
        Direct multipart uploads to S3, asynchronous HLS transcoding, real-time processing status,
        and adaptive streaming.
      </p>
    </main>
  );
}
