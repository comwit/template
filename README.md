# 강의 플랫폼(LMS) 공용 템플릿

받자마자 견본 강의로 열리는 강의 플랫폼입니다. 홈, 강의 목록과 상세, 강의실, 수강 신청, 내 강의실, 관리자가 모두 들어 있습니다. 견본은 분야와 상관없는 그림과 문구이니 자기 강의와 디자인으로 바꿔 씁니다.

> **지금 상태**: 강의·수강·결제 테이블과 관리자는 준비돼 있고, **데이터베이스와 이미지 저장소는 아직 연결하지 않았습니다.** 화면에 보이는 강의, 가격, 강사, 운영자 정보는 모두 견본입니다.

## 받은 뒤 이렇게 말해 주세요

아래 글을 복사해 빈칸을 채우고 AI 채팅에 보내세요. 모르는 칸은 비워 두면 AI가 물어봅니다.

```text
이 사이트를 우리 강의에 맞게 바꿔 줘.

상호:
하는 일:
전화번호와 이메일:
주소와 문의 시간:
대표 강의와 가격:
환불 기준:
강사 이름과 소개:
원하는 색이나 분위기:

빈칸은 나한테 물어봐 줘. 견본으로 들어 있는 이름, 글, 사진, 강의를 이 정보에 맞게 전부 맞춰 줘. 다 되면 데이터베이스와 이미지 저장소를 연결해 관리자에서 고칠 수 있게 하고, 실제로 수강 신청을 받게 바꿔서 배포해 줘.
```

그러면 AI가 이름, 색, 글, 강의와 강사를 내 강의에 맞게 바꾸고, 데이터베이스와 저장소를 만들어 그 내용을 옮긴 뒤 배포합니다(`open-course` 스킬). 그때부터 강의, 커리큘럼, 강사, 배너를 관리자에서 고칩니다. 가진 사진이 있으면 같이 보내 주세요. 없으면 견본 그림을 두고 바꿀 자리를 알려 드립니다.

견본 그대로 연결만 하고 싶으면 "DB 연동해줘"라고만 말해도 됩니다. 옮기는 명령은 `pnpm seed:catalog`이고, 다시 실행해도 고친 내용은 덮지 않습니다.

연결하기 전에는 수강 신청, 진도, 질문, 수강평이 방문자의 브라우저에만 남고 로그인과 결제는 없습니다. 견본 레슨에는 영상이 없으며 관리자에서 레슨마다 영상 주소를 넣습니다. 실제 플랫폼은 `NEXT_PUBLIC_COURSE_MODE=live`일 때 열립니다. 이미 DB를 연결해 쓰던 프로젝트에 이 버전을 합칠 때는 이 값을 먼저 넣고 `migrations/0001`을 적용하세요.

| 연결하기 전에 바꿀 것 | 파일 |
| --- | --- |
| 강의, 커리큘럼, 강사, 묶음 상품, 배너, 공지 | `src/lib/sample-course/items.ts` |
| 사진 | `public/sample/` |
| 플랫폼 이름, 소개, 문의 시간, 운영자 정보 | `src/lib/site-info.ts` |
| 휴대폰 하단 탭 | `src/services/app/page/layout/app-tabs.ts` |
| 파비콘과 앱 아이콘 | `pnpm brand:icons <정사각형 사진>` |
| 색과 글씨 | `src/app/globals.css`, `src/services/design.md` |

## 휴대폰에서는 앱처럼

휴대폰에서는 하단 탭(홈, 강의, 자료, 내 강의실, 마이페이지)으로 오가고, 상세와 강의실은 화면이 옆에서 밀려 들어옵니다. 뒤로 가면 보던 자리로 돌아옵니다. 수강 신청 단추는 화면 아래에 붙어 있고, 홈 화면에 추가하는 안내도 나옵니다. PC에서는 위쪽 메뉴를 씁니다. 화면을 더하거나 옮길 때는 `src/app/.ai.md`의 화면 그룹 규칙을 따르세요.

## 앱 업데이트

