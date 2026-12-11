---
title: "비용 경계, 업그레이드 및 문제 해결 FAQ"
lang: "ko"
version: "pstack v0.15.51"
part: "3부 · 병렬 협업, 배포와 팀 도입"
chapter: "19"
canonical_html: "https://pstack.qiwihui.com/ko/how-to/14-cost-boundaries-and-troubleshooting.html"
markdown_url: "https://pstack.qiwihui.com/ko/how-to/14-cost-boundaries-and-troubleshooting.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/ko/llms.txt"
---

# 비용 경계, 업그레이드 및 문제 해결 FAQ

`pstack`은 서브에이전트, 독립 검증, 다중 모델 리뷰 패널을 위해 추가 토큰과 실행 시간을 투자합니다. 한 줄짜리 수정에 전체 워크플로를 돌리면 얻는 이득 없이 할당량만 소모하고 속도만 느려집니다.

이 가이드에서는 네 가지 운영 가드레일을 다룹니다. 언제 `/poteto-mode`를 건너뛰거나 종료해야 하는지, 토큰과 모델 비용을 어떻게 통제하는지, 실행 없이 라우팅과 FAQ 해결을 돕는 `/poteto-help` 활용법, 그리고 `v0.15.51`으로 업그레이드할 때 점검할 사항입니다.

## `/poteto-mode`를 쓰지 말아야 할 때와 종료 방법

`/poteto-mode`는 엄격한 검증, 다단계 계획, 또는 되돌리기 비용이 큰 변경이 실제로 필요한 작업에만 아껴 두십시오. 다음 경우에는 일반 채팅에 머무르십시오:

- **작고 명백한 수정**: 오타 수정, 설정 한 줄 조정, 명확한 이름 변경 하나, 단순 포맷팅.
- **순수 탐색성 질의응답**: 코드 수정이나 엔지니어링 판정 배포 없이 하는 빠른 문법 확인, 개념 조회, 몇 줄 읽기.

`/poteto-mode`를 지속 Custom Mode(Mac에서는 Option+Enter, Windows에서는 Alt+Enter 또는 Use as Mode)로 시작했다면 세 가지 방법 중 하나로 빠져나올 수 있습니다:

1. UI에서 Custom Mode를 종료해 일반 채팅으로 돌아갑니다.
2. 같은 채팅 안에서 목표를 전환할 때는 `new task`라고 말해 새 플레이북을 매칭하거나, 이번 턴에는 해당 모드가 필요 없다고 에이전트에게 알립니다.
3. 단발성 엄밀함만 필요하다면 처음부터 일반 Enter로 `/poteto-mode`를 실행해 한 메시지에만 부착하고 이후 턴에서는 자연스럽게 해제되도록 하십시오.

## 토큰 및 모델 비용 통제하기

`pstack`의 추가 토큰 지출은 서브에이전트와 리뷰 패널에서 발생합니다. 네 가지 직접적인 레버로 비용을 조이십시오:

1. **추론 예산 낮추기 또는 채팅 모델과 워커 모델 분리**: `/setup-pstack`을 다시 실행해 기본 `large` (`xhigh`) 예산을 `medium` (`high`) 또는 `small` (`medium`)로 낮추십시오. 메인 채팅에는 강한 모델을 두고 코드나 워커 역할에는 더 저렴하고 빠른 모델을 쓰는 방식이 실용적입니다.
2. **리뷰 패널 목록 줄이기**: `arena runners`나 `interrogate reviewers`의 모든 항목은 `auto` 또는 `inherit-parent` 별칭을 포함해 각각 서브에이전트 1개를 생성합니다. 3개 모델 패널을 2개로 줄이면 패널 비용이 즉시 3분의 1 감소합니다.
3. **`auto` 또는 `inherit-parent`로 채팅 모델 따라가기**: 비핵심 역할을 `auto` 또는 `inherit-parent`로 설정하면 별도 모델 오버라이드를 생략하여 서브에이전트가 무거운 슬러그 대신 부모 채팅 모델로 실행됩니다.
4. **일상 점검과 `/swarm`을 더 빠른 티어로 위임**: 기계적 스캔과 배치 점검용 `swarm workers`는 더 빠른 티어(Antigravity의 `flash` 또는 `flash_lite`)에 배정하고, 깊은 추론은 근본 원인 디버깅과 아키텍처 결정에만 쓰십시오.

