'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { download, useChristmas, useChristmasSeason } from '@shared/lib';
import { Dialog } from '@shared/ui';
import { giveHighFive } from '@features/high-five';
import { closeTerminal, openTerminal, useTerminalOpen } from '@features/open-terminal';
import { toggleTheme } from '@features/theme-toggle';
import { christmasCountdown } from '../lib/christmas-tree';
import { complete, runCommand, type Output, type Part, type TerminalContext } from '../model/commands';
import { dirForPathname, displayPath, pageOf, type FsPath } from '../model/filesystem';
import { ChristmasTree } from './christmas-tree';
import './guest-terminal.css';

interface Line {
  id: number;
  parts: Part[];
}

const toParts = (output: Output, tone?: Part['tone']): Part[] => (typeof output === 'string' ? [{ text: output, tone }] : output);
const promptOf = (cwd: FsPath) => `guest@gawon-dev:${displayPath(cwd)}$`;

// 숨은 터미널. app/layout.tsx 에 하나만 두고 어느 페이지에서든 상단 버튼이나 ` 키로 엶
// 페이지를 옮겨도 그대로 남아 있어서, 다시 열면 지난 기록과 지금 위치(~/portfolio 등)가 이어짐
export function GuestTerminal() {
  const router = useRouter();
  const pathname = usePathname();
  const open = useTerminalOpen();
  const [cwd, setCwd] = useState<FsPath>(() => dirForPathname(pathname));
  const [previousCwd, setPreviousCwd] = useState<FsPath | null>(null);
  const [seenPathname, setSeenPathname] = useState(pathname);
  const [lines, setLines] = useState<Line[]>([]);
  const [input, setInput] = useState('');
  const [treeOn, setTreeOn] = useState(false);
  // 크리스마스 당일이면 첫인사와 tree 가 특별판으로 바뀜. 12월 1일부터는 첫인사에 tree 를 살짝 알려 줌
  const christmas = useChristmas();
  const season = useChristmasSeason();
  const [history, setHistory] = useState<string[]>([]);
  // mail 처럼 명령이 한 줄 입력을 기다리는 중이면 그 질문. 프롬프트 자리에 대신 보임
  const [question, setQuestion] = useState<string | null>(null);
  const answer = useRef<((value: string | null) => void) | null>(null);
  const historyIndex = useRef(0);
  const lineId = useRef(0);
  const greeted = useRef(false);
  const bodyRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // 링크를 눌러 다른 페이지로 가면 위치도 그 페이지의 디렉터리로 맞춤. cd 로 온 곳이면 그대로 둠
  if (pathname !== seenPathname) {
    setSeenPathname(pathname);
    if (pageOf(cwd) !== pathname) setCwd(dirForPathname(pathname));
  }

  // 글자를 드래그해 고르는 중이면 선택을 지우지 않도록 넘어감
  function focusInput() {
    if (getSelection()?.toString()) return;
    inputRef.current?.focus({ preventScroll: true });
  }

  const write = (parts: Part[]) => setLines((list) => [...list, { id: ++lineId.current, parts }]);

  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
  }, [lines]);

  useEffect(() => {
    if (!open) return;
    if (!greeted.current) {
      greeted.current = true;
      const hello: Part[] = [{ text: 'gawon-dev 에 오신 걸 환영해요. help 를 입력하면 쓸 수 있는 명령이 나와요.', tone: 'ok' }];
      if (christmas) hello.push({ text: '\n오늘은 크리스마스예요. tree 를 입력하면 산타가 다녀가요.', tone: 'ok' });
      else if (season) hello.push({ text: '\n12월이니까 tree 도 한번 입력해 보세요. 25일에는 산타도 다녀가요.', tone: 'dim' });
      setLines((list) => [...list, { id: ++lineId.current, parts: hello }]);
    }
    focusInput();
    // Safari 는 모달을 연 직후 창 자체로 포커스를 한 번 더 옮겨서, 그린 뒤에 다시 입력 칸으로 가져옴
    const frame = requestAnimationFrame(focusInput);
    return () => cancelAnimationFrame(frame);
  }, [open, christmas, season]);

  // 창 안 아무 데나 눌러도, 포커스가 입력 칸 밖에 있을 때 글자를 쳐도 입력 칸으로 감
  useEffect(() => {
    if (!open || treeOn) return;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      const input = inputRef.current;
      if (!input || document.activeElement === input || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key.length === 1 || event.key === 'Enter' || event.key === 'Backspace' || event.key === 'ArrowUp' || event.key === 'ArrowDown') input.focus();
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [open, treeOn]);

  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      const typing = event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable]');
      if (event.key === '`' && !typing && !event.metaKey && !event.ctrlKey) {
        event.preventDefault();
        openTerminal();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  function reply(value: string | null) {
    const resolve = answer.current;
    answer.current = null;
    setQuestion(null);
    resolve?.(value);
  }

  // 닫기 버튼, 바깥 클릭, exit. 트리가 돌고 있었으면 같이 끄고, 묻던 중이면 그만둠
  function close() {
    setTreeOn(false);
    reply(null);
    closeTerminal();
  }

  function stopTree() {
    setTreeOn(false);
    write([{ text: christmasCountdown(), tone: 'ok' }]);
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  const context: TerminalContext = {
    cwd,
    previousCwd,
    changeDir: (path) => {
      setPreviousCwd(cwd);
      setCwd(path);
      const page = pageOf(path);
      if (page !== pathname) {
        router.push(page);
        closeTerminal();
      }
    },
    show: (href) => {
      router.push(href);
      closeTerminal();
    },
    download,
    history,
    highFive: giveHighFive,
    toggleLamp: toggleTheme,
    startTree: () => setTreeOn(true),
    print: (output) => write(toParts(output)),
    ask: (text) =>
      new Promise((resolve) => {
        answer.current = resolve;
        setQuestion(text);
      }),
    clear: () => setLines([]),
    close,
  };

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const line = input;
    setInput('');
    void runLine(line);
  }

  async function runLine(line: string) {
    if (question !== null) {
      write([{ text: `${question} ${line}`, tone: 'cmd' }]);
      reply(line);
      return;
    }
    write([{ text: `${promptOf(cwd)} ${line}`, tone: 'cmd' }]);
    if (line.trim()) {
      setHistory((list) => [...list, line]);
      historyIndex.current = history.length + 1;
    }
    const result = await runCommand(line, { ...context, history: [...history, line] });
    if (!result) return;
    const parts = toParts(result.output, result.known ? undefined : 'dim');
    if (parts.some((part) => part.text)) write(parts);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowUp' && historyIndex.current > 0) {
      event.preventDefault();
      setInput(history[--historyIndex.current] ?? '');
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      historyIndex.current = Math.min(historyIndex.current + 1, history.length);
      setInput(history[historyIndex.current] ?? '');
    } else if (event.key === 'Tab') {
      event.preventDefault();
      const { value, candidates } = complete(input, cwd);
      setInput(value);
      if (candidates.length > 1) write([{ text: candidates.join('  '), tone: 'dim' }]);
    } else if (event.ctrlKey && event.key === 'c') {
      event.preventDefault();
      write([{ text: `${question ?? promptOf(cwd)} ${input}^C`, tone: 'cmd' }]);
      setInput('');
      reply(null);
    } else if (event.ctrlKey && event.key === 'l') {
      event.preventDefault();
      setLines([]);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={close}
      // 트리가 도는 중에 Esc 를 누르면 터미널은 두고 트리만 끔
      onCancel={(event) => {
        if (!treeOn) return;
        event.preventDefault();
        stopTree();
      }}
      className="term"
      labelledBy="term-title"
    >
      <div className="term-bar" onMouseUp={(event) => !treeOn && !(event.target as Element).closest('button') && focusInput()}>
        <span id="term-title">guest@gawon-dev: {displayPath(cwd)}</span>
        <span className="term-bar-tools">
          {/* 휴대폰은 트리가 도는 동안 자판이 없어 q 를 못 누르므로 위에서 끌 수 있게 함 */}
          {treeOn && (
            <button className="term-close" type="button" onClick={stopTree}>
              트리 끄기
            </button>
          )}
          <button className="term-close" type="button" onClick={close}>
            닫기
          </button>
        </span>
      </div>
      <div className="term-body" ref={bodyRef} onMouseUp={() => !treeOn && focusInput()}>
        {treeOn ? (
          <ChristmasTree onExit={stopTree} christmas={christmas} />
        ) : (
          <>
            <div className="term-out" aria-live="polite">
              {lines.map((line) => (
                <div key={line.id}>
                  {line.parts.map((part, index) => (
                    <span key={index} className={part.tone ? `t-${part.tone}` : undefined}>
                      {part.text}
                    </span>
                  ))}
                </div>
              ))}
            </div>
            {/* 크리스마스 시즌에 터치 화면에서는 tree 를 치지 않고 눌러서 실행 (자판을 띄우기 번거로운 휴대폰 방문자용) */}
            {season && question === null && (
              <button className="term-chip" type="button" onClick={() => void runLine('tree')}>
                tree 실행하기
              </button>
            )}
            <form className="term-line" onSubmit={submit}>
              <label htmlFor="term-input" className="term-prompt">
                {question ?? promptOf(cwd)}
              </label>
              <input
                ref={inputRef}
                id="term-input"
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={onKeyDown}
              />
            </form>
          </>
        )}
      </div>
    </Dialog>
  );
}
