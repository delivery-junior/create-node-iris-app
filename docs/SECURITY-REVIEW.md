# 보안 검토 기록 (Security review)

이 문서는 create-node-iris-app 에 대해 수행한 보안 검토의 기록입니다. 보안 요구 사항·위협 모델은
[SECURITY-ASSURANCE.md](./SECURITY-ASSURANCE.md), 취약점 제보 절차는 [SECURITY.md](../SECURITY.md) 를 보세요.

## 2026-12-06 검토

### 개요

| 항목 | 내용 |
|---|---|
| 날짜 | 2026-12-06 |
| 검토자 | 메인테이너(`delivery-jr` 계정)가 AI 도구(Claude Code)의 도움을 받아 수행하고, 결과를 메인테이너가 확인함. **독립된 제3자 감사가 아닙니다.** |
| 대상 | `delivery-junior/create-node-iris-app` `main` 커밋 `33ae3017b0c11d9e341dbeb7c9db362c9288eb00` (버전 2.0.3) |
| 범위 | `src/index.ts`, `src/util.ts`, `bin/create-node-iris-app.js`, `templates/` 전체(생성되는 파일·설정), 런타임 의존성(`package.json`·`package-lock.json`), 보안 문서 |
| 범위 밖 | 생성된 프로젝트가 설치하는 의존성(N1)과 그 설치 스크립트(N4), 생성된 봇의 운영(N2 — node-iris 의 [보안 검토](https://github.com/delivery-junior/node-iris/blob/main/docs/SECURITY-REVIEW.md) 참고), CI 워크플로 |

### 방법

1. **요구 사항 대조**: SECURITY-ASSURANCE.md 의 요구 사항(R1–R6), 비목표(N1–N4), 신뢰 경계 1–4 를 기준으로
   사용자 입력(명령줄 인자·질문 답·환경 변수)이 파일 시스템·자식 프로세스·생성 파일에 닿는 모든 경로를 따라가며 읽었습니다.
2. **수동 코드 검토**: 프로젝트 이름 검증과 대상 디렉터리 결정(`validateProjectName`, `resolveProjectDir`, `fileIn`),
   템플릿 선택(`findTemplate`), 템플릿 치환과 이스케이프(`renderTemplate`), 기존 디렉터리 처리(덮어쓰기 확인, `--yes`),
   `.gitignore` 이름 바꾸기·`.env` 복사, 의존성 설치(`execFileSync`, Windows 의 `shell: true`), 패키지 매니저 판별(`npm_config_user_agent`),
   오류 출력.
3. **약점 유형 점검**: 경로 조작(CWE-22), OS 명령 주입(CWE-78), 출력 이스케이프·치환 패턴 주입(CWE-74/116),
   데이터 덮어쓰기(CWE-73), 경쟁 조건(CWE-367), 비밀 노출(CWE-798/532), 취약한 의존성(CWE-1395).
4. **템플릿 점검**: `.env.example` 에 실제 비밀값이 없는지, `_gitignore` 가 `.env` 를 제외하는지, 템플릿 코드에 위험한 기본값이 있는지.
5. **의존성 점검**: `npm audit`(런타임·개발 의존성 모두 알려진 취약점 0건), 런타임 의존성 5개가 정확한 버전으로 고정된 것 확인.

### 고려한 보안 요구 사항과 경계

- **경계 1 (사용자 입력 ↔ CLI)**: 프로젝트 이름은 `[A-Za-z0-9_-]+` 허용 목록, 템플릿은 고정 표, 패키지 매니저는 허용 목록(R1, R3).
- **경계 2 (CLI ↔ 파일 시스템)**: 모든 쓰기가 `cwd/<이름>` 안인지(R1), 기존 디렉터리를 묻지 않고 지우지 않는지(R5).
- **경계 3 (CLI ↔ 패키지 매니저)**: 명령과 인자가 고정이고 사용자 문자열이 명령줄에 들어가지 않는지(R3, R4).
- **경계 4 (템플릿 ↔ 생성 결과)**: 사용자 값이 글자 그대로, `package.json` 에서는 JSON 이스케이프되어 들어가는지(R2).

### 발견 사항

심각도는 전제 조건과 영향을 보고 매긴 정성 평가입니다. **보통(Medium) 이상의 취약점은 발견하지 못했습니다.**

| ID | 영역 | 심각도 | 상태 |
|---|---|---|---|
| CN-2026-01 | 프로젝트 이름 | 정보 (Info) | 미수정. Windows 예약 이름(`CON`, `NUL`, `COM1` 등)은 허용 목록을 통과함. 경로를 벗어나지는 않고 Windows 에서 디렉터리 생성이 실패할 뿐이라 보안 영향 없음. 사용성 개선 후보 |
| CN-2026-02 | 기존 디렉터리 처리 | 정보 (Info) | 미수정. 존재 확인과 복사 사이에 경쟁 구간(TOCTOU)이 있으나 같은 사용자 권한의 로컬 작업이라 공격 경로가 없음. 덮어쓰기는 확인(기본값 "아니오") 뒤에만, `--yes` 에서는 실패(R5 충족) |
| CN-2026-03 | 의존성 설치 (Windows) | 정보 (Info) | 미수정. Windows 에서는 `.cmd` 실행을 위해 `shell: true` 를 쓰지만 명령(`npm`/`pnpm`/`yarn`)과 인자(`install`)가 모두 고정이라 주입 불가. 앞으로 사용자 값을 인자에 넣는 변경을 하면 이 지점을 다시 검토해야 함 |
| CN-2026-04 | 템플릿 기본 설정 | 정보 (Info) | 미수정(권고). 템플릿 `.env.example` 의 `LOG_LEVEL=debug` 와 코드의 기본값 `debug` 때문에 생성된 봇이 대화·웹훅 내용을 더 많이 로그에 남김(node-iris N5). 기본값을 `info` 로 낮추는 것을 권고 |
| CN-2026-05 | 자동 설치 | 정보 (Info) | 미수정. `new-delete-member` 템플릿의 `postinstall`(`prisma generate`)은 자동 설치 때 실행됨. N4 에 이미 문서화되어 있고 `--no-install` 로 피할 수 있음 |

문제가 없다고 확인한 항목:

- 프로젝트 이름은 허용 목록 검증 뒤 `resolveProjectDir` 가 `cwd` 의 바로 아래인지 다시 확인하고, 모든 파일 이름은 `fileIn` 으로 확인함(R1, 속성 테스트 있음).
  `.`·`..`·경로 구분자·절대 경로·NUL 문자는 통과할 수 없음.
- 템플릿 이름은 명령줄에서 받아도 고정 표(`TEMPLATES`)에서 찾은 항목의 경로만 씀.
- `renderTemplate` 은 치환 함수를 써서 `$&`·`$1` 같은 치환 패턴이 동작하지 않고, `package.json` 에서는 `JSON.stringify` 로 이스케이프함(R2).
  `README.md` 에는 값이 글자 그대로 들어가며 이는 사용자가 자기 프로젝트에 쓰는 값이라 위험 없음.
- 자식 프로세스는 `execFileSync(<허용 목록 명령>, ["install"])` 하나뿐이고(R3), 생성기는 그 밖의 네트워크 요청을 하지 않음(R4).
- `npm_config_user_agent` 는 접두사로 세 값 중 하나만 고르므로 임의 명령이 될 수 없음.
- 템플릿 `.env.example` 에는 자리표시자만 있고, 생성되는 `.gitignore` 가 `.env`·`.env.*` 를 제외함.
- 런타임 의존성에 알려진 취약점 없음(`npm audit`, 2026-12-06).

### 잔여 위험

- **설치되는 의존성(N1, N4)**: 자동 설치는 생성기 밖의 패키지와 그 설치 스크립트를 사용자 권한으로 실행합니다.
  생성된 프로젝트의 의존성은 `^`·`~` 범위라 설치 시점의 최신 버전을 받습니다. 원하지 않으면 `--no-install` 로 건너뛰고 확인 뒤 설치하세요.
- **생성된 봇의 운영(N2)**: Iris·웹훅 노출, `.env` 비밀값 관리는 사용자 책임입니다.
- **로컬 권한(N3)**: 생성기는 격리를 제공하지 않습니다.

### 다음 검토 시점

다음 중 하나가 생기면 다시 검토하고, 그렇지 않아도 **늦어도 2027-12** 에 다시 검토합니다.

- 새 명령줄 옵션·질문, 새 템플릿, 새로 치환하는 파일을 추가할 때
- 자식 프로세스 실행 방식이나 네트워크 사용(예: 원격 템플릿)을 바꿀 때
- 런타임 의존성을 추가하거나 메이저 버전을 올릴 때
- 외부 제보로 취약점이 확인되었을 때

---

## English summary

**Security review, 2026-12-06.** Performed by the maintainer (`delivery-jr`) with AI assistance (Claude Code) and checked
by the maintainer — this is **not** an independent third-party audit. Scope: the CLI (`src/`, `bin/`), all templates and the
runtime dependencies at commit `33ae3017b0c11d9e341dbeb7c9db362c9288eb00` (v2.0.3).

**Method**: manual code review against the requirements (R1–R6), non-goals (N1–N4) and trust boundaries in
[SECURITY-ASSURANCE.md](./SECURITY-ASSURANCE.md), following every user-controlled value (arguments, prompt answers,
`npm_config_user_agent`) to the file system, the child process and the generated files; a checklist of weakness classes
(path traversal, OS command injection, output escaping/replacement-pattern injection, overwrite, TOCTOU, secrets,
vulnerable dependencies); a review of the templates; and `npm audit` (no known vulnerabilities).

**Findings**: no Medium-or-higher vulnerabilities. Informational items only: Windows reserved names (`CON`, `NUL`, …) pass
the name allow-list (creation just fails, no escape); a local TOCTOU window between the existence check and the copy
(same-user, no attack path; overwrite still requires confirmation and fails under `--yes`); `shell: true` on Windows with a
fixed command and fixed arguments (safe today, must be re-reviewed if user values ever reach the arguments); templates default
to `LOG_LEVEL=debug` (recommend `info`); the `postinstall` script of one template runs on automatic install (already documented
as N4).

**Residual risks**: installed dependencies and their install scripts (N1, N4), operation of the generated bot (N2), no
sandboxing (N3).

**Next review**: when options, prompts, templates or templated files are added, when child-process or network behaviour
changes, on new or major-version runtime dependencies, after a confirmed vulnerability report, and at the latest in 2027-12.