```text
/setup-pstack 기본 예산을 medium으로 낮추고, 내 커스텀 코드 역할 오버라이드는 유지하면서 interrogate reviewers를 두 모델로 줄여 주세요.
```

## `/poteto-help`로 비용 없는 라우팅 및 문제 해결

어떤 스킬이 맞는지 또는 워크플로를 어떻게 설정해야 할지 확신이 없을 때는 먼저 `/poteto-help`에 물어보십시오. **작업을 시작하지 않고** 답변, 복사해 바로 붙여 넣을 수 있는 프롬프트 1개, 출처 링크를 돌려주므로 계획을 확정하기 전에 워크플로 토큰을 쓰지 않습니다.

```text
/poteto-help 동료의 작은 PR을 리뷰하고 주장한 속도 향상을 검증하고 싶습니다. 어떤 두 명령을 써야 할까요? 작업은 시작하지 말고 추천과 프롬프트만 주세요.
```

실행이 꼬이거나 호스트 설정이 기대대로 동작하지 않을 때는 아래 FAQ에서 증상을 대조하십시오:

| 증상 | 원인 | 해결 방법 |
| --- | --- | --- |
| 몇 턴 뒤에 `/poteto-mode` 적용이 멈췄습니다 | 일반 Enter로 시작해 메시지 한 개에만 부착되었습니다 | Custom Mode(Mac은 Option+Enter, Windows는 Alt+Enter)로 시작하거나 새 작업마다 `/poteto-mode`를 접두사로 붙이십시오. |
| 곁가지 질문이 이전 작업의 다음 단계로 취급되었습니다 | 활성 플레이북 컨텍스트 안에 머물러 있습니다 | `new task`라고 말하거나 이번 턴에는 해당 모드가 필요 없다고 명시하십시오. |
| `/setup-pstack`에서 고른 새 모델이 반영되지 않습니다 | 모델 규칙은 새 세션에서만 로드됩니다 | 새 채팅을 열고 작업을 다시 실행하십시오. |
| 토큰 소모가 예상보다 훨씬 큽니다 | 높은 추론 예산 또는 넓은 리뷰 패널 설정 때문입니다 | `medium`이나 `small`로 `/setup-pstack`을 다시 실행하고 패널 목록을 줄이며 사소한 편집에는 `/poteto-mode`를 건너뛰십시오. |
| 스킬이 자동으로 로드되지 않습니다 | `/setup-pstack`을 제외한 모든 스킬이 `disable-model-invocation: true`로 설정되어 있습니다 | `/<skill>`을 직접 입력하거나 플레이북 단계에서 `/poteto-mode`가 호출하도록 하십시오. |
| Claude Code에서 `/poteto-mode`를 찾을 수 없습니다 | Claude Code는 플러그인 명령에 네임스페이스 접두사를 붙입니다 | `/pstack:poteto-mode`, `/pstack:setup-pstack`처럼 `pstack:` 접두사를 사용하십시오. |
| Antigravity에서 모델 규칙이 무시됩니다 | Antigravity는 `.mdc`를 읽지 않으며 `trigger: always_on`이 빠진 규칙을 무시합니다 | `~/.gemini/config/rules/pstack-models.md`가 존재하고 YAML frontmatter에 `trigger: always_on`이 있는지 확인하십시오. |
| 병렬 서브에이전트가 서로의 파일을 덮어썼습니다 | 여러 작성자가 하나의 작업 디렉터리를 공유했습니다 | 각 작성자에게 전용 Git 워크트리를 주거나 격리된 브랜치 또는 클라우드 작업 공간에서 실행하십시오. |
| 워크트리 잠금 파일 또는 디렉터리 충돌 오류가 발생합니다 | 중단된 실행에서 남은 오래된 잠금 또는 잔여 워크트리 때문입니다 | `git worktree list`로 실행 중인 세션 소유 여부를 확인한 뒤 `worktree-cleanup`과 `git worktree prune`으로 정리하십시오. |
| 야간 실행이 바쁘게 돌기만 하고 아무것도 완료하지 못했습니다 | `/loop`에 통과/실패 판정 대신 지속 시간만 주어졌습니다 | 타이머 목표를 명령으로 검사 가능한 완료 조건(예: 테스트 통과 및 레거시 호출자 0건)으로 바꾸십시오. |
| 빌드 성공만 근거로 완료를 주장했습니다 | `prove-it-works` 원칙을 위반했습니다 | `prove-it-works를 적용해서 실제 명령 출력, 라이브 흐름 또는 저장된 상태를 보여 주세요.`라고 답하십시오. |
| 서브에이전트 타임아웃 또는 할당량 고갈이 발생합니다 | 지나치게 큰 샤드 분할 또는 최상위 티어 모델 할당량 소진 때문입니다 | `/swarm`을 더 작은 샤드로 쪼개고, 더 낮은 티어로 `/setup-pstack`을 다시 실행하거나, 단일 단계 재시도 전 남은 할당량을 확인하십시오. |
| Antigravity에서 할당량이 4배로 소모됩니다 | 플러그인 최상위 `agents/`가 4배 커스텀 에이전트 할당량 과금을 유발합니다 | [`pstack-all`](https://github.com/qiwihui/pstack-all)(`npx pstack-all --only agy --yes`)로 설치하세요. 이 번들은 최상위 `agents/`를 제거하고 내장 `self`와 `research`로 서브에이전트를 라우팅합니다. |
| `pstack-all`의 자동 라우팅 훅을 끄고 싶습니다 | 훅 지원 번들은 기본적으로 세션 시작 시 `SessionStart` 라우팅 지침을 주입합니다 | 모델 테이블에 `session hook: off`를 추가하거나 환경 변수 `PSTACK_SESSION_HOOK=off`를 설정하세요(검증된 역할 오버라이드는 그대로 유지됩니다). |

## 업그레이드 및 마이그레이션 안내

플러그인을 업데이트한 뒤 아래 네 가지 빠른 점검을 실행해 로컬 설정이 최신 릴리스와 일치하는지 확인하십시오:

1. **설치된 버전 확인**: `plugin.json`(Antigravity에서는 `.antigravity-plugin/plugin.json`)을 열어 `v0.15.51`인지 확인하십시오. Claude Code에서는 서드파티 마켓플레이스의 자동 업데이트가 기본 비활성화되어 있으므로 자동 업데이트를 켜거나 `/plugin` 마켓플레이스 탭에서 업데이트를 실행하십시오. [`pstack-all`](https://github.com/qiwihui/pstack-all)로 설치한 멀티 에이전트 환경은 `npx pstack-all --yes`(또는 `--only <ids>`)를 다시 실행해 동기화할 수 있습니다.
2. **`/setup-pstack`을 다시 실행해 레거시 규칙 마이그레이션**: 기존 `# budget: unlimited` 줄은 자동으로 `large`로 마이그레이션됩니다(`xhigh`를 초과해 실행되는 역할은 없습니다). `# defaults: 3` 이전의 기본 항목과 폐기된 역할 줄은 정리되면서 의도적으로 지정한 오버라이드는 그대로 유지됩니다.
3. **호스트 어댑터 규칙 경로 확인**: Cursor는 `~/.cursor/rules/pstack-models.mdc`(`alwaysApply: true`), Claude Code는 `~/.claude/rules/pstack-models.md`(`pstack-all`은 `.claude/pstack-models.md`도 확인), Antigravity는 `~/.gemini/config/rules/pstack-models.md`(`trigger: always_on`과 Cursor 슬러그가 아닌 `inherit`, `pro`, `flash`, `flash_lite`만 사용하며 `pstack-all`은 `~/.gemini/config/pstack-models.md`를 우선 확인)를 읽습니다. `pstack-all` 환경에서 Codex와 GitHub Copilot은 각각 `${CODEX_HOME:-~/.codex}/pstack-models.md`와 `${COPILOT_HOME:-~/.copilot}/pstack-models.md`를 읽습니다.
4. **새 세션을 열어 검증**: 규칙을 다시 쓴 뒤 새 채팅을 시작하고 본 작업을 띄우기 전에 `/poteto-help`로 한 번 확인하십시오.

## 다음 단계

- 초기 프롬프트 프레이밍과 한 줄 조향 복습하기: [프롬프트 프레이밍과 실행 조향](./01-frame-prompts-and-steer.md)
- 지연 로딩, 모델 라우팅, 교차 호스트 어댑터 깊이 이해하기: [아키텍처, 어댑터 및 안전한 자동화](../explanation/02-architecture-and-safe-automation.md)
- `/grill-me`, Superpowers, gstack, 명세 기반 워크플로와 pstack 비교하기: [주류 AI 엔지니어링 워크플로와 `pstack` 비교](../explanation/03-comparing-ai-engineering-workflows.md)
- 특수 설정 및 용어 찾아보기: [특수 기능 레퍼런스 및 용어집](../reference/04-specialized-reference-and-glossary.md)
