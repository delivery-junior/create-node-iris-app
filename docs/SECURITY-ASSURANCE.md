# 보안 요구 사항과 보증 (Security requirements & assurance case)

이 문서는 create-node-iris-app 사용자가 보안 면에서 **기대할 수 있는 것과 없는 것**, 그리고 그 근거를 적습니다.
취약점 제보는 [SECURITY.md](../SECURITY.md), 구조는 [ARCHITECTURE.md](./ARCHITECTURE.md) 를 보세요.

## 1. 보안 요구 사항

기대할 수 있는 것:

- R1. 생성기 자신의 파일 작업은 현재 디렉터리 바로 아래의 `<프로젝트 이름>` 디렉터리 안에서만 한다. 이름은 `[A-Za-z0-9_-]+` 만 허용하고(`.`·`..`·경로 구분자 불가),
  모든 쓰기 경로를 다시 그 디렉터리 안인지 확인한다(`resolveProjectDir`, `fileIn`).
- R2. 사용자가 넣은 값(설명·작성자)은 생성 파일에 **글자 그대로** 들어가고, `package.json` 에서는 JSON 이스케이프되어 파일 구조를 바꾸지 못한다.
- R3. 셸 명령을 만들지 않는다. 설치는 고정된 이름(npm/pnpm/yarn, 허용 목록)과 고정 인자로 `execFileSync` 실행(Windows 만 셸).
- R4. 네트워크에서 템플릿이나 코드를 받지 않는다. 생성 중 네트워크 사용은 사용자가 고른 패키지 매니저의 `install` 뿐이며 `--no-install` 로 끌 수 있다.
- R5. 이미 있는 디렉터리를 묻지 않고 덮어쓰지 않는다(`--yes` 에서는 실패).
- R6. 배포본은 공개 소스에서 재현 가능하게 빌드되고 출처 증명이 붙는다([SECURITY.md](../SECURITY.md#배포본-검증)).

기대할 수 **없는** 것:

- N1. 설치되는 의존성(`@delivery-junior/node-iris` 와 그 의존성, 템플릿의 다른 패키지)의 안전성은 해당 패키지와 npm 레지스트리에 달려 있습니다.
  생성 직후 `npm audit` 을 권합니다.
- N2. 생성된 봇 프로젝트를 어떻게 운영하는지(Iris·웹훅 노출, `.env` 의 비밀값 관리)는 사용자 책임입니다. node-iris 의
  [보안 요구 사항](https://github.com/delivery-junior/node-iris/blob/main/docs/SECURITY-ASSURANCE.md) 을 보세요.
- N3. 생성기는 사용자의 로컬 권한으로 실행됩니다. 권한 상승·격리를 제공하지 않습니다.
- N4. 의존성 설치(`npm|pnpm|yarn install`)는 R1 의 범위 밖입니다. 패키지 매니저와 의존성의 설치 스크립트(lifecycle scripts, 예:
  `new-delete-member` 의 `postinstall: prisma generate`)는 사용자 권한으로 제한 없이 실행됩니다. 원하지 않으면 `--no-install` 로
  건너뛰고 직접 확인한 뒤 설치하세요.

## 2. 위협 모델

| 행위자·입력 | 위험 | 대응 |
|---|---|---|
| 명령줄 인자·질문 답 (프로젝트 이름) | 경로 조작으로 다른 위치에 쓰기 | R1, 속성 테스트(`resolveProjectDir`, `fileIn`), CLI 테스트(`../escape` 거부) |
| 명령줄 인자 (설명·작성자) | JSON 깨짐·치환 패턴 주입 | R2, 속성 테스트(`renderTemplate`), CLI 테스트 |
| 명령줄 인자 (패키지 매니저) | 임의 명령 실행 | R3, 허용 목록(`parsePackageManager`) |
| 환경 변수 `npm_config_user_agent` | 패키지 매니저 판별 조작 | 접두사로 npm/pnpm/yarn 중 하나만 고름 |
| 공급망(의존성·빌드) | 악성 의존성, 배포본 변조 | 정확한 버전 고정 + lockfile, Dependabot 알림·보안 업데이트, 주간 Dependabot 버전 업데이트, OpenSSF Scorecard, CodeQL, Actions SHA 고정, OIDC 배포, provenance |

## 3. 신뢰 경계

1. **사용자 입력(인자·질문·환경 변수) ↔ CLI**: 모두 검증 후 사용.
2. **CLI ↔ 파일 시스템**: `cwd/<이름>` 안으로 제한.
3. **CLI ↔ 패키지 매니저(자식 프로세스)**: 허용 목록 명령, 셸 없음.
4. **패키지 템플릿 ↔ 생성 결과**: 템플릿은 배포본에 들어 있어 provenance 로 소스와 연결.

## 4. 보안 설계 원칙 적용

- **최소 권한**: CI 기본 `contents: read`, 배포·서명 작업만 `id-token: write`. npm 토큰 없음. CLI 는 대상 디렉터리에만 쓴다.
- **안전한 기본값**: 덮어쓰기 전 확인, `--yes` 에서 기존 디렉터리면 실패.
- **완전한 중재 / 허용 목록**: 이름·템플릿·패키지 매니저 모두 허용 목록으로 확인.
- **메커니즘의 경제성**: 런타임 의존성 5개(chalk, commander, fs-extra, inquirer, ora), 버전 정확히 고정.
- **공개 설계**: 소스·CI·보안 문서 공개.

## 5. 흔한 취약점과 대응

| 약점 (CWE) | 대응 |
|---|---|
| 경로 조작 (CWE-22) | R1, 이름 허용 목록 + 경로 재확인, 속성·CLI 테스트 |
| OS 명령 주입 (CWE-78) | R3, `execFileSync` + 허용 목록, 셸 없음(Windows 제외) |
| 주입·출력 이스케이프 (CWE-74/116) | R2, `renderTemplate` 의 JSON 이스케이프, `$&` 등 치환 패턴 무력화 |
| 데이터 덮어쓰기 (CWE-73) | R5 |
| 취약한 의존성 (CWE-1395) | Dependabot 알림과 Dependabot 보안 업데이트(켜져 있음, 알려진 취약점이 생기면 수정 PR 자동 생성), 주간 Dependabot 버전 업데이트(npm·GitHub Actions), OpenSSF Scorecard(주간), CodeQL, SECURITY.md 의 수정 기한 |
| 비밀 노출 (CWE-798) | 저장소에 비밀 없음(secret scanning·push protection), 템플릿 `.env` 는 자리표시자만 |

## 6. 검증 방법

- CI: Node 22·24·26 에서 타입 검사(strict 와 추가 검사)·Prettier·테스트(커버리지 측정, 줄 80% 미만이면 실패, Codecov 업로드)·모든 템플릿 생성 검사.
- 정적 분석: CodeQL(PR·main·주간), Codacy(PR), OpenSSF Scorecard(주간).
- 동적 분석: fast-check 속성 기반 테스트, 빌드된 CLI 실행 테스트를 CI 에서 매번 실행.
- 이 문서는 보안 관련 동작을 바꾸는 PR 에서 함께 고칩니다. 마지막 검토: 2026-12 (메인테이너).
- 보안 검토: 이 요구 사항과 신뢰 경계를 기준으로 한 코드 보안 검토 기록은 [SECURITY-REVIEW.md](./SECURITY-REVIEW.md) 에 있습니다(최근 2026-12-06).

---

**English summary**: Requirements R1–R6 (the generator's own writes stay inside `cwd/<name>` with an allow-listed name; user values are
inserted literally and JSON-escaped; no shell, allow-listed package manager via `execFileSync`; no network except the
optional package-manager install; never overwrites without confirmation; reproducible, provenance-attested releases)
and non-goals N1–N4 (the package-manager install and its lifecycle scripts are not confined — use `--no-install` to skip it; safety of installed dependencies and of how the generated bot is operated is the user's
responsibility). Sections 2–5 give the threat model, trust boundaries, secure design principles and the common
weaknesses countered (path traversal, command injection, output escaping, overwrite, vulnerable deps, secrets). Vulnerable dependencies of this project are tracked with Dependabot
alerts and Dependabot security updates (enabled), weekly Dependabot version updates, OpenSSF Scorecard and CodeQL. The security review performed against these requirements is recorded in [SECURITY-REVIEW.md](./SECURITY-REVIEW.md) (latest: 2026-12-06).
