# 구조 (Architecture)

create-node-iris-app 은 `npm create @delivery-junior/node-iris-app` 으로 실행되는 **한 번 쓰고 끝나는 CLI** 입니다.
패키지에 들어 있는 템플릿을 새 디렉터리에 복사하고 몇 개 값을 채운 뒤, 원하면 패키지 매니저로 의존성을 설치합니다.

```
명령줄 인자 (commander) ──┐
                           ├─▶ 검증 (src/util.ts) ─▶ 대상 디렉터리 결정 (cwd/<이름>)
대화형 질문 (inquirer) ────┘                              │
                                                          ▼
                     templates/<이름>/ 복사 (fs-extra) ─▶ {{값}} 치환 ─▶ _gitignore → .gitignore
                                                          │
                                                          ▼ (선택, --no-install 이면 건너뜀)
                                         execFileSync(npm|pnpm|yarn, ["install"])
```

## 구성 요소

| 경로 | 역할 |
|---|---|
| `src/index.ts` | CLI 진입점. 옵션 파싱(commander), 질문(inquirer), 복사·치환·이름 바꾸기, 설치 실행, 진행 표시(ora, chalk) |
| `src/util.ts` | 입출력 없는 함수: 프로젝트 이름 검증(`[A-Za-z0-9_-]+`), 패키지 매니저 판별·검증, 템플릿 치환(`renderTemplate`), 경로 확인(`resolveProjectDir`, `fileIn`) |
| `templates/simple`, `templates/new-delete-member` | 생성될 봇 프로젝트. `package.json`·`README.md` 의 `{{PROJECT_NAME}}` 등을 치환 |
| `scripts/smoke.mjs` | 빌드된 CLI 로 모든 템플릿을 생성해 결과 파일을 검사 |
| `test/` | `property.test.ts`(fast-check 속성 테스트), `cli.test.ts`(빌드된 CLI 를 실제로 실행) |

## 설계 원칙

- **템플릿은 패키지 안에만**: 네트워크에서 템플릿을 받지 않는다. 생성 중 네트워크를 쓰는 것은 사용자가 고른 패키지 매니저의 `install` 뿐이다.
- **생성기는 대상 디렉터리 밖에 쓰지 않는다**(의존성 설치·설치 스크립트는 패키지 매니저 몫이라 예외, `--no-install` 로 끔): 이름은 허용 목록 정규식으로만 받고, 모든 파일 경로를 `cwd/<이름>` 안으로 다시 확인한다.
- **값은 그대로, 필요한 곳만 이스케이프**: 치환 값은 `String.replace` 패턴으로 해석하지 않고, `package.json` 에서는 JSON 문자열로 이스케이프한다.
- **셸을 쓰지 않는다**: 설치는 `execFileSync` 에 고정된 명령 이름(npm/pnpm/yarn)과 인자로 실행한다(Windows 만 `.cmd` 실행 때문에 셸 사용).
- **덮어쓰기는 물어본 뒤에만**: 디렉터리가 있으면 대화형에서는 확인을 받고, `--yes` 에서는 실패한다.

## 빌드·배포

`tsc` 로 `src/` → `dist/` 를 만들고 `dist/`·`templates/` 만 npm 에 올린다. GitHub 릴리스를 게시하면 `publish.yml` 이 npm Trusted Publishing(OIDC,
provenance)으로 배포하고, `release-assets.yml` 이 tarball·SHA-256·Sigstore 출처 증명을 릴리스에 붙인다. 검증 방법은 [SECURITY.md](../SECURITY.md#배포본-검증).

보안 관점의 설명은 [SECURITY-ASSURANCE.md](./SECURITY-ASSURANCE.md) 에 있습니다.
