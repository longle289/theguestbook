import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/spike', '/api/'] }],
    sitemap: 'https://theguestbook.com.au/sitemap.xml',
  };
}
