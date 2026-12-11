---
title: "아키텍처, 어댑터 및 안전한 자동화"
lang: "ko"
version: "pstack v0.15.51"
part: "3부 · 병렬 협업, 배포와 팀 도입"
chapter: "17"
canonical_html: "https://pstack.qiwihui.com/ko/explanation/02-architecture-and-safe-automation.html"
markdown_url: "https://pstack.qiwihui.com/ko/explanation/02-architecture-and-safe-automation.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/ko/llms.txt"
---

# 아키텍처, 어댑터 및 안전한 자동화

`pstack`의 내부 동작 원리는 세 가지 핵심 개념으로 요약됩니다. 라우터가 유한한 컨텍스트 윈도우를 보호하는 방식, 모델 라우팅과 호스트 어댑터가 도구 간 워크플로 이식성을 유지하는 방식, 그리고 무인 자동화가 안전해지려면 왜 엔지니어링 기억이 코드베이스 안에 자리 잡아야 하는지입니다.

## `/poteto-mode` 지연 로딩 라우터와 서브에이전트 격리

로컬 `pstack` v0.15.51에는 60개의 스킬 디렉터리(작업 스킬 36개와 `principle-*` 규칙 24개), 22개의 플레이북, 2개의 내장 에이전트가 포함되어 있습니다. 모든 채팅에 이 전부를 미리 로드하면 두 가지 방식으로 추론 품질이 떨어집니다. 서로 무관한 규칙들이 주의력을 놓고 경쟁하며, 실제 소스 파일과 오류 로그가 너무 일찍 압축되어 사라집니다. 이것이 바로 `guard-the-context-window`가 막고자 하는 실패입니다.

이러한 비대화를 피하기 위해 `/poteto-mode`는 약 100줄 내외의 경량 라우터로 동작합니다:

- **기본 무음 동작**: `/setup-pstack`을 제외한 스킬들은 `disable-model-invocation: true`를 선언하므로, 플러그인을 설치해도 일반 턴에는 아무것도 주입되지 않습니다. 규칙은 스킬을 명시적으로 호출하거나 매칭된 플레이북이 해당 단계에 도달했을 때만 로드됩니다.
- **단일 턴 모드 대 지속 모드**: `/poteto-mode`에서 Enter를 누르면 해당 메시지 하나에만 부착되고 이후 턴이 지나면서 자연스럽게 풀립니다. Custom Mode(Mac에서는 Option+Enter, Windows에서는 Alt+Enter 또는 Use as Mode)로 시작하면 종료할 때까지 여러 턴에 걸쳐 라우터가 활성 상태로 유지되며, 대화 도중 `new task`라고 말하면 새 플레이북을 매칭합니다.
- **명확한 4계층 경계**: 라우터는 24개 원칙에 대해 한 줄짜리 트리거 색인만 들고 있습니다. 조건이 발동할 때만 전체 원칙 파일을 읽으며(예: 같은 가설로 두 번 실패한 뒤 `attack-the-premise` 읽기), 해당 실행에서 실제로 읽은 원칙만 인용합니다.

| 구성 요소 | 수량 및 경로 | 핵심 책임 | 컨텍스트 진입 시점 |
| --- | --- | --- | --- |
| Playbook | `poteto-mode/playbooks/` 내 22개 파일 | 단계 순서와 검증 게이트 정의 | 매칭된 파일 1개만 체크리스트에 로드 |
| Principle | `principle-*` 아래 24개 디렉터리 | 엔지니어링 트레이드오프와 증명 제약 | 라우터에 한 줄 색인, 트리거 시 전문 로드 |
| Skill | 36개 독립 스킬 디렉터리 | 리뷰나 설계 같은 특화 작업 캡슐화 | 명시적 호출 또는 플레이북 단계에서 로드 |
| `poteto-agent` | `agents/` 내 내장 서브에이전트 | 격리된 스레드에서 무거운 작업 처리 | 리서치, 편집 또는 리뷰 위임 시 생성 |

