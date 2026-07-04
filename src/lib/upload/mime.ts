// MediaRecorder output formats differ by browser:
//   Safari (iOS/macOS)  → video/mp4, audio/mp4 (AAC)
//   Chrome/Android      → video/webm (vp8/vp9), audio/webm (opus)
// We record in whatever the device supports and normalise server-side
// (video via Cloudflare Stream, audio via transcode) in Phase 2.

export const VIDEO_MIMES = [
  'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
  'video/mp4',
  'video/webm;codecs=vp9,opus',
  'video/webm;codecs=vp8,opus',
  'video/webm',
];

export const AUDIO_MIMES = [
  'audio/mp4',
  'audio/webm;codecs=opus',
  'audio/webm',
];

export function pickSupportedMime(candidates: string[]): string | undefined {
  if (typeof MediaRecorder === 'undefined') return undefined;
  return candidates.find((c) => MediaRecorder.isTypeSupported(c));
}

export function extForMime(mime: string): string {
  const base = mime.split(';')[0].trim();
  switch (base) {
    case 'video/mp4':
      return 'mp4';
    case 'video/webm':
      return 'webm';
    case 'audio/mp4':
      return 'm4a';
    case 'audio/webm':
      return 'weba';
    case 'image/jpeg':
      return 'jpg';
    case 'image/png':
      return 'png';
    case 'image/heic':
      return 'heic';
    case 'image/webp':
      return 'webp';
    default:
      return base.split('/')[1] ?? 'bin';
  }
}
