---
title: "36개 Skill 및 2개 내장 Agent 전체 참조"
lang: "ko"
version: "pstack v0.15.51"
part: "4부 · 전체 레퍼런스 및 용어집"
chapter: "21"
canonical_html: "https://pstack.qiwihui.com/ko/reference/02-skills-reference.html"
markdown_url: "https://pstack.qiwihui.com/ko/reference/02-skills-reference.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/ko/llms.txt"
---

# 36개 Skill 및 2개 내장 Agent 전체 참조

이 참조 문서는 로컬 `pstack` 플러그인 소스 코드(`v0.15.51`)를 기반으로 작성되었습니다. 전체 36개 기능성 Skill(온디맨드 작업 지침 패키지)과 2개 내장 Agent(메인 세션이 파견하는 서브에이전트)를 다룹니다. 24개 `principle-*` 코딩 원칙은 실행 중 `/poteto-mode`가 필요에 따라 불러오는 개별 규칙 제약이므로 이 36개 기능성 Skill 목록에서는 제외됩니다.

## 호출 방식과 공통 경계

아래 표를 사용하기 전에 `pstack`이 기능을 불러오는 세 가지 방식을 먼저 구분해야 합니다.

- **자동 자연어 트리거.** 36개 Skill 중 오직 `/setup-pstack`만 `disable-model-invocation: true`가 생략되어 있습니다. 대화 중에 모델 설정이나 추론 예산을 언급하면 시스템이 이를 자동으로 불러옵니다. 나머지 35개 Skill은 모델이 임의로 불러오지 못하도록 막혀 있습니다.
- **명시적 사용자 트리거.** 채팅 입력창에 `/<name>`을 입력하면 Skill을 직접 실행할 수 있습니다. Claude Code에서 플러그인을 사용하는 경우 `/pstack:poteto-mode`처럼 명령 앞에 플러그인 접두사 `/pstack:<name>`이 붙습니다.
- **내부 워크플로 라우팅.** `pstack`의 기본 작업 진입점인 `/poteto-mode`를 시작하면 요청을 Playbook(단계별 체크리스트)에 매칭하고 필요에 따라 다른 Skill을 호출합니다. 예를 들어 모듈 간 인터페이스를 변경하기 전에 `/architect`를 호출하거나 문서를 전달하기 전에 `/unslop`을 호출합니다. Cursor에서는 `/poteto-mode`에서 Enter를 누르면 몇 턴 동안만 적용됩니다. `Option+Enter`(Mac) 또는 `Alt+Enter`(Windows)를 누르면 Custom Mode(영구 모드)로 설정되어 종료하거나 `new task`를 입력해 작업을 전환할 때까지 세션 전체에서 활성 상태로 유지됩니다.

일부 Skill은 모델 역할이나 파일 경로 범위도 지정합니다. 예를 들어 `/typescript-best-practices`는 `paths: ["**/*.ts", "**/*.tsx"]`를 사용해 적용 범위를 제한합니다. `arena`, `swarm`, `interrogate` 같은 멀티 에이전트 워크플로는 `/setup-pstack`으로 생성한 모델 설정 파일(Cursor에서는 `~/.cursor/rules/pstack-models.mdc`, Antigravity에서는 `~/.gemini/config/rules/pstack-models.md`)을 읽습니다.

## 36개 기능성 Skill 빠른 참조

### 진입, 설정 및 도움말 (3개 Skill)

| Skill | 호출 방법 | 핵심 목적 | 적용 범위 및 비권장 사례 | 시나리오 가이드 |
| --- | --- | --- | --- | --- |
| `/poteto-mode` | 수동으로 `/poteto-mode` 입력 (단발 실행 또는 Custom Mode) | 기본 작업 라우터입니다. 요청을 내장 22개 Playbook 중 하나에 매칭하고 할 일 체크리스트를 만든 뒤, 관련 Skill, Principle 및 `poteto-agent`를 단계별로 호출해 실제 런타임 검증까지 수행합니다. | 명확한 검증 기준이 있는 엔지니어링 작업에 사용합니다. 가벼운 잡담이나 단순 질의응답에는 붙이지 마세요. 프롬프트에 긴 Skill 호출 체인을 하드코딩하지 말고 Playbook이 순서를 정하게 두세요. | [첫 번째 검증된 작업](../tutorials/01-first-verified-task.md), [아키텍처 및 안전한 자동화](../explanation/02-architecture-and-safe-automation.md) |
| `/setup-pstack` | 자동 (모델 또는 예산 관련 표현 매칭) 또는 수동 `/setup-pstack` | 현재 사용 가능한 모델을 감지하고 추론 예산(`large`, `medium` 또는 `small`)을 선택하게 한 뒤 역할별 모델 규칙 파일을 생성합니다. 또한 프로젝트용 런타임 검증 또는 형식 검증 Skill을 생성할지 묻습니다. | 변경 사항은 현재 진행 중인 대화가 아니라 **새 세션**부터 적용됩니다. 모델 가용성 검사를 우회해 승인되지 않은 모델 ID를 기록하지 않습니다. | [첫 번째 검증된 작업](../tutorials/01-first-verified-task.md), [비용, 경계 및 문제 해결](../how-to/14-cost-boundaries-and-troubleshooting.md) |
| `/poteto-help` | 수동으로 `/poteto-help` 입력 | 대화형 가이드 겸 선택 도우미입니다. 모델 설정, 비용 사용량 또는 경로를 벗어난 실행의 문제 해결을 돕고, 바로 복사해 쓸 수 있는 프롬프트 예시와 함께 알맞은 Skill이나 Playbook을 추천합니다. | 코드를 수정하지 않고 질문에 답하며 도구 선택을 안내합니다. 메시지에 실제 엔지니어링 작업(예: "pstack으로 이 버그 고쳐 줘")을 적을 때는 `/poteto-mode`로 바로 시작하세요. | [프롬프트 구성 및 방향 조타](../how-to/01-frame-prompts-and-steer.md), [비용, 경계 및 문제 해결](../how-to/14-cost-boundaries-and-troubleshooting.md) |

