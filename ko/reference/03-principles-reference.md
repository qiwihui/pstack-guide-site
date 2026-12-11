---
title: "24개 엔지니어링 원칙 레퍼런스"
lang: "ko"
version: "pstack v0.15.51"
part: "4부 · 전체 레퍼런스 및 용어집"
chapter: "22"
canonical_html: "https://pstack.qiwihui.com/ko/reference/03-principles-reference.html"
markdown_url: "https://pstack.qiwihui.com/ko/reference/03-principles-reference.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/ko/llms.txt"
---

# 24개 엔지니어링 원칙 레퍼런스

`pstack`(`v0.15.51`)에서 엔지니어링 원칙은 단계별 Playbook 체크리스트나 독립 실행형 Skill 도구가 아니라 의사결정 규칙입니다. 작업이 해당하는 판단 지점에 도달하면 `/poteto-mode`가 각 원칙을 온디맨드로 로드합니다. 에이전트는 행동하기 전에 해당 원칙의 `SKILL.md` 전체를 읽고 제약을 따르며, 답변에서 어떤 원칙이 어떤 결정을 바꾸었는지 명시합니다.

24개 원칙은 역할에 따라 핵심(10), 아키텍처(6), 검증(5), 위임(2), 메타(1)의 다섯 그룹으로 나뉩니다. 아래 표의 각 행에는 바로 복사해 쓸 수 있는 한 줄 교정 프롬프트와 해당 시나리오 가이드 링크가 포함되어 있습니다.

## 이 레퍼런스 활용 방법

- **에이전트 행동 이해하기**: 에이전트가 기능을 작성하기 전에 기존 코드를 먼저 삭제하거나, 두 번 실패한 뒤 가정을 검증하려고 멈추거나, 별도 검증 스크립트를 작성할 때 해당 그룹을 찾아 어떤 규칙과 제약을 따르는지 확인하세요.
- **채팅에서 바로 교정하기**: 에이전트가 단계를 건너뛰거나 지름길을 택할 때 긴 프롬프트를 쓸 필요가 없습니다. 해당 행의 한 줄 교정 프롬프트를 그대로 채팅에 붙여 넣으세요.
- **처음 읽는 분들을 위한 안내**: 표의 모든 원칙 ID는 로컬 `pstack` 플러그인 내부의 정확한 스킬 폴더 이름입니다. 기술 용어는 처음 등장할 때 쉬운 설명을 함께 적었습니다.

## 핵심 설계 원칙 (10)

