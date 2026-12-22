// sitemap.xml — 공개 페이지만 (hidden 원고·404 제외), base를 포함한 절대 URL
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { absoluteUrl } from '../../site.config.mjs';
import { publicProjects, inventory, projectPath } from '../lib/projects.mjs';

export const GET: APIRoute = async () => {
  const items = (await getCollection('projects')).map((e) => e.data);
  const urls = [
    { loc: absoluteUrl(''), lastmod: inventory(items).asOf },
    ...publicProjects(items).map((p) => ({ loc: absoluteUrl(projectPath(p.slug)), lastmod: p.updated_at })),
  ];
  const body =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((u) => `  <url><loc>${u.loc}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`).join('\n') +
    '\n</urlset>\n';
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
