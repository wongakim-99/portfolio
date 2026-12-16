'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { errorMessage, errorStatus } from '@shared/api';
import { routes } from '@shared/config';
import { formatCount, formatDateTime } from '@shared/lib';
import { FormStatus, NO_STATUS, type Status } from '@shared/ui';
import { DEFAULT_CONTENT, getPortfolioDraft, PORTFOLIO_LIMITS, PORTFOLIO_PDF, resetPortfolio, savePortfolio, type PortfolioDraft } from '@entities/portfolio';
import { countChars, emptyEntry, fromDraft, move, nextId, toDraft, type Draft, type EntryDraft } from '../model/draft';
import { EntryEditor } from './entry-editor';
import { ListTools } from './list-tools';
import './admin-portfolio.css';

const LIMIT = PORTFOLIO_LIMITS;

// 저장하지 않은 고침. 관리실에서 다른 칸을 보고 돌아와도 이어서 고치게 이 화면을 여는 동안만 메모리에 둠
let kept: { version: number; draft: Draft } | null = null;

/** 새로 받은 내용에 지금 입력 칸의 id 를 자리대로 옮겨 붙임. 저장 뒤에도 펼쳐 둔 칸이 그대로 펼쳐져 있게 */
function keepIds(next: Draft, previous: Draft | null): Draft {
  if (!previous) return next;
  const same = <T extends { id: string }>(items: T[], before: { id: string }[]) => items.map((item, index) => ({ ...item, id: before[index]?.id ?? item.id }));
  return {
    ...next,
    about: same(next.about, previous.about),
    work: same(next.work, previous.work),
    projects: same(next.projects, previous.projects),
    skills: same(next.skills, previous.skills),
    history: same(next.history, previous.history),
  };
}

const sameContent = (draft: Draft, base: PortfolioDraft) => JSON.stringify(fromDraft(draft)) === JSON.stringify(base.content ?? DEFAULT_CONTENT);