### 요구사항 구체화 및 커뮤니케이션 (6개 Skill)

| Skill | 호출 방법 | 핵심 목적 | 적용 범위 및 비권장 사례 | 시나리오 가이드 |
| --- | --- | --- | --- | --- |
| `/in-your-own-words` | 수동 `/in-your-own-words`, 또는 `/interrogate`에서 자동 호출 | 실행 전에 AI가 사용자의 목표와 문제를 자기 말로 다시 진술하게 하여 양측의 이해가 일치하는지 확인합니다. | 이해를 맞추는 용도로만 사용합니다. 코드를 작성하거나 설계 계획을 만들지 않습니다. 요구사항이 둘 이상으로 해석될 여지가 있을 때 사용합니다. | [프롬프트 구성 및 방향 조타](../how-to/01-frame-prompts-and-steer.md) |
| `/sharpen` | 수동 `/sharpen` | 프롬프트에 빠진 요소(시니어 전문가가 덧붙일 내용, 1차 출처, 도구, 객관적 검증 기준)를 진단한 뒤, 길이를 늘리는 대신 밀도가 높아지도록 프롬프트를 다시 씁니다. | 다시 쓴 프롬프트만 반환하며 **작업을 실행하지 않습니다**. 제품 선호도 선택은 사용자에게 남기고, 실험으로 측정 가능한 옵션에 대해서는 하위 에이전트가 프로토타이핑하고 비교하도록 지시합니다. | [프롬프트 구성 및 방향 조타](../how-to/01-frame-prompts-and-steer.md) |
| `/reframe` | 수동 `/reframe` | 코드와 설명을 바탕으로 인접 분야의 도메인 용어와 관련 해법 8~12개를 추출하고 모든 외부 참조를 검증한 뒤, 정확한 용어로 요청을 다시 작성합니다. | 무엇을 만들고 싶은지는 대략 알지만 업계 표준 명칭을 모를 때 사용합니다. 검증되지 않은 링크와 용어는 억지로 채우지 않고 과감히 버립니다. | [프롬프트 구성 및 방향 조타](../how-to/01-frame-prompts-and-steer.md) |
| `/bro` | 수동 `/bro` | AI의 직전 답변을 전문 용어나 군더더기 없이 평이하고 대화체 같은 짧은 문장으로 다시 씁니다. | 직전 메시지만 문장을 바꿉니다. 코드를 다시 읽거나 원래 결론을 뒤집지 않습니다. | [프롬프트 구성 및 방향 조타](../how-to/01-frame-prompts-and-steer.md), [팀 표준 및 커스텀 Skill](../how-to/13-team-standards-and-custom-skills.md) |
| `/unslop` | 수동 `/unslop`, 또는 `/poteto-mode`와 `/technical-writing`에서 라우팅 | 번호가 매겨진 규칙 체크리스트로 AI 특유의 글쓰기 흔적을 제거합니다. 공허한 부사, 상투구, 긴 줄표(em dash), 장식용 이모지, 남용되는 비유, 형식적인 요약을 지웁니다. | 문서, PR 설명, 답변, 의사결정 로그에 사용합니다. 기술적 핵심 내용은 바꾸지 않습니다. | [팀 표준 및 커스텀 Skill](../how-to/13-team-standards-and-custom-skills.md) |
| `/technical-writing` | 수동 `/technical-writing`, 또는 문서, PR, 커밋 작성 시 `/poteto-mode`가 호출 | Diátaxis 분류(튜토리얼, 하우투, 참조, 설명), Google 개발자 스타일, 간결한 기술 영어(STE) 및 `/unslop`을 적용해 기술 문서를 작성하거나 리뷰합니다. | 최종 사용자용 제품 UI 문구에는 사용하지 않습니다(UI 문자열은 제품 카피 가이드라인을 따르세요). PR 설명은 1분 안에 읽을 수 있어야 하며 긴 로그는 외부 링크로 연결합니다. | [팀 표준 및 커스텀 Skill](../how-to/13-team-standards-and-custom-skills.md) |

### 코드 이해 및 컨텍스트 복원 (4개 Skill)

