// 왼쪽으로 날아가는 산타 썰매. 순록 두 마리(앞은 코가 빨간 루돌프)가 끌고, 썰매에 산타와 선물 자루가 탐
// 색은 christmas-sky.css 가 토큰으로 칠함. 글자 없는 그림이라 화면 읽기 프로그램에는 감춤

/** 순록 한 마리. (0,0) 기준 70x48 칸에 그리고, 다리는 날아가는 자세로 앞뒤로 뻗음 */
function Deer({ x, y, rudolph = false, delay }: { x: number; y: number; rudolph?: boolean; delay: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="sleigh-deer" style={{ animationDelay: delay }}>
        <path className="sleigh-antler" d="M15 9 L17 1 M16.2 4.6 L21 2.5 M15 9 L11 1.5 M12.6 4.8 L8 3" />
        <path className="sleigh-leg" d="M25 33 L16 37 L9 35 M28 35 L20 42 L14 43 M50 33 L60 38 L67 36 M47 35 L56 43 L62 45" />
        <ellipse className="sleigh-fur-deer" cx="38" cy="30" rx="19" ry="8.5" />
        <path className="sleigh-fur-deer" d="M24 27 Q19 20 15 14 L21 12 Q25 19 31 24 Z" />
        <ellipse className="sleigh-fur-deer" cx="13" cy="13" rx="7.5" ry="4.6" transform="rotate(-12 13 13)" />
        <path className="sleigh-fur-deer" d="M18 9 L22 6 L20 11 Z M56 25 L62 22 L58 29 Z" />
        <path className="sleigh-harness" d="M29 22 Q33 30 30 38" />
        {rudolph && <circle className="sleigh-nose" cx="5.6" cy="14.2" r="2.8" />}
      </g>
    </g>
  );
}

export function SleighArt() {
  return (
    <svg className="sleigh-art" viewBox="0 0 262 108" aria-hidden="true" focusable="false">
      {/* 고삐와 끈. 산타 손에서 두 순록으로 */}
      <path className="sleigh-rein" d="M181 58 Q140 50 96 44 M181 58 Q110 40 20 34 M104 58 L59 52 M148 74 L133 60" />
      <Deer x={4} y={20} rudolph delay="0s" />
      <Deer x={78} y={28} delay=".18s" />

      {/* 산타. 아랫몸은 썰매 몸통이 가림 */}
      <path className="sleigh-red" d="M196 70 L198 46 Q206 38 216 46 L220 70 Z" />
      <path className="sleigh-arm" d="M200 52 Q190 56 182 58" />
      <circle className="sleigh-dark" cx="181" cy="58" r="3.6" />
      <circle className="sleigh-skin" cx="208" cy="36" r="7" />
      <path className="sleigh-fur" d="M200 36 Q201 50 208 51 Q215 50 216 36 Q212 41 208 40 Q204 41 200 36 Z" />
      <path className="sleigh-red" d="M200 32 Q203 22 214 22 Q222 22 226 15 Q222 26 217 31 Z" />
      <path className="sleigh-fur" d="M199 31 Q208 28 218 31 L218 34 Q208 31 199 34 Z" />
      <circle className="sleigh-fur" cx="226" cy="15" r="3.2" />
      <circle className="sleigh-dark" cx="205" cy="35" r="1" />

      {/* 선물 자루와 삐죽 나온 선물 상자 */}
      <path className="sleigh-sack" d="M224 66 Q222 44 234 40 Q246 42 246 54 L246 66 Z" />
      <rect className="sleigh-gift" x="226" y="52" width="11" height="11" rx="1" />
      <path className="sleigh-ribbon" d="M231.5 52 V63 M226 57.5 H237" />

      {/* 썰매 몸통, 금색 띠, 받침과 앞이 말린 날 */}
      <path className="sleigh-red" d="M148 78 Q150 90 164 90 L240 90 Q252 90 252 78 L252 54 Q252 47 245 47 L240 47 Q238 64 224 66 L168 66 Q152 66 148 78 Z" />
      <path className="sleigh-trim" d="M152 80 Q156 86 166 86 L238 86" />
      <path className="sleigh-runner" d="M162 90 V98 M234 90 V98 M146 98 L246 98 Q256 98 255 90 M146 98 Q132 98 134 88 Q136 80 144 83" />
    </svg>
  );
}