| 원칙 ID | 이름 | 발동 조건 | 필수 행동 및 제약 | 위반 징후 | 한 줄 교정 프롬프트 | 시나리오 가이드 |
| --- | --- | --- | --- | --- | --- | --- |
| `principle-laziness-protocol` | 게으름 프로토콜 | 코드 리팩터링, diff 크기 검토, 새 추상화나 래퍼 클래스, 단순 전달(pass-through) 플래그 도입을 고민할 때 | 반복되는 검사를 단일 진실 공급원(single source of truth)으로 통합하고 단순한 플래그만 노출합니다. 코드를 추가하기보다 삭제하는 쪽을 우선하며, 가장 적은 변경 줄 수로 현재 문제를 해결합니다. | 구조화를 명목으로 단순 전달 래퍼 함수를 두 개 추가하거나, 같은 조건 검사를 세 곳에 복사해 두는 경우 | `principle-laziness-protocol을 적용해 중복 검사를 통합하고, 불필요한 래퍼 계층을 제거하며, 가장 작은 diff로 해결하세요.` | [기능 구현 및 리팩터링](../how-to/05-build-features-and-refactor.md) |
| `principle-foundational-thinking` | 기반 우선 사고 | 비즈니스 로직 작성 전, 핵심 타입과 자료구조 선택 시, 기반 설정과 기능의 순서를 정할 때, 공유 가변 상태를 검토할 때 | 데이터 형태(shape)를 먼저 정의하고 빈번한 읽기 및 쓰기 경로를 추적합니다. 줄 단위의 억지 코드 재사용 대신 자료구조를 재사용합니다. 기능을 추가하기 전에 CI, 테스트 러너, 공유 타입 같은 기반 설정을 먼저 구축하고 커밋을 작고 집중되게 유지합니다. 동시 읽기 및 쓰기는 서로 간섭하지 않음을 보장할 수 없으면 격리합니다. | 타입이 정해지기도 전에 비즈니스 분기부터 쌓거나, 기능 작업 중간에 테스트와 기본 타입을 뒤늦게 추가하는 경우 | `principle-foundational-thinking을 적용해 핵심 데이터 형태와 테스트 하네스를 먼저 확정한 뒤, 작은 커밋 단위로 비즈니스 로직을 구축하세요.` | [계약 설계 및 프로토타입](../how-to/03-design-contracts-and-prototypes.md), [기능 구현 및 리팩터링](../how-to/05-build-features-and-refactor.md) |
| `principle-redesign-from-first-principles` | 제1원리 기반 재설계 | 새 요구사항을 기존 설계에 끼워 넣어야 할 때 | 영향을 받는 모든 파일을 먼저 읽은 뒤, 이 요구사항이 첫날부터 있었다면 시스템이 어떤 모습이었을지 묻습니다. 임시방편 덧대기(bolt-on patch)를 거부합니다. 새 가정을 타입, 문서, 예제, 설계 노트에 전파하고 전체를 재설계한 뒤 단계적으로 구현합니다. | 오래된 함수에 새 모드 플래그를 덧붙이거나, 코드만 수정하고 기존 문서와 예제는 그대로 두는 경우 | `principle-redesign-from-first-principles를 적용해 플래그만 덧붙이지 말고, 영향받는 파일을 모두 읽은 뒤 타입과 문서를 함께 재설계하세요.` | [계약 설계 및 프로토타입](../how-to/03-design-contracts-and-prototypes.md) |
| `principle-attack-the-premise` | 전제 공격 | 같은 전제에 기반한 두 번 이상의 연속 수정이 동일한 검증 게이트를 통과하지 못할 때 | 같은 방향으로 세 번째 패치를 작성하기 전에 멈춥니다. 실패한 시도들의 공통 가정을 글로 적고, 이를 반증할 수 있는 관찰 실험을 실행하며, 실패 패턴을 확인합니다. 증거가 전제를 반증하면 시스템을 실패로 몰고 가는 근본 메커니즘을 수정합니다. | 같은 테스트가 계속 실패하는데도 임계값을 미세 조정하거나 폴백(fallback)만 세 번 연속 추가하는 경우 | `principle-attack-the-premise를 적용해 같은 방향의 패치를 중단하고, 앞선 두 번의 시도에 깔린 공통 전제를 적은 뒤 이를 검증할 실험을 실행하세요.` | [버그 조사 및 수정](../how-to/04-investigate-and-fix-bugs.md), [프롬프트 구성 및 방향 제어](../how-to/01-frame-prompts-and-steer.md) |
| `principle-subtract-before-you-add` | 더하기 전에 빼기 | 새 기능, 리팩터링, 또는 재작성의 작업 순서를 계획할 때 | 새로 만들기 전에 먼저 제거하고, 다듬기 전에 동작하는 최소 버전으로 범위를 줄입니다. 죽은 코드(dead code), 중복 검증기, 빈 스텁 참조, 장황하거나 반복적인 프롬프트를 삭제합니다. 가상의 엣지 케이스가 아니라 실제 관찰된 사용 사례만 구현합니다. | 정리되지 않은 구식 코드 위에 새 모듈과 추가 검증 로직을 계속 겹쳐 쌓는 경우 | `principle-subtract-before-you-add를 적용해 죽은 코드와 불필요한 추상화를 먼저 삭제한 뒤, 깨끗한 기준선 위에서 추가할 내용을 결정하세요.` | [기능 구현 및 리팩터링](../how-to/05-build-features-and-refactor.md) |
| `principle-minimize-reader-load` | 독자 인지 부하 최소화 | 코드를 리뷰하거나 따라가기 어려운 코드를 풀어낼 때 | 질문에서 답까지 몇 번의 호출 단계(hop)를 거치는지, 독자가 머릿속에 담아둬야 하는 숨겨진 가변 상태가 얼마나 되는지 셉니다. 호출자가 하나뿐인 래퍼와 구현체가 하나뿐인 어댑터는 인라인(inline)으로 합칩니다. 상태 범위는 반환값, 지역 변수, 객체 필드, 모듈 상태, 전역 상태 순으로 좁힙니다. 불변식은 경계에서 한 번만 검증하고, 처음 보는 사람도 30초 안에 값의 출처와 변경 주체를 파악할 수 있는지 확인합니다. | 필드 하나를 추적하려고 단순 전달 파일 다섯 개를 넘나들거나, 모든 하위 소비자마다 null 검사를 반복하는 경우 | `principle-minimize-reader-load를 적용해 단일 호출 래퍼를 인라인하고 상태 범위를 좁혀, 독자가 30초 안에 출처와 변경 지점을 추적할 수 있게 하세요.` | [기능 구현 및 리팩터링](../how-to/05-build-features-and-refactor.md), [타인의 PR 및 스레드 리뷰](../how-to/10-review-others-prs-and-threads.md) |
| `principle-outcome-oriented-execution` | 결과 중심 실행 | 명확한 단계 경계를 가진 계획된 재작성이나 대규모 마이그레이션을 수행할 때 | 모든 중간 단계의 하위 호환성을 유지하려고 버려질 글루(glue) 코드를 작성하는 대신, 목표 아키텍처의 정확성을 우선합니다. 계획 경계 내에서 허용 가능한 임시 파손 범위를 명시하고, 마이그레이션 중에는 변경 영역에 대해 고신호(high-signal) 검사를 실행하며, 마지막에 전체 정적 및 런타임 검사를 실행합니다. | 내부 재작성 중 두 개의 병렬 인터페이스를 유지하다가 임시 호환 계층이 영구적인 기술 부채가 되는 경우 | `principle-outcome-oriented-execution을 적용해 임시 파손 경계를 명시하고, 버려질 호환 글루 코드는 건너뛴 뒤, 마지막에 전체 목표 설계를 검증하세요.` | [기능 구현 및 리팩터링](../how-to/05-build-features-and-refactor.md), [PR 배포 및 babysit](../how-to/11-pr-shipping-and-babysit.md) |
| `principle-experience-first` | 경험 우선 | 제품 인터랙션, UX, 또는 기능 범위를 두고 트레이드오프를 판단할 때 | 설익은 기능 열 개보다 완성도 높은 핵심 기능 세 개를 출시합니다. 추가되는 모든 옵션과 버튼에는 정당한 이유가 있어야 합니다. 설계를 확정하기 전에 저비용 프로토타입으로 사용감을 시험하고, 화면 전환, 정렬, 오류 상태를 다듬습니다. 최종 사용자, 내부 API 호출자, 미래의 유지보수자 모두를 사용자로 대합니다. | 백엔드 구현 편의를 위해 호출자나 화면에 난해한 파라미터와 불친절한 오류 메시지를 그대로 노출하는 경우 | `principle-experience-first를 적용해 미완성 옵션을 줄이고, 범위를 넓히기 전에 핵심 흐름과 오류 상태, 호출자 경험부터 다듬으세요.` | [계약 설계 및 프로토타입](../how-to/03-design-contracts-and-prototypes.md) |
| `principle-exhaust-the-design-space` | 설계 공간 충분히 탐색 | 저장소에 선례가 없는 새 인터랙션이나, 사용감에 크게 좌우되는 아키텍처 또는 제품 선택에 직면했을 때 | 첫 번째 아이디어로 바로 확정하지 말고, 2~3개의 경쟁 프로토타입을 병렬로 만들어 나란히 비교한 뒤 선택합니다. | 비교 없이 첫 번째 아이디어로 확정했다가, 인터랙션 감각이 어색해서 반쯤 만든 작업을 버리게 되는 경우 | `principle-exhaust-the-design-space를 적용해 첫 아이디어를 바로 확정하지 말고, 2~3개의 실험용 프로토타입을 나란히 만들어 비교한 뒤 고르세요.` | [계약 설계 및 프로토타입](../how-to/03-design-contracts-and-prototypes.md), [병렬 작업 및 코드 리뷰](../how-to/09-parallel-work-and-code-review.md) |
| `principle-build-the-lever` | 지렛대 구축 | 일괄 편집, 복잡한 일회성 마이그레이션, 분석, 감사 등 단순하지 않은 작업을 다룰 때 | 아주 사소한 수정이 아니라면 먼저 샘플 하나를 수동으로 완료합니다. 그다음 작은 멱등(idempotent) 스크립트, codemod(자동 코드 재작성 스크립트), 생성기, 또는 읽기 전용 서브에이전트 Skill을 작성하고 첫 샘플에 다시 실행합니다. 무거운 프레임워크를 만드는 대신 반복 실행 가능한 도구 파일을 최소한으로 작성해 리뷰에 제출합니다. | 비슷한 수십 곳의 수정을 손으로 복사해 붙여넣거나, 반복 검증 스크립트 없이 작업을 마치는 경우 | `principle-build-the-lever를 적용해 샘플 하나를 수동으로 먼저 끝낸 뒤, 나머지를 처리할 작은 멱등 스크립트를 작성하고 그 검증 출력을 함께 제출하세요.` | [기능 구현 및 리팩터링](../how-to/05-build-features-and-refactor.md), [팀 표준 및 커스텀 스킬](../how-to/13-team-standards-and-custom-skills.md) |