`pnpm build`는 Next.js, `public/version.json`, 서비스 워커에 같은 배포 ID를 넣습니다. 기본값은 빌드마다 새 ID입니다. 배포 파이프라인에서 산출물별 `NEXT_DEPLOYMENT_ID` 또는 `DEPLOYMENT_VERSION`을 지정할 수 있으며, 같은 배포의 모든 인스턴스에는 동일한 빌드 산출물을 배포하세요.

업데이트는 안내나 버튼 없이 안전한 시점에 자동 적용됩니다. 열린 탭의 미저장 입력, 편집 중인 폼, 서버 요청, 결제 화면이 있으면 기다립니다. 커스텀 비동기 작업은 `holdAppUpdate()` 후 `finally`에서 해제하고, 커스텀 편집기는 `data-update-blocked="true"`로 보호합니다. 저장 성공 뒤 폼을 초기화하거나 화면을 이동하면 다시 적용합니다. 응답하지 않는 구버전 탭은 한 번 닫거나 새로고침해야 할 수 있습니다. 탭 복귀·온라인 복귀 때 재시도하며 오프라인과 실패 시 현재 페이지를 유지합니다. 클라이언트 JS의 빌드 버전과 서버 버전을 비교하고 탭별 대상 버전에 한 번만 새로고침해 반복을 막습니다.

## 포함 기능

- 강의·카테고리·강사(표시용 프로필) 관리, 섹션·레슨 커리큘럼 편집, 레슨 영상 등록(YouTube 또는 직접 영상 URL), 미리보기 레슨, 정가·할인가·할인 기간, 공개 상태, 썸네일 업로드, TipTap 소개 본문
- 디지털 상품: 전자책 PDF·자료·템플릿 파일 상품과 강의+파일 묶음, 구매자만 받는 짧게 사는 다운로드 링크(횟수 제한·다운로드 로그), 묶음 결제 시 강의 수강 자동 개설
- 무료 강의·무료 자료 신청 시 연락처(이름·이메일·전화·수신 동의) 수집 → 관리자 리드 화면 조회·CSV
- 수강 신청과 결제(토스페이먼츠 결제위젯, 서버 승인, 무료 항목 즉시 개설), 쿠폰(정률·정액, 강의·상품 한정, 기간·한도·1인 제한)
- 수강 권한(enrollment): 결제 승인 시 자동 개설, 운영자 수동 부여·회수, 수강 기간
- 강의실(플레이어): 레슨 목록, 이어보기, 진도 저장(10초 간격 + 일시정지·종료), 배속, 레슨 자료, 레슨 Q&A·댓글, 수강평
- 진도율·완강 처리, 완강 시 수료증 자동 발급
- 마이페이지: 내 강의실, 결제 내역, 미결제 취소, 환불 신청(돌려받을 금액과 계산한 방법을 먼저 보여 줌)
- 어드민: 대시보드(매출·수강생·완강률), 강의, 디지털 상품(파일 업로드·묶음 강의), 수강생·수강·구매 현황·진도 조회, 리드, 주문, 결제·대사·환불 재시도, 환불 신청 승인(계산한 금액 확인·증액)·거절, 쿠폰, 수강평 답글·숨김, Q&A 답변, 공지, 배너, 연결 설정, 관리자 로그인·비밀번호 변경
- 중복 요청 방지, 승인 응답 유실 복구, 환불 재시도, 웹훅 저장과 결제 대사
- 수강생/관리자 Better Auth 분리, 관리자 공개 가입 차단
- 공용 UI, 어드민 목록·폼·상세 및 빈 상태/로딩/오류 Storybook

