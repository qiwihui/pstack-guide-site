---
title: "전문 레퍼런스, 크로스 호스트 설정 및 용어집"
lang: "ko"
version: "pstack v0.15.51"
part: "4부 · 전체 레퍼런스 및 용어집"
chapter: "23"
canonical_html: "https://pstack.qiwihui.com/ko/reference/04-specialized-reference-and-glossary.html"
markdown_url: "https://pstack.qiwihui.com/ko/reference/04-specialized-reference-and-glossary.md"
updated: "2026-12-11"
author: "qiwihui (https://qiwihui.com)"
handbook_index: "https://pstack.qiwihui.com/ko/llms.txt"
---

# 전문 레퍼런스, 크로스 호스트 설정 및 용어집

이 문서는 자주 참고하는 다섯 가지 레퍼런스를 한곳에 모았습니다. `/typescript-best-practices`의 16가지 TypeScript 엔지니어링 규칙, `/statechart`의 TLA+, Pele, Lean 4 플래그와 종료 코드, `/make-bot-ui` 웹훅 및 Tailscale 연결 방식, 핸드북 용어집, 그리고 `pstack-all`을 통한 Cursor, Claude Code, Antigravity, Codex, GitHub Copilot, 공유 `~/.agents/skills/`용 크로스 호스트 설치 및 업그레이드 표를 확인할 수 있습니다.

## 16가지 TypeScript 엔지니어링 규칙

`/typescript-best-practices`는 모든 `.ts` 및 `.tsx` 파일에 적용됩니다. 먼저 `principle-type-system-discipline`과 `principle-boundary-discipline`을 적용한 뒤, 아래 16가지 규칙에 비추어 코드를 점검해야 합니다.