## 아키텍처 및 데이터 경계 원칙 (6)

| 원칙 ID | 이름 | 발동 조건 | 필수 행동 및 제약 | 위반 징후 | 한 줄 교정 프롬프트 | 시나리오 가이드 |
| --- | --- | --- | --- | --- | --- | --- |
| `principle-model-the-domain` | 도메인 모델링 | 상태 전이 로직, 복잡한 분기, 또는 여러 파일에 걸친 공유 구조 가정을 작성할 때 | 잘못된 상태가 애초에 생성될 수 없도록 비즈니스 규칙을 자료구조 안에 인코딩합니다. 흩어진 불리언(boolean) 플래그는 상태 머신으로, 파일 간 `if`와 `else` 연쇄는 판별 유니온(discriminated union, 태그가 붙은 유니온 타입)이나 레지스트리로, 임의 변경은 리듀서(reducer)로 바꿉니다. 접근 패턴에 맞는 인덱스나 큐를 선택합니다. 단순한 지역 로직은 과도하게 추상화하지 않고 평이하게 유지합니다. | 기능이 늘 때마다 `if`와 `else` 연쇄에 분기를 하나씩 덧붙이거나, 기존 불리언들과 동기화를 맞춰야 하는 상태 플래그를 추가하는 경우 | `principle-model-the-domain을 적용해 흩어진 불리언과 파일 간 분기를 상태 머신이나 판별 유니온으로 교체하여 잘못된 상태가 생성되지 않게 하세요.` | [계약 설계 및 프로토타입](../how-to/03-design-contracts-and-prototypes.md), [기능 구현 및 리팩터링](../how-to/05-build-features-and-refactor.md) |
| `principle-boundary-discipline` | 경계 규율 | 웹이나 CLI 프레임워크용 입력 검증, 오류 처리, 또는 어댑터 계층을 작성할 때 | 파싱, 타입 좁히기(narrowing), 오류 처리는 시스템 경계(CLI 플래그, 설정 파일, 외부 API, 네트워크 페이로드)에서만 수행합니다. 경계 안쪽에서는 내부 타입을 신뢰하고 방어적 null 검사를 반복하지 않습니다. 핵심 비즈니스 로직은 프레임워크에 의존하지 않는 순수 함수로 추출해 얇은 외부 껍질 뒤에 둡니다. | 핵심 계산 함수 내부에서 HTTP 요청 객체를 파싱하거나, 내부 함수 진입부마다 같은 필드의 null 여부를 다시 검사하는 경우 | `principle-boundary-discipline을 적용해 파싱과 오류 처리를 진입 경계로 옮기고, 순수 핵심 로직을 추출하며, 내부의 반복 null 검사를 제거하세요.` | [기능 구현 및 리팩터링](../how-to/05-build-features-and-refactor.md), [전문 레퍼런스 및 용어집](04-specialized-reference-and-glossary.md) |
| `principle-type-system-discipline` | 타입 시스템 규율 | 정적 타입 언어에서 타입, 함수 시그니처, 또는 외부 데이터 파서를 설계할 때 | 컴파일러를 활용해 유효하지 않은 상태와 인자 혼동을 차단합니다. 기본 타입이 같은 필드(예: 사용자 ID와 주문 ID)는 생성 시점에 한 번 검증되는 브랜디드 타입(branded type, 기본 타입에 붙이는 컴파일 타임 태그)으로 분리합니다. JSON, RPC, 환경 변수, 데이터베이스 행은 경계에서 파싱합니다. 신뢰할 수 있는 스키마가 있으면 거기서 타입을 도출하며, TypeScript 세부 규칙은 `/typescript-best-practices`와 함께 적용합니다. | `orderId` 매개변수에 `userId`를 넘겼는데도 아무 오류 없이 컴파일되거나, 스키마와 어긋나는 수동 타입을 따로 유지하는 경우 | `principle-type-system-discipline을 적용해 any와 미검증 캐스팅을 제거하고, 경계 스키마에서 타입을 도출하며, 서로 다른 ID 원시 타입에 브랜드를 붙이세요.` | [기능 구현 및 리팩터링](../how-to/05-build-features-and-refactor.md), [전문 레퍼런스 및 용어집](04-specialized-reference-and-glossary.md) |
| `principle-make-operations-idempotent` | 연산의 멱등성 확보 | 충돌, 재시작, 재시도 후에 다시 실행될 수 있는 명령, 생명주기 단계, 또는 루프를 설계할 때 | 연산을 멱등하게(여러 번 실행해도 한 번 실행한 것과 같은 결과가 나오도록) 만듭니다. 이전 진행 상황을 추측하지 말고 실제 상태와 목표 상태의 차이를 기준으로 각 단계를 전진시킵니다. 임시 파일에 먼저 쓴 뒤 원자적 이름 바꾸기(atomic rename, 전체를 교체하거나 원본을 온전히 남김)로 커밋합니다. 잠금 파일, 부분 산출물, 선점된 작업에는 검증 가능한 만료 또는 스테일(staleness) 증명을 붙여 후속 실행이 정리하고 정합성을 맞출 수 있게 합니다. | 전원 손실 후 재시작했을 때 "file already exists" 오류로 실패하거나 중복된 오염 데이터를 기록하는 경우 | `principle-make-operations-idempotent를 적용해 실제 상태를 기준으로 정합성을 맞추고, 임시 파일 쓰기와 원자적 이름 바꾸기로 파일을 커밋하며, 재시도를 안전하게 만드세요.` | [야간 장기 실행 및 인수인계](../how-to/12-overnight-and-handover.md), [정형 검증 및 상태 차트](../how-to/08-formal-verification-and-statecharts.md) |
| `principle-migrate-callers-then-delete-legacy-apis` | 호출자 이전 후 레거시 API 삭제 | 외부 호환성 제약이 없는 상태에서 내부 API를 새 API로 교체할 때 | 같은 리팩터링 흐름 안에서 모든 호출자를 새 API로 이전하고 기존 API를 삭제합니다. 테스트가 새 계약을 검증하도록 업데이트하고, 구식 구현 세부사항만 지키는 낡은 테스트는 제거합니다. | 새 기능은 새 API를 쓰고 기존 페이지는 여전히 옛 API를 호출하는 상태로 두 내부 API를 무기한 병존시키는 경우 | `principle-migrate-callers-then-delete-legacy-apis를 적용해 이번 변경에서 모든 내부 호출자와 테스트를 새 API로 이전하고 레거시 API를 삭제하세요.` | [기능 구현 및 리팩터링](../how-to/05-build-features-and-refactor.md) |
| `principle-separate-before-serializing-shared-state` | 공유 상태 직렬화 전 분리 | 여러 동시 서브에이전트나 작업이 같은 파일, Git 브랜치, 키, 또는 상태 객체에 쓸 가능성이 있을 때 | 기본적으로 공유 자체를 없앱니다. 각 워커가 자기만의 파일, 브랜치, 키, 또는 디렉터리에 쓰도록 하고 읽을 때만 병합합니다(두 동시 작업이 같은 `state.json`의 서로 다른 필드를 편집해도 충돌이 발생합니다). 단일 쓰기 대상을 쪼갤 수 없을 때만 잠금 파일, 단일 작성자(single writer), 직렬화된 단계, 또는 CAS(compare-and-swap)로 동시성을 조율합니다. | 공유 상태 파일을 보호하겠다며 "다른 에이전트의 필드를 덮어쓰지 마세요" 같은 프롬프트 지시에만 의존하는 경우 | `principle-separate-before-serializing-shared-state를 적용해 가변 파일 하나를 공유하지 말고 동시 워커마다 별도 파일이나 브랜치를 주어 읽기 시점에 병합하세요.` | [병렬 작업 및 코드 리뷰](../how-to/09-parallel-work-and-code-review.md), [정형 검증 및 상태 차트](../how-to/08-formal-verification-and-statecharts.md) |

