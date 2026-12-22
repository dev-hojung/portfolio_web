// 공개 금지 패턴 (기획 4-3 + promo-claims). 원고 검사와 빌드 산출물 검사가 함께 쓴다.
// 공개 저장소·공개 페이지이므로, 하나라도 걸리면 실패시킨다.

export const FORBIDDEN_PATTERNS = [
  // 광고 ID
  { id: 'ad-id', label: '광고 ID', re: /ca-app-pub-/i },
  { id: 'ad-publisher', label: '광고 퍼블리셔 번호', re: /pub-\d{10,}/i },
  // 수익·비용
  { id: 'money-dollar', label: '금액($)', re: /(US)?\$\s?\d/ },
  { id: 'money-ecpm', label: 'eCPM', re: /eCPM/i },
  { id: 'money-dau', label: 'DAU', re: /\bDAU\b/ },
  { id: 'money-revenue', label: '수익', re: /수익/ },
  { id: 'money-sales', label: '매출', re: /매출/ },
  { id: 'money-cost', label: '운영비', re: /운영비/ },
  // 개인정보
  { id: 'pii-email', label: '이메일 주소', re: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/ },
  { id: 'pii-phone', label: '전화번호', re: /01[016789][-\s.]?\d{3,4}[-\s.]?\d{4}/ },
  // 내부 정보
  { id: 'internal-path', label: '로컬 경로', re: /\/Users\/|~\/develop|~\/keys/ },
  { id: 'internal-ticket', label: '내부 업무 번호', re: /(^|[^&\w])#\d{2,4}\b/m },
  { id: 'internal-package', label: '패키지·번들 ID', re: /\bcom\.[a-z_]+\.[a-z_.]+/ },
  { id: 'internal-owner', label: '내부 호칭(대표)', re: /대표/ },
  { id: 'internal-company', label: '사내 시스템 이름', re: /AI\s?컴퍼니|ai-company|오케스트레이터/i },
  { id: 'internal-secret', label: '비밀 파일 이름', re: /key\.properties|google-services\.json|adminsdk|\.env\b/i },
  // 금지 표현 (promo-claims)
  { id: 'claim-best-ko', label: '최상급(최고)', re: /최고/ },
  { id: 'claim-rank', label: '순위 주장(1위)', re: /1위/ },
  { id: 'claim-first', label: '최상급(최초)', re: /최초/ },
  { id: 'claim-only', label: '최상급(유일)', re: /유일/ },
  { id: 'claim-best-en', label: '최상급(best)', re: /\bbest\b/i },
  { id: 'claim-no1', label: '순위 주장(No.1)', re: /\bNo\.?\s?1\b/i },
  { id: 'claim-trademark', label: '다른 게임 이름(상표)', re: /Helix/i },
  { id: 'claim-downloads', label: '다운로드 수', re: /다운로드\s?\d/ },
  { id: 'claim-rating', label: '평점', re: /평점/ },
  { id: 'claim-expert', label: '검수·보장 주장', re: /전문가\s?검수|정확도\s?보장/ },
];

/** 개발 중 원고에서 금지하는 출시 표현 */
export const IN_DEV_FORBIDDEN = /출시 완료|출시했|출시됨|출시된/;

/** URL은 검사에서 뺀다 (검증된 스토어 URL에는 패키지 ID가 들어 있음) */
export function stripUrls(text) {
  return String(text).replace(/https?:\/\/[^\s"'<>)\]]+/g, '<URL>');
}

/**
 * 텍스트에서 금지 패턴을 찾는다.
 * @returns {{line:number, id:string, label:string, match:string}[]}
 */
export function findForbidden(text, { lineOffset = 0 } = {}) {
  const hits = [];
  const lines = stripUrls(text).split('\n');
  lines.forEach((line, i) => {
    for (const p of FORBIDDEN_PATTERNS) {
      const m = line.match(p.re);
      if (m) hits.push({ line: i + 1 + lineOffset, id: p.id, label: p.label, match: m[0] });
    }
  });
  return hits;
}
