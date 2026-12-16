// 포트폴리오 내용의 기본판. 관리실 '포트폴리오' 칸에서 고친 내용이 DB 에 없으면 이 내용을 그대로 보여 줌
// 홈, 포트폴리오 페이지, 숨은 터미널, PDF(app/gawon-portfolio.pdf)가 모두 이 모양을 씀. 고친 내용이 있으면 그쪽이 앞섬 (lib/effective.ts)
// PDF 생성기 테스트(scripts/portfolio-pdf.test.mjs)가 Node 로 바로 불러오므로 다른 모듈을 import 하지 않고, 지워지는 타입 표기만 씀 (enum, namespace 금지)
// 문체 규칙: 가운뎃점, em dash, 수학 마이너스, 검은 사각형은 쓰지 않음 (scripts/portfolio-pdf.test.mjs 가 검사)
// 회사 항목은 보안서약서 기준으로 발주처, 시스템 이름, 협력 기관 이름을 쓰지 않음 (README '공개 전 확인할 것')

/** 한 줄 글. 문자열 사이에 형광펜(mark)이나 손글씨 메모(pen)를 섞을 수 있음 */
export type RichText = string | readonly (string | { mark: string } | { pen: string })[];

export interface Entry {
  title: string;
  period: string;
  /** 지금도 진행 중이면 기간에 형광펜을 칠함 */
  live?: boolean;
  award?: string;
  role?: string;
  desc?: string;
  points: readonly RichText[];
  stack: readonly string[];
  link?: string;
}

/** 관리실에서 고칠 수 있는 부분. 이름, 연락처, 주소는 검색 정보와 메타데이터에도 묶여 있어 코드에서만 바꿈 */
export interface PortfolioContent {
  lead: string;
  about: readonly { label: string; text: string }[];
  work: readonly Entry[];
  projects: readonly Entry[];
  skills: readonly { label: string; items: readonly string[] }[];
  history: readonly { when: string; what: string; note?: string }[];
}

export interface Portfolio extends PortfolioContent {
  name: string;
  email: string;
  github: string;
  siteUrl: string;
}