메인 스레드와 `poteto-agent`는 2계층 경계를 이룹니다. 일반 서브에이전트는 슬래시 명령 표준을 보지 못해 쉽게 표류합니다. 반면 `poteto-agent`는 첫 줄 지시로 `worker.md`를 읽으며 시작하고, `poteto-mode`의 `SKILL.md`와 호스트 어댑터 규칙을 로드한 뒤, 말단 원칙들을 필요 시점에 읽습니다. 대용량 로그, 다중 파일 스캔, 병렬 리뷰의 경우 부모 에이전트가 원본 덤프를 붙여 넣는 대신 파일 경로를 전달하고, 서브에이전트는 압축된 결과와 증명만 반환합니다. 새 작업은 기본적으로 새 서브에이전트를 생성하며, 미커밋 수정 사항이나 격리된 작업 공간 또는 실행 중인 프로세스를 보존해야 할 때만 기존 워커를 재사용합니다.

## 역할 기반 모델 라우팅과 다중 호스트 어댑터

모든 단계를 최상위 추론 등급으로 돌리면 배치 점검이 느려지고 토큰 비용이 커지며, 반대로 가벼운 모델만 쓰면 복잡한 아키텍처 설계와 디버깅이 무너집니다. `/setup-pstack`은 9개 역할(`# defaults: 3`으로 표시)을 세 그룹에 매핑합니다. 핵심 엔지니어링 및 판단 역할 5개(`feature, refactoring`, `bug-fix`, `perf-issue`, `hillclimb`, `judgment and prose`), 다중 모델 리뷰 및 심사 역할 3개(`arena runners`, `interrogate reviewers`, `arena cross-judge pool`), 기계적 실행 및 검증 역할 1개(`swarm workers`)입니다.

세 가지 예산(`large`는 `xhigh`, `medium`은 `high`, `small`은 `medium`)은 모든 역할의 상한을 `xhigh`로 제한하고 `xhigh > high > medium > low` 축을 따라 추론 강도를 조절합니다. 교차 심사 풀은 목록 순서대로 부모 모델과 다른 벤더를 선택합니다(같은 벤더의 모델끼리는 서로 교차 심사하지 않습니다). `inherit-parent` 또는 `auto`로 설정된 역할은 부모 채팅 모델을 따르며 심사자로 쓰이지 않습니다.

`pstack` 스킬은 Cursor 도구 이름으로 작성되어 있으므로 호스트 어댑터(하네스)가 플랫폼 간 도구, 모델 필드, 호스트 고유 기능을 번역합니다:

| 적응 영역 | Cursor (기본 기준선) | Claude Code | Antigravity |
| --- | --- | --- | --- |
| 명령 문법 | 접두사 없음, 예: `/poteto-mode` | `pstack:` 접두사 부착, 예: `/pstack:poteto-mode` | 접두사 없음, 예: `/poteto-mode` |
| 모델 규칙 파일 | `~/.cursor/rules/pstack-models.mdc` | `~/.claude/rules/pstack-models.md` | `~/.gemini/config/rules/pstack-models.md` (`trigger: always_on` 필수) |
| 모델 선택 | 정확한 슬러그 또는 `inherit-parent`/`auto` | Claude Code 어댑터로 매핑 | 네 가지 티어 열거형 `inherit`, `pro`, `flash`, `flash_lite` (Cursor 슬러그 사용 불가) |
| 서브에이전트 및 격리 | `Task`, `poteto-agent`, `environment: "cloud"` | Claude Code 어댑터로 매핑 | `invoke_subagent`, `self`/`research`/`poteto-agent`, `Workspace: "branch"` 또는 `"share"` |
| 호스트 전용 기능 | 네이티브 `/loop`, Bugbot, Automations | 한 줄 건너뜀 안내 출력 후 계속 진행 | Automations 또는 부재한 Bugbot 점검에 대해 `Skipped in Antigravity:` 출력, PR에는 `gh` 사용 |

명시적 성능 저하(graceful degradation) 덕분에 하나의 엔지니어링 프로세스가 여러 호스트에서 안정적으로 작동합니다. 네이티브 대응 기능이 있는 항목(예: Antigravity의 `gh pr create`와 독립 역할 프롬프트 기반 리뷰 에이전트)은 깔끔하게 매핑되고, 엄격히 호스트 종속적인 단계는 워크플로를 멈추지 않고 투명하게 건너뜁니다.