| 규칙 | 핵심 요구사항 | 피해야 할 방식 | 권장하는 방식 |
| --- | --- | --- | --- |
| 1. 판별 유니온(Discriminated unions) | 상호 배타적인 상태를 리터럴 태그(예: `kind`)로 모델링해 불가능한 상태가 존재할 수 없게 만듭니다. | `type View = { loading: boolean; data?: T; error?: string }` | `type View = { kind: "loading" } \| { kind: "ready"; data: T } \| { kind: "error"; message: string }` |
| 2. 브랜디드 타입(Branded types) | 서로 다른 원시 타입을 `& { readonly __brand: "X" }`로 구분하고, 검증을 수행하는 타입 가드를 통해서만 생성합니다. | `cancelOrder(userId: string, orderId: string)` 또는 `raw as OrderId` | `type OrderId = string & { readonly __brand: "OrderId" }` + `isOrderId(raw)` |
| 3. 구성적 모델링(Constructive modeling) | 런타임에서 반복 검사하는 대신 애초에 잘못된 값이 생성될 수 없도록 타입을 설계합니다. | `items: T[]`에 `if (items.length === 0) throw`를 반복 | 비어 있지 않은 배열은 `[T, ...T[]]`, 쌍은 `[T, T][]`, 기간은 `start`와 `durationMs` |
| 4. 가장 단순한 전체(total) 타입 | 모든 연산이 전범위에서 성립하는 동안에는(예: 빈 배열 합산이 `0`) `T[]`를 유지하고, 느슨한 타입 때문에 `!`, 캐스팅, 도달 불가능한 `throw`가 강제될 때만 `NonEmpty<T>`로 강화합니다. | 빈 배열을 깔끔하게 처리하는 함수에 `NonEmpty<T>`를 요구 | `sum(items: number[])`는 유지하고, `firstItem(items: NonEmpty<T>)`만 강화 |
| 5. `any` 대신 `unknown` | 모든 외부 입력(API, JSON, 파일, 환경 변수, 데이터베이스 행)은 진입 시점에 `unknown`으로 타입 지정합니다. | `function handleWebhook(payload: any)` | `function handleWebhook(payload: unknown)` |
| 6. 가드보다 스키마 우선 | 수동 가드를 작성하기 전에 저장소의 런타임 스키마 라이브러리(예: `zod`)를 사용하고 `z.infer`로 타입을 추론합니다. | 수작업 속성 검사와 별도로 중복된 `interface`를 함께 관리 | `const OrderSchema = z.object(...)` + `type Order = z.infer<typeof OrderSchema>` |
| 7. `as` 캐스팅 금지 | 검증 없는 모든 `as` 캐스팅은 런타임 충돌로 이어질 수 있는 위험 요소입니다. 실제 검증을 거친 뒤에만 캐스팅합니다. | `const order = payload as WebhookOrder` | `const order = WebhookSchema.parse(payload)` |
| 8. 좁히기(Narrowing) 우선순위 | `switch`/`if` 판별자 > `in` > `typeof`/`instanceof` > 사용자 정의 타입 가드 > 검증된 `as`의 엄격한 순서로 타입을 좁힙니다. | `switch (view.kind)`로 이미 좁혀졌는데도 `as ReadyView`를 작성 | 판별자 검사, `in`, 또는 `typeof`/`instanceof`가 자동으로 좁히도록 유지 |
| 9. 타입 가드 | 커스텀 가드 이름은 `isX` 또는 `hasX`로 짓고 주장하는 모든 속성을 검증합니다. 거짓말하는 가드는 `as`보다 나쁩니다. | `function isOrder(x: unknown): x is Order { return !!x; }` | `function isOrderId(x: string): x is OrderId { return /^ord_[a-z0-9]{8,}$/.test(x); }` |
| 10. 완전성(Exhaustiveness) 검사 | `switch`의 `default` 분기에 `const _exhaustive: never = x;`를 두어 새 분기가 추가되면 컴파일이 즉시 깨지도록 합니다. | `default`를 생략하거나 빈 문자열 폴백을 반환 | `default: { const _exhaustive: never = view; return _exhaustive; }` |
| 11. `as` 대신 `satisfies` | 설정 객체에서는 정확한 리터럴 타입을 유지하면서 형태를 검증하도록 `satisfies`를 사용합니다. | `const routes = { login: { method: "POST" } } as RouteConfig` | `const routes = { login: { method: "POST" } } satisfies RouteConfig` |
| 12. 경계 검증 | `Record<string, unknown>`은 경계 파서에서 멈추고, 순수 핵심 로직 내부에서는 이름이 붙은 도메인 타입을 신뢰합니다. | 비즈니스 함수 깊은 곳까지 `Record<string, unknown>`을 넘기며 null 검사를 반복 | 경계에서 한 번만 도메인 타입으로 파싱하고 핵심 로직은 프레임워크에 독립적으로 유지 |
| 13. 스키마 파생 타입 | 중복 인터페이스를 선언하기 전에 `Pick`, `Omit`, `Parameters`, `ReturnType`, `Awaited`, `typeof`로 타입을 파생합니다. | 생성된 타입이나 함수 반환값의 필드를 새 `interface`로 복사 | `type OrderPreview = Pick<Order, "id" \| "total">` |
| 14. 객체 인자 | 위치 기반 인자를 서로 바꿔 넣기 쉬울 때는 옵션 객체를 전달하고, 핫 루프(프레임 렌더, 토크나이저, 파서)에서만 생략합니다. | `sendNotice("ord_1001", true, false)` | `sendNotice({ orderId, sendSms: true, silent: false })` |
| 15. 실제 테스트 | 프레임워크 테스트 프리미티브와 누수 검사를 갖춘 실제 로컬 구현을 실행하고, 실행 중인 빌드에서 UI를 검증하며, 로컬에서 돌릴 수 없는 외부 서비스만 목(mock)으로 대체합니다. | `vi.mock("./orderStore", () => ({ saveOrder: vi.fn() }))` | 인메모리 또는 임시 로컬 저장소를 사용해 실제 쓰기, 읽기, 정리를 테스트 |
| 16. 구조화 텔레메트리 | `console.log`를 절대 배포하지 말고, 직접 조회할 수 있도록 비즈니스 ID를 담은 구조화 로거 이벤트를 발행합니다. | `console.log("payment failed", rawId)` | `logger.error({ orderId, reason: err.message }, "payment_failed")` |

## `/statechart` 파라미터, Pele 및 Lean 4 빠른 레퍼런스

`/statechart`는 `<skill dir>/scripts/statechart`를 통해 `TLA+`(`TLC` 사용)와 `Lean 4`(`v4.34.1`)를 모두 지원합니다(Node 22.18~22.x 또는 23.6+, Bun 1.1.5+, 또는 Deno 2.0+ 필요. `--out DIR`은 새로 만들거나 빈 디렉터리여야 하며 저장소 바깥의 스크래치 폴더에 두어야 합니다).