| Skill | 호출 방법 | 핵심 목적 | 적용 범위 및 비권장 사례 | 시나리오 가이드 |
| --- | --- | --- | --- | --- |
| `/how` | 수동 `/how`, 또는 `/teach`에서 호출 | 읽기 전용 서브에이전트(`readonly: true`)를 파견해 코드베이스를 탐색하고 모듈이 현재 어떻게 실행되는지 또는 새 코드를 어느 레이어에 두어야 하는지 설명합니다. | 읽기 전용입니다. 런타임 흐름과 모듈 배치에 집중합니다. 코드가 왜 그렇게 설계되었는지 알고 싶다면 `/why`를 사용하세요. | [낯선 코드 이해하기](../how-to/02-understand-unfamiliar-code.md) |
| `/why` | 수동 `/why`, 또는 `/teach`, `/no-comments`, `comment-sicko`에서 호출 | 현재 소스 코드만 보지 않고 커밋 히스토리, PR 논의, 과거 변경 사항을 조사해 특정 코드, 임계값 또는 결정이 존재하는 이유를 명시적 인용 및 추론 태그와 함께 밝혀냅니다. | 기록이 없으면 추측하지 않고 "기록에서 이 질문에 대한 답을 찾을 수 없습니다"라고 밝힙니다. 현재 코드의 줄 단위 실행 흐름은 따라가지 않습니다. | [낯선 코드 이해하기](../how-to/02-understand-unfamiliar-code.md), [타인의 PR 및 스레드 리뷰](../how-to/10-review-others-prs-and-threads.md) |
| `/teach` | 수동 `/teach` | `/how`와 `/why`를 병렬로 실행한 뒤, 점진적인 짧은 문단, 구체적인 예시, 단계별 다이어그램(Mermaid 플로차트나 아키텍처 스케치 등)으로 모듈이나 변경 사항을 설명합니다. | 코드 수정이 아니라 학습을 위해 설계되었습니다. 과거 주장에 붙은 `/why`의 확실성 라벨을 그대로 유지해 추측이 사실처럼 서술되지 않게 합니다. | [낯선 코드 이해하기](../how-to/02-understand-unfamiliar-code.md), [타인의 PR 및 스레드 리뷰](../how-to/10-review-others-prs-and-threads.md) |
| `/recall` | 수동 `/recall` | 과거 세션(파일 수정 시간 기준 검색, 기본값 최근 7일)과 공유 기록(Git, 이슈, PR, 티켓, 오류 추적기)에서 특정 주제에 관한 작업 컨텍스트를 재구성해 짧은 상태 브리핑을 반환합니다. | 여러 스레드에 흩어진 진행 상황을 복구하거나 오래된 이슈를 다시 집어 들 때 사용합니다. 특정 브랜치나 세션 하나를 재개하려면 `session-pickup` Playbook을, 현재 채팅에서 마지막 메시지 이후의 진행 상황만 보려면 `/ketchup`을 사용하세요. | [낯선 코드 이해하기](../how-to/02-understand-unfamiliar-code.md), [야간 실행 및 인계](../how-to/12-overnight-and-handover.md) |

### 아키텍처, 코딩 및 코드 리뷰 (7개 Skill)

| Skill | 호출 방법 | 핵심 목적 | 적용 범위 및 비권장 사례 | 시나리오 가이드 |
| --- | --- | --- | --- | --- |
| `/architect` | 수동 `/architect`, 또는 `/poteto-mode`, `/no-comments`, `/figure-it-out`에서 호출 | 코드를 쓰기 전에 영향받는 시스템을 매핑하고 두 가지 구조 옵션(타입, 시그니처, 모듈 경계)을 비교한 뒤, 단일 상태 소유권과 가장 낮은 호출자 부담을 갖춘 설계를 골라 완료까지 구현을 추적합니다. | 함수 경계를 넘나드는 변경이나 복잡한 상태에 사용합니다. 시도가 갈리거나 설계에 이견이 있으면 자동으로 `/arena`를 제안합니다. 단순한 단일 함수 수정에서는 건너뛰세요. | [설계 계약 및 프로토타입](../how-to/03-design-contracts-and-prototypes.md), [기능 구축 및 리팩토링](../how-to/05-build-features-and-refactor.md) |
| `/tdd` | 수동 `/tdd`, 또는 `bug-fix` Playbook에서 라우팅 | 버그를 안정적으로 재현하는 최소 실패 테스트를 작성하고 실행해 실패를 확인한 다음, 통과하는 최소 수정을 작성하고 실행 출력으로 수정 결과를 증명합니다. | 프로젝트에 저비용 로컬 테스트 경로가 있을 때만 사용합니다. 단위 테스트에 과도한 모킹이나 복잡한 설정이 필요하거나 깨지기 쉬운 테스트가 된다면 건너뛰고 실제 엔드포인트나 스크립트 재현으로 검증하세요. | [버그 조사 및 수정](../how-to/04-investigate-and-fix-bugs.md) |
| `/typescript-best-practices` | 수동 `/typescript-best-practices`, 또는 `**/*.ts` 및 `**/*.tsx` 경로 매칭 | 16가지 TypeScript 표준을 강제합니다: 판별 유니온(discriminated union)과 생성자 제약으로 잘못된 상태 제거, 검사 없는 `as` 캐스팅과 `any` 금지, 시스템 경계에서 스키마로 외부 데이터 파싱, `never`를 이용한 분기 완전성 검사. | `.ts` 및 `.tsx` 파일을 읽거나 편집할 때만 적용됩니다. 과도한 모킹을 하거나 전달 코드에 `console.log`를 남기는 대신 실제 로컬 컴포넌트나 내장 프레임워크 API를 실행하도록 권장합니다. 전체 16개 규칙은 [특수 참조 및 용어집](04-specialized-reference-and-glossary.md)을 참고하세요. | [기능 구축 및 리팩토링](../how-to/05-build-features-and-refactor.md), [병렬 작업 및 코드 리뷰](../how-to/09-parallel-work-and-code-review.md) |
| `/no-comments` | 수동 `/no-comments`, 또는 리뷰 전 `/poteto-mode`에서 호출 | `comment-sicko`를 파견해 변경 범위 내 불필요한 주석과 우회 변명을 제거한 뒤, 메인 에이전트가 보고서를 바탕으로 근본 원인을 항목별로 수정하고, 리팩토링이 필요하면 `/architect`를 실행하며 핵심 제약 조건을 타입이나 테스트에 인코딩합니다. | 리뷰 전 `main` 대비 대상 파일이나 diff에서만 실행합니다. `comment-sicko`가 허용 목록 주석을 삭제하거나 범위를 벗어나 편집하면 메인 에이전트가 롤백하고 재실행합니다. 두 번째 위반 시 작업이 중단됩니다. | [병렬 작업 및 코드 리뷰](../how-to/09-parallel-work-and-code-review.md) |
| `/blast-radius` | 수동 `/blast-radius` | grep으로 보이는 것 이상으로 작은 변경이 망가뜨릴 수 있는 하위 동작을 분석하고, 변경을 안전하게 유지하는 단일 핵심 사실을 찾아낸 뒤 외부 라이브러리나 대상 코드를 실제로 실행해 이를 증명하는 스크립트를 작성합니다. | 텍스트 분석만으로는 완료로 인정되지 않습니다. 실제 스크립트나 재현 출력으로 사실을 증명하거나 `unproven`으로 표시해야 합니다. 멀티 모델 검증이 필요한 대규모 리팩토링에서는 `/arena`와 함께 사용하세요. | [병렬 작업 및 코드 리뷰](../how-to/09-parallel-work-and-code-review.md), [타인의 PR 및 스레드 리뷰](../how-to/10-review-others-prs-and-threads.md) |
| `/interrogate` | 수동 `/interrogate`, 또는 논쟁적인 설계에서 `/poteto-mode`가 호출 | 서로 다른 모델로 구성된 적대적 리뷰어(기본 3명)를 각각 격리된 Git worktree에 파견해 변경 사항이나 계획을 깨뜨려 보게 합니다. **실제 명령과 오류 출력**으로 뒷받침된 버그 보고만 남깁니다. | 단순 스타일 지적, 네이밍 제안, 검증되지 않은 추측은 버립니다. 확인된 문제만 보고하며 **코드를 직접 수정하지는 않습니다**. | [병렬 작업 및 코드 리뷰](../how-to/09-parallel-work-and-code-review.md), [타인의 PR 및 스레드 리뷰](../how-to/10-review-others-prs-and-threads.md) |
| `/benchmark-checklist` | 수동 `/benchmark-checklist`, 또는 `perf-issue` 및 `hillclimb` Playbook에서 호출 | 7가지 점검 항목(병목 상한 식별, 프로덕션과 일치하는 설정, 하드웨어 한계 이내 실행, 오류 요청 집계, 5회 이상 교대 실행, 엔드투엔드 비중, 실제 작업 수행)으로 성능 수치를 감사합니다. | 속도 향상 주장이나 도구 비교 전에 필수입니다. 병목 식별, 튜닝된 설정 또는 검증된 오류율이 없는 벤치마크는 `inconclusive`로 표시해야 합니다. | [성능 프로파일링 및 최적화](../how-to/06-profile-and-optimize-perf.md) |

