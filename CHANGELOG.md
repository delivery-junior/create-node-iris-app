# Changelog

## 2.1.0 — 템플릿 Iris-EX 지원 (접속 토큰·인증서 지문)

생성되는 프로젝트가 `.env` 의 `IRIS_TOKEN`·`IRIS_TLS_FINGERPRINT` 를 `Bot` 과 `KakaoLink` 에 넘기고, `@delivery-junior/node-iris` `^1.9.0` 을 씁니다. 값을 비워 두면 upstream Iris 에 대한 동작은 이전과 같습니다. CLI 사용법은 바뀌지 않았습니다.

- 템플릿: [Iris-EX](https://github.com/delivery-junior/Iris-EX) 접속 토큰을 넘깁니다 ([#27](https://github.com/delivery-junior/create-node-iris-app/issues/27)). 두 템플릿의 `src/app.ts` 가 `IRIS_TOKEN`·`IRIS_TLS_FINGERPRINT` 를 `Bot` 의 `token`·`tlsFingerprint` 옵션으로, `simple` 의 `CustomMessageController` 가 같은 값을 `KakaoLink` 네 번째 인자로 넘깁니다. 값이 비어 있으면 upstream Iris 에 대한 동작은 이전과 같습니다.
- 템플릿: `simple` 의 `CustomMessageController` 가 `.env.example` 에 없는 `IRIS_HOST` 를 읽어 카카오링크 주소가 늘 비어 있던 문제를 고쳤습니다. 이제 `IRIS_URL` 을 씁니다.
- 템플릿: `.env.example`·템플릿 README 에 `IRIS_TOKEN`·`IRIS_TLS_FINGERPRINT` 를 더하고, README 의 카카오링크 예제를 네 인자로, 웹훅 예제를 실제 `Bot` 시그니처(`new Bot(name, url, { webhookPort })`)로 고쳤습니다.
- 생성되는 프로젝트의 `@delivery-junior/node-iris` 범위를 `^1.8.0` → `^1.9.0` 으로 올렸습니다 (`token`·`tlsFingerprint` 옵션은 1.9.0 부터).
- 테스트: 생성 결과의 `.env.example`·`src/app.ts` 에 토큰·지문 설정이 있는지(`test/index.test.ts`), smoke 검사가 모든 `new Bot(`·`new KakaoLink(` 에 `IRIS_TOKEN`·`IRIS_TLS_FINGERPRINT` 를 넘기는지와 `IRIS_HOST` 가 없는지 확인합니다 (`scripts/smoke.mjs`).

## 2.0.3 — npm 실행 진입점 분리 + 테스트·문서 정비

생성 결과와 CLI 동작 변화는 없습니다. `create-node-iris-app` 명령의 진입점이 `bin/create-node-iris-app.js` 로 바뀌었고,
테스트 커버리지(줄·분기·함수 100%)와 운영 문서를 정비했습니다.

- 문서: `GOVERNANCE.md`·`CONTRIBUTING.md` 를 실제 운영에 맞춤 — 두 번째 메인테이너 계정(@delivery-jr-automate, 승인은 AI 자동 검토로 표시)을 역할 표와 연속성 절에 넣고, `main` 보호 규칙(코드 오너 승인 1건, 마지막 push 뒤 승인, 스레드 해결, 필수 검사, 관리자도 우회 없음)을 적었습니다. `ROADMAP.md` 커버리지 항목(80% 기준 달성 → 유지), `docs/SECURITY-ASSURANCE.md` 의존성 감시 설명(npm audit → Dependabot 알림·보안 업데이트, Scorecard, CodeQL)을 고쳤습니다.
- 문서: 운영 방식(`GOVERNANCE.md`), 로드맵(`ROADMAP.md`), 행동 강령(`CODE_OF_CONDUCT.md`, Contributor Covenant 2.1),
  구조(`docs/ARCHITECTURE.md`), 보안 요구 사항·보증(`docs/SECURITY-ASSURANCE.md`) 추가.
  `CONTRIBUTING.md` 에 DCO 서명·코드 리뷰 기준·코딩 스타일, `SECURITY.md` 에 배포본 검증 방법(서명·출처 증명·재현 빌드) 추가.
- 테스트: 빌드된 CLI 를 실제로 실행하는 `test/cli.test.ts` (모든 템플릿 생성, 잘못된 이름·템플릿·패키지 매니저 거부, 기존 디렉터리 보호, 값 기록).
- 개발: Prettier(`format:check`)를 CI 에서 강제하고 코드 형식을 맞춤. TypeScript 추가 검사(`noUnusedLocals` 등) 켬.
  CI 에서 테스트 커버리지 측정(`coverage`, Node 내장).
- 테스트: `test/index.test.ts` — 빌드된 CLI 를 같은 프로세스에서 실행하며 프롬프트(`deps.prompt`)와 의존성 설치(`deps.install`)를
  가짜로 바꿔 대화형 질문·기본값, 명령줄 값만 빼고 묻기, 두 템플릿의 생성 결과(자리표시자·`.gitignore`·`.env`), 기존 폴더 덮어쓰기 확인,
  설치 실패 안내, 복사 실패·잘못된 입력의 종료 코드를 검사합니다. 줄 커버리지 61.9% → 99.0%.
- 내부: 테스트에서 바꿔 끼울 수 있게 프롬프트·설치를 `deps` 객체로, 명령 정의를 `createProgram()` 으로 묶었습니다.
  export 를 선언 옆으로 옮겼습니다 (파일 끝의 `export { … }` 때문에 source map 커버리지가 최상위 줄을 덮이지 않은 것으로 잘못 세었습니다).
  CLI 동작은 같습니다.
- CI: 줄 커버리지가 80% 미만이면 실패합니다 (`npm run coverage`, `--test-coverage-lines=80`). `lcov.info` 를 만들어
  [Codecov](https://codecov.io/gh/delivery-junior/create-node-iris-app) 에 OIDC 로 올립니다 (`codecov.yml`, 목표 80%).
  `test/sources.test.ts` 가 모든 `src/` 모듈을 불러와, 테스트가 import 하지 않는 파일도 기준에 포함됩니다.
- 패키지: npm `bin` 진입점을 `bin/create-node-iris-app.js` 로 옮겼습니다. 이 파일이 shebang 을 갖고 `dist/index.js` 를 불러 실행합니다.
  `src/index.ts` 에서는 shebang 을 뺐습니다 (tsc 가 shebang 을 source map 매핑 없이 복사해 커버리지가 그 줄을 항상 덮이지 않은 것으로 셌습니다).
  `create-node-iris-app` 명령과 `node dist/index.js` 실행은 그대로 동작합니다. smoke 테스트와 `test/cli.test.ts` 는 실제 배포되는 `bin` 진입점으로 실행합니다.

## 2.0.2 — 생성 값 이스케이프 수정 + 템플릿 오류 기록 수정

### 수정

- `-d/--description`, `-a/--author` 값에 `"` 나 `\` 가 있으면 생성된 `package.json` 이 깨진 JSON 이 되던 문제를 고쳤습니다. `package.json` 에는 JSON 문자열로 이스케이프해 넣습니다.
- 값에 `$&`, `$'` 같은 문자열이 있으면 `String.replace` 의 치환 패턴으로 해석되어 다른 글자로 바뀌던 문제를 고쳤습니다. 값은 그대로 들어갑니다.
- 생성된 봇의 `CustomErrorController` 가 `ErrorContext` 를 받도록 고쳤습니다. 이전에는 예외 대신 컨텍스트 객체에서 `message` 를 읽어 항상 "Unknown error" 가 기록됐습니다. 템플릿 README 예시도 고쳤습니다.
- 생성된 봇의 종료 처리(SIGINT/SIGTERM): `app.stop()` 이 실패하면 처리되지 않은 rejection 대신 로그를 남기고 종료 코드 1 로 끝냅니다.
- `new-delete-member` 템플릿: 추방 피드를 `isOpenChatKickedUserFeed` 로 판별하고 Prisma 모델 타입(`Member`, `MemberActivity`)을 써서 `any` 를 없앴습니다.
- 의존성 설치를 셸 없이 `execFileSync(<npm|pnpm|yarn>, ["install"])` 로 실행합니다 (Windows 는 .cmd 실행을 위해 셸 사용).

### 개발

- 프로젝트 폴더 안의 파일 경로는 `fileIn()` 으로 만들어, 절대 경로나 `..` 가 섞이면 실패합니다 (+ 속성 테스트).
- 이름 검증·옵션 파싱·템플릿 치환을 `src/util.ts` 로 분리하고, [fast-check](https://fast-check.dev) 속성 기반 테스트(`test/property.test.ts`, `npm test`)를 추가해 CI 에서 실행합니다.
- CLI 의존성(chalk, commander, fs-extra, inquirer, ora)을 정확한 버전으로 고정했습니다. `npm create` 로 실행할 때 검증된 버전만 설치되며, 업데이트는 Dependabot PR 로 받습니다.
- 프로젝트 폴더 경로를 `resolveProjectDir()` 로 만들고, 결과가 현재 폴더의 바로 아래가 아니면 실패하도록 한 번 더 확인합니다.
- Codacy 설정(`.codacy.yml`): 패키지에 들어가지 않는 `scripts/`(smoke 테스트)·`.github/assets/src/` 만 분석에서 제외. 검증된 경로·명령에 대한 오탐은 이유와 함께 `// nosemgrep`·`eslint-disable-next-line` 으로 표시.
- `CONTRIBUTING.md` 추가(기여 절차·코드 기준·테스트 정책), `SECURITY.md` 에 답변·수정 기한 추가.

## 2.0.1 — 배포 자동화 확인 + 보안 설정 정비

생성되는 프로젝트는 바뀌지 않습니다. GitHub Actions(npm Trusted Publishing)로 자동 배포되는 첫 버전이며, npm provenance 가 붙습니다.

- CodeQL 정적 분석, Dependabot(github-actions·npm 주간) 추가.
- `SECURITY.md` 추가, 비공개 취약점 제보 활성화.
- 배포 워크플로: `npm install -g npm@latest` 대신 Node 24 내장 npm(11.5.1 이상) 확인, 릴리스 게시로만 배포(태그 push 중복 실행 제거).
- 릴리스에 npm tarball·SHA-256·Sigstore 출처 증명(`.intoto.jsonl`) 첨부.
- `main` 브랜치 규칙(강제 push·삭제 금지, 선형 기록, CI 필수).

## 2.0.0

패키지 이름과 의존 라이브러리 스코프가 바뀌는 메이저 릴리스입니다.

### 변경

- 패키지 이름 `create-node-iris-app` → `@delivery-junior/create-node-iris-app`. 실행 명령(bin)은 `create-node-iris-app` 그대로입니다.
  - `npm create @delivery-junior/node-iris-app@latest` / `pnpm create @delivery-junior/node-iris-app` / `yarn create @delivery-junior/node-iris-app`
- 생성되는 프로젝트가 `@delivery-junior/node-iris` (`^1.8.0`, 새 이름의 첫 공개 버전) 를 사용합니다. 이전에는 `latest` 로 고정되지 않은 버전이 들어갔습니다.
- 생성 프로젝트의 `pnpm.onlyBuiltDependencies` 에서 `sharp` 를 뺐습니다 (node-iris 1.8.0 이 더 이상 의존하지 않음).
- 템플릿 README 의 `addContextToSchedule` 사용법을 실제 시그니처 `(scheduleId, context)` 로 고쳤습니다. `BANNED_USERS` 가 node-iris 1.8.0 부터 실제로 적용됨을 적었습니다.
- npm 배포를 Trusted Publishing(OIDC)으로 바꿨습니다 (npm 토큰 사용 안 함, provenance 자동).
- 원본 소스 저장소에 접근할 수 없어, 배포된 1.6.54 의 `dist/index.js` 로부터 TypeScript 소스(`src/index.ts`)를 복원했습니다. 동작은 1.6.54 와 같고 아래 항목만 추가/수정했습니다.
- Node.js 22.12 이상 필요 (`engines`). CLI 의존성 최신화: chalk 6, commander 15, inquirer 14, ora 10. CLI 런타임에 필요 없던 의존성(이전 node-iris 패키지, `prisma`, `@prisma/client`, `nodemon`)을 제거했습니다.

### 추가

- 비대화형 옵션: `-y/--yes`, `-d/--description`, `-a/--author`, `-p/--package-manager`, `--no-install`. 명령줄로 준 값은 다시 묻지 않습니다.
- `pnpm create` / `yarn create` 로 실행하면 해당 패키지 매니저를 기본값으로 선택합니다.
- 생성 프로젝트에 `.gitignore` 추가 (`.env`, `dist/`, Prisma 생성물 제외).
- 프로젝트 이름/템플릿 이름을 인자로 받을 때도 검증합니다.
- `--version` 이 실제 패키지 버전을 출력합니다 (이전에는 항상 `1.0.0`).

### 수정

- 템플릿 `README.md` 의 `{{PROJECT_NAME}}` 등 플레이스홀더가 치환되지 않던 문제.
- `new-delete-member`: 템플릿에 포함돼 있던 Prisma 생성물(`src/generated/prisma`, 약 21MB, linux 전용 엔진 바이너리 포함)을 제거하고 `postinstall` 에서 `prisma generate` 를 실행합니다. 출력 위치를 `generated/prisma` 로 옮겨 `tsc` 빌드 결과(`dist/`)에서도 클라이언트를 찾도록 했습니다.
- `simple`: 존재하지 않게 된 내부 경로(`node-iris/dist/services/BatchScheduler`) import 를 공개 API 기반 타입으로 교체, node-iris 1.7 의 `bigint` ID 타입에 맞게 수정.
- `.env.example` 의 예시 ID/키 값을 빈 값으로 변경.
- 의존성 설치 시 `process.chdir` 대신 `cwd` 옵션 사용.

## 1.6.54 및 이전

`create-node-iris-app` (비스코프)으로 배포된 이전 버전. 소스 이력은 남아 있지 않습니다.