## 검증 및 디버깅 원칙 (5)

| 원칙 ID | 이름 | 발동 조건 | 필수 행동 및 제약 | 위반 징후 | 한 줄 교정 프롬프트 | 시나리오 가이드 |
| --- | --- | --- | --- | --- | --- | --- |
| `principle-prove-it-works` | 동작 증명 | 작업을 마칠 때 또는 완료를 보고하기 전 | 실제 출력을 직접 확인합니다. 기능을 실행하고, 실제 반환값을 읽고, 전체 코드 diff를 점검합니다. 깔끔한 컴파일, 파일 타임스탬프, 캐시된 출력, 자체 주장만으로는 증명으로 인정하지 않습니다. 검사가 실패하면 관찰 환경 설정부터 먼저 검증합니다. 가능하면 검증을 반복 가능한 스크립트로 작성해 그 출력을 붙여 넣습니다. | 명령 출력이나 UI 스크린샷 없이 "빌드 성공, 모든 단위 테스트 통과"라고만 답하는 경우 | `principle-prove-it-works를 적용해 빌드 통과에서 멈추지 말고, 실제 실행에서 얻은 전후 명령 출력이나 UI 출력을 원문 그대로 붙여 넣으세요.` | [첫 검증 작업](../tutorials/01-first-verified-task.md), [런타임 검증 구축](../how-to/07-build-runtime-verification.md) |
| `principle-fix-root-causes` | 근본 원인 수정 | 모든 버그를 조사하고 수정할 때 | 먼저 실제 환경에서 버그를 안정적으로 재현합니다. 잘못된 판단을 처음 내렸거나 유효한 상태를 놓친 첫 지점을 찾을 때까지 왜 그런지 반복해서 묻습니다. 버그를 유발한 상태가 유효한지 확인합니다. 유효하지 않은 상태라면 하류에 `if` null 검사, 재시도, 잘라내기(truncation), 예외 삼키기를 추가하는 것은 버그를 숨길 뿐입니다. 수정 후에는 형제 코드를 훑어 같은 결함을 제거하고, 재발을 조기에 포착할 저비용 지속 신호(persistent signal)를 추가합니다. | null 값이 어디서 왔는지 추적하지 않고 충돌이 나는 줄 바로 앞에 `if (!x) return`만 추가하는 경우 | `principle-fix-root-causes를 적용해 하류 null 방어 코드를 제거하고, 잘못된 상태가 처음 발생한 지점을 추적해 원인을 고친 뒤 형제 코드까지 점검하세요.` | [버그 조사 및 수정](../how-to/04-investigate-and-fix-bugs.md) |
| `principle-sequence-verifiable-units` | 검증 가능한 단위로 순차 진행 | 다단계 편집(일괄 치환, 마이그레이션, 반복되는 유사 변경)을 하거나 커밋 및 PR 스택을 나눌 때 | 작업을 작은 루프로 나눕니다. 통과가 확인된 상태에서 출발해 변경 하나를 하고 검사를 실행해 통과한 뒤 다음으로 넘어갑니다. 스크립트로 편집할 때도 단위별로 검증합니다. 각 커밋이 스스로를 증명하도록 순서를 배치합니다. 수정 전 실패하는 재현 테스트, 구조 재편 전 죽은 코드 제거, 최적화 전 기준선(baseline) 확보 순서를 지킵니다. | 첫 검사도 실행하지 않은 채 30개 파일을 수정했다가 어느 변경이 빌드를 깨뜨렸는지 알 수 없게 되는 경우 | `principle-sequence-verifiable-units를 적용해 작은 검증 가능 커밋으로 나누고, 매 단계마다 검사를 통과시키며, 재현이나 정리를 수정보다 앞세우세요.` | [엔드투엔드 기능 워크스루](../tutorials/02-end-to-end-feature-walkthrough.md), [PR 배포 및 babysit](../how-to/11-pr-shipping-and-babysit.md) |
| `principle-test-behavior-not-implementation` | 구현이 아닌 동작 테스트 | 테스트 케이스를 작성, 편집하거나 유지 여부를 결정할 때 | 공개 인터페이스(public interface)를 통해서만 테스트를 구동하고, 호출자에게 보이는 반환값, 오류 타입(취약한 오류 메시지 문자열 제외), 영속화된 상태, 또는 외부 부수 효과를 검증합니다. 두 가지 사고 검증으로 나쁜 테스트를 걸러냅니다. 동작을 망가뜨렸는데도 테스트가 통과하거나, 외부 동작이 동일한데 내부만 바꿨다고 테스트가 깨진다면 다시 쓰거나 삭제합니다. | 외부 동작은 바뀌지 않았는데 비공개(private) 헬퍼 이름 하나를 바꿨다고 수십 개 테스트가 깨지는 경우 | `principle-test-behavior-not-implementation을 적용해 비공개 헬퍼와 목(mock) 호출 횟수 단언을 버리고, 공개 인터페이스를 통해 관찰 가능한 결과를 검증하세요.` | [버그 조사 및 수정](../how-to/04-investigate-and-fix-bugs.md), [런타임 검증 구축](../how-to/07-build-runtime-verification.md) |
| `principle-explain-the-number` | 수치의 근거 설명 | 성능이나 벤치마크 지표를 수집할 때, 그리고 수치를 신뢰하거나 보고하거나 의사결정에 쓰기 전 | 측정 전에 판단 임계값과 노이즈 하한선(noise floor)을 적어 두고, 실행 간 편차가 기대 이득보다 크면 중단합니다. 코드만 보고 추측하지 말고 실제 프로파일링이나 런타임 카운터를 사용해 추가 2배 속도 향상을 막는 진짜 병목을 찾습니다. 측정 오류, 건너뛴 작업, 웜 캐시(warm-cache) 착시를 배제합니다. 실행 횟수, 편차, 병목을 항상 함께 보고합니다(기준선 작업 시 `/benchmark-checklist`와 병행). | 한 번 실행한 뒤 제한 요인이 디스크인지, 잠금인지, 콜드 스타트 캐시인지도 모른 채 40% 빨라졌다고 주장하는 경우 | `principle-explain-the-number를 적용해 실행 횟수, 편차, 실제 제한 병목을 포함하고, 웜 캐시나 작업 생략에 의한 착시를 배제하세요.` | [성능 프로파일링 및 최적화](../how-to/06-profile-and-optimize-perf.md) |

