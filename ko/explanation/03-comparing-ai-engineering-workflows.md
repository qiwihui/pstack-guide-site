---
title: "주류 AI 엔지니어링 워크플로와 pstack 비교"
lang: "ko"
version: "pstack v0.15.51"
part: "3부 · 병렬 협업, 배포와 팀 도입"
chapter: "18"
canonical_html: "https://pstack.qiwihui.com/ko/explanation/03-comparing-ai-engineering-workflows.html"
markdown_url: "https://pstack.qiwihui.com/ko/explanation/03-comparing-ai-engineering-workflows.md"
updated: "2026-12-09"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/ko/llms.txt"
---

# 주류 AI 엔지니어링 워크플로와 `pstack` 비교

팀이 즉흥적인 채팅 프롬프팅 단계를 넘어서면 다음 질문은 어떤 엔지니어링 하네스가 가장 안정적인 결과를 내는가입니다. `pstack` 외에도 여러 오픈소스 워크플로가 널리 쓰이고 있습니다. Matt Pocock의 `mattpocock/skills` (`/grill-me` 중심), `obra/superpowers`, `garrytan/gstack`, `EveryInc/compound-engineering-plugin`, 그리고 `github/spec-kit`이나 `BMAD-METHOD` 같은 명세 기반 도구들입니다.

이들은 모두 제약 없는 바이브 코딩을 거부하지만, 각자 최적화하는 병목 지점과 교훈을 저장하는 방식이 다릅니다. 각 도구가 어디서 강점을 발휘하는지 이해하면 언제 `pstack`을 단독으로 쓰고 언제 도구 간 장점을 조합할지 쉽게 판단할 수 있습니다.

## 여섯 가지 주류 워크플로 개요

| 프레임워크 | 진입점 및 대표 명령 | 가장 강한 단계 | 교훈 지속 방식 | 가장 적합한 상황 |
| --- | --- | --- | --- | --- |
| `pstack` (Lauren Tan) | 22개 Playbooks, 36개 Skills, 24개 Principles를 로드하는 단일 `/poteto-mode` 라우터 | 런타임 증명, 브라운필드 디버깅/프로파일링, 다중 모델 리뷰 (`/interrogate`, `/arena`), TLA+/Lean 4 | `/correct` 4계층 사다리: 코드 구조, 타입, 테스트 우선; 산문 규칙은 최후 수단 | 복잡한 기존 코드베이스, 고신뢰 배포, 버그/성능/리팩토링/야간 작업을 한 시스템에서 처리하려는 팀 |
| `mattpocock/skills` (Matt Pocock) | `/grill-me` -> `/to-spec` -> `/to-tickets` -> `/tdd` -> `/code-review` | 모호함이 사라질 때까지 권장 답변과 함께 의사결정 트리를 따라 진행하는 코딩 전 인터뷰 | 저장소에 ADR과 용어집 항목을 작성하는 `/grill-with-docs` | 코딩 전 합의가 반드시 필요한 모호한 명세와 미확정 API 경계 |
| `obra/superpowers` (Jesse Vincent) | `brainstorming` -> `writing-plans` -> `subagent-driven-development` -> TDD | 엄격한 프로세스 게이트: 2~5분 원자적 작업, 작업별 새 서브에이전트, 엄격한 Red-Green TDD | 모듈형 Markdown 스킬과 2단계 리뷰 (명세 준수 후 코드 품질) | 엄격한 TDD 규율로 에이전트의 테스트 건너뛰기를 막아야 하는 테스트 기반 저장소 |
| `garrytan/gstack` (Garry Tan / YC) | `/office-hours`, `/plan-ceo-review` -> `/review` -> `/browse`, `/qa` -> `/ship` | 제품/CEO 프레이밍과 라이브 종단간 UI QA를 위한 상주 Chromium 데몬 (`/browse`) | 역할 기반 `SKILL.md` 명령과 근거 기반 PR/CHANGELOG 배포 | 브라우저 수준 검증과 빠른 릴리스를 중시하는 웹/SaaS 스타트업 |
| `compound-engineering` (EveryInc) | `/ce-explain` -> `/ce-plan` -> `/ce-work` -> `review` -> `/ce-compound` | 향후 계획 시 자동으로 교훈을 불러오도록 축적하는 작업 후 복리(compounding) 루프 | `docs/solutions/` YAML 색인 노트 및 저장소 지침 파일 | 검색 가능한 조직 지식을 시간에 따라 축적하려는 장기 제품 저장소 |
| `github/spec-kit` & `BMAD-METHOD` | `/specify` -> Plan -> Tasks (Spec Kit); 다중 페르소나 애자일 팀 (BMAD) | 코드 생성 전 승인된 공식 청사진을 강제하는 명세 기반 개발 (SDD) | 버전 관리되는 Markdown 명세 산출물 또는 YAML 애자일 청사진 | 그린필드 0-to-1 모듈, 40개 이상 어시스턴트 간 다중 도구 표준화 (Spec Kit), 전체 애자일 역할 시뮬레이션 (BMAD) |

