# Changelog

## 다음 버전 (미배포)

생성 결과와 CLI 동작 변화는 없습니다.

- 문서: 운영 방식(`GOVERNANCE.md`), 로드맵(`ROADMAP.md`), 행동 강령(`CODE_OF_CONDUCT.md`, Contributor Covenant 2.1),
  구조(`docs/ARCHITECTURE.md`), 보안 요구 사항·보증(`docs/SECURITY-ASSURANCE.md`) 추가.
  `CONTRIBUTING.md` 에 DCO 서명·코드 리뷰 기준·코딩 스타일, `SECURITY.md` 에 배포본 검증 방법(서명·출처 증명·재현 빌드) 추가.
- 테스트: 빌드된 CLI 를 실제로 실행하는 `test/cli.test.ts` (모든 템플릿 생성, 잘못된 이름·템플릿·패키지 매니저 거부, 기존 디렉터리 보호, 값 기록).
- 개발: Prettier(`format:check`)를 CI 에서 강제하고 코드 형식을 맞춤. TypeScript 추가 검사(`noUnusedLocals` 등) 켬.
  CI 에서 테스트 커버리지 측정(`coverage`, Node 내장).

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
