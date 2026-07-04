'use client';

import { useEffect, useRef, useState } from 'react';
import { AUDIO_MIMES, extForMime, pickSupportedMime } from '@/lib/upload/mime';
import { uploadQueue } from '@/lib/upload/uploader';

const MAX_SECONDS = 60;

type Stage = 'idle' | 'recording' | 'preview';

export default function AudioCapture() {
  const [stage, setStage] = useState<Stage>('idle');
  const [error, setError] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const blobRef = useRef<Blob | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function startRecording() {
    setError(null);
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (e) {
      setError(`Microphone unavailable: ${e instanceof Error ? e.message : e}`);
      return;
    }
    streamRef.current = stream;
    const mimeType = pickSupportedMime(AUDIO_MIMES);
    const rec = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    chunksRef.current = [];
    rec.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };
    rec.onstop = () => {
      const type = rec.mimeType || mimeType || 'audio/webm';
      const blob = new Blob(chunksRef.current, { type });
      blobRef.current = blob;
      setPreviewUrl(URL.createObjectURL(blob));
      stream.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      setStage('preview');
    };
    rec.start(1000);
    recorderRef.current = rec;
    setElapsed(0);
    setStage('recording');
    const startedAt = Date.now();
    timerRef.current = window.setInterval(() => {
      const secs = (Date.now() - startedAt) / 1000;
      setElapsed(Math.min(MAX_SECONDS, Math.floor(secs)));
      if (secs >= MAX_SECONDS) stopRecording();
    }, 250);
  }

  function stopRecording() {
    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = null;
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
  }

  function save() {
    const blob = blobRef.current;
    if (!blob) return;
    uploadQueue.enqueue(blob, 'audio', `voice-${Date.now()}.${extForMime(blob.type)}`);
    reset();
  }

  function reset() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    blobRef.current = null;
    setStage('idle');
  }

  return (
    <div className="space-y-3">
      {stage === 'idle' && (
        <button
          className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700"
          onClick={startRecording}
        >
          Leave a voice message (max {MAX_SECONDS}s)
        </button>
      )}
      {stage === 'recording' && (
        <div className="flex items-center gap-3">
          <span className="inline-block h-3 w-3 animate-pulse rounded-full bg-red-600" />
          <span className="text-sm tabular-nums">
            {elapsed}s / {MAX_SECONDS}s
          </span>
          <button
            className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-500"
            onClick={stopRecording}
          >
            ■ Stop
          </button>
        </div>
      )}
      {stage === 'preview' && previewUrl && (
        <div className="space-y-2">
          <audio src={previewUrl} controls className="w-full max-w-sm" />
          <div className="flex gap-2">
            <button
              className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700"
              onClick={save}
            >
              Add to guestbook
            </button>
            <button
              className="rounded-md border border-neutral-300 px-4 py-2 text-sm font-medium hover:bg-neutral-100"
              onClick={reset}
            >
              Re-record
            </button>
          </div>
        </div>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