## 심층 비교: 각 워크플로와 `pstack`의 차이점

### 1. Matt Pocock의 `/grill-me` (`mattpocock/skills`)와 비교

두 시스템은 동일한 근본 실패, 즉 기대치가 명확해지기 전에 에이전트가 코드를 작성하도록 내버려 두는 문제를 겨냥합니다.

`/grill-me`는 의존성 순서의 의사결정 트리를 따라 움직입니다. 결정 경계선(decision frontier)을 추적하면서 선행 조건이 확정된 질문만 묻고, 모든 항목에 권장 답변을 함께 제시해 사람과 에이전트가 `/to-spec`과 `/to-tickets`를 실행하기 전에 숨은 가정을 제거합니다.

`pstack` 역시 `/in-your-own-words`, `/sharpen`, `/reframe` 및 계약 설계를 통해 코딩 전 프레이밍을 제공하지만, 기술적 선택에 대해서는 분명한 선을 긋습니다. 실험으로 결판낼 수 있는 것은 채팅으로 논쟁하지 않고 최소 프로토타입으로 테스트하며, 진정한 제품 선호 결정만 사람에게 남긴 뒤 엄밀함의 대부분을 런타임 검증과 적대적 리뷰로 옮깁니다.

둘은 깔끔하게 결합됩니다. 제품 동작이 아직 불명확할 때는 `/grill-me`를 먼저 실행하고, 확정된 명세를 `/poteto-mode`에 넘겨 구현, 검증, PR 배포를 진행하면 됩니다.

### 2. `obra/superpowers`와 비교

두 프레임워크 모두 서브에이전트로 컨텍스트를 격리하고, `git worktree` 브랜치를 사용하며, 편집 전에 계획을 세웁니다. 주된 차이는 TDD의 경직성과 작업 입도(granularity)에 있습니다.

`superpowers`는 Red-Green TDD를 깨뜨릴 수 없는 규칙으로 두고(실패하는 테스트보다 제품 코드를 먼저 쓰면 삭제 후 다시 시작해야 함), 작업을 2~5분 단위로 쪼개어 단일 작업용 새 서브에이전트가 실행하며 2단계 명세/품질 리뷰를 거칩니다.

`pstack`의 `/tdd`는 "나쁜 테스트보다는 새 테스트를 쓰지 않는 편이 낫다"는 원칙을 취합니다. 가벼운 로컬 테스트 스위트가 있을 때는 실패 테스트를 먼저 작성하지만, 스캐폴딩이 무겁거나 UI 경로인 곳에서는 깨지기 쉬운 목(mock) 기반 단위 테스트를 건너뛰고 실제 런타임 검증 스크립트(`/create-verification-skill`)를 사용하며, 프로파일링(`trace-forensics`)과 정형 상태 차트(TLA+ / Lean 4)를 병행합니다.

### 3. `garrytan/gstack`과 비교

두 도구 모두 "오류 없이 컴파일됨"을 완료선으로 인정하지 않으며, 배포 전 실제 런타임 증명을 요구합니다.

`gstack`은 스타트업 엔지니어링 역할(`/office-hours`, `/plan-ceo-review`, `/plan-eng-review`, `/review`, `/qa`, `/ship`)을 상주 로컬 브라우저 데몬(`/browse`)과 함께 묶어 웹 및 SaaS 팀에 즉시 쓸 수 있는 브라우저 QA 워크플로를 제공합니다.

`pstack`은 범용 엔지니어링 하네스로서 특정 런타임에 종속되지 않습니다. 프로젝트가 필요로 할 때는 브라우저 점검을 통합하면서도, 저수준 지연 시간 프로파일링, 동시성 정형 증명, 수 시간에 걸친 무인 실행까지 포괄합니다.

### 4. `EveryInc/compound-engineering-plugin`과 비교

