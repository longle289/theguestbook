import type { MetadataRoute } from 'next';

// PWA manifest — lets the guest capture page behave app-like when opened
// from the QR code (standalone display, brand theming). Proper icons land
// with the brand asset pass.

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'The Guestbook',
    short_name: 'Guestbook',
    description:
      'Photos, videos & voice messages from everyone who was there — revealed the morning after.',
    start_url: '/',
    display: 'standalone',
    background_color: '#fdfdfe',
    theme_color: '#e8467c',
  };
}
