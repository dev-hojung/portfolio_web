import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { makeProjectSchema } from './lib/schema.mjs';

// 원고: content/projects/<slug>.md (서비스 1개 = 원고 1개). 스키마 위반이면 빌드가 실패한다.
const projects = defineCollection({
  loader: glob({ pattern: '*.md', base: './content/projects', generateId: ({ entry }) => entry.replace(/\.md$/, '') }),
  schema: makeProjectSchema(z),
});

export const collections = { projects };