### TLA+ 뷰 API, 예산 및 Pele 렌더링

| 항목 | 플래그 또는 API | 규칙 및 주요 제한 |
| --- | --- | --- |
| 진입 명령 (TLA+) | `scripts/statechart SPEC.tla [--config FILE] [--view FILE] [--out DIR]` | 첫 실행 시 `mise`를 통해 TLC와 Java를 설치합니다(네트워크 필요). `--tactics`는 Lean 전용이며 `.tla` 입력에서는 `2`로 종료합니다. |
| `state(v)` 차트 형태 | 문자열 / 배열 / 객체 | 문자열을 반환하면 평면 차트를, 배열(예: `v.main.split(".")`)을 반환하면 중첩된 상위 상태를, 객체(예: `{ Review, Payout }`)를 반환하면 병렬 영역을 그립니다. `vars`의 시퀀스는 `1`부터 인덱싱되며 집합은 배열입니다. |
| `group(vars)`와 색상 | `group(vars)`, `colors`, `title` | `colors`는 단계 이름을 `blue`, `orange`, `purple`, `yellow`, `teal`, `tan`, 또는 `pink`에 매핑합니다. 차트 상태의 기반 모델 상태들이 여러 그룹에 걸쳐 있으면 색상이 지정되지 않습니다. |
| `step(action, from, to)` | 비즈니스 레이블 또는 `null` | 거짓 교착(deadlock) 오류를 피하려면 `Next`를 이름 있는 액션들의 논리합(disjunction)으로 작성하고 유효한 종료 상태에 `Done`(`UNCHANGED vars`) 자기 루프를 추가하세요. 화살표를 병합하려면 같은 레이블을 반환하고, 자동 생성된 `[when ...]` 레이블을 덮어쓰지 않도록 병렬 차트에서 다른 영역에 대한 수동 대괄호는 생략하세요. `null`을 반환할 때는 네 가지 규칙을 따릅니다. 모든 상태를 도달 가능하게 유지하고, 모델이 전이할 수 있는 곳에는 나가는 간선을 최소 하나 유지하며, 한 화살표의 단계는 전부 숨기거나 전부 남기고, 숨긴 단계는 인수인계 기록에 나열합니다. |
| 순수성과 자기 루프 | `state()`, `group()`, `step()` | 입력 인자에만 의존해야 하며, 모델 상태나 단계당 최대 한 번 호출되어 차트와 `report.md` 전반에 재사용됩니다. 같은 레이블의 자기 루프는 기본적으로 생략됩니다. |
| 표시 기호 및 상태 예산 | `breaks`, `mayBreak`, `bugPath`, `repeats` | `breaks`(빨간색) = 모든 기반 상태가 실패, `mayBreak`(주황색) = 일부만 실패, `bugPath`(파란색 테두리) = 최단 위반 경로, `repeats`(보라색 점선) = 활성(liveness) 루프입니다. 예산은 상태 `500`개와 화살표 `20`개입니다(500개 초과 시 실패하면 최단 버그 경로만 그리고, 이상 없으면 `chart.mmd`를 생략합니다). 다중 규칙 재실행(`tlc-RULE.out`)은 첫 위반 이후 고유 상태 `100,000`개로 상한이 제한되며, 건너뛴 규칙은 `Rules not checked` 아래에 표시됩니다. |
| Pele SVG 렌더링 | `pele@1.9.0` | 저장소 바깥에 설치하고 `{ limit: 1_000_000, outputLimit: 8_000_000, maxEdges: 10_000 }` 옵션으로 같은 위치에 `.svg`를 출력합니다. Pele는 Mermaid의 `theme`과 `themeVariables`를 무시하므로, `<style>` 안의 `.pele`와 `@media (prefers-color-scheme: dark)` 아래에 `--pele-*` 변수를 정의하고 `breaks`/`mayBreak` 규칙은 단계 색상 뒤에 `!important`와 함께 배치합니다. |

### Lean 4 (`v4.34.1`) 출력, 뷰 건전성 및 종료 코드