### 병렬 협업, 장기 실행 작업 및 도구 설정 (5개 Skill)

| Skill | 호출 방법 | 핵심 목적 | 적용 범위 및 비권장 사례 | 시나리오 가이드 |
| --- | --- | --- | --- | --- |
| `/arena` | 수동 `/arena`, 또는 `/poteto-mode`나 `/architect`에서 호출 | 6단계 경쟁 워크플로(기준 설정, 병렬 모델 실행, 교차 벤더 심사자 채점, 베이스 선정, 장점 수동 이식, 최종 검증)입니다. 여러 서브에이전트가 격리된 디렉터리에서 같은 작업을 구현한 뒤 최선의 부분을 결합합니다. | 교차 벤더 심사자에는 메인 채팅의 모델 패밀리를 제외해야 합니다. 핵심 구조 설계에 사용합니다. 후보들이 완전히 다른 방향으로 갈라진다면 문제 정의가 부족한 것입니다. 억지로 합치지 말고 기준을 다시 정의해 재실행하세요. | [병렬 작업 및 코드 리뷰](../how-to/09-parallel-work-and-code-review.md) |
| `/swarm` | 수동 `/swarm`, 또는 작업 분산을 위해 `/poteto-mode`가 호출 | 큰 작업을 겹치지 않는 샤드로 나누거나 같은 작업에 여러 워커를 경주시키는 방식(`first pass`, `rank all`, `best-of` 모드 지원)으로 실행합니다. 워커는 기본적으로 격리된 클라우드 환경에서 실행되며 결과를 하나의 보고서로 취합합니다. | 독립적인 일괄 점검과 다중 브랜치 비교에 적합합니다. 여러 코드 버전을 하나의 구현으로 섞지는 않습니다(그 용도는 `/arena` 사용). 로컬 장치 접근이 필요할 때만 `local`로 전환하세요. | [병렬 작업 및 코드 리뷰](../how-to/09-parallel-work-and-code-review.md) |
| `/figure-it-out` | 수동 `/figure-it-out`, 또는 맞는 Playbook이 없을 때 `/poteto-mode`에서 라우팅 | 모듈 간 마이그레이션이나 무인 장기 실행을 위한 감사 가능한 워크플로를 설계합니다. 반증 가능한 완료 기준, 위험 수준, 실험 픽스처를 먼저 정의하고 단위별로 검증하며 `/show-me-your-work`로 의사결정 흔적을 기록합니다. | 사후에 명확한 감사 추적이 필요한 길고 복잡한 변경에 사용합니다. 일상적인 작업에는 과도하게 설계하지 말고 표준 Playbook을 사용하세요. | [야간 실행 및 인계](../how-to/12-overnight-and-handover.md) |
| `/show-me-your-work` | 수동 `/show-me-your-work`, 또는 `/poteto-mode`나 `/figure-it-out`에서 호출 | 주요 결정의 타임스탬프, 단계, 사유, 증거 경로, 결과를 기록하는 추가 전용 TSV 결정 로그(기본값은 로컬 `decisions.tsv`)를 유지한 뒤, 트랜스크립트와 대조 감사하고 인계 전 다른 모델 벤더를 호출합니다. | 사소한 단계는 건너뛰고 의사결정 분기점, 단위 승인, 롤백, 블로커만 기록합니다. 불필요한 오버헤드를 피하려면 작고 일상적인 작업에서는 생략하세요. | [야간 실행 및 인계](../how-to/12-overnight-and-handover.md) |
| `/make-bot-ui` | 수동 `/make-bot-ui` | Webhook Routine, secret-request 카드를 통한 안전한 Sender Key 수집, 서버 측 포워딩, 선택적 Tailscale 접근을 포함해 웹훅 버튼 클릭으로 Grok Bot을 깨우는 로컬 웹 콘솔을 구축합니다. | sender key를 프론트엔드 코드, 채팅 메시지 또는 Skill 문서에 넣으면 안 됩니다. 서버 설정 디렉터리에 저장하세요. Tailscale 노드가 접근할 수 있도록 로컬 서버는 `0.0.0.0:<port>`에서 수신 대기해야 합니다. 파라미터는 [특수 참조 및 용어집](04-specialized-reference-and-glossary.md)을 참고하세요. | [팀 표준 및 커스텀 Skill](../how-to/13-team-standards-and-custom-skills.md) |

