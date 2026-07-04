import type { MetadataRoute } from 'next';

const BASE = 'https://theguestbook.com.au';

export default function sitemap(): MetadataRoute.Sitemap {
  const routes: { path: string; priority: number }[] = [
    { path: '/', priority: 1 },
    { path: '/audio-guestbook', priority: 0.9 },
    { path: '/video-guestbook', priority: 0.9 },
    { path: '/vs/audio-guestbook-vs-phone-hire', priority: 0.9 },
    { path: '/pricing', priority: 0.8 },
    { path: '/how-it-works', priority: 0.7 },
  ];
  return routes.map((r) => ({
    url: `${BASE}${r.path}`,
    changeFrequency: 'weekly',
    priority: r.priority,
  }));
}