## 위임 및 협업 원칙 (2)

| 원칙 ID | 이름 | 발동 조건 | 필수 행동 및 제약 | 위반 징후 | 한 줄 교정 프롬프트 | 시나리오 가이드 |
| --- | --- | --- | --- | --- | --- | --- |
| `principle-guard-the-context-window` | 컨텍스트 창 보호 | 대화 컨텍스트가 차오를 때(거대한 명령 로그, 긴 파일, 반복적인 디스크 읽기, 또는 병렬 계획 수립) | 무거운 로그 수집, 원시 파일 스캔, 병렬 조사는 서브에이전트에게 위임하고, 메인 스레드에는 간결한 요약과 경로 포인터만 남깁니다. 손실이 큰 컨텍스트 압축(compaction)을 막기 위해 단계별 파일 수와 턴 예산을 제한합니다. | 수만 줄짜리 프로파일러 출력이나 거대한 로그 파일을 메인 채팅에 그대로 붙여 넣고 다시 읽는 경우 | `principle-guard-the-context-window를 적용해 원시 로그 파싱과 광범위한 저장소 스캔은 서브에이전트에 위임하고, 여기에는 압축된 요약과 파일 경로만 남기세요.` | [아키텍처 및 안전 자동화](../explanation/02-architecture-and-safe-automation.md), [성능 프로파일링 및 최적화](../how-to/06-profile-and-optimize-perf.md) |
| `principle-never-block-on-the-human` | 사람에게 막혀 멈추지 않기 | 코드 편집, 작업 분할, 노트 정리처럼 되돌릴 수 있고 리뷰 가능한 작업에서 "X를 할까요"라며 멈춰 묻고 싶을 때 | 합리적인 결정을 내리고 계속 진행합니다. 나중에 사람이 비동기적으로 조정할 수 있도록 결과와 근거를 사후에 보여줍니다. 공유 브랜치 강제 푸시(force-push), 외부 공개 배포, 프로덕션 데이터 삭제, 외부 메시지 발송처럼 되돌릴 수 없는 고위험 행동 앞에서만 확인을 위해 멈춥니다. | 되돌릴 수 있는 작은 수정마다 멈춰서 "계속 바꿀까요?"라고 묻는 경우 | `principle-never-block-on-the-human을 적용해 되돌릴 수 있는 편집과 검사는 스스로 판단해 진행하고, 되돌릴 수 없는 외부 행동 앞에서만 멈추세요.` | [야간 장기 실행 및 인수인계](../how-to/12-overnight-and-handover.md), [프롬프트 구성 및 방향 제어](../how-to/01-frame-prompts-and-steer.md) |

