'use client';

// Shared MediaRecorder hook for the guest video/voice capture flows.
// Handles browser codec differences (Safari mp4/AAC vs Chrome webm/opus),
// max-duration auto-stop, and preview lifecycle.

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AUDIO_MIMES,
  VIDEO_MIMES,
  pickSupportedMime,
} from '@/lib/upload/mime';

export type RecorderStage = 'idle' | 'live' | 'recording' | 'preview';
export type Facing = 'user' | 'environment';

export function useRecorder(kind: 'video' | 'audio', maxSeconds: number) {
  const [stage, setStage] = useState<RecorderStage>('idle');
  const [error, setError] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  // Video messages default to the selfie camera — guests are talking to
  // the couple, not filming the room. Flippable while live.
  const [facing, setFacing] = useState<Facing>('user');
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const blobRef = useRef<Blob | null>(null);
  const timerRef = useRef<number | null>(null);

  const stopStream = useCallback(() => {
    setStream((s) => {
      s?.getTracks().forEach((t) => t.stop());
      return null;
    });
  }, []);

  useEffect(() => {
    return () => {
      stopStream();
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [stopStream]);

  // Revoke preview URLs when replaced/cleared
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  async function openCamera(face: Facing = facing) {
    setError(null);
    try {
      const s = await navigator.mediaDevices.getUserMedia(
        kind === 'video'
          ? { video: { facingMode: face }, audio: true }
          : { audio: true }
      );
      setStream(s);
      setStage('live');
      return s;
    } catch (e) {
      setError(
        `${kind === 'video' ? 'Camera' : 'Microphone'} unavailable: ${
          e instanceof Error ? e.message : e
        }`
      );
      return null;
    }
  }

  function beginRecording(s: MediaStream) {
    const mimeType = pickSupportedMime(kind === 'video' ? VIDEO_MIMES : AUDIO_MIMES);
    let rec: MediaRecorder;
    try {
      rec = new MediaRecorder(s, mimeType ? { mimeType } : undefined);
    } catch (e) {
      setError(`Recording not supported: ${e instanceof Error ? e.message : e}`);
      return;
    }
    chunksRef.current = [];
    rec.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunksRef.current.push(ev.data);
    };
    rec.onstop = () => {
      const type = rec.mimeType || mimeType || (kind === 'video' ? 'video/webm' : 'audio/webm');
      const blob = new Blob(chunksRef.current, { type });
      blobRef.current = blob;
      setPreviewUrl(URL.createObjectURL(blob));
      stopStream();
      setStage('preview');
    };
    rec.start(1000);
    recorderRef.current = rec;
    setSeconds(0);
    setStage('recording');
    const startedAt = Date.now();
    timerRef.current = window.setInterval(() => {
      const elapsed = (Date.now() - startedAt) / 1000;
      setSeconds(Math.min(maxSeconds, Math.floor(elapsed)));
      if (elapsed >= maxSeconds) stop();
    }, 250);
  }

  /** Video: open camera first (live stage), then record. Audio: straight in. */
  async function start() {
    if (kind === 'audio') {
      const s = await openCamera();
      if (s) beginRecording(s);
    } else {
      await openCamera();
    }
  }

  function record() {
    setStream((s) => {
      if (s) beginRecording(s);
      return s;
    });
  }

  function stop() {
    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = null;
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
  }

  /** Swap front/back camera — only while previewing live, not mid-recording. */
  async function flip() {
    if (kind !== 'video' || stage !== 'live') return;
    const next: Facing = facing === 'user' ? 'environment' : 'user';
    setFacing(next);
    stopStream();
    await openCamera(next);
  }

  function reset() {
    stopStream();
    setPreviewUrl(null);
    blobRef.current = null;
    setSeconds(0);
    setStage('idle');
  }

  return {
    stage,
    error,
    seconds,
    previewUrl,
    stream,
    facing,
    blob: blobRef,
    start,
    record,
    stop,
    reset,
    flip,
  };
}
