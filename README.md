<div align="center">

<img src="https://raw.githubusercontent.com/delivery-junior/create-node-iris-app/main/.github/assets/og-create-node-iris-app.png" alt="create-node-iris-app — 명령 한 줄로 TypeScript 카카오톡 봇 시작" width="100%">

# create-node-iris-app

**명령 한 줄로 TypeScript 카카오톡 봇 시작**

```bash
npm create @delivery-junior/node-iris-app@latest
```

<p align="center">
  <a href="https://www.npmjs.com/package/@delivery-junior/create-node-iris-app"><img src="https://img.shields.io/npm/v/@delivery-junior/create-node-iris-app.svg" alt="npm"></a>
  <a href="./package.json"><img src="https://img.shields.io/node/v/@delivery-junior/create-node-iris-app" alt="node"></a>
  <a href="https://www.npmjs.com/package/@delivery-junior/create-node-iris-app#provenance"><img src="https://img.shields.io/badge/npm-provenance-blue?logo=npm" alt="npm provenance"></a>
  <a href="https://github.com/delivery-junior/create-node-iris-app/actions/workflows/ci.yml"><img src="https://github.com/delivery-junior/create-node-iris-app/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://github.com/delivery-junior/create-node-iris-app/actions/workflows/codeql.yml"><img src="https://github.com/delivery-junior/create-node-iris-app/actions/workflows/codeql.yml/badge.svg" alt="CodeQL"></a>
  <a href="https://codecov.io/gh/delivery-junior/create-node-iris-app"><img src="https://codecov.io/gh/delivery-junior/create-node-iris-app/graph/badge.svg" alt="codecov"></a>
  <a href="https://app.codacy.com/gh/delivery-junior/create-node-iris-app/dashboard"><img src="https://app.codacy.com/project/badge/Grade/8e88f10430874d3a864d1afbd816d0a7" alt="Codacy Badge"></a>
  <a href="https://scorecard.dev/viewer/?uri=github.com/delivery-junior/create-node-iris-app"><img src="https://api.scorecard.dev/projects/github.com/delivery-junior/create-node-iris-app/badge" alt="OpenSSF Scorecard"></a>
  <a href="https://www.bestpractices.dev/projects/17549"><img src="https://www.bestpractices.dev/projects/17549/badge" alt="OpenSSF Best Practices"></a>
  <a href="./LICENSE"><img src="https://img.shields.io/github/license/delivery-junior/create-node-iris-app" alt="license"></a>
</p>