### 세션 진행 상황 동기화 (2개 Skill)

| Skill | 호출 방법 | 핵심 목적 | 적용 범위 및 비권장 사례 | 시나리오 가이드 |
| --- | --- | --- | --- | --- |
| `/ketchup` | 수동 `/ketchup` | **현재 대화에서 사용자의 마지막 메시지 이후** 일어난 모든 실질적 변화를 `/bro` 스타일의 평이한 문체로 요약합니다. 다이어그램이나 플로차트를 먼저 보여준 뒤, 사용자의 결정이나 조치가 필요한 항목을 추천 옵션 및 리스크와 함께 나열합니다. | 엄격한 읽기 전용입니다. 코드를 수정하거나 작업을 시작하지 않습니다. 요약은 100단어 이내를 목표로 하되 사용자 결정이 필요한 항목은 빠뜨리지 않습니다. 과거 세션을 넘나드는 컨텍스트 복구는 `/recall`을 사용하세요. | [야간 실행 및 인계](../how-to/12-overnight-and-handover.md) |
| `/ketchup-video` | 수동 `/ketchup-video` | `/ketchup`을 확장해 "무슨 일이 있었는지"를 하단 자막이 달린 무음 와이드스크린 슬라이드쇼 영상(최대 10장, 추가 단어 수에 비례해 슬라이드 재생 시간 조절)으로 렌더링하고, 결정이 필요한 항목은 영상 아래 텍스트에 적습니다. | 영상 파일만 저장소 외부에 렌더링할 수 있으며 나머지 모든 단계는 읽기 전용을 유지합니다. 각 슬라이드는 한 가지 주제만 다룹니다. 텍스트 글머리 기호 목록과 가짜 UI 스크린샷은 금지됩니다. | [야간 실행 및 인계](../how-to/12-overnight-and-handover.md) |

### 런타임 및 형식 검증 (5개 Skill)

| Skill | 호출 방법 | 핵심 목적 | 적용 범위 및 비권장 사례 | 시나리오 가이드 |
| --- | --- | --- | --- | --- |
| `/create-verification-skill` | 수동 `/create-verification-skill`, 또는 `/setup-pstack`에서 안내 | 프로젝트 실행 방식, 사용자 인터페이스(Web, CLI, TUI, API 등), 캡처 가능한 증거를 조사한 뒤 프로젝트 로컬 `/verify-<app>` Skill과 기능 맵을 생성하고 전달 전에 엔드투엔드로 한 차례 끝까지 실행합니다. | 미래의 에이전트를 위해 작성됩니다. 자리 표시자(placeholder)는 금지이며 정리 단계에서 검증 스크린샷이나 로그를 삭제하면 안 됩니다. 저장소가 빌드되거나 시작되지 않으면 먼저 고치거나 오류를 보고하세요. | [런타임 검증 구축](../how-to/07-build-runtime-verification.md) |
| `/maintain-verification-skill` | 수동 `/maintain-verification-skill` | 기존 `/verify-<app>` Skill과 기능 맵을 감사합니다: 소스 코드를 병렬로 확인하고 단일 세션에서 모든 기능을 테스트하며 검증 Skill 디렉터리만 편집한 뒤 `clean`, `changed` 또는 `blocked`를 보고합니다. | 부수적으로 제품 코드를 수정하지 않습니다. 제품 버그를 발견하면 제품 회귀로 기록하며, 버그에 맞추려고 기대 문서를 고쳐 쓰면 안 됩니다. | [런타임 검증 구축](../how-to/07-build-runtime-verification.md) |
| `/create-formal-verification-skill` | 수동 `/create-formal-verification-skill`, 또는 `/setup-pstack`에서 안내 | 테스트로 다루기 어려운 동시성 경쟁, 상태 머신 또는 불변식에 대해 가장 비용이 낮은 형식 검증 도구(TLA+ 모델 체커 또는 코드 수준 불변식 체커 등)를 선택하고 모델과 로컬 Skill을 구축한 뒤, 의도적으로 버그를 주입해 모델이 잡아냄을 증명합니다. | 명시적으로 요청하지 않는 한 제품 코드를 수정하지 않습니다. 보호 대상 소스 파일과 마지막 동기화 Git 커밋을 기록하고, TLA+ 모델이 `/statechart`를 통해 결과를 해석하도록 구성합니다. | [형식 검증 및 상태 차트](../how-to/08-formal-verification-and-statecharts.md) |
| `/maintain-formal-verification-skill` | 수동 `/maintain-formal-verification-skill` | 보호 대상 제품 코드가 머지되거나 리팩토링된 후 마지막 동기화 커밋 이후의 변경 사항을 검토해 형식 모델이나 제약 조건을 업데이트하고 검사를 재실행하며, 모델 드리프트와 실제 코드 버그를 구분합니다. | 형식 모델, 테스트 픽스처 및 검증 Skill만 수정합니다. 검사를 통과시키기 위해 제품 코드를 고치거나 불변식을 약화시키면 안 됩니다. | [형식 검증 및 상태 차트](../how-to/08-formal-verification-and-statecharts.md) |
| `/statechart` | 수동 `/statechart`, 또는 TLA+ 및 Lean 4용 형식 검증 Skill에서 호출 | 두 가지 모드를 지원합니다: `TLA+` 명세에서 TLC를 실행해 색상으로 그룹화된 Mermaid 상태 차트를 그리거나(500상태 및 20화살표 예산, 초과 시 최단 버그 경로 표시), `Lean 4`(`v4.34.1`) 정리를 보조정리 의존성 그래프(`lemmas.mmd`, 60노드 상한), 증명 트리(`proof.mmd`, 40블록 상한) 및 감사 `report.md`로 정교화합니다. | `--view` 모듈은 `sorry`, 실패 단계, 커스텀 공리 또는 네이티브 코드를 숨길 수 없으며 신뢰 등급을 바꿀 수 없습니다. Lean 모드에서 종료 코드 `0`은 닫힌 증명, `1`은 감사 발견 사항, `2`는 잘못된 인자 또는 건전성 실패를 뜻합니다. 플래그는 [특수 참조 및 용어집](04-specialized-reference-and-glossary.md)을 참고하세요. | [형식 검증 및 상태 차트](../how-to/08-formal-verification-and-statecharts.md) |

