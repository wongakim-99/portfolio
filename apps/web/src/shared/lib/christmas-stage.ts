// 크리스마스 장식 단계 (날짜는 모두 서울 기준)
//   season(12월 1일부터 24일): 전구 줄, 눈, 산타 썰매, 로고 산타 모자, 터미널 첫인사에 tree 귀띔
//   day(12월 25일): 위에 더해 터미널 tree 특별판과 바뀐 첫인사, 썰매 인사
// 미리 보려면 주소 뒤에 ?christmas=1(당일처럼 모두 켬), ?christmas=0(모두 끔)을 붙임. 그 탭을 닫을 때까지 이어짐
// 화면을 그리기 전에 CHRISTMAS_SCRIPT 가 html 에 data-xmas 를 붙여 두고, 화면 쪽은 그 값만 읽음 (christmas.ts)

export type ChristmasStage = 'day' | 'season' | 'off';

/** 지금 시각과 이 탭의 미리보기 값으로 정한 단계. 그리기 전 스크립트에 문자열로 들어가므로 함수 밖의 이름을 쓰지 않음 */
export function christmasStage(time: number, preview: string | null): ChristmasStage {
  if (preview === 'on') return 'day';
  if (preview === 'off') return 'off';
  const seoul = new Date(time + 9 * 3600000);
  if (seoul.getUTCMonth() !== 11 || seoul.getUTCDate() > 25) return 'off';
  return seoul.getUTCDate() === 25 ? 'day' : 'season';
}

/** app/layout.tsx 가 head 에 넣는 스크립트. 전구 줄 자리를 첫 화면부터 비워 두어 페이지가 밀려 내려가지 않게 함 */
export const CHRISTMAS_SCRIPT = `(function(){var k='gawon:christmas-preview',p=null;try{var q=new URLSearchParams(location.search).get('christmas');if(q==='1')sessionStorage.setItem(k,'on');if(q==='0')sessionStorage.setItem(k,'off');p=sessionStorage.getItem(k)}catch(e){}var s=(${christmasStage.toString()})(Date.now(),p);if(s!=='off')document.documentElement.dataset.xmas=s})()`;

/** 서울 기준 오늘부터 다가오는 12월 25일까지 남은 날. 당일이면 0 */
export function daysUntilChristmas(now = new Date()) {
  const seoul = new Date(now.getTime() + 9 * 3600_000);
  const year = seoul.getUTCFullYear();
  const today = Date.UTC(year, seoul.getUTCMonth(), seoul.getUTCDate());
  let christmas = Date.UTC(year, 11, 25);
  if (today > christmas) christmas = Date.UTC(year + 1, 11, 25);
  return Math.round((christmas - today) / 86400_000);
}
