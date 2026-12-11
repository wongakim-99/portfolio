// 로컬 개발: API(메모리 Mongo, :3000)와 Next 페이지(:3001)를 한 터미널에서 같이 띄움
// 로그를 따로 보고 싶으면 터미널 두 개에서 npm run dev:api, npm run dev:web 을 각각 실행
import { spawn } from 'node:child_process';

// Windows 에서는 npm 이 npm.cmd 라서 shell 없이 spawn('npm') 하면 ENOENT 로 죽음 (2026-12-11 Windows 11 에서 확인)
// npm run dev 가 넘겨 주는 npm_execpath(npm-cli.js)를 지금 node 로 바로 실행해 OS 차이를 없앰. node 로 직접 부르면 예전처럼 npm
const npm = (args) => (process.env.npm_execpath
  ? spawn(process.execPath, [process.env.npm_execpath, ...args], { stdio: 'inherit' })
  : spawn('npm', args, { stdio: 'inherit' }));

const children = [
  ['api', ['run', 'dev', '-w', 'apps/api']],
  ['web', ['run', 'dev', '-w', 'apps/web']],
].map(([name, args]) => {
  const child = npm(args);
  child.on('exit', (code) => {
    console.log(`[dev] ${name} 종료 (${code ?? 'signal'})`);
    stop(code ?? 0);
  });
  return child;
});

let stopping = false;
function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) if (child.exitCode === null) child.kill('SIGTERM');
  setTimeout(() => process.exit(code), 500);
}
process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));
