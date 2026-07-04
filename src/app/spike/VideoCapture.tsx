'use client';

import { useEffect, useRef, useState } from 'react';
import { extForMime, pickSupportedMime, VIDEO_MIMES } from '@/lib/upload/mime';
import { uploadQueue } from '@/lib/upload/uploader';

const MAX_SECONDS = 15;

type Stage = 'idle' | 'live' | 'recording' | 'preview';

export default function VideoCapture() {
  const [stage, setStage] = useState<Stage>('idle');
  const [error, setError] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(MAX_SECONDS);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const blobRef = useRef<Blob | null>(null);
  const liveRef = useRef<HTMLVideoElement | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if ((stage === 'live' || stage === 'recording') && liveRef.current && streamRef.current) {
      liveRef.current.srcObject = streamRef.current;
      liveRef.current.play().catch(() => {});
    }
  }, [stage]);

  useEffect(() => {
    return () => {
      stopStream();
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function stopStream() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }

  async function startCamera() {
    setError(null);
    try {
      streamRef.current = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: true,
      });
      setStage('live');
    } catch (e) {
      setError(`Camera unavailable: ${e instanceof Error ? e.message : e}`);
    }
  }

  function startRecording() {
    const stream = streamRef.current;
    if (!stream) return;
    const mimeType = pickSupportedMime(VIDEO_MIMES);
    let rec: MediaRecorder;
    try {
      rec = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    } catch (e) {
      setError(`Recording not supported: ${e instanceof Error ? e.message : e}`);
      return;
    }
    chunksRef.current = [];
    rec.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };
    rec.onstop = () => {
      const type = rec.mimeType || mimeType || 'video/webm';
      const blob = new Blob(chunksRef.current, { type });
      blobRef.current = blob;
      setPreviewUrl(URL.createObjectURL(blob));
      stopStream();
      setStage('preview');
    };
    rec.start(1000);
    recorderRef.current = rec;
    setSecondsLeft(MAX_SECONDS);
    setStage('recording');
    const startedAt = Date.now();
    timerRef.current = window.setInterval(() => {
      const left = MAX_SECONDS - (Date.now() - startedAt) / 1000;
      setSecondsLeft(Math.max(0, Math.ceil(left)));
      if (left <= 0) stopRecording();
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
    uploadQueue.enqueue(blob, 'video', `video-${Date.now()}.${extForMime(blob.type)}`);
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
          onClick={startCamera}
        >
          Record a video (max {MAX_SECONDS}s)
        </button>
      )}
      {(stage === 'live' || stage === 'recording') && (
        <div className="space-y-2">
          <video ref={liveRef} muted playsInline className="w-full max-w-sm rounded-lg bg-black" />
          {stage === 'live' ? (
            <button
              className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-500"
              onClick={startRecording}
            >
              ● Start recording
            </button>
          ) : (
            <button
              className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-500"
              onClick={stopRecording}
            >
              ■ Stop ({secondsLeft}s left)
            </button>
          )}
        </div>
      )}
      {stage === 'preview' && previewUrl && (
        <div className="space-y-2">
          <video src={previewUrl} controls playsInline className="w-full max-w-sm rounded-lg bg-black" />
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
              Retake
            </button>
          </div>
        </div>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