export const portfolio: Portfolio = {
  name: '김가원',
  lead: 'AI 플랫폼의 화면부터 서버 연동까지 개발하는 Software Engineer입니다.',
  email: 'kgw1999zz@naver.com',
  github: 'https://github.com/wongakim-99',
  siteUrl: 'https://gawondev.com',

  about: [
    {
      label: '회사에서',
      text: '국가 R&D 과제의 공공 분야 통합 데이터 플랫폼에서 Java, Spring Boot API와 Vue 3 화면을 개발합니다. 전체 아키텍처를 정리하고, 외부 AI 엔진을 H200 추론 환경과 서비스에 연결했습니다. 장시간 분석의 비동기 처리, 그래프 데이터 적재와 외부망이 차단된 현장 설치를 맡았으며, AI 에이전트의 결과도 코드와 실제 실행으로 확인합니다.',
    },
    {
      label: '학교에서',
      text: "상명대학교 소프트웨어학과를 졸업했습니다. 동아리 리크루팅 플랫폼 '똑똑'에서 인증 정합성과 가변 지원서를 설계하고 AWS 환경에서 부하 테스트를 진행했으며, 한국어 학습 플랫폼 '이로운'으로 2025 세종 DX 해커톤 최우수상을 받았습니다.",
    },
    {
      label: '집에서',
      text: '집 노트북을 직접 서버로 만들어 이 사이트(포트폴리오, 블로그, 피드)를 운영합니다. 사이트만 Cloudflare Tunnel로 공개하고 관리 도구는 Tailscale 사설망에 두었으며, 같은 서버에서 친구의 앱도 격리해 호스팅합니다.',
    },
  ],

  work: [
    {
      title: '㈜씨에스리',
      period: '2026.06 ~ 재직 중',
      role: '솔루션 개발센터 1팀 / Software Engineer (계약직)',
      desc: '국가 R&D 과제 / 공공 분야 통합 데이터 플랫폼',
      points: [
        ['서버 배치, API 호출 관계, 데이터 저장 위치를 draw.io 구성도로 정리. 서비스 4종과 개발 서버 10대를 코드, 설정, TCP 연결, 호출 지표로 대조해 연결선 56개의 근거와 포트 불일치 0건 확인 ', { pen: '(2026.11)' }],
        ['협력 기관 원격 API로 약 40분 걸리던 문서 OCR을, 제공받은 엔진 소스를 사내 서버에 통합해 ', { mark: '1분 이내' }, '로 단축 (시험 문서 기준). 외부망이 차단된 현장에서도 같은 구성으로 동작'],
        '납품 FastAPI 엔진의 원본을 보존하고 CPU 전처리와 NVIDIA H200 GPU 추론을 분리. 공용 vLLM 연동, 모델 API, 원격 어댑터와 STT 작업자 구현',
        '의존성 충돌을 재현해 로딩 순서를 조정하고 WhisperX 실행 환경과 cuDNN 경로 격리. 이미지 4건의 판정과 점수, 합성 음성 1건의 응답 필드 13개를 원본 실행 결과와 대조',
        '엔진에 보내는 원본 파일은 presigned URL로, 파일 없는 호출만 API Gateway로 중계하도록 경로 분리. 엔진 원본 수정 없이 적용하고 173MB 영상을 저장소에서 0.6초에 받아 분석까지 정상 동작 확인',
        '자료 업로드, 유형별 엔진 호출, 사용자 확정, 결과 저장과 상태 조회를 연결. 장시간 분석은 즉시 queued로 응답하고 단일 작업자와 최대 50건 대기열로 실행. 긴 외부 호출은 트랜잭션 밖으로 빼고 STT와 VLM 결과 저장 영역을 나눠 덮어쓰기 방지',
        'Vue 3 포털과 분석도구의 UI/UX 개발. 자료 종류를 직접 선택하게 바꿔 파일명 접두사 의존을 없애고 비동기 분석 상태, 결과 미리보기, 실패 안내 구현',
        '협력사가 정의한 온톨로지에 따라 업무 데이터와 분석 결과를 노드, 관계, 속성으로 변환해 AgensGraph에 적재. 그래프 생성, 상태 조회, 미리보기 API를 구현하고 두 표본에서 원본 RDB와 관계 방향, 건수, 금액 합계 대조',
        '외부망이 차단된 현장 설치. 서버별 설치 묶음과 단일 설치 스크립트를 인터넷을 끊은 리허설 서버와 사내 시험 VM 10대에서 검증하고, SSH로만 접속하는 현장에 맞춰 허브 방식으로 재설계. 멈춘 단계와 사유를 한글로 출력해 USB에 기록',
        ['상태 테이블을 읽는 Marquez 사후 기록기로 처리 상태 5,009건을 실행 이력 2,868개로 반영. 로컬 검증에서 계보 미추적 ', { mark: '75건 → 0건' }],
        '개발 서버 10대의 node-exporter와 Docker 서버 9대의 cAdvisor 관제 구성. Jenkins 배포에 모델 가중치 보존, 엔진별 의존성 분리, 배포 후 실제 호출 확인 반영',
        'HWPX, DOCX 변환에서 자리 표시만 남던 표를 엔진이 낸 표 CSV로 복원. 시험 문서 2건을 공급사 상용 엔진 결과와 글자 단위로 대조',
        'Orca에서 Claude, Codex 세션에 분석, 구현, 문서 역할을 나눠 맡기고 Git worktree별 변경 범위와 병합 순서 관리. 결과는 diff, 테스트, API 응답, 실제 화면으로 검증한 뒤 통합',
      ],
      stack: ['Java', 'Spring Boot', 'MyBatis', 'Vue 3', 'TypeScript', 'Python', 'FastAPI', 'PostgreSQL', 'AgensGraph', 'MinIO', 'vLLM', 'Docker', 'Jenkins', 'Prometheus', 'Grafana', 'Marquez'],
    },
  ],

  projects: [
    {
      title: 'gawondev 홈서버와 개인 사이트',
      period: '2026.09 ~ 운영 중',
      live: true,
      role: '개인 프로젝트 / 1인 구축, 개발, 운영',
      desc: '집 노트북을 직접 서버로 만들어 이 사이트(포트폴리오, 블로그, 회원제 피드)를 운영. 같은 서버에서 관리 패널, 개인 자동화 앱, 친구의 앱도 함께 돌림',
      points: [
        '설치 USB와 BIOS 설정(Secure Boot 해제, 부팅 순서, 전원 연결 시 자동 켜짐)부터 Ubuntu 24.04 설치까지 직접 구성',
        '노트북 한 대에 서비스 4개. 사이트만 Cloudflare Tunnel로 공개하고 관리 패널과 개인 자동화 앱은 Tailscale 사설망 전용, 친구 앱은 별도 주소와 격리 컨테이너로 두어 공개 범위를 셋으로 나눔',
        '친구의 아침 경제 브리핑 앱을 LXD 컨테이너 하나에 격리해 호스팅. CPU 가중치 10 대 100, 메모리 2GiB 상한, 망 ACL로 내 DB, 저장소, 관리 패널, 호스트 SSH 연결이 막히는 것을 직접 확인',
        'main push 시 홈서버 self-hosted runner가 검사, 빌드 후 교체하고 실패하면 직전 이미지로 자동 복구. 배포 1분 36초 ~ 2분',
        '관리실 서버 상태(점검표 11항목, 1분 집계 7일 보관)와 봇 방어(털기 주소 10분에 3번이면 하루 차단) 구성. 1분에 584번 두드린 주소를 3초 만에 차단',
        ['방문자 요청 길과 배포 길을 영역 셋으로 나눠 점검하고, 코드와 테스트로 재현된 ', { mark: '악용 가능한 문제 9건' }, ' 수정 (높음 2, 중간 4, 낮음 3). CSP, HSTS, 로그의 IP 가림 추가'],
        '보안 공지 확인 후 Tailscale, Docker, containerd 갱신과 재부팅. 관리 패널 운영 의존성 취약점 critical 1, high 22 → 0. DB는 매일 04:00 읽기 전용 계정으로 백업',
        '친구의 오픈소스 관리 패널을 이 서버에 맞게 고쳐 운영. Linux에서 안 뜨던 3건 수정, 내부 망 DB 백업, IP 차단 목록을 사이트 api와 연동',
      ],
      stack: ['Next.js', 'NestJS', 'TypeScript', 'MongoDB', 'MinIO', 'Caddy', 'Docker Compose', 'LXD', 'Cloudflare Tunnel', 'Tailscale', 'GitHub Actions', 'Ubuntu'],
      link: 'https://github.com/wongakim-99/portfolio',
    },
    {
      title: "반려동물 분양 매칭 플랫폼 '포퐁'",
      period: '2026.03 ~ 진행 중',
      live: true,
      role: '팀 프로젝트 / 백엔드 개발',
      desc: '반려동물 브리더와 입양자를 연결하는 분양 매칭 플랫폼',
      points: [
        '5xx 오류를 Discord Webhook으로 즉시 알리고 5분 쿨다운으로 중복 방지 (스택트레이스, 요청 경로, 사용자 ID 동봉)',
        'Loki, Promtail, Grafana로 로그를 수집하고 Blue/Green 배포 환경별로 장애 원인 추적',
        'E2E 테스트를 구현 위임 조건으로 먼저 작성하고 typecheck와 test:e2e로 AI 결과 검증. 커밋과 브랜치 변경은 개발자가 판단하도록 작업 범위 명시',
      ],
      stack: ['NestJS 11', 'TypeScript', 'MongoDB', 'Redis', 'BullMQ', 'Kafka', 'AWS S3', 'Loki', 'Grafana'],
      link: 'https://github.com/Pawpong/pawpong_backend',
    },
    {
      title: "동아리 리크루팅 플랫폼 '똑똑'",
      period: '2025.06 ~ 2025.10',
      role: '상명대학교 팀 프로젝트 / 백엔드 개발',
      desc: '학교 동아리 리크루팅 및 지원 관리 서비스',
      points: [
        '다중 서버의 토큰 정합성을 Redis 중앙화로 해결하고 TTL로 자동 만료 처리',
        '동아리마다 다른 지원서 양식을 PostgreSQL JSONB로 수용해 질문 변경 시 DDL 변경 없이 대응',
        'JMeter로 가상 사용자 100명, 6,000건 시나리오를 구성해 AWS(ALB, Auto Scaling)에서 사전 부하 테스트. CloudWatch로 CPU 10~30%, ALB 대역폭 40% 미만 확인',
      ],
      stack: ['Java 17', 'Spring Boot', 'PostgreSQL', 'Redis', 'QueryDSL', 'AWS (EB, ALB, RDS, S3)', 'GitHub Actions', 'JMeter'],
      link: 'https://github.com/wongakim-99/backend',
    },
  ],

  skills: [
    { label: 'Language', items: ['Java', 'Python', 'TypeScript', 'JavaScript'] },
    { label: 'Backend', items: ['Spring Boot', 'MyBatis', 'JPA', 'QueryDSL', 'FastAPI', 'NestJS'] },
    { label: 'Frontend', items: ['Vue 3', 'TypeScript', 'Vite', 'Vitest'] },
    { label: 'Data', items: ['PostgreSQL', 'AgensGraph', 'MySQL', 'MongoDB', 'Redis', 'MinIO'] },
    { label: 'Observability', items: ['Prometheus', 'Grafana', 'Micrometer', 'Loki', 'Promtail'] },
    { label: 'Infra, Test', items: ['Docker', 'Jenkins', 'GitHub Actions', 'AWS', 'NCP', 'JUnit', 'JMeter'] },
    { label: 'AI, Workflow', items: ['vLLM', 'Claude Code', 'Codex', 'Orca', 'Git worktree', 'MCP'] },
  ],

  history: [
    { when: '2026.06', what: 'OPIc IH (Intermediate High)' },
    { when: '2026.04 ~ 06', what: 'LG U+ 유레카 4기 백엔드 개발자 과정 수료', note: '멀티캠퍼스' },
    { when: '2026.02', what: '상명대학교 소프트웨어학과 졸업', note: '학점 3.48 / 4.5' },
    { when: '2025.08', what: '2025 세종 DX 해커톤 최우수상', note: '(재)세종테크노파크' },
    { when: '2025.03', what: '조코딩 x OpenAI x Primer AI 해커톤 본선 진출', note: '1,300여 팀 중 상위 30위' },
  ],
};
