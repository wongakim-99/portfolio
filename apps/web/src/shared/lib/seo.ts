// 검색 결과 설명과 구조화 데이터(JSON-LD)에 넣을 글자 다듬기

/** 줄바꿈과 겹친 공백을 한 칸으로 줄이고, 길면 낱말 경계에서 잘라 말줄임표를 붙임 */
export function clipText(text: string, max: number): string {
  const flat = text.replace(/\s+/g, ' ').trim();
  if (flat.length <= max) return flat;
  const cut = flat.slice(0, max - 1);
  const space = cut.lastIndexOf(' ');
  // 띄어쓰기가 너무 앞에만 있으면 낱말 중간이라도 길이에 맞춰 자름
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).trimEnd()}…`;
}

/** script 태그 안에 넣을 JSON. 글 제목 속 </script> 가 태그를 닫지 못하게 < 를 유니코드 표기로 바꿈 */
export const jsonLdText = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c');
