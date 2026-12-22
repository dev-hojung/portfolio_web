// llms.txt — 사이트 소개 + 페이지 목록 (AI 답변 인용용, 효과는 미확인)
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { SITE, absoluteUrl } from '../../site.config.mjs';
import { groupByStatus, projectPath, CATEGORY_LABEL, platformText } from '../lib/projects.mjs';

export const GET: APIRoute = async () => {
  const items = (await getCollection('projects')).map((e) => e.data);
  const { launched, inDevelopment } = groupByStatus(items);
  const line = (p: any) => {
    const plat = platformText(p);
    return `- [${p.title}](${absoluteUrl(projectPath(p.slug))}): ${CATEGORY_LABEL[p.category]}${plat ? ` · ${plat}` : ''}. ${p.summary}`;
  };
  const parts = [
    `# ${SITE.displayName} 프로젝트 포트폴리오`,
    '',
    '> Flutter 모바일 앱과 정적 웹 서비스를 기획부터 구현, 스토어 출시까지 1인으로 진행한 프로젝트 기록입니다. 각 페이지는 프로젝트 소개, 작업 범위, 주요 기능, 기술적 주안점, 기술 스택 순서로 정리돼 있습니다.',
    '',
    `- 홈: ${absoluteUrl('')}`,
    `- GitHub: ${SITE.githubUrl}`,
    '',
    '## 출시한 프로젝트',
    ...launched.map(line),
  ];
  if (inDevelopment.length) parts.push('', '## 개발 중인 프로젝트', ...inDevelopment.map(line));
  return new Response(parts.join('\n') + '\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
