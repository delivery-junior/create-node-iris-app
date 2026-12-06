# 기여하기

이슈와 풀 리퀘스트를 환영합니다. 한국어·영어 모두 괜찮습니다.

## 버그 제보·기능 제안

[GitHub Issues](https://github.com/delivery-junior/create-node-iris-app/issues) 에 올려 주세요.
Node.js 버전, 패키지 매니저(npm/pnpm/yarn), 실행한 명령, 기대한 동작과 실제 동작을 적어 주세요.
생성된 봇이 쓰는 라이브러리 자체의 문제는 [node-iris](https://github.com/delivery-junior/node-iris/issues) 에 올려 주세요.

보안 문제는 공개 이슈 대신 [SECURITY.md](./SECURITY.md) 의 방법으로 알려 주세요.

## 개발 환경

- Node.js 22.12 이상, npm

```bash
npm ci
npm run typecheck      # 타입 검사
npm run build          # dist/ 생성
npm test               # 속성 기반 테스트(fast-check) + 빌드된 CLI 실행 테스트 (build 후)
npm run smoke          # 모든 템플릿을 --yes --no-install 로 생성해 검사 (build 후)
npm run format:check   # Prettier 형식 검사 (npm run format 으로 고침)
npm run coverage       # 테스트 + 커버리지 보고 (build 후, 줄·분기·함수 %)
```

CI([`ci.yml`](./.github/workflows/ci.yml))가 풀 리퀘스트마다 Node 22·24·26 에서 위 명령을 실행합니다.
`main` 에는 CI 와 CodeQL 이 통과한 풀 리퀘스트만 들어갑니다.

## DCO (Developer Certificate of Origin)

기여한 코드를 이 프로젝트의 MIT 라이선스로 낼 권리가 있다는 뜻으로, 커밋마다
[DCO 1.1](https://developercertificate.org/) 에 동의하는 `Signed-off-by` 줄을 붙여 주세요.

```bash
git commit -s -m "fix: ..."   # → Signed-off-by: 이름 <이메일>
```

Dependabot 같은 자동화 PR 에는 적용하지 않습니다. 현재 CI 에서 자동 검사하지는 않고, 병합 전에 메인테이너가 확인합니다.

## 풀 리퀘스트

- `main` 에서 브랜치를 만들어 GitHub 풀 리퀘스트로 보내 주세요. 병합은 squash 로 합니다.
- 한 PR 에는 한 가지 변경만 담아 주세요.
- 동작을 바꾸면 `README.md` 와 `CHANGELOG.md` 를 함께 고쳐 주세요.
- 템플릿(`templates/`)을 바꾸면 `npm run smoke` 가 통과해야 합니다.
- 실제 방 ID, 사용자 ID, 토큰, IP 주소를 코드·템플릿·이슈에 올리지 마세요.

## 코드 기준

- 코딩 스타일은 **[Prettier](https://prettier.io/docs/en/rationale) 형식**([`.prettierrc`](./.prettierrc), 한 줄 120자)이고, CI 가 `format:check` 로 강제합니다.
- TypeScript `strict` 모드와 `noUnusedLocals`·`noUnusedParameters`·`noImplicitReturns`·`noFallthroughCasesInSwitch`·`noImplicitOverride`
  (`tsconfig.json`)로 오류 없이 컴파일되어야 합니다.
- 입출력이 없는 로직(이름 검증, 옵션 파싱, 템플릿 치환)은 [`src/util.ts`](./src/util.ts) 에 두어 테스트할 수 있게 합니다.
- 새 런타임 의존성은 꼭 필요할 때만 추가합니다.

## 테스트 정책

- **새 기능이나 동작 변경에는 그 동작을 확인하는 테스트를 같은 PR 에 추가합니다.** 버그 수정에는 그 버그를 재현하는 테스트를 넣어 주세요.
- 테스트는 Node 내장 `node:test` 로 `test/*.test.ts` 에 씁니다. 입력 검증·파싱 로직은
  [fast-check](https://fast-check.dev) 속성 기반 테스트([`test/property.test.ts`](./test/property.test.ts))에 불변식을 추가해 주세요.
- 새 템플릿이나 생성 파일 변경은 [`scripts/smoke.mjs`](./scripts/smoke.mjs) 검사에 반영합니다.
- 테스트가 없는 기능 PR 은 테스트가 추가될 때까지 병합하지 않습니다.

## 코드 리뷰 기준

모든 변경(메인테이너 자신의 것 포함)은 PR 로 들어가며, 병합 전에 아래를 확인합니다.
지금은 메인테이너가 한 명이라 메인테이너 자신의 PR 은 다른 사람의 리뷰 없이 자동 검사와 이 목록으로 스스로 확인합니다
([GOVERNANCE.md](./GOVERNANCE.md)).

- CI(Node 22·24·26, 템플릿 생성 검사), CodeQL 이 통과했고 Codacy 의 새 지적이 없거나 이유가 설명되었다.
- 동작 변경·버그 수정에 테스트가 있다(테스트 정책). 커버리지가 이유 없이 떨어지지 않았다.
- 파일 경로·자식 프로세스·치환 값을 다루는 코드는 [docs/SECURITY-ASSURANCE.md](./docs/SECURITY-ASSURANCE.md) 의 요구 사항(R1–R5)을 지킨다.
- CLI 옵션이나 생성 결과가 바뀌면 `README.md`·`CHANGELOG.md` 가 고쳐졌고, 호환성을 깨면 메이저 버전에서만 한다.
- 실제 방 ID·토큰·IP 같은 개인 정보가 없다. 새 런타임 의존성은 꼭 필요한지 확인했고 버전을 정확히 고정했다.
- 봇이 남긴 리뷰 코멘트는 실제로 고친 뒤에만 해결(resolve) 처리한다.

## 처음 기여하기

작고 독립적인 작업에는 [`good first issue`](https://github.com/delivery-junior/create-node-iris-app/labels/good%20first%20issue) 라벨을 붙입니다.

## 행동 강령

이 프로젝트는 [Contributor Covenant 2.1](./CODE_OF_CONDUCT.md) 을 따릅니다. 운영 방식과 역할은 [GOVERNANCE.md](./GOVERNANCE.md) 에 있습니다.