기본 범위는 **단일 운영자**(운영자가 강의·상품을 올림), 원화, 주문당 강의 또는 상품 1개이고, 환불은 들은 만큼만 빼고 돌려줍니다(아래 [환불](#환불)). 파일은 Comwit 스토리지에 두고 15분짜리 presigned URL + 다운로드 횟수 제한으로 내려줍니다. 공개 스토리지 바인딩에서는 URL 경로만으로 영구 접근이 가능하므로 유출 방지가 꼭 필요하면 비공개 스토리지 바인딩이나 서버 프록시 다운로드를 붙여야 하며, PDF 워터마크(구매자 표시)는 포함하지 않습니다. 다중 강사 마켓·정산, 영상 직접 업로드·스트리밍(HLS/DRM), 라이브 강의, 가상계좌·정기결제, 문자/알림톡 발송은 포함하지 않습니다.


## 환불

- 들은 레슨이 없으면 낸 금액을 모두, 있으면 `낸 금액 ÷ 전체 레슨 × 들은 레슨`만 빼고 돌려줍니다. 위약금은 없습니다. 기간이나 진도로 신청을 막지 않습니다.
- 조금이라도 재생했거나 끝낸 레슨을 들은 것으로 봅니다. 쿠폰은 실제로 낸 금액으로, 묶음은 강의 정가 비율로 나눠서, 파일 상품은 내려받은 파일 수로 셈합니다.
- 수강생은 주문 화면에서 금액을 보고 신청하고, 관리자는 같은 계산을 보고 승인합니다. 관리자는 이유를 적고 늘릴 수만 있습니다. 승인할 때 서버가 다시 계산해 토스에서 그 금액만 취소합니다.
- 환불하면 금액과 관계없이 수강과 파일 권한이 끝나고, 이미 받은 수료증은 남습니다. 수강은 두고 일부만 돌려주려면 토스 상점관리자에서 취소한 뒤 관리자 결제 화면의 대사를 누릅니다.
- 계산은 `src/lib/course/refund.ts` 한 곳에 있고, 결제 화면과 주문 화면의 환불 기준 글도 여기서 나옵니다.
- 예전의 `REFUND_PROGRESS_LIMIT`은 더 읽지 않습니다. 남아 있어도 문제없습니다. 7일 안 30% 미만을 전액으로 돌려주던 곳은 `REFUND_FULL_PROGRESS=30`을 넣으면 그대로입니다. DB는 바꾸지 않아도 됩니다.

법률 자문이 아닙니다. 기준으로 삼은 것은 녹화한 원격교육에 대한 평생교육법 시행령 별표 3 비고 4입니다. 팔기 전에 판매자가 확인할 것:

1. 평생교육시설이나 학원 신고 대상인지(관할 교육청).
2. 재료 꾸러미, 실시간 수업, 1대1 코칭을 함께 팔면 그 부분의 환불 기준. 이 계산에는 들어 있지 않습니다.
3. 돌려주는 기한. 시행령은 5일, 전자상거래법은 철회한 날부터 3영업일입니다. 관리자 화면은 기한을 세지 않으니 신청을 날마다 봅니다.
4. 7일째가 휴일이면 다음 날까지 받을지. 지금은 늦추지 않습니다.
5. 토스에서 일부만 취소할 수 없는 결제(에스크로, 현금카드 등)와 가상계좌. 일부 취소가 거절되면 결제는 그대로 두고 관리자에게 알립니다. 가상계좌 환불은 다루지 않습니다.
6. 약관과 상세 화면의 환불 글이 화면의 계산과 같은지.

## 글 콘텐츠 형식

강의 소개, 레슨 자료, 상품 소개, 공지, 질문·댓글·답변은 모두 **마크다운 문자열**로 저장합니다. 쓰는 화면은 `ToolbarEditor`(서식 도구 모음), 보여 주는 화면은 `MarkdownViewer`를 쓰고, HTML 을 저장하거나 `dangerouslySetInnerHTML` 로 그리지 않습니다. 질문·댓글처럼 짧은 글은 `@/lib/markdown-content` 의 `QNA_TOOLBAR` 로 도구를 줄입니다.

이전 버전은 같은 컬럼에 HTML 을 저장했습니다. 그때 만든 데이터가 있으면 뷰어에 태그가 글자로 보이므로, 새 버전으로 올리기 전에 저장된 HTML 을 마크다운으로 변환하세요.

## 영상 호스팅

레슨 영상은 외부에 두고 주소만 저장합니다(`lessons.video = { provider: "youtube" | "url", url }`).

- `youtube`: 미공개(unlisted) 영상 주소. 강의실은 YouTube IFrame API 로 재생하며 재생 위치·배속·이어보기를 지원합니다.
- `url`: mp4 등 브라우저가 바로 재생할 수 있는 공개 영상 주소(HTML5 `<video>`).

공개 강의 상세는 미리보기 레슨의 영상만 노출하고, 나머지 레슨 영상 주소는 수강 중인 회원에게만 내려갑니다. 유출 방지가 필요한 유료 영상은 Vimeo·Mux 같은 서명 재생 서비스를 `url` 제공자로 붙이는 것을 권장합니다.

## 실행

소스는 `comwit/template`의 `course` 브랜치입니다. 공통 기본 템플릿은 같은 저장소의 `main` 브랜치에서 관리합니다.

```bash
git clone --branch course --single-branch https://github.com/comwit/template.git my-course
cd my-course
```

```bash
pnpm install
pnpm run dev
pnpm storybook
pnpm run validate
pnpm run build
pnpm storybook:build
```

앱 포트는 `.env`의 `PORT`, Storybook 기본 포트는 6006입니다. `pnpm run build`는 `@brrrd/adapter`를 통해 `dist/brrrd`를 생성합니다.

## 환경설정

새 프로젝트는 Comwit 프로젝트의 설정 프롬프트로 바인딩을 준비하고, Comwit MCP의 `setup_database`/`setup_storage` 응답 `nextSteps`를 실행합니다. 이미 연결된 프로젝트는 `list_cloud_resources` 응답의 `nextSteps`로 복원합니다. 자세한 절차는 `docs/course-resources.md`에 있습니다.

`.env.example`은 설정 이름 안내입니다. `DATABASE_URL`, `COMWIT_*` 리소스 값은 Comwit 서버 바인딩에서만 받습니다. 기존 `.env`를 덮어쓰지 말고 플랫폼 설정만 추가하세요.

| 설정                                             | 의미                                                                 |
| ------------------------------------------------ | -------------------------------------------------------------------- |
| `APP_URL`                                        | 현재 환경의 정확한 앱 주소. 로컬 포트와 일치해야 하며 운영은 HTTPS   |
| `NEXT_PUBLIC_ADMIN_BASE_PATH`                    | 프로젝트별 관리자 공개 경로(`pnpm admin:path`). 변경 후 재빌드 필요 |
| `APP_AUTH_SECRET`, `ADMIN_AUTH_SECRET`           | 프로젝트·서비스별 서로 다른 강한 인증 비밀키                         |
| `PLATFORM_NAME`                                  | 플랫폼 이름. 비우면 `src/lib/site-info.ts`의 이름                    |
| `ORDER_EXPIRY_MINUTES`                           | 미결제 주문 자동 만료 시간, 5~120분                                  |
| `REFUND_WINDOW_DAYS`                             | 청약철회 기간(일). 7보다 작게 적어도 7일. 신청을 막지 않음           |
| `REFUND_FULL_PROGRESS`                           | 위 기간 안에 들은 비율(%)이 이보다 적으면 전액. 0이면 들은 만큼 뺌   |
| `PAYMENT_MODE`                                   | `test` 또는 `live`                                                   |
| `TOSS_CLIENT_KEY`, `TOSS_SECRET_KEY`, `TOSS_MID` | 결제위젯용 토스 키 쌍과 상점 ID(모드와 접두어 일치)                  |
| `COURSE_CRON_SECRET`                             | `/cron/expire-orders`, `/cron/reconcile-payments` 보호용 비밀키     |

비밀키는 서버의 `src/server/config.ts`에서 읽습니다. 토스 클라이언트 키만 결제 준비 응답에 포함합니다. 연결 설정 화면은 키 값 대신 설정 여부를 보여줍니다.

## 초기 관리자 계정

관리자 공개 회원가입은 없습니다. 로컬의 Git 제외 `.env`에 `ADMIN_INITIAL_EMAIL`, `ADMIN_INITIAL_PASSWORD`를 설정하고 아래 명령을 실행합니다.

```bash
pnpm admin:create
```

실행 성공 후 일회용 초기 계정 변수 두 개를 로컬 `.env`에서 제거합니다. 관리자 주소는 `APP_URL + NEXT_PUBLIC_ADMIN_BASE_PATH`입니다.

## 레이어와 확장 지점

```text
src/app                         라우팅 경계
src/services/app/state          수강생 화면에서 사용할 공개 인터페이스
src/services/app/api            강의·결제·수강·주문·커뮤니티·콘텐츠·사용자
src/services/admin/page         공통 어드민 화면
src/services/admin/state        조회·검색·편집·저장·오류 상태
src/services/admin/api          관리자 권한 검사와 화면별 응답
src/server/db/tables            도메인별 Drizzle 테이블(`*-schema.ts`), schema.ts 가 재수출
src/server/repository           DB 읽기와 업무 규칙의 단일 진입점
src/server/course               presenter·결제 콜백·cron 핸들러
src/server/payments             토스 서버 API 연결
src/server/storage              Comwit presign 연결
src/lib/course                  입력 검증(zod)·공용 View 타입·표시 함수
src/stories                     운영 DB와 분리된 문서용 예시
```

의존 방향은 `page → state → api → repository`입니다. 수강생 화면은 `useCatalog`, `useCheckout`, `useEnrollments`, `useOrders`, `useCommunity`, `useContent`, `useUser`를 연결합니다. 서버는 로그인 사용자와 관리자 권한을 직접 확인합니다.

결제 흐름: `useCheckout.actions.prepare({ itemType, itemId, contact })`가 주문을 만들고(무료 항목은 연락처를 받아 즉시 확정·개설, `free: true` + `continueUrl`), `mount()`가 토스 결제위젯을 `#payment-method`·`#agreement`에 그린 뒤 `pay()`가 결제를 요청합니다. 성공·실패 콜백은 `/api/payments/success|fail` 서버 경로가 처리하고 `/checkout/result?payment=…&order=…`로 돌아옵니다. 웹훅은 `/api/payments/webhook`에 등록합니다.

운영 cron: `/cron/expire-orders`(미결제 만료)와 `/cron/reconcile-payments`(결제·환불·웹훅 대사)를 `X-Comwit-Cron-Secret` 헤더와 함께 주기 호출합니다.

## Storybook API 모킹

```text
실제 앱:    실제 페이지 → 기존 state → 실제 API
Storybook:  같은 페이지 → 같은 state → app-api / admin-api mock
```

`.storybook/main.ts`의 Vite alias가 public API import를 `src/stories/mocks/{app,admin}-api/*`로 바꿉니다. 모킹하지 않은 실제 API 소스가 번들에 들어오면 빌드를 실패시킵니다. 스토리에서 `parameters: { apiMock: { mode: "empty" | "error" | "loading", delay, data } }`로 상태를 고릅니다. 결제위젯·업로드·인증 이동은 실행하지 않고 명시적인 미리보기 응답을 돌려줍니다.

어드민은 `어드민/페이지/스토리`로, 수강생 화면은 `src/stories/course/{페이지}.stories.tsx`에 `강의/{페이지}` 제목으로 둡니다. 파생 프로젝트에서 수강생 화면을 채울 때는 스토리를 먼저 만들고 그 화면을 보면서 작업합니다.

## 배포

배포와 배포 환경변수는 Comwit MCP로 합니다. 변경을 모두 커밋·푸시하고 `publish_project`로 배포한 뒤 `get_deployment_status`로 확인합니다. 환경변수는 `list_envs`·`upsert_envs`·`delete_env`를 씁니다. MCP로 배포할 수 없을 때만 **Comwit CLI 0.1.13 이상**을 사용합니다. `comwit version`으로 확인하고, 낮은 버전이면 npm 설치는 `npm install -g comwit-cli@latest`, 단독 바이너리는 `comwit update`로 올린 뒤 다시 확인합니다. 계정과 기존 Cloud 프로젝트·앱을 확인하고 `pnpm run validate` → 커밋·푸시 → `pnpm run build` → `comwit deploy --project "$COMWIT_PROJECT" --app "$COMWIT_APP" --package dist/brrrd` 순서로 진행합니다. 반환된 빌드가 활성 빌드와 같은지, 배포 페이지와 이미지가 열리는지 확인하고 링크를 전달합니다. 도메인 목록이 비어 있으면 앱 정보의 `default_url`을 사용하며 새 도메인을 만들지 않습니다. CLI를 쓰는 조건, 대상 환경값 로드, 상태 조회와 실패 복구는 [AGENTS.md의 Deploy](AGENTS.md#deploy)를 따릅니다.