이 워크플로를 수정 없이 더 많은 에이전트 런타임으로 확장하기 위해, 보조 프로젝트 [`pstack-all`](https://github.com/qiwihui/pstack-all)은 업스트림 `pstack/`(60개 스킬과 2개 에이전트)을 그대로 미러링하고 독립 어댑터로 `claude-code`, `antigravity`, `codex`, `copilot`, 공유 `~/.agents/skills/`(`skills`) 다섯 가지 배포 번들을 생성합니다. 훅을 지원하는 하네스에는 `poteto-mode` 라우팅 지침을 주입하고 POSIX `awk`로 모델 테이블 오버라이드를 검증하는 `SessionStart` 스크립트가 번들됩니다. Antigravity는 플러그인 `agents/` 디렉터리에 대해 일반 할당량의 4배 비율로 과금하므로, Antigravity 번들은 최상위 `agents/`를 제거하고 에이전트 프롬프트를 `references/agents/`로 옮겨 내장 `self`와 `research`를 통해 라우팅합니다.

## 지속 가능한 기억으로서의 코드베이스와 안전한 자동화 4단계

채팅 창은 일시적입니다. 새 스레드를 열거나 컨텍스트를 압축하거나 병렬 워커를 띄우는 순간 구두 리마인더는 사라지고, 새 에이전트는 자신이 열어 본 인접 코드를 그대로 따라 씁니다. `encode-lessons-in-structure`에 따라 지속 가능한 엔지니어링 기억은 저장소의 다섯 가지 매체에 보관됩니다. 아키텍처 및 정적 검사, 프로젝트 로컬 검증 스킬, 정제된 스킬과 규칙 표, `build-the-lever`로 만든 재사용 제어 스크립트, 감사 가능한 `decisions.tsv` 로그입니다.

저장소가 스스로를 검증할 수 있기 전에 야간 루프를 돌리면 재작업만 곱절로 늘어납니다. 안전한 무인 자동화는 반드시 네 단계를 순서대로 밟아야 합니다:

1. **직접 검증**: 순수 목(mock)이나 컴파일 성공으로 대체하지 말고, 먼저 직접 실제 경로를 밟거나 에이전트를 끝까지 감독하여 실제 출력과 실패 신호가 어떤 모습인지 파악합니다.
2. **재현 가능한 워크플로**: 점검 항목을 로컬 검증 스킬이나 작은 제어 CLI(`build-the-lever`)로 패키징해 사용자가 의존하는 것과 동일한 검증 신호를 에이전트에게 제공함으로써 매 단계가 스스로 증명하게 합니다.
3. **공유 기억으로서의 코드베이스**: 반복되는 실수를 타입, 린트, 모듈 경계에 고정하고 오해를 부르는 레거시 코드를 삭제해 인수인계가 채팅 이력에 의존하지 않게 합니다. 구체적인 절차는 [팀 표준과 맞춤 스킬](../how-to/13-team-standards-and-custom-skills.md)을 참고하십시오.
4. **안전한 무인 자동화**: 앞선 세 단계가 확립된 뒤에야 확인 가능한 완료 조건을 갖춘 야간 루프나 대기열을 실행합니다. 크래시와 재시도가 하나의 유효한 상태로 수렴하도록 `make-operations-idempotent`(델타 적용 전 현재 상태 읽기, 원자적 파일 교체, 오래된 잠금 정리)를 함께 적용합니다. 구체적인 프롬프트는 [야간 자율 실행, 일시 중지 및 작업 인수인계](../how-to/12-overnight-and-handover.md)를 참고하십시오.

## 다음 단계

- 병렬 확장보다 검증이 우선인 이유 다시 보기: [왜 확장보다 검증이 먼저인가](./01-why-verification-precedes-scale.md)
- 야간 루프, 일시 중지, 인수인계 실전 적용하기: [야간 자율 실행, 일시 중지 및 작업 인수인계](../how-to/12-overnight-and-handover.md)
- 반복 실수를 저장소 구조와 맞춤 스킬로 코드화하기: [팀 표준과 맞춤 스킬](../how-to/13-team-standards-and-custom-skills.md)
- 비용 경계, 종료 기준, 문제 해결 FAQ 확인하기: [비용 경계, 업그레이드 및 문제 해결 FAQ](../how-to/14-cost-boundaries-and-troubleshooting.md)
- `/grill-me`, Superpowers, gstack 및 명세 기반 워크플로와 pstack 비교하기: [주류 AI 엔지니어링 워크플로와 `pstack` 비교](./03-comparing-ai-engineering-workflows.md)
