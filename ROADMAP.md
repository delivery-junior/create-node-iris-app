# 로드맵 (2027-12 까지)

메인테이너 한 명이 여유 시간에 운영하는 프로젝트라 날짜는 약속하지 않습니다. 순서는 우선순위입니다.

## 할 것

1. **node-iris 따라가기** — node-iris 새 버전에 맞춰 템플릿의 의존성 범위·예제 코드를 고칩니다.
2. **2.x 유지보수** — 버그·보안 수정([SECURITY.md](./SECURITY.md) 기한), Dependabot 의존성 업데이트.
3. **테스트 범위 넓히기** — 지금 줄 기준 약 60% 인 커버리지(CI 에서 측정)를 올립니다. 대화형 질문 흐름을 테스트할 수 있게
   나누는 것이 우선이고, 목표는 문장(statement) 커버리지 80% 입니다.
4. **템플릿** — 생성된 프로젝트가 node-iris 문서의 권장 구조(컨트롤러·오류 처리·종료 처리)를 따르도록 유지합니다.

## 하지 않을 것

- 원격 템플릿 내려받기(임의 URL·Git 저장소에서 템플릿 가져오기) — 생성기는 패키지에 들어 있는 템플릿만 씁니다.
- 생성 과정에서 패키지 매니저 설치(`install`) 외의 명령 실행이나 네트워크 사용.
- node-iris 가 아닌 다른 봇 프레임워크용 템플릿.
- 호환성을 깨는 CLI 옵션 변경을 메이저 버전 밖에서 하는 것.

---

**English summary** (through 2027-12, no fixed dates): keep templates in step with node-iris releases; maintain 2.x
(bug/security fixes, dependency updates); raise test coverage from ~60% lines toward 80% statement coverage; keep
templates following node-iris best practices. **Not planned**: remote/URL templates, running commands other than the
package-manager install, templates for other frameworks, breaking CLI changes outside a major release.