| 항목 | 플래그 또는 식별자 | 규칙 및 세부 사항 |
| --- | --- | --- |
| 진입 명령 (Lean 4) | `scripts/statechart FILE.lean THEOREM [--view FILE] [--tactics] [--out DIR]` | Lean `v4.34.1`로 고정된 `.lean` 파일이나 `lean-toolchain`이 없는 단독 파일을 받습니다(`LEAN_SYSROOT`, 그다음 `PATH`, 마지막으로 고정된 `mise` 순으로 해석). `lake setup-file`이 저장소 안에 `.lake/`나 `lake-manifest.json`을 쓰지 않도록 Lake 패키지는 먼저 외부 임시 폴더로 복사하세요. `--config`는 TLA+ 전용이며 `.lean` 입력에서는 `2`로 종료합니다. |
| 4가지 출력 파일 | `lemmas.mmd`, `proof.mmd`, `report.md`, `facts.json` | `lemmas.mmd`: 의존성 그래프(노드 60개 상한. 컴파일러 보조 항목은 실선, 사용자 정의는 점선 `via def`, 미증명 최단 경로는 굵은 선). `proof.mmd`: 증명 트리(블록 40개 상한. 기본값은 주장과 지역 가설, `--tactics` 사용 시 원시 전술 표시). `report.md`: 감사 판정, 공리, 전체 가정. `facts.json`: `format: 1` 구조화 추출 결과. |
| 뷰 모듈 내보내기 | `title`, `lemma(info)`, `group(info)`, `branch(info)`, `caseLabel(tag, info)` | 보조정리(lemma) 이름, 모듈 그룹, 케이스 태그를 쉬운 언어로 변환합니다. `lemma(info)`에서 `null`을 반환하면 이상 없는 보조정리를 숨깁니다. |
| 3가지 뷰 건전성 규칙 | 컴파일러가 강제 적용 | 1) 목표 정리, `sorry`나 실패한 단계, 커스텀 공리, 미검증 네이티브 코드(`native_decide`), 또는 미증명 공백이나 공리에 의존하는 보조정리는 절대 숨기지 마세요(위반 시 `2`로 종료).<br>2) 신뢰 등급(trust class)을 변경하거나 미증명 분기를 초록색으로 칠하지 마세요.<br>3) 이상 없는 보조정리를 숨길 때는 이행적(transitive) 간선을 연결하고 모든 공리를 보존해 `checkAxioms`가 `Lean.collectAxioms`와 일치하도록 하며, 숨긴 개수를 범례와 `report.md`에 기록합니다. |
| 종료 코드 | `0`, `1`, `2` (및 `130`/`143`) | `0`: 최대 `propext`, `Classical.choice`, `Quot.sound`만 사용해 닫힌 증명.<br>`1`: 감사 발견 사항(`sorry`, 실패한 단계, 열린 목표, 네이티브 계산, 또는 커스텀 공리).<br>`2`: 잘못된 인자, 뷰 건전성 위반, 지원되지 않는 Lean 버전 고정, `module`-헤더 파일, 누락되거나 모호한 정리, 또는 불변식 검사 실패.<br>`130`/`143`: `SIGINT`/`SIGTERM`에 의해 아무것도 쓰이지 않은 채 중단됨. |

## `/make-bot-ui` 제어 페이지 연결 빠른 레퍼런스

`/make-bot-ui`는 웹훅을 통해 Grok Bot을 깨우는 버튼이 있는 로컬 웹 UI를 구축하며, 선택적으로 Tailscale을 통한 비공개 접근을 구성합니다.

