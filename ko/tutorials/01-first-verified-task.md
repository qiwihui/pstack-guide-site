---
title: "빠른 시작: 설치, 설정 및 첫 검증 작업 실행하기"
lang: "ko"
version: "pstack v0.15.51"
part: "1부 · 시작하기와 핵심 원칙"
chapter: "01"
canonical_html: "https://pstack.qiwihui.com/ko/tutorials/01-first-verified-task.html"
markdown_url: "https://pstack.qiwihui.com/ko/tutorials/01-first-verified-task.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/ko/llms.txt"
---

# 빠른 시작: 설치, 설정 및 첫 검증 작업 실행하기

AI를 사용해 처음 코드를 작성할 때, 에이전트가 파일만 수정하고 작업을 완료했다고 선언하는 경우가 흔합니다. 때로는 컴파일 성공 여부만 확인하고 넘어가서 실제 요청을 보내면 엔드포인트가 실패하기도 합니다. `pstack`은 데이터 구조를 먼저 정의하고, 변경 범위를 최소화하며, 실제 실행 환경에서 코드를 검증하는 기본 워크플로를 강제합니다. 이 튜토리얼에서는 플러그인 설치, `/setup-pstack`을 통한 모델 예산 설정, 그리고 `/poteto-mode`로 첫 검증 API 작업 실행까지 세 가지 단계를 살펴봅니다.

## 1단계: `pstack` 플러그인 설치하기