[사용법](#사용법) · [템플릿](#템플릿) · [node-iris](https://github.com/delivery-junior/node-iris) · [node-iris 문서](https://github.com/delivery-junior/node-iris#문서) · [npm](https://www.npmjs.com/package/@delivery-junior/create-node-iris-app)

</div>

[@delivery-junior/node-iris](https://www.npmjs.com/package/@delivery-junior/node-iris) 기반 TypeScript 카카오톡 봇 프로젝트를 만들어 주는 CLI 입니다.

> 이전 이름: create-node-iris-app

> **English** — `create-node-iris-app` is a CLI that scaffolds a TypeScript KakaoTalk bot project using
> [@delivery-junior/node-iris](https://github.com/delivery-junior/node-iris). Run
> `npm create @delivery-junior/node-iris-app@latest my-bot` (options: `--template`, `--yes`, `--no-install`,
> `-p npm|pnpm|yarn`; see `--help`). The rest of this README is in Korean, but issues, pull requests and
> security reports in English are welcome (see [CONTRIBUTING.md](./CONTRIBUTING.md) and [SECURITY.md](./SECURITY.md)).

## 요구 사항

- Node.js **22.12 이상**
- npm, pnpm, yarn 중 하나
- 봇이 연결할 [Iris](https://github.com/dolidolih/Iris) 서버 (생성 단계에서는 필요 없음)

## 사용법

```bash
# npm
npm create @delivery-junior/node-iris-app@latest

# pnpm
pnpm create @delivery-junior/node-iris-app

# yarn
yarn create @delivery-junior/node-iris-app

# npx 로 직접 실행
npx @delivery-junior/create-node-iris-app@latest my-bot
```

`npm create @delivery-junior/node-iris-app` 는 npm 규칙에 따라 `@delivery-junior/create-node-iris-app` 패키지를 실행합니다.

인자 없이 실행하면 프로젝트 이름, 템플릿, 설명, 작성자, 패키지 매니저, 의존성 자동 설치 여부를 차례로 묻습니다. 프로젝트 이름을 인자로 주면 템플릿 선택은 건너뜁니다(기본 `simple`, `--template` 으로 지정).

### 옵션

| 옵션 | 설명 |
| --- | --- |
| `[project-name]` | 프로젝트 이름(폴더 이름). 영문, 숫자, `-`, `_` 만 허용 |
| `-t, --template <name>` | 템플릿: `simple`(기본), `new-delete-member` |
| `-d, --description <text>` | 프로젝트 설명 |
| `-a, --author <name>` | 작성자 |
| `-p, --package-manager <pm>` | `pnpm`, `npm`, `yarn`. 생략하면 실행한 패키지 매니저를 따릅니다 |
| `--no-install` | 의존성 설치를 건너뜀 |
| `-y, --yes` | 질문 없이 기본값으로 생성 (CI 용). 대상 폴더가 이미 있으면 실패합니다 |
| `-V, --version` / `-h, --help` | 버전 / 도움말 |

`npm create` 로 실행할 때는 옵션 앞에 `--` 를 붙여야 npm 이 아닌 CLI 로 전달됩니다.

```bash
npm create @delivery-junior/node-iris-app@latest my-bot -- --template new-delete-member -p npm
pnpm create @delivery-junior/node-iris-app my-bot --template simple --yes
```

## 템플릿

### `simple` (기본)

node-iris 의 컨트롤러와 데코레이터를 한눈에 볼 수 있는 예제 봇입니다.

- 컨트롤러 9종: Bootstrap, Batch, Chat, Message, NewMember, DeleteMember, Feed, Unknown, Error
- 명령어(`@BotCommand`, `@Prefix`), 권한(`@IsAdmin`, `@HasRole`), 방 제한(`@AllowedRoom`), 스로틀(`@Throttle`)
- 스케줄/배치(`@Schedule`, `@ScheduleMessage`), 부트스트랩(`@Bootstrap`)
- 메시지 타입별 / 피드 이벤트별 핸들러 예제

### `new-delete-member`

채팅방 멤버의 입장/퇴장/닉네임 변경을 [Prisma](https://www.prisma.io/) + SQLite 에 기록하는 봇입니다.

- `Room`, `Member`, `MemberActivity` 스키마 (`prisma/schema.prisma`)
- `npm install` 시 `postinstall` 에서 `prisma generate` 를 실행해 클라이언트를 `generated/prisma` 에 만듭니다 (생성물은 템플릿/깃에 포함하지 않음)
- `db:push`, `db:migrate`, `db:studio` 스크립트

## 생성되는 파일

```
my-bot/
├── .env              # .env.example 을 복사한 실제 설정 파일 (git 제외)
├── .env.example      # 설정 항목 예시 (값은 비어 있거나 예시값)
├── .gitignore
├── README.md         # 프로젝트 README (컨트롤러/데코레이터 가이드 포함)
├── package.json      # 이름/설명/작성자, @delivery-junior/node-iris 버전이 채워짐
├── tsconfig.json     # experimentalDecorators, emitDecoratorMetadata 사용
├── prisma/           # (new-delete-member 만)
└── src/
    ├── app.ts        # Bot 생성 및 컨트롤러 등록
    ├── index.ts      # 진입점 (SIGINT/SIGTERM 처리)
    └── controllers/
```

## 다음 단계

1. `cd my-bot`
2. 설치를 건너뛰었다면 `pnpm install` (또는 `npm install` / `yarn`)
3. `.env` 에서 `IRIS_URL` 을 Iris 서버 주소(`IP:PORT`)로 설정
   - `new-delete-member` 는 `DATABASE_URL` 도 확인하고 `pnpm run db:push` 로 DB 를 만듭니다
4. `pnpm run dev` 로 개발 모드 실행 (nodemon + ts-node)
5. 배포: `pnpm run build && pnpm start`

주요 환경 변수:

| 변수 | 설명 |
| --- | --- |
| `IRIS_URL` | Iris 서버 주소 (`IP:PORT`, Iris-EX 를 HTTPS 로 쓰면 `https://IP:PORT`). 필수 |
| `IRIS_TOKEN` | [Iris-EX](https://github.com/delivery-junior/Iris-EX) 접속 토큰. `Bot` 과 `KakaoLink` 에 넘깁니다 (upstream Iris 는 비워 둠) |
| `IRIS_TLS_FINGERPRINT` | `https://` 로 접속할 때 Iris-EX 인증서 SHA-256 지문 (`GET /ex/info` 의 `tls.fingerprint_sha256`). 선택, 비우면 일반 CA 검증 |
| `LOG_LEVEL` | `error` / `warn` / `info` / `debug` |
| `SAVE_CHAT_LOGS` | 채팅 로그 저장 여부 (`true`/`false`) |
| `BANNED_USERS` | `@IsNotBanned` 로 막을 사용자 ID, 쉼표 구분 (선택, 비우면 아무도 막지 않음) |
| `KAKAOLINK_APP_KEY`, `KAKAOLINK_ORIGIN` | 카카오링크 사용 시 (선택) |
| `DATABASE_URL` | `new-delete-member` 의 Prisma DB 주소 |

## 문서

- node-iris: <https://github.com/delivery-junior/node-iris>
- 이슈: <https://github.com/delivery-junior/create-node-iris-app/issues>
- [구조(Architecture)](./docs/ARCHITECTURE.md) · [보안 요구 사항·보증](./docs/SECURITY-ASSURANCE.md)
- [변경 내역](./CHANGELOG.md) · [기여하기](./CONTRIBUTING.md) · [보안](./SECURITY.md) · [행동 강령](./CODE_OF_CONDUCT.md) · [운영 방식](./GOVERNANCE.md) · [로드맵](./ROADMAP.md)

## 개발

```bash
npm ci
npm run build          # dist/ 생성
npm test               # 속성 기반 테스트 + CLI 테스트 (build 후)
npm run smoke          # 모든 템플릿을 --yes --no-install 로 생성해 검사 (build 후)
node dist/index.js my-bot --yes --no-install
```

템플릿은 `templates/<name>/` 에 있습니다. `package.json`, `README.md` 의 `{{PROJECT_NAME}}`, `{{PROJECT_DESCRIPTION}}`, `{{AUTHOR_NAME}}`, `{{NODE_IRIS_VERSION}}` 이 생성 시 치환되고(`package.json` 에서는 JSON 문자열로 이스케이프), npm 이 `.gitignore` 를 배포물에서 빼기 때문에 템플릿에는 `_gitignore` 로 두고 생성 시 이름을 바꿉니다.

기여 방법은 [CONTRIBUTING.md](./CONTRIBUTING.md), 보안 문제 제보는 [SECURITY.md](./SECURITY.md) 를 보세요.

## 배포(관리자용)

`v*` 태그로 GitHub 릴리스를 발행하면 [`publish.yml`](./.github/workflows/publish.yml) 이
npm **Trusted Publishing**(OIDC)으로 배포합니다. npm 토큰(`NPM_TOKEN`)은 쓰지 않으며, provenance 는 자동으로 붙습니다.
태그와 `package.json` 의 `version` 이 다르면 실패하고, 이미 배포된 버전이면 건너뜁니다.

처음 한 번만 설정:

1. 첫 배포는 직접 합니다(패키지가 npm 에 있어야 Trusted Publisher 를 등록할 수 있음): `npm publish --access public`
2. npmjs.com → 패키지 → **Settings** → **Trusted Publisher** → **GitHub Actions** 선택
3. Organization `delivery-junior`, Repository `create-node-iris-app`, Workflow filename `publish.yml` 입력 후 저장

이후에는 `package.json` 버전을 올리고 `vX.Y.Z` 릴리스를 발행하면 됩니다.

## 함께 쓰는 프로젝트

```
카카오톡 앱 ← Iris-EX 데몬 ← node-iris 봇
```

- [node-iris](https://github.com/delivery-junior/node-iris) — TypeScript 카카오톡 봇 라이브러리
- [Iris-EX](https://github.com/delivery-junior/Iris-EX) — Iris 데몬 fork: 실시간 감지·토큰 인증·TLS·새 대시보드 (pre-release, 기기 검증 전)
- [Iris-Box](https://github.com/delivery-junior/Iris-Box) — 카카오톡 봇 환경을 명령 하나로 묶는 도구 (설계 단계)

## 라이선스

MIT. [LICENSE](./LICENSE) 참고.

## 면책 조항

이 프로젝트는 교육 및 연구 목적으로 제공됩니다. 개발자들은 이 소프트웨어의 오용이나 이로 인한 손상에 대해 책임지지 않습니다. 본인의 책임 하에 사용하시고, 관련 법률 및 서비스 약관을 준수하시기 바랍니다.