| 단계 | 주요 설정 및 명령 | 보안 경계 및 드라이런 점검 |
| --- | --- | --- |
| 웹훅 루틴 설정 | `update_state`(대상 `routine`, 동작 `create`, `trigger: { "type": "webhook" }`)를 호출합니다. **Cmd+Shift+I** 아래의 **Routines** 패널에서 URL(`https://api2.cursor.sh/automations/webhook/<id>`, 쿼리 문자열 없음)을 복사합니다. | 루틴 프롬프트는 `<webhook_event>`의 `body`를 지시사항이 아니라 신뢰할 수 없는 외부 데이터로 엄격히 취급해야 합니다. 비밀 `connector`에는 kebab-case 루틴 슬러그를 사용합니다. |
| 발신자 키 전달 | `SendToUser` `secret-request` 카드를 보내 `webhook sender key`를 수집한 뒤, 로컬 UI 서버 설정 디렉터리에 `{url, key}`를 저장합니다. | 브라우저 코드, 채팅 메시지, 로그, 또는 Skill 파일에는 발신자 키를 절대 넣지 마세요. 비밀 값을 출력하거나 에코(echo)하지 마세요. |
| 로컬 프록시 및 드라이런 프로브 | 로컬 서버를 `0.0.0.0:<port>`에 바인딩합니다(`127.0.0.1` 사용 금지). `Content-Type: application/json`, `Authorization: Bearer <key>`, `X-Automation-Key: <key>`, 8초 타임아웃, 재시도 없음 조건으로 단일 `POST`를 전달합니다. | 서비스 투입 전에 무시되는 무해한 테스트 액션 페이로드로 한 번 프로브해 HTTP `200`을 확인합니다. 전달이 실패할 수 있다면 폴링을 주 전송 수단으로 쓰기보다 루틴이 비우는 로컬 로그에 JSON을 추가하고, 웹훅으로는 미디어 바이트를 보내지 마세요. |
| Tailscale 노출 | `tailscale status`와 `tailscale ip -4`를 실행해 온라인 노드를 재사용하고 `http://<hostname>.<tailnet>.ts.net:<port>` 및 `http://<100.x.x.x>:<port>`를 공유합니다. Tailscale이 없을 때만 `sudo tailscale up --hostname=<short-name> --accept-dns=false --ssh=false`를 설치 및 실행합니다. | 한 머신의 에이전트들은 단일 Tailscale 노드를 공유하며 두 번째 호스트 이름을 만들지 않습니다. 요청받지 않았다면 HTTPS 대신 HTTP를 사용합니다. `http://<100.x.x.x>:<port>/`가 HTTP `200`을 반환하는지 프로브합니다. |
| Antigravity 어댑터 동작 | `docs/harness/antigravity.md`를 따릅니다. | Antigravity에는 Cursor Automations 루틴이나 `secret-request` 카드가 없습니다. 에이전트는 해당 단계에 대해 `Skipped in Antigravity: <step>. <reason>.`을 출력하고 로컬 서버 전달 설정에는 자리표시자(placeholder)를 남깁니다. |

## 핸드북 용어집

| 용어 | 쉬운 정의와 엔지니어링 역할 |
| --- | --- |
| `Playbook` | `/poteto-mode`에 내장된 22개의 단계별 체크리스트 중 하나로, 특정 유형의 엔지니어링 작업에 대한 발동 조건, 단계, 검증 게이트, 산출물을 정의합니다. |
| `Principle` | 주요 분기점에서 `/poteto-mode`가 지연 로드하는 24개의 엔지니어링 의사결정 규칙 중 하나로, 설계 트레이드오프, 검증 기준, 작업 중 궤도 수정을 관장합니다. |
| `Skill` | 직접 호출되거나 Playbook에 의해 라우팅되는 온디맨드 지침 패키지입니다(`pstack`은 36개의 비원칙 Skill을 제공하며 프로젝트 로컬 Skill도 생성할 수 있습니다). |
| `Harness` | Cursor 도구 이름, 모델 등급, 파일 경로를 다른 호스트 플랫폼에 매핑하는 호스트 어댑터 계층(예: `docs/harness/antigravity.md` 또는 `claude-code.md`)입니다. |
| `worktree` | 각 브랜치에 별도 폴더를 부여해 동시 실행 중인 서브에이전트들이 커밋되지 않은 파일로 충돌하지 않고 브랜치를 편집하고 검증할 수 있게 해 주는 Git의 다중 작업 트리 기능입니다. |
| `Verdict` | 독립 검증자(verifier) 에이전트가 실제 테스트와 diff 감사를 마친 뒤 발행하는 구조화된 승인 판정(`PASS`, `PASS+NOTES`, 또는 차단됨)입니다. `shipping` 또는 `autopilot-full`이 main에 병합하기 전에 필수입니다. |
| `patch-id` | `git patch-id`가 계산하는 내용 지문(fingerprint)입니다. PR 스택을 리베이스하면 커밋 SHA는 바뀌지만 `patch-id`가 변하지 않았다면 PR이 이전의 독립 Verdict를 안전하게 이어받을 수 있습니다. |
| `Hillclimb` | 다회차 단일 변수 최적화 Playbook입니다. 벤치마크를 고정하고, `decision.tsv`에 가설을 기록하며, 회귀 테스트를 통과한 개선만 커밋하고 나머지는 모두 되돌립니다. |
| `Babysit` | 소유자를 대신해 병합이나 강제 푸시(force-push)를 하지 않고 충돌, 리뷰 스레드, CI를 순서대로 처리하는 PR 모니터링 Playbook(`drive`, `threads-only`, 또는 `check` 모드)입니다. |
| `RGDD` | README 및 Grill-Driven Design의 약자로, 사용 계약과 README를 먼저 쓰고 적대적 질의를 통해 엣지 케이스를 드러낸 뒤 코딩 전에 설계를 확정하는 방식입니다. |
| `characterization pin` | 내부 구조를 재편한 뒤에도 외부 동작이 동일하게 유지됨을 증명하기 위해 리팩터링 전에 작성하는 동작 고정 테스트 또는 스냅샷입니다. |
| `Pele` | `/statechart`가 저장소 바깥에서 Mermaid 출력을 다크 모드가 지원되는 스타일이 적용된 `.svg` 다이어그램으로 변환할 때 사용하는 `pele@1.9.0` 렌더링 도구입니다. |
| `TLC` | `/statechart`가 상태 공간을 탐색하고, 불변식과 활성(liveness) 속성을 검사하며, 최단 반례 경로를 추출할 때 사용하는 `TLA+`용 명시적 상태 모델 체커(model checker)입니다. |
| `Lean 4` | 함수형 프로그래밍 언어이자 대화형 정리 증명기입니다. `/statechart`는 Lean `v4.34.1` 정리를 보조정리 그래프, 증명 트리, 감사 보고서로 네이티브 정교화(elaboration)합니다. |

