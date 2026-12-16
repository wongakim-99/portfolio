/** 목록 한 칸의 위로, 아래로, 빼기 단추. label 은 화면 읽기 프로그램이 읽는 칸 이름 */
export function ListTools({
  label,
  index,
  count,
  disabled,
  min = 1,
  onMove,
  onRemove,
}: {
  label: string;
  index: number;
  count: number;
  disabled?: boolean;
  /** 이보다 적어지면 빼기 단추를 막음 (API 가 빈 목록을 받지 않는 칸) */
  min?: number;
  onMove: (step: -1 | 1) => void;
  onRemove: () => void;
}) {
  return (
    <span className="pf-tools">
      <button className="pf-move" type="button" aria-label={`${label} 위로`} disabled={disabled || index === 0} onClick={() => onMove(-1)}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m6 15 6-6 6 6" />
        </svg>
      </button>
      <button className="pf-move" type="button" aria-label={`${label} 아래로`} disabled={disabled || index === count - 1} onClick={() => onMove(1)}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      <button className="text-btn text-btn-danger" type="button" disabled={disabled || count <= min} onClick={onRemove}>
        빼기
      </button>
    </span>
  );
}