두 도구 모두 대화 기억은 세션이 바뀌면 사라진다고 가정하며 교훈을 저장소로 되돌려 기록해야 한다고 봅니다.

`compound-engineering`은 `/ce-compound`를 명시적 마무리 단계로 내세워 YAML 메타데이터가 포함된 구조화된 노트를 `docs/solutions/`에 작성하고 규칙 파일을 업데이트함으로써 이후 `/ce-plan` 실행 시 관련 과거 수정 사항을 조회할 수 있게 합니다.

`pstack`의 `/correct`는 4계층 위계를 따르며 구조적 코드 변경, 타입 제약, 테스트, 결정론적 스크립트를 우선하고 AI가 읽는 문서 규칙은 최후의 수단으로 취급합니다. 한쪽이 검색 가능한 팀 문서화에 집중한다면, 다른 한쪽은 코드 안에서의 기계적 예방에 집중합니다.

### 5. `github/spec-kit` 및 `BMAD-METHOD`와 비교

둘 다 즉흥 채팅을 명시적 청사진 단계로 대체하는 명세 기반 학파를 대표합니다. `github/spec-kit`은 가벼운 `specify` CLI와 Markdown 파이프라인을 40개 이상의 코딩 어시스턴트와 연결하며, `BMAD-METHOD`는 YAML 청사진을 중심으로 Architect, PM, Dev, QA 페르소나를 조율합니다.

이 구조는 공식 문서가 명확한 산출물인 그린필드 0-to-1 모듈에 잘 맞습니다. 반면 회귀 버그 분류, 느린 엔드포인트 프로파일링, 리팩토링 중 외부 동작 보존, PR 리뷰 스레드 대응 같은 기존 시스템의 일상 유지보수에서는 작업마다 전체 명세 사이클을 돌리는 부담이 큽니다. `pstack`의 단일 진입 라우터는 필요한 시점에 매칭되는 Playbook만 로드해 작업 전환을 빠르게 처리합니다.

## 선택 및 조합 가이드

주력 하네스 하나를 고른다면 다음과 같이 선택할 수 있습니다:

- **일상적인 브라운필드 엔지니어링, 성능 튜닝, 회의적 리뷰**: `pstack`으로 시작하십시오.
- **라이브 UI QA 중심의 0-to-1 웹/SaaS 제품 반복 개발**: `gstack`을 고려하십시오.
- **그린필드 또는 테스트 비중이 높은 저장소의 엄격한 단위 테스트 우선 규율**: `obra/superpowers`를 살펴보십시오.
- **혼합 IDE/CLI 스택 전반의 공식 명세 유지**: `github/spec-kit` 또는 `BMAD-METHOD`를 검토하십시오.
- **장기적으로 검색 가능한 엔지니어링 지식 베이스**: `compound-engineering`의 패턴을 채택하십시오.

실무에서는 두 개의 전체 파이프라인을 유지하지 않고 각 도구의 가장 강한 단계만 조합해 쓰는 경우가 많습니다:

1. **초기 프레이밍**: 요구사항과 제품 경계가 아직 불명확할 때는 `/grill-me` (또는 `gstack`의 `/office-hours`)를 실행하십시오.
2. **실행 및 검증**: 확정된 브리프를 `/poteto-mode`로 넘겨 프로토타입, 구현, 런타임 점검, `/interrogate` 리뷰를 진행하십시오.
3. **지속적 학습**: 반복 가능한 코딩 실수는 `pstack`의 `/correct`로 구조적 검사로 전환하고, 더 넓은 도메인이나 운영 맥락은 `compound-engineering` 방식에 따라 저장소 문서로 남기십시오.

## 다음 단계

- 단일 진입 라우팅과 안전한 자동화 4단계 복습하기: [아키텍처와 안전한 자동화 4단계](02-architecture-and-safe-automation.md)
- 코딩 전 계약 고정 및 가정 검증하기: [설계 계약, 가정 검증 및 프로토타입](../how-to/03-design-contracts-and-prototypes.md)
- 반복 교훈을 코드베이스 가드레일로 코드화하기: [팀 표준, `/correct` 및 맞춤 Skills](../how-to/13-team-standards-and-custom-skills.md)
- 무거운 워크플로를 쓰지 말아야 할 시점과 비용 통제 확인하기: [pstack을 쓰지 말아야 할 때, 비용 통제 및 FAQ](../how-to/14-cost-boundaries-and-troubleshooting.md)