### 학습 축적 및 팀 표준 (4개 Skill)

| Skill | 호출 방법 | 핵심 목적 | 적용 범위 및 비권장 사례 | 시나리오 가이드 |
| --- | --- | --- | --- | --- |
| `/correct` | 수동 `/correct` | 최근 커밋, 되돌리기(revert), 리뷰 코멘트를 검토해 반복된 에이전트 실수를 묶은 뒤(2회 이상 발생 시 카테고리로 분류), 아키텍처 제거, 타입 제약, 수정을 가리키는 린트 또는 CI 검사, 동작 테스트, 마지막으로 규칙 문서 순의 우선순위로 수정 사항을 반영합니다. | 새로 추가하는 모든 가드는 과거의 실제 실패를 잡아낼 수 있음을 증명해야 합니다. 자동화된 검사 없는 자연어 규칙은 최후의 폴백입니다. | [팀 표준 및 커스텀 Skill](../how-to/13-team-standards-and-custom-skills.md) |
| `/no-prose` | 수동 `/no-prose` (`disable-model-invocation: true`) | 범위 내 에이전트 대상 비구조화 마크다운(`AGENTS.md`, `CLAUDE.md`, `.cursor/rules/**`, `.cursor/skills/**` 및 아키텍처 문서)을 목록화하고, `principle-encode-lessons-in-structure`에 따라 검증 가능한 규칙을 코드, 타입, 린트, 테스트로 변환해 불필요한 문서를 삭제한 뒤, 남은 텍스트에 대해 `eval` 기반 3개 대조군 블라인드 절제 평가를 돌려 임계값 미달 내용을 제거합니다. | 남는 문구가 없거나 짧은 운영 및 정책 가드레일만 남은 경우 불필요한 절제 실험 없이 바로 종료합니다. 추측만으로 운영이나 보안 가드레일을 삭제하면 안 됩니다. 반복되는 실패 패턴은 산문을 보태지 말고 검사로 코드화합니다. | [팀 표준 및 커스텀 Skill](../how-to/13-team-standards-and-custom-skills.md) |
| `/reflect` | 수동 `/reflect` | 현재 세션의 전체 트랜스크립트를 읽고 6개월 뒤에도 유효한 교훈(사용자 교정, 숨겨진 명령 습관, 누락된 실기기 검증 등)을 추출해 채택, 기각 또는 할 일 리뷰 목록으로 분류한 뒤 사용자 승인 후 대상 Skill을 업데이트합니다. | `plugins/cache/`의 읽기 전용 파일을 직접 수정하지 않습니다. 먼저 프로젝트나 개인 Skill 디렉터리로 복사하세요. 허가 없이 PR을 열지 않습니다. | [팀 표준 및 커스텀 Skill](../how-to/13-team-standards-and-custom-skills.md) |
| `/automate-me` | 수동 `/automate-me` | 최근 워크스페이스 세션을 스캔하고 구조화된 객관식 질문으로 개인 협업 선호도를 추출한 뒤, 호스트 내장 `/create-skill`과 `/unslop`을 통해 개인 `-mode` Skill을 생성하거나 업데이트합니다. | 현재 워크스페이스 히스토리만 스캔하며 다른 프로젝트의 비공개 채팅은 절대 읽지 않습니다. 여러 작업에 걸친 협업 스타일에 적합합니다. 커밋 포맷팅 같은 단일 좁은 워크플로는 일반 Skill을 사용하세요. | [팀 표준 및 커스텀 Skill](../how-to/13-team-standards-and-custom-skills.md) |

## 2개 내장 Agent 빠른 참조

`pstack`은 상위 Skill이 특정 작업을 파견할 수 있도록 플러그인 `agents/` 디렉터리에 두 개의 전용 서브에이전트(`subagent: true`, `mainAgent: false`)를 정의합니다.