/** 관리실의 포트폴리오: 포트폴리오 페이지, 홈의 한 줄 소개, PDF 에 나가는 내용을 고침 (portfolio:write, 주인장) */
export function AdminPortfolio() {
  const [base, setBase] = useState<PortfolioDraft | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>(NO_STATUS);
  const [busy, setBusy] = useState(false);
  const [conflict, setConflict] = useState(false);
  // 새로 넣은 경력, 프로젝트는 펼친 채로 보여 줌
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set());
  const latest = useRef<{ draft: Draft | null; base: PortfolioDraft | null }>({ draft: null, base: null });

  const load = useCallback(
    (restore: boolean) =>
      getPortfolioDraft().then(
        (value) => {
          const resumed = restore && kept?.version === value.version ? kept.draft : null;
          setBase(value);
          setDraft(resumed ?? toDraft(value.content ?? DEFAULT_CONTENT));
          setError(null);
          setConflict(false);
          if (resumed) setStatus({ message: '저장하지 않은 고침을 이어서 엽니다.', tone: '' });
        },
        (reason) => setError(errorMessage(reason)),
      ),
    [],
  );

  useEffect(() => {
    load(true);
  }, [load]);

  const dirty = Boolean(draft && base && !sameContent(draft, base));
  useEffect(() => {
    latest.current = { draft, base };
  });

  // 저장하지 않고 창을 닫거나 새로고침하면 묻고, 관리실의 다른 칸으로 옮기면 메모리에 남겨 둠
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  useEffect(
    () => () => {
      const { draft: current, base: loaded } = latest.current;
      kept = current && loaded && !sameContent(current, loaded) ? { version: loaded.version, draft: current } : null;
    },
    [],
  );

  if (error) {
    return (
      <section className="admin-block" aria-labelledby="portfolio-title">
        <div className="community-section-head">
          <h3 id="portfolio-title">포트폴리오</h3>
        </div>
        <p className="community-empty">{error}</p>
      </section>
    );
  }
  if (!draft || !base) {
    return (
      <section className="admin-block" aria-labelledby="portfolio-title">
        <div className="community-section-head">
          <h3 id="portfolio-title">포트폴리오</h3>
        </div>
        <p className="community-empty">불러오는 중</p>
      </section>
    );
  }

  const content = fromDraft(draft);
  const chars = countChars(content);
  const update = (next: Partial<Draft>) => setDraft({ ...draft, ...next });
  const updateEntry = (kind: 'work' | 'projects', id: string, next: EntryDraft) => update({ [kind]: draft[kind].map((item) => (item.id === id ? next : item)) });
  const addEntry = (kind: 'work' | 'projects') => {
    const entry = emptyEntry();
    setOpened(new Set([...opened, entry.id]));
    update({ [kind]: [...draft[kind], entry] });
  };

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    // 접어 둔 칸 안에 빈 칸이 있으면 브라우저가 알려 줄 수 있게 펼침
    form.querySelectorAll(':invalid').forEach((element) => element.closest('details')?.setAttribute('open', ''));
    if (!form.reportValidity()) return;
    if (chars > LIMIT.totalChars) {
      setStatus({ message: `전체 글자 수가 ${formatCount(chars, LIMIT.totalChars)}자라 저장할 수 없습니다.`, tone: 'error' });
      return;
    }
    setBusy(true);
    try {
      const saved = await savePortfolio(content, base!.version);
      setBase(saved);
      setDraft(keepIds(toDraft(saved.content ?? DEFAULT_CONTENT), draft));
      setStatus({ message: '저장했습니다. 포트폴리오 페이지, 홈의 한 줄 소개, PDF 에 바로 나갑니다.', tone: 'ok' });
    } catch (reason) {
      setConflict(errorStatus(reason) === 409);
      setStatus({ message: errorMessage(reason), tone: 'error' });
    } finally {
      setBusy(false);
    }
  }

  function discard() {
    if (!confirm('저장하지 않은 고침을 버리고 마지막으로 저장한 내용으로 돌릴까요?')) return;
    setDraft(keepIds(toDraft(base!.content ?? DEFAULT_CONTENT), draft));
    setStatus({ message: '고친 것을 버렸습니다.', tone: '' });
  }

  async function reset() {
    if (!confirm('관리실에서 고친 내용을 지우고 코드에 둔 기본판으로 되돌릴까요? 포트폴리오 페이지와 PDF 가 바로 기본판으로 바뀝니다.')) return;
    setBusy(true);
    try {
      await resetPortfolio();
      setBase({ content: null, updatedAt: null, version: 0 });
      setDraft(keepIds(toDraft(DEFAULT_CONTENT), draft));
      setStatus({ message: '기본판으로 되돌렸습니다.', tone: 'ok' });
    } catch (reason) {
      setStatus({ message: errorMessage(reason), tone: 'error' });
    } finally {
      setBusy(false);
    }
  }

  async function reload() {
    if (dirty && !confirm('다른 곳에서 저장한 내용을 다시 불러오면 여기서 고친 것은 사라집니다. 불러올까요?')) return;
    kept = null;
    await load(false);
    setStatus({ message: '다시 불러왔습니다.', tone: '' });
  }

  return (
    <section className="admin-block" id="portfolio-editor" aria-labelledby="portfolio-title">
      <div className="community-section-head">
        <h3 id="portfolio-title">포트폴리오</h3>
        <span className="community-meta">{base.updatedAt ? `고친 내용, ${formatDateTime(base.updatedAt)} 저장` : '기본판을 보여 주는 중'}</span>
      </div>
      <p className="community-meta pf-intro">
        저장하면 포트폴리오 페이지, 홈의 한 줄 소개, PDF 에 바로 나갑니다. 아직 고친 적이 없으면 코드에 둔 기본판이 보입니다. 이름과 연락처는 코드에서만 바꿉니다.
      </p>

      <form className="community-form pf-editor" onSubmit={save}>
        <fieldset disabled={busy}>
          <legend>한 줄 소개</legend>
          <label className="sr" htmlFor="pf-lead">
            한 줄 소개
          </label>
          <input id="pf-lead" required maxLength={LIMIT.lead} value={draft.lead} onChange={(event) => update({ lead: event.target.value })} />
        </fieldset>

        <fieldset disabled={busy}>
          <legend>소개</legend>
          {draft.about.map((item, index) => (
            <div className="pf-row pf-row-about" key={item.id}>
              <div>
                <label htmlFor={`${item.id}-label`}>이름</label>
                <input
                  id={`${item.id}-label`}
                  required
                  maxLength={LIMIT.about.label}
                  value={item.label}
                  onChange={(event) => update({ about: draft.about.map((row) => (row.id === item.id ? { ...row, label: event.target.value } : row)) })}
                />
              </div>
              <div>
                <label htmlFor={`${item.id}-text`}>글</label>
                <textarea
                  id={`${item.id}-text`}
                  required
                  rows={3}
                  maxLength={LIMIT.about.text}
                  value={item.text}
                  onChange={(event) => update({ about: draft.about.map((row) => (row.id === item.id ? { ...row, text: event.target.value } : row)) })}
                />
              </div>
              <ListTools
                label={item.label || `소개 ${index + 1}`}
                index={index}
                count={draft.about.length}
                onMove={(step) => update({ about: move(draft.about, index, step) })}
                onRemove={() => update({ about: draft.about.filter((row) => row.id !== item.id) })}
              />
            </div>
          ))}
          {draft.about.length < LIMIT.about.max && (
            <button className="text-btn pf-add" type="button" onClick={() => update({ about: [...draft.about, { id: nextId(), label: '', text: '' }] })}>
              소개 한 칸 더하기
            </button>
          )}
        </fieldset>

        {(['work', 'projects'] as const).map((kind) => {
          const label = kind === 'work' ? '경력' : '프로젝트';
          const items = draft[kind];
          const max = kind === 'work' ? LIMIT.work : LIMIT.projects;
          return (
            <fieldset disabled={busy} key={kind}>
              <legend>{label}</legend>
              {items.map((entry, index) => (
                <EntryEditor
                  key={entry.id}
                  kind={label}
                  entry={entry}
                  index={index}
                  count={items.length}
                  open={opened.has(entry.id)}
                  disabled={busy}
                  onChange={(next) => updateEntry(kind, entry.id, next)}
                  onMove={(step) => update({ [kind]: move(items, index, step) })}
                  onRemove={() => {
                    if (confirm(`${label} '${entry.title || `새 ${label}`}' 칸을 뺄까요? 저장해야 페이지에서 빠집니다.`)) update({ [kind]: items.filter((item) => item.id !== entry.id) });
                  }}
                />
              ))}
              {items.length < max && (
                <button className="text-btn pf-add" type="button" onClick={() => addEntry(kind)}>
                  {label} 더하기
                </button>
              )}
            </fieldset>
          );
        })}

        <fieldset disabled={busy}>
          <legend>기술</legend>
          {draft.skills.map((group, index) => (
            <div className="pf-row pf-row-skill" key={group.id}>
              <div>
                <label htmlFor={`${group.id}-label`}>묶음</label>
                <input
                  id={`${group.id}-label`}
                  required
                  maxLength={LIMIT.skills.label}
                  value={group.label}
                  onChange={(event) => update({ skills: draft.skills.map((row) => (row.id === group.id ? { ...row, label: event.target.value } : row)) })}
                />
              </div>
              <div>
                <label htmlFor={`${group.id}-items`}>
                  기술 <small>쉼표로 나눔</small>
                </label>
                <input
                  id={`${group.id}-items`}
                  required
                  value={group.items}
                  onChange={(event) => update({ skills: draft.skills.map((row) => (row.id === group.id ? { ...row, items: event.target.value } : row)) })}
                />
              </div>
              <ListTools
                label={group.label || `기술 ${index + 1}`}
                index={index}
                count={draft.skills.length}
                onMove={(step) => update({ skills: move(draft.skills, index, step) })}
                onRemove={() => update({ skills: draft.skills.filter((row) => row.id !== group.id) })}
              />
            </div>
          ))}
          {draft.skills.length < LIMIT.skills.max && (
            <button className="text-btn pf-add" type="button" onClick={() => update({ skills: [...draft.skills, { id: nextId(), label: '', items: '' }] })}>
              기술 묶음 더하기
            </button>
          )}
        </fieldset>

        <fieldset disabled={busy}>
          <legend>이력</legend>
          {draft.history.map((item, index) => (
            <div className="pf-row pf-row-history" key={item.id}>
              <div>
                <label htmlFor={`${item.id}-when`}>때</label>
                <input
                  id={`${item.id}-when`}
                  required
                  maxLength={LIMIT.history.when}
                  value={item.when}
                  onChange={(event) => update({ history: draft.history.map((row) => (row.id === item.id ? { ...row, when: event.target.value } : row)) })}
                />
              </div>
              <div>
                <label htmlFor={`${item.id}-what`}>내용</label>
                <input
                  id={`${item.id}-what`}
                  required
                  maxLength={LIMIT.history.what}
                  value={item.what}
                  onChange={(event) => update({ history: draft.history.map((row) => (row.id === item.id ? { ...row, what: event.target.value } : row)) })}
                />
              </div>
              <div>
                <label htmlFor={`${item.id}-note`}>비고</label>
                <input
                  id={`${item.id}-note`}
                  maxLength={LIMIT.history.note}
                  value={item.note}
                  onChange={(event) => update({ history: draft.history.map((row) => (row.id === item.id ? { ...row, note: event.target.value } : row)) })}
                />
              </div>
              <ListTools
                label={item.what || `이력 ${index + 1}`}
                index={index}
                count={draft.history.length}
                onMove={(step) => update({ history: move(draft.history, index, step) })}
                onRemove={() => update({ history: draft.history.filter((row) => row.id !== item.id) })}
              />
            </div>
          ))}
          {draft.history.length < LIMIT.history.max && (
            <button className="text-btn pf-add" type="button" onClick={() => update({ history: [...draft.history, { id: nextId(), when: '', what: '', note: '' }] })}>
              이력 더하기
            </button>
          )}
        </fieldset>

        <div className="pf-actions">
          <button className="tape" type="submit" disabled={busy || !dirty}>
            {busy ? '저장하는 중' : '저장'}
          </button>
          <button className="text-btn" type="button" disabled={busy || !dirty} onClick={discard}>
            고친 것 버리기
          </button>
          {base.content && (
            <button className="text-btn text-btn-danger" type="button" disabled={busy} onClick={reset}>
              기본판으로 되돌리기
            </button>
          )}
          {conflict && (
            <button className="text-btn" type="button" disabled={busy} onClick={reload}>
              다시 불러오기
            </button>
          )}
          <span className="pf-links">
            <Link href={routes.portfolio} target="_blank">
              페이지 보기
            </Link>
            <a href={PORTFOLIO_PDF.href} target="_blank" rel="noopener">
              PDF 보기
            </a>
          </span>
          <span className={chars > LIMIT.totalChars ? 'pf-count is-over' : 'pf-count'}>{formatCount(chars, LIMIT.totalChars)}자</span>
          <FormStatus status={status} className="pf-status" />
        </div>
      </form>
    </section>
  );
}
