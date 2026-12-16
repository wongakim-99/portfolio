import { PORTFOLIO_LIMITS } from '@entities/portfolio';
import type { EntryDraft } from '../model/draft';
import { ListTools } from './list-tools';

const LIMIT = PORTFOLIO_LIMITS.entry;

/** 경력이나 프로젝트 한 장. 접어 두면 제목과 기간만 보임 */
export function EntryEditor({
  kind,
  entry,
  index,
  count,
  open,
  disabled,
  onChange,
  onMove,
  onRemove,
}: {
  kind: '경력' | '프로젝트';
  entry: EntryDraft;
  index: number;
  count: number;
  open: boolean;
  disabled: boolean;
  onChange: (next: EntryDraft) => void;
  onMove: (step: -1 | 1) => void;
  onRemove: () => void;
}) {
  const field = (key: keyof EntryDraft) => `${entry.id}-${key}`;
  const set = <K extends keyof EntryDraft>(key: K, value: EntryDraft[K]) => onChange({ ...entry, [key]: value });
  const name = entry.title.trim() || `새 ${kind}`;
  return (
    <details className="pf-entry" open={open}>
      <summary>
        <span className="pf-entry-title">{name}</span>
        <span className="community-meta">{entry.period}</span>
      </summary>
      <div className="pf-entry-body">
        <div className="pf-pair">
          <div>
            <label htmlFor={field('title')}>제목</label>
            <input id={field('title')} required maxLength={LIMIT.title} value={entry.title} onChange={(event) => set('title', event.target.value)} />
          </div>
          <div>
            <label htmlFor={field('period')}>
              기간 <small>예: 2026.06 ~ 재직 중</small>
            </label>
            <input id={field('period')} required maxLength={LIMIT.period} value={entry.period} onChange={(event) => set('period', event.target.value)} />
          </div>
        </div>
        <label className="pf-check" htmlFor={field('live')}>
          <input id={field('live')} type="checkbox" checked={entry.live} onChange={(event) => set('live', event.target.checked)} />
          지금도 하는 중 <small>기간에 형광펜을 칠함</small>
        </label>
        <label htmlFor={field('role')}>
          역할 <small>비워 두면 안 보임</small>
        </label>
        <input id={field('role')} maxLength={LIMIT.role} value={entry.role} onChange={(event) => set('role', event.target.value)} />
        <label htmlFor={field('desc')}>
          설명 <small>비워 두면 안 보임</small>
        </label>
        <textarea id={field('desc')} rows={2} maxLength={LIMIT.desc} value={entry.desc} onChange={(event) => set('desc', event.target.value)} />
        <label htmlFor={field('points')}>
          내용 <small>한 줄에 하나, {LIMIT.points}줄까지. ==형광펜==, {'{{손글씨 메모}}'}</small>
        </label>
        <textarea id={field('points')} required rows={Math.min(14, Math.max(4, entry.points.split('\n').length + 1))} value={entry.points} onChange={(event) => set('points', event.target.value)} />
        <label htmlFor={field('stack')}>
          기술 <small>쉼표로 나눔. 괄호 안의 쉼표는 그대로</small>
        </label>
        <input id={field('stack')} value={entry.stack} onChange={(event) => set('stack', event.target.value)} />
        <div className="pf-pair">
          <div>
            <label htmlFor={field('award')}>
              수상 <small>빨간 도장으로 보임</small>
            </label>
            <input id={field('award')} maxLength={LIMIT.award} value={entry.award} onChange={(event) => set('award', event.target.value)} />
          </div>
          <div>
            <label htmlFor={field('link')}>
              코드 주소 <small>https:// 로 시작</small>
            </label>
            <input id={field('link')} type="url" inputMode="url" maxLength={LIMIT.link} pattern="https://.+" value={entry.link} onChange={(event) => set('link', event.target.value)} />
          </div>
        </div>
        <div className="pf-entry-foot">
          <ListTools label={name} index={index} count={count} disabled={disabled} onMove={onMove} onRemove={onRemove} />
        </div>
      </div>
    </details>
  );
}