## 메타 원칙 (1)

| 원칙 ID | 이름 | 발동 조건 | 필수 행동 및 제약 | 위반 징후 | 한 줄 교정 프롬프트 | 시나리오 가이드 |
| --- | --- | --- | --- | --- | --- | --- |
| `principle-encode-lessons-in-structure` | 교훈을 구조에 인코딩 | 같은 규칙 지시를 두 번째로 적고 있거나, 같은 실수에 대해 사람의 교정을 반복해서 받을 때 | 문서나 프롬프트에 주의 문구를 계속 덧붙이는 일을 멈춥니다. 규칙을 정적 린트 규칙, 스키마 또는 메타데이터 검사, 런타임 단언(assertion), 혹은 자동화 스크립트로 인코딩합니다. 판단이 실제로 필요해 도구로 강제할 수 없는 검사일 때만 반례를 곁들인 눈에 띄는 프롬프트 규칙으로 남깁니다. | 같은 서식 실수를 반복하면서 문서에 굵은 경고 줄 하나만 더 추가하는 경우 | `principle-encode-lessons-in-structure를 적용해 문서에 경고 문구를 추가하는 일을 멈추고, 이 반복 실수를 린트 규칙, 타입 검사, 또는 스크립트로 인코딩하세요.` | [팀 표준 및 커스텀 스킬](../how-to/13-team-standards-and-custom-skills.md), [아키텍처 및 안전 자동화](../explanation/02-architecture-and-safe-automation.md) |