| Agent | 파견 방식 및 기본 모델 | 역할 및 실행 규칙 | 경계 및 제한 사항 | 시나리오 가이드 |
| --- | --- | --- | --- | --- |
| `poteto-agent` | Playbook 단계 중 `/poteto-mode`가 `subagent_type: "poteto-agent"` 및 `model: inherit`로 파견 (`/setup-pstack`의 역할 설정으로 재정의됨) | `/poteto-mode` 아래에서 위임된 코딩, 디버깅 및 검증 작업을 처리합니다. 시작 전 전체 `poteto-mode/SKILL.md`(인라인 Principles 인덱스 포함)와 해당 호스트 어댑터 문서(예: Antigravity에서는 `docs/harness/antigravity.md`)를 반드시 읽어야 하며, 원칙을 적용할 때는 해당하는 `principle-*` 리프 파일을 엽니다. | `/poteto-mode`의 메인 오케스트레이터 역할을 할 수 없습니다(체크리스트와 서브에이전트 파견은 메인 세션 소유). 기본적으로 새 작업이나 수정 라운드마다 새 인스턴스를 생성하며, 로컬 미커밋 수정이나 실행 중인 프로세스를 옮기는 비용이 너무 클 때만 기존 인스턴스를 재사용합니다. 역할이 `auto` 또는 `inherit-parent`로 설정된 경우에만 `model` 없이 `generalPurpose`를 사용합니다. | [아키텍처 및 안전한 자동화](../explanation/02-architecture-and-safe-automation.md) |
| `comment-sicko` | `/no-comments`가 `subagent_type: "comment-sicko"` 및 `model: inherit`로 파견 | 불필요한 주석을 제거하고 우회 코드를 표시하는 전용 리뷰어 서브에이전트이며, 모든 응답을 `Yes... Ha ha ha... Yes!`로 시작합니다. 대상 범위 또는 `main` 대비 diff를 읽고 서술형 주석, 구분선 배너, 주석 처리된 죽은 코드, 긴 우회 사유 설명, 망가진 로직을 숨기는 린트 또는 TypeScript 억제 주석을 삭제합니다. 오직 5가지 허용 목록 주석 유형(라이선스 헤더, `/why`나 소스 검사로 확인된 외부 의존성 또는 프로토콜 한계, 실제 도구 버그나 순수 포매팅을 위한 `prettier-ignore` 또는 린트 억제, 공개 API docstring, Issue 또는 RFC 링크)만 남깁니다. | **주석 삭제와 리팩토링이 필요한 심볼 표시(`MUST KILL`)만 수행하며, 애플리케이션 코드는 절대 수정하지 않습니다.** 타당해 보이는 `IMPORTANT` 또는 `do not remove` 주석이 있으면 반드시 주변 소스를 확인하거나 `/why`를 먼저 호출해야 합니다. 변경된 파일, 삭제 횟수, `MUST KILL` 목록 및 건너뛴 항목만 반환합니다. | [병렬 작업 및 코드 리뷰](../how-to/09-parallel-work-and-code-review.md) |

## 혼동하기 쉬운 기능과 호스트 명령 경계

### 유사한 Skill 간 선택 기준

| 혼동하기 쉬운 조합 | 핵심 차이 | 권장 사용법 |
| --- | --- | --- |
| `/how` vs `/why` vs `/teach` | `/how`는 오늘날 코드가 어떻게 실행되는지 설명합니다. `/why`는 커밋과 PR을 확인해 왜 그렇게 만들어졌는지 설명합니다. `/teach`는 둘 다 호출해 다이어그램과 함께 단계적으로 주제를 가르쳐 줍니다. | 현재 구조는 `/how`, 과거 설계 이유는 `/why`, 수정하기 전에 모듈을 철저히 학습하고 싶다면 `/teach`를 사용하세요. |
| `/arena` vs `/swarm` | `/arena`는 여러 모델이 같은 문제를 풀고 서로를 심사한 뒤 장점을 하나의 최선 구현으로 합칠 수 있게 합니다. `/swarm`은 큰 작업을 샤드로 나누거나 워커들을 경주시켜 하나의 요약 보고서를 만듭니다. | 핵심 설계나 API 형태에는 `/arena`를 사용하세요. 많은 파일을 조사하거나 병렬 테스트 스위트를 돌리거나 후보 지표를 비교할 때는 `/swarm`을 사용하세요. |
| `/interrogate` vs `/blast-radius` | `/interrogate`는 여러 모델을 써서 현재 변경 내부의 논리 결함을 찾습니다. `/blast-radius`는 호출 체인과 런타임 의존성을 추적해 그 외에 무엇이 깨질지 파악하고 스크립트로 안전 전제를 증명합니다. | PR의 구현을 검증하고 싶을 때는 `/interrogate`를, 작은 수정이 숨겨진 호출자나 서드파티 라이브러리 동작에 영향을 줄 수 있을 때는 `/blast-radius`를 사용하세요. |
| `/recall` vs `/ketchup` vs `session-pickup` | `/recall`은 최근 세션과 티켓 전반에서 폭넓은 프로젝트 컨텍스트를 재구축합니다. `/ketchup`은 현재 채팅에서 마지막 메시지 이후의 진행 상황과 미결정 사항만 요약합니다. `session-pickup`은 특정 브랜치나 예전 세션 하나를 이어받기 위한 Playbook입니다. | 며칠 자리를 비운 뒤에는 `/recall`, 세션 도중 상태 확인과 대기 중인 결정 파악에는 `/ketchup`, 특정 브랜치를 재개하려면 `session-pickup`과 함께 `/poteto-mode`를 사용하세요. |
| `/figure-it-out` vs `autonomous-run` | `/figure-it-out`은 정해진 템플릿이 없는 크고 열린 프로젝트용으로 감사 가능한 단계별 워크플로를 먼저 설계합니다. `autonomous-run`은 알려진 종료 조건을 향해 단일 작업을 무인으로 밀고 나가는 내부 `/poteto-mode` Playbook입니다. | 작업 형태가 불명확하고 감사 가능한 절차가 필요하면 `/figure-it-out`을, 목표와 검사 명령이 이미 명확하면 `autonomous-run`을 사용하세요. |
| `/correct` vs `/no-prose` | `/correct`는 최근 커밋과 리뷰에서 반복되는 에이전트 실수로부터 상향식으로 저장소 방어선을 코드화합니다. `/no-prose`는 기존 문서, 규칙, 스킬을 하향식으로 감사해 검증 가능한 규칙을 먼저 코드화하고 3개 대조군 블라인드 절제 평가로 불필요한 산문을 제거합니다. | 에이전트가 같은 업무 실수를 반복하면 `/correct`를, `AGENTS.md`나 규칙 및 스킬이 비대해져 실제로 효과가 있는지 불확실하면 `/no-prose`를 사용하세요. |

