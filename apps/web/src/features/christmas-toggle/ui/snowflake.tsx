// 눈송이 아이콘. 가지 하나를 60도씩 돌려 여섯 갈래로 그리고, 장식을 끄면 빗금이 그어짐 (색은 쓰는 쪽 CSS 가 currentColor 로 정함)
const ARMS = [0, 60, 120, 180, 240, 300];

export function Snowflake() {
  return (
    <svg className="snowflake" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {ARMS.map((angle) => (
        <path key={angle} d="M12 12V3.5M9.7 5.2 12 7l2.3-1.8" transform={`rotate(${angle} 12 12)`} />
      ))}
      <path className="snowflake-strike" d="M4.5 19.5 19.5 4.5" />
    </svg>
  );
}
