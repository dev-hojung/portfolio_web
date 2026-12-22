// @ts-check
import { defineConfig } from 'astro/config';
import { SITE } from './site.config.mjs';

export default defineConfig({
  site: SITE.origin,
  base: SITE.base,
  output: 'static',
  trailingSlash: 'always',
  build: {
    format: 'directory',
    // 작은 CSS는 <style>로 인라인 → 추가 요청 0건
    inlineStylesheets: 'always',
  },
  // 개발 도구 툴바는 dev 서버 전용이지만 혼동을 막기 위해 끈다
  devToolbar: { enabled: false },
  // 프리페치 등 클라이언트 JS를 만드는 기능은 쓰지 않는다
  prefetch: false,
});