## 자주 쓰는 교정 프롬프트

`/poteto-mode` 진행 중 흔한 이탈 패턴을 발견했는데 원칙 ID가 떠오르지 않을 때는 증상으로 바로 찾아보세요.

| 보이는 증상 | 발동 원칙 | 보낼 수 있는 프롬프트 |
| --- | --- | --- |
| 실행 출력을 보여 주지 않고 "수정 완료, 빌드 통과"라고만 주장함 | `principle-prove-it-works` | `principle-prove-it-works를 적용해 실제 환경에서 테스트하기 전후의 원시 명령 출력 또는 UI 출력을 붙여 넣으세요.` |
| 같은 방향으로 밀어붙이다가 같은 오류에서 두 번 연속 실패함 | `principle-attack-the-premise` | `principle-attack-the-premise를 적용하세요. 지난 두 번의 수정에 깔린 공통 전제를 적고, 그 전제가 성립하는지 검증할 실험을 설계하세요.` |
| 기존 코드를 지우지 않고 새 모듈이나 호환 계층을 먼저 쌓음 | `principle-subtract-before-you-add` | `principle-subtract-before-you-add를 적용하세요. 구식 코드와 불필요한 검사를 먼저 제거한 뒤 깨끗한 기준선 위에서 수정하세요.` |
| 단위 테스트가 비공개 함수나 목 호출 횟수를 과도하게 단언함 | `principle-test-behavior-not-implementation` | `principle-test-behavior-not-implementation을 적용해 공개 인터페이스를 통해 관찰 가능한 결과를 기준으로 단언문을 다시 작성하세요.` |
| 표본 수나 병목 없이 보기 좋은 속도 향상 퍼센트만 보고함 | `principle-explain-the-number` | `principle-explain-the-number를 적용하세요. 실행 횟수, 편차 범위, 제한 병목을 추가하고, 캐시 히트나 작업 생략 착시를 배제하세요.` |

## 다음 단계

- 작업 도중 원칙 이름으로 에이전트의 방향을 잡는 방법 알아보기: [프롬프트 구성 및 방향 제어](../how-to/01-frame-prompts-and-steer.md).
- Playbook과 Skill의 발동 조건 및 경계 찾아보기: [Playbooks 레퍼런스](01-playbooks-reference.md) 및 [Skills 및 에이전트 레퍼런스](02-skills-reference.md).
- 16개 TypeScript 규칙, `/statechart` 파라미터, 전체 용어집 살펴보기: [전문 레퍼런스, 크로스 호스트 설정 및 용어집](04-specialized-reference-and-glossary.md).
