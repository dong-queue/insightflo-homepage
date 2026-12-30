// 화면에 보이는 FAQ 그대로 만드는 FAQPage 구조화 데이터. 홈과 독립 페이지가 같은 함수를 씁니다.
import type { Lang } from '../i18n/ui';

/** FAQ 항목 배열을 schema.org FAQPage로 바꿉니다. 질문·답변은 화면 문구와 한 글자도 다르지 않아야 합니다. */
export function faqPageSchema(lang: Lang, items: { q: string; a: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    inLanguage: lang,
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  };
}