### `pstack`에 내장되지 않은 주요 슬래시 명령

플러그인 문서나 워크플로 단계에서 아래 명령들을 볼 수 있습니다. 이들은 36개 `pstack` Skill이 아니라 호스트 환경이나 다른 플러그인에 속한 명령입니다.

- `/add-plugin`, `/plugin`: `pstack` 설치를 포함해 플러그인을 설치하고 마켓플레이스를 관리하는 호스트(Cursor 또는 Claude Code) 명령입니다.
- `/loop`, `/create-skill`: 반복 검사 루프를 실행하고 Skill 파일을 생성하는 호스트 내장 명령입니다. `/automate-me`는 디스크에 파일을 쓸 때 `/create-skill`을 호출합니다.
- `/deslop`: `cursor-team-kit` 플러그인(`control-ui`와 `control-cli`도 함께 제공)의 정리 명령입니다. `/poteto-mode`는 커밋 전 단계에서 이 명령과 함께 사용할 것을 제안할 뿐입니다.
- `/orchestrate`: 일부 팀 환경에서는 이 명령 이름을 가진 다른 플러그인을 설치해 둡니다. `pstack`에는 이 Skill이 포함되어 있지 않습니다.
- `/verify-*`: 미리 정해진 전역 명령이 아닙니다. 저장소 안에서 `/create-verification-skill`을 실행하면 앱별 시작 및 상호작용 스크립트 등 프로젝트 로컬 검증용 Skill이 생성됩니다.
- `/pstack:*`: Claude Code에 `pstack`을 설치할 때 모든 명령 앞에 자동으로 붙는 네임스페이스 접두사입니다(예: `/pstack:poteto-mode`).

### Cursor 전용 기능 및 Antigravity 건너뛰기 동작

아래 세 가지 기능은 공식 플러그인 문서에 등장하지만 공용 `skills/` 디렉터리가 아니라 Cursor 플랫폼에 속합니다. Antigravity에서 에이전트는 `docs/harness/antigravity.md`를 따라 이를 매핑하거나, 다음 단계로 넘어가기 전에 `Skipped in Antigravity: <step>. <reason>.` 형식으로 명시적으로 건너뜁니다.

| Cursor 전용 기능 | Cursor에서의 역할 | Antigravity 대응 방식 또는 건너뛰기 동작 |
| --- | --- | --- |
| `in-cloud` 클라우드 서브에이전트 및 `environment: "cloud"` | 병렬 서브에이전트마다 격리된 클라우드 VM과 브랜치를 제공해 워커들이 로컬 worktree, 포트 또는 빌드 출력물을 두고 충돌하지 않게 합니다. | `Workspace: "branch"`(격리된 Git worktree) 또는 `Workspace: "share"`를 지정한 `invoke_subagent`로 매핑됩니다. 분기 워크스페이스를 쓸 수 없는 원격 VM에서는 `Workspace: "inherit"`와 수동 git worktree를 사용합니다. Cursor 클라우드 에이전트 대시보드가 필요한 단계는 한 줄 메모와 함께 건너뜁니다. |
| Cursor Projects 코디네이터 | 코드를 작성하지 않는 상주 코디네이터 에이전트를 실행해 여러 클라우드 서브에이전트를 지휘하고 프로젝트 전반의 과거 채팅 컨텍스트를 모읍니다. | 메인 대화를 코디네이터로 삼아 `invoke_subagent`, `send_message` 또는 `/swarm`을 사용하고, 이전 세션 컨텍스트를 끌어올 때는 `/recall` 또는 `session-pickup`을 사용합니다. |
| `benny` 자동화 팩(`automations/benny`) 및 Cursor Automations | 슬래시 Skill로 등록되지 않은 Cursor Automations 상의 대기 자동화 팩으로, Slack 이슈 보고를 분류하고 확인된 버그의 재현이나 수정 초안을 작성하며 `update_state` 웹훅 루틴 및 `SendToUser` 시크릿 요청 카드와 함께 작동합니다. | Antigravity에는 Cursor Automations, `update_state` 루틴 또는 `secret-request` 카드가 없습니다. 에이전트는 단일 건너뛰기 줄을 출력하고(이후 단계에 필요한 경우 이름이 지정된 URL이나 키 자리 표시자를 남김) 반복 점검은 호스트 스케줄링에 의존합니다. |

## 다음으로 이동할 곳

- 전체 22개 Playbook의 트리거와 단계별 게이트 확인: [전체 22개 체크리스트 Playbook 빠른 참조](01-playbooks-reference.md)
- 채팅용 한 줄 원칙 교정 프롬프트 복사: [24개 엔지니어링 원칙 참조](03-principles-reference.md)
- 16가지 TypeScript 규칙, `/statechart` 파라미터, `/make-bot-ui` 연결 방식, 크로스 호스트 설치 절차 및 용어집 확인: [특수 참조, 크로스 호스트 설정 및 용어집](04-specialized-reference-and-glossary.md)