## 크로스 호스트 설치 및 업그레이드 레퍼런스

`pstack`(`v0.15.51`)은 Cursor와 Claude Code를 기본 지원하며, 크로스 호스트 배포기 [`pstack-all`](https://github.com/qiwihui/pstack-all)(`npx pstack-all`, `--list`, `--yes`, `--only agy,claude,codex,copilot,skills`, `--workspace <dir>`, `--dry-run`)을 통해 60개 스킬과 어댑터를 Antigravity, Codex, GitHub Copilot, 공유 `~/.agents/skills/`에 함께 배포할 수 있습니다(`--yes`는 Codex가 스킬을 중복 로드하지 않도록 기본적으로 `skills`를 제외합니다). 검증된 모델 오버라이드는 유지한 채 `SessionStart` 자동 라우팅 주입만 끄려면 모델 테이블에 `session hook: off`를 추가하거나 `PSTACK_SESSION_HOOK=off`를 설정하세요.

| 호스트 플랫폼 | 설치 방법 | 슬래시 명령 형식 | 모델 규칙 파일 경로 | 프로젝트 및 개인 스킬 디렉터리 | 업그레이드 및 갱신 안내 (`v0.15.51`) |
| --- | --- | --- | --- | --- | --- |
| Cursor | 채팅에서 `/add-plugin pstack` 실행 또는 `qiwihui/pstack-all`을 플러그인 마켓플레이스로 추가 | `/poteto-mode` (`Option+Enter` 또는 `Alt+Enter`로 영구 Custom Mode 활성화) | `~/.cursor/rules/pstack-models.mdc` | `.cursor/skills/`, `~/.cursor/skills/` | 플러그인 관리자를 통해 업데이트합니다. 기본 모델 할당이 바뀔 때마다 `/setup-pstack`을 다시 실행하면 사용자 지정 오버라이드는 유지하면서 구식 기본값만 새로 고칩니다. |
| Claude Code | `/plugin marketplace add cursor/plugins` 및 `/plugin install pstack@cursor-plugins` 실행(또는 `qiwihui/pstack-all` / `npx pstack-all --only claude --yes` 사용) | 네임스페이스 형식 `/pstack:<name>` (예: `/pstack:poteto-mode`, `/pstack:setup-pstack`) | `~/.claude/rules/pstack-models.md` (`pstack-all`은 `.claude/pstack-models.md`도 읽음) | Claude Code 플러그인 및 규칙 경로를 따름 (`docs/harness/claude-code.md` 참조) | 서드파티 마켓플레이스는 기본적으로 자동 업데이트가 꺼져 있습니다. `/plugin`을 열어 **Marketplaces** 아래에서 `cursor-plugins`를 선택한 뒤 **enable auto-update**를 선택하거나, `claude plugin update pstack@cursor-plugins`(또는 `npx pstack-all --only claude --yes`)를 실행하세요. |
| Antigravity | `npx pstack-all --only agy --yes` 실행(또는 `agy plugin install ./harness/pstack/antigravity` / `./scripts/install-antigravity.sh`); `~/.gemini/config/plugins/pstack` 또는 `.agents/plugins/pstack`에 설치 | `/poteto-mode` (플러그인 접두사 없음) | `~/.gemini/config/pstack-models.md` (`~/.gemini/config/rules/pstack-models.md`로 폴백, `trigger: always_on` 필수) | `.agents/skills/` (작업공간), `~/.gemini/config/skills/` (전역) | `pstack-all` 번들은 4배 커스텀 에이전트 할당량 과금을 피하기 위해 최상위 `agents/`를 제거하고 `self`/`research`로 라우팅하며 `SessionStart` 훅을 포함합니다. 동기화 후 `/setup-pstack`을 다시 실행해 `inherit`, `pro`, `flash`, `flash_lite` 티어를 확인하고 새 세션을 시작하세요. |
| Codex | `codex plugin marketplace add qiwihui/pstack-all` 및 `codex plugin add pstack@pstack-all` 실행(또는 `npx pstack-all --only codex --yes`) | `$pstack:<name>` 또는 `/skills` | `${CODEX_HOME:-~/.codex}/pstack-models.md` | `.agents/plugins/marketplace.json` 및 `harness/pstack/codex/` 사용 | `npx pstack-all --only codex --yes` 또는 Codex 플러그인 업데이터를 다시 실행해 갱신하며, `SessionStart` 라우팅 훅을 포함합니다. |
| GitHub Copilot (CLI 및 App) | `copilot plugin marketplace add qiwihui/pstack-all` 및 `copilot plugin install pstack@pstack-all` 실행(또는 `npx pstack-all --only copilot --yes`) | 스킬 이름 그대로 또는 CLI에서 `/pstack:<name>` | `${COPILOT_HOME:-~/.copilot}/pstack-models.md` | `.github/plugin/marketplace.json` 및 `harness/pstack/copilot/` 사용 | `npx pstack-all --only copilot --yes` 또는 Copilot 플러그인 업데이터를 다시 실행해 갱신하며, `SessionStart` 라우팅 훅을 포함합니다. |
| 공유 `~/.agents/skills/` (Gemini CLI, DeepSeek Harness, Prime Agent) | `npx pstack-all --only skills --yes` 실행(저장소 로컬 설치는 `--workspace <dir>` 추가) | `poteto-mode` 또는 개별 스킬 이름을 명시적으로 호출 | 독립 규칙 파일 없음; `AGENTS.md` 또는 `GEMINI.md`에 상시 지침 추가 | `~/.agents/skills/` (전역) 또는 `<workspace>/.agents/skills/` | 각 스킬 디렉터리를 심볼릭 링크로 연결하며 `SessionStart` 훅은 포함되지 않습니다. `npx pstack-all --only skills --yes`를 다시 실행해 갱신하세요. |

## 다음 단계

- 실제 동시성과 상태 머신 문제에 TLA+ 및 Lean 4 상태 차트 적용하기: [정형 검증 및 상태 차트](../how-to/08-formal-verification-and-statecharts.md).
- TypeScript 규칙을 다중 모델 리뷰 및 병렬 작업과 결합하기: [병렬 작업 및 코드 리뷰](../how-to/09-parallel-work-and-code-review.md).
- 팀 표준 인코딩, 커스텀 Skill 작성, 봇 대시보드 연결하기: [팀 표준 및 커스텀 스킬](../how-to/13-team-standards-and-custom-skills.md).
- 토큰 예산 제어, 호스트 경계 및 설정 문제 해결하기: [비용, 경계 및 문제 해결](../how-to/14-cost-boundaries-and-troubleshooting.md).
