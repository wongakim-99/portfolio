import { jsonLdText } from '@shared/lib';

/** 검색 엔진이 읽는 구조화 데이터(schema.org). 화면에는 보이지 않음 */
export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdText(data) }} />;
}
