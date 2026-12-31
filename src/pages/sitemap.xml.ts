import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';

// List public canonical content pages; omit /v1/ previews and the resume redirect.
export const GET: APIRoute = async ({ site }) => {
  const posts = await getCollection('posts');
  const paths = [
    '/', '/about/', '/projects/', '/refer/', '/blogs/',
    ...posts.map(post => '/blogs/' + post.id + '/'),
  ];
  const urls = paths.map(path => {
    const loc = new URL(path, site).href.replaceAll('&', '&amp;');
    return '  <url><loc>' + loc + '</loc></url>';
  });
  return new Response([
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
  ].join('\n'), { headers: { 'Content-Type': 'application/xml' } });
};