사용 중인 호스트 도구에 맞는 설치 절차를 선택하세요. Antigravity, Codex, GitHub Copilot, Gemini CLI를 사용하거나 여러 에이전트에 한 번에 배포하려면 의존성 없는 크로스 호스트 설치 도구인 [`pstack-all`](https://github.com/qiwihui/pstack-all)(Node >= 20)을 사용할 수 있습니다. 코드 정리 도구나 터미널 및 UI 제어 도구(`/deslop`, `control-cli`, `control-ui`)도 함께 사용하려면, 설치를 마친 뒤 보조 플러그인인 `cursor-team-kit`을 추가로 설치할 수 있습니다.

- **원스텝 크로스 에이전트 설치(멀티 에이전트 환경 권장)**: npm의 [`pstack-all`](https://github.com/qiwihui/pstack-all)을 통해 업스트림 60개 스킬과 어댑팅된 `SessionStart` 자동 라우팅 훅을 각 런타임에 배포합니다. Codex가 네이티브 플러그인과 공유 디렉터리 버전을 중복 로드하지 않도록 `--yes`는 기본적으로 `skills`(`~/.agents/skills/`)를 제외합니다:

```bash
npx pstack-all                  # 감지된 호스트용 대화형 선택기
npx pstack-all --list           # 지원 하네스 및 로컬 CLI 감지 상태 표시
npx pstack-all --yes            # 감지된 모든 호스트 CLI에 자동 설치
npx pstack-all --only agy --yes # Antigravity 번들만 설치
```

- **Cursor**: 채팅 입력창에 `/add-plugin pstack`을 입력하고 Enter 키를 눌러 설치하거나, `qiwihui/pstack-all`을 플러그인 마켓플레이스로 등록합니다.
- **Claude Code**: 아래 공식 마켓플레이스로 설치하거나, `SessionStart` 자동 라우팅 훅을 포함하려면 [`qiwihui/pstack-all`](https://github.com/qiwihui/pstack-all)(`/plugin marketplace add qiwihui/pstack-all` 후 `/plugin install pstack@pstack-all`)로 설치할 수 있습니다:

```bash
/plugin marketplace add cursor/plugins
/plugin install pstack@cursor-plugins
```

Claude Code에서는 플러그인 명령에 접두사가 붙습니다. `/setup-pstack` 대신 `/pstack:setup-pstack`을, `/poteto-mode` 대신 `/pstack:poteto-mode`를 입력하세요. 또한 Claude Code는 기본적으로 서드파티 마켓플레이스의 자동 업데이트가 꺼져 있습니다. `/plugin`을 실행해 **marketplaces** 탭을 열고 `cursor-plugins`를 선택한 뒤 **enable auto-update**를 켜세요. `claude plugin update pstack@cursor-plugins` 명령으로 수동 업데이트할 수도 있습니다.

- **Antigravity**: `npx pstack-all --only agy --yes`(또는 `agy plugin install ./harness/pstack/antigravity`, `./scripts/install-antigravity.sh`)로 설치하는 것을 권장합니다. 이 번들은 Antigravity의 커스텀 에이전트 4배 할당량 과금을 피하기 위해 최상위 `agents/`를 제거하고 내장 `self`와 `research`로 서브에이전트를 라우팅하며, `SessionStart` 라우팅 훅을 포함합니다. 플러그인 디렉터리는 전역 `~/.gemini/config/plugins/pstack` 또는 워크스페이스 `.agents/plugins/pstack`에 위치하며, 설치 후 별도 접두사 없이 `/setup-pstack`이나 `/poteto-mode`를 바로 입력하면 됩니다.
- **Codex**: `codex plugin marketplace add qiwihui/pstack-all` 후 `codex plugin add pstack@pstack-all`을 실행하거나 `npx pstack-all --only codex --yes`로 설치합니다. 세션에서 `$pstack:<name>` 또는 `/skills`로 스킬을 호출합니다.
- **GitHub Copilot (CLI 및 App)**: `copilot plugin marketplace add qiwihui/pstack-all` 후 `copilot plugin install pstack@pstack-all`을 실행하거나 `npx pstack-all --only copilot --yes`로 설치합니다. 스킬 이름 그대로 또는 CLI에서 `/pstack:<name>`으로 호출합니다.
- **공유 `~/.agents/skills/` (Gemini CLI, DeepSeek Harness, Prime Agent 등)**: `npx pstack-all --only skills --yes`를 실행합니다(저장소 로컬 설치는 `--workspace <dir>` 추가). 이 대상에는 `SessionStart` 훅이 없으므로 `poteto-mode`를 명시적으로 호출하거나 `AGENTS.md` 또는 `GEMINI.md`에 상시 지침을 추가하세요.

## 2단계: `/setup-pstack` 실행으로 모델 및 추론 예산 설정하기

플러그인 설치가 끝나면 채팅창에 `/setup-pstack`을 입력하세요(Claude Code에서는 `/pstack:setup-pstack`). 이 명령은 현재 세션에서 사용할 수 있는 모델을 감지하고, 각 엔지니어링 역할을 모델 티어에 매핑하는 전역 규칙 파일을 생성합니다.

설정의 핵심은 **추론 예산(reasoning budget)**과 **역할 할당(role assignment)** 두 가지입니다.

- **추론 예산**: 모델이 코드나 결론을 출력하기 전에 거치는 추론 단계 수를 정합니다. 예산이 높을수록 판단이 안정적이지만 시간이 더 오래 걸리고 토큰을 더 많이 소모합니다. `/setup-pstack`은 `large`(내장 기본값과 같은 `xhigh` 추론에 매핑), `medium`(한 단계 낮춘 `high`), `small`(두 단계 낮춘 `medium`)의 세 가지 티어를 제공합니다. 처음 실행할 때는 `large` 또는 `medium`으로 시작하는 것이 좋습니다.
- **역할 할당**: `pstack`은 모든 작업에 동일한 설정을 쓰지 않습니다. 작업을 네 개의 역할 그룹으로 나눕니다: 코드를 작성하고 결함을 수정하는 실행 역할(`feature, refactoring`, `bug-fix`, `perf-issue`, `hillclimb`), 설명과 의사결정을 맡는 `judgment and prose`, 반복적인 기계적 수정이나 점검을 수행하는 `swarm workers`, 그리고 여러 모델이 결과를 비교하거나 감사하는 리뷰 패널(`arena runners`, `arena cross-judge pool`, `interrogate reviewers`)입니다.

설정 파일 경로와 문법은 호스트 도구마다 다릅니다. Cursor는 `~/.cursor/rules/pstack-models.mdc`에 `alwaysApply: true`를 포함해 작성하며, 명시적 모델 이름이나 현재 채팅 모델을 따르는 `inherit-parent` 또는 `auto`를 사용합니다. Claude Code는 `~/.claude/rules/pstack-models.md`를 작성합니다(`pstack-all`은 `.claude/pstack-models.md` 및 `${CLAUDE_CONFIG_DIR:-~/.claude}/pstack-models.md`도 함께 지원합니다). Antigravity는 `~/.gemini/config/rules/pstack-models.md`에 `trigger: always_on` 헤더를 포함해 작성하며(`pstack-all`은 `~/.gemini/config/pstack-models.md`를 우선 읽고 해당 규칙 경로로 폴백), `inherit`, `pro`, `flash`, `flash_lite`의 네 가지 티어 값만 사용합니다. `pstack-all` 환경에서 Codex는 `${CODEX_HOME:-~/.codex}/pstack-models.md`를, GitHub Copilot은 `${COPILOT_HOME:-~/.copilot}/pstack-models.md`를 읽습니다.

**실행 후 진행되는 과정**:

1. 에이전트가 환경에서 사용 가능한 모델 이름이나 티어를 스캔하고, 이전 규칙 파일에 오래된 필드가 있으면 표시합니다.
2. 대화 상자나 텍스트로 추론 예산(`large`, `medium`, `small`)을 선택하도록 안내하고, 기본 역할 매핑을 생성할지 묻습니다.
3. 사용자가 확인하면 전역 규칙 파일이 작성되며, 이후 시작하는 모든 새 대화에 적용됩니다. 설정을 바꾸고 싶을 때는 언제든 `/setup-pstack`을 다시 실행하면 됩니다.
4. 마지막으로 현재 저장소에 `/create-verification-skill` 또는 `/create-formal-verification-skill`을 사용해 검증 스킬을 생성할지 물어볼 수 있습니다. 첫 실행에서는 이 단계를 건너뛰고, 첫 번째 작업이 성공한 뒤에 추가하세요.

## 3단계: `/poteto-mode`로 첫 검증 작업 실행하기

모델 설정을 마쳤다면 첫 번째 실제 개발 작업을 시작할 차례입니다. 채팅 입력창에 `/`를 입력하고 `/poteto-mode`를 선택한 뒤 바로 뒤에 요청 내용을 작성하세요. Cursor에서는 Mac의 `Option+Enter` 또는 Windows의 `Alt+Enter`를 누르면 해당 대화 창 전체에 `/poteto-mode`를 고정할 수 있습니다. `Enter`만 누르면 해당 메시지 한 턴에만 적용됩니다.

아래 프롬프트는 첫 실행용으로 적합한 작은 백엔드 API 작업을 정의합니다. 코드를 수정한 뒤 로컬 서버를 띄워 `curl`로 정상 요청과 오류 요청을 모두 테스트하도록 요구합니다.

```text
/poteto-mode 로컬 태스크 서비스 엔드포인트 GET /api/tasks에 overdue=true 쿼리 매개변수를 추가해 주세요. 마감 시간이 현재 시각보다 이전인 미완료 태스크만 반환하고, overdue에 잘못된 값이 들어오면 400을 반환해야 합니다. 데이터 구조를 먼저 확정한 뒤 동작 테스트를 추가하고, 로컬 서버를 시작해 유효한 요청과 400 오류 케이스에 대해 curl을 실행한 다음 실제 출력을 붙여 주세요.
```

**실행 후 진행되는 과정**:

1. **목표 재확인 및 체크리스트 작성**: 에이전트는 바로 파일 수정에 들어가지 않습니다. 목표와 필요한 최소 범위를 한두 문장으로 확인하고, `feature` Playbook을 매칭해 실행 단계를 나열합니다.
2. **구조와 경계 검사 우선 정의**: `foundational-thinking` 원칙에 따라 코드를 작성하기 전에 쿼리 매개변수와 태스크 필터 필드의 데이터 구조를 먼저 명시합니다. `boundary-discipline` 원칙에 따라 잘못된 입력을 내부 로직으로 넘기지 않고 엔드포인트 경계에서 `overdue`를 검증해 즉시 400을 반환합니다.
3. **최소 수정 및 동작 테스트 작성**: `laziness-protocol`에 따라 수정 범위를 작게 유지하고 관련 없는 리팩토링을 건너뜁니다. `test-behavior-not-implementation`에 따라 기한이 지난 미완료 태스크 반환, 완료되었거나 기한이 지나지 않은 태스크 제외, 잘못된 매개변수 시 400 반환이라는 세 가지 외부 결과를 검증하는 엔드포인트 동작 테스트를 추가합니다.
4. **서버 실행으로 실제 증거 확보**: `prove-it-works` 원칙 때문에 에이전트는 테스트나 컴파일 통과만 보고하고 끝낼 수 없습니다. 로컬 서버를 직접 띄워 정상 입력과 잘못된 입력 모두에 `curl`을 실행하고, 실제 HTTP 상태 코드와 JSON 응답 본문을 그대로 전달합니다.

## 4단계: 결과 검증 및 사용 경계 확인하기

최종 응답을 받으면 다음 세 가지 항목을 점검해 기준을 충족했는지 확인하세요.

- **실제 실행 증거가 포함되었는지 확인합니다.** 최종 수정 이후에 실행한 테스트 출력과 함께, 정상 쿼리와 400 오류 케이스에 대한 원시 `curl` 응답이 모두 나와 있어야 합니다.
- **변경 범위가 요청 내에 머물렀는지 확인합니다.** `git diff`를 실행해 `overdue` 쿼리와 해당 테스트에 필요한 파일만 변경되었고, 불필요한 호환성 심(shim)이나 관련 없는 주석이 추가되지 않았는지 확인합니다.
- **적용된 원칙이 명시되었는지 확인합니다.** `/poteto-mode`는 해당 실행에 영향을 준 원칙 이름과 그 원칙이 어떤 결정을 바꿨는지 밝히므로, 검증 단계가 생략되지 않았는지 바로 확인할 수 있습니다.

`pstack`을 사용할 때 한 가지 경계를 기억해 두세요. `/poteto-mode`는 서브에이전트를 생성하고 전체 검증 게이트를 실행하므로 일반 채팅 턴보다 토큰을 더 많이 사용합니다. 오타 수정이나 문구 한 줄 변경처럼 작고 명백한 작업에는 일반 채팅을 사용하고, 엄밀함이 필요한 작업에만 `/poteto-mode`를 활용하세요. 예산 조정과 문제 해결 방법은 [비용 제어, 경계 및 문제 해결](../how-to/14-cost-boundaries-and-troubleshooting.md)을 참고하세요.

나중에 어떤 명령이 맞는지 확신이 서지 않을 때는 `/poteto-help`를 입력하고 하려는 작업을 설명해 보세요. 작업에 맞는 스킬을 골라 복사해 바로 실행할 수 있는 프롬프트를 만들어 줍니다.

## 다음 단계

- 컨텍스트 정렬과 일회용 프로토타입부터 PR 머지까지 모듈 간 기능을 끝까지 따라가 보려면 [엔드투엔드 기능 구현 워크스루: 컨텍스트 정렬부터 PR 머지까지](02-end-to-end-feature-walkthrough.md)를 확인하세요.
- 검증 가능한 프롬프트를 작성하는 방법, `/poteto-help` 활용법, 실행 중 방향 수정 요령은 [`/poteto-mode` 시작, 프롬프트 구체화 및 실행 중 방향 수정하기](../how-to/01-frame-prompts-and-steer.md)에서 배울 수 있습니다.
- `pstack`이 병렬 확장 전에 단일 에이전트 검증을 먼저 다지는 이유는 [검증이 확장보다 먼저인 이유](../explanation/01-why-verification-precedes-scale.md)를 읽어 보세요.
