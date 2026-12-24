# 실타기 스타일 가이드 (STYLE_GUIDE.md)

실키키처럼 **글씨 크기·굵기·여백의 위계가 한눈에** 보이도록, 실타기의 모든 화면(홈 · 실 찾기 · 비교 · 도구 · 모달)이 함께 쓰는 타이포·여백·버튼 토큰을 정리한다.

- 기준 뷰포트: **모바일 390px / PC 1280px**
- 구현: `index.html`의 `:root` CSS custom properties (`--fs-*`, `--fw-*`, `--lh-*`, `--space-*`, `--btn-*`). `@media (min-width: 768px)`에서 PC 값으로 전환한다.
- 적용 범위: `index.html`의 홈(`#landing`) · 실 찾기(`#finder`) · 비교(`#tab-yarn`) · 도구(`#tab-size`) · 직접 입력 모달(`#directModal`)

## 1. Typography Scale

| 역할 | 토큰 | 모바일 (390) | PC (1280) | 굵기 | line-height | letter-spacing | 색 |
|---|---|---|---|---|---|---|---|
| H1 · 배너 대타이틀 | `--fs-h1`, `--fw-h1` | **30px** | **40px** | 800 | 1.2 | -0.02em | `#1f1b18` (`--ink`) |
| H2 · 섹션 제목 | `--fs-h2`, `--fw-h2` | **20px** | **24px** | 700 | 1.3 | -0.01em | `--ink` |
| H3 · 카드 타이틀 | `--fs-h3`, `--fw-h3` | **17px** | **18px** | 700 | 1.35 | -0.01em | `--ink` |
| Body · 본문 | `--fs-body`, `--fw-body` | **15px** | 15px | 400 | 1.55 | 0 | `#2c2620` (`--c-body`) |
| Caption · 보조 설명 | `--fs-caption`, `--fw-caption` | **12.5px** | 12.5px | 400 | 1.45 | 0 | `#6b6258` (`--c-caption`) |
| Badge · 라벨 | `--fs-badge`, `--fw-badge` | **11.5px** | 11.5px | 600 | 1.3 | 0 | 용도별(배지 색) |

규칙

- **H1**은 히어로 배너의 한 줄 제목(`#hero h1`)에만 쓴다. 화면당 H1은 하나.
- **H2** 섹션 제목은 위쪽에 섹션 여백을 둔다 — `margin-top: 32px`(모바일) / `40px`(PC), 아래 **제목–콘텐츠 간격 16px**(`--h2-gap`).
- **H3**는 비교 카드 타이틀(`.m-name`, `.s-name`), 원작실 요약 카드 이름(`.orig-card-name`), 상세·모달 제목.
- **Body**는 본문·안내 문장. 컬러 `#2c2620`.
- **Caption**은 설명·보조 정보. 컬러 `#6b6258`로 본문(`#2c2620`)과 명도 차이를 분명히 둬 위계를 분리한다.
- **Badge/라벨**은 배지(`.tier-tag`, `.score-pill`, `.brand-chip`)와 폼 라벨(`label`).
- 11.5px 미만 글씨는 비교 매트릭스 셀 내부 메타(10~10.5px)처럼 공간이 정해진 곳에만 허용한다.
- 한글 줄바꿈은 어절 단위(`word-break: keep-all`)로, 긴 영문·URL은 `overflow-wrap: anywhere`로 넘침을 막는다(비교 헤드라인 `.headline`).

## 2. Spacing Scale

| 토큰 | 값 | 쓰임 |
|---|---|---|
| `--space-1` | 4px | 배지·아이콘 사이 미세 간격 |
| `--space-2` | 8px | 버튼·칩·인라인 간격 |
| `--space-3` | 12px | 폼 필드 간격, 카드 내부 소간격 |
| `--space-4` | 16px | **H2–콘텐츠 간격(`--h2-gap`)**, **카드 내부 패딩(모바일, `--card-pad`)** |
| `--space-5` | 24px | 패널 간 간격, 모달 내부 큰 간격 |
| `--space-6` | 32px | **섹션 상단 여백(모바일, `--section-gap`)** |
| `--space-7` | 40px | **섹션 상단 여백(PC)**, 히어로 상하 패딩 |
| `--space-8` | 48px | 최대 섹션 간격, 상단 여백 상한 |

규칙

- 카드 내부 패딩: 모바일 **16px** / PC **20px** (`--card-pad`, PC 20px는 스케일 밖 카드 전용 예외 값) — `.panel`, `.s-card`, PC 매트릭스 `.mcol`
- 섹션 간 간격: **32~48px** (모바일 32 / PC 40 기본, `--section-gap`)
- H2 `margin-top`: 32px(모바일) / 40px(PC), H2 `margin-bottom`: 16px
- 페이지 좌우 여백은 `.wrap`이 갖는다(모바일 14px / PC 16px)

## 3. Buttons & Touch

| 종류 | 예 | 최소 높이 | 모서리 |
|---|---|---|---|
| 주요 버튼 (Primary) | `입력 완료`, `질문 복사하기`, `📷 사진으로 채우기`, `✍ 직접 입력`, `＋ 대체실 추가`, `등록 요청 →` | **48px** (`--btn-primary-h`) | **12px** (`--btn-radius`) |
| 보조 버튼 (Secondary) | `취소`, `자세히 보기`, `닫기`, `적용` | **44px** (`--btn-secondary-h`) | **12px** |
| 칩 · 탭 | `실 이름으로 찾기`, 필터 칩, 탭 | 44px | 999px(알약) |

- 누를 수 있는 요소는 최소 **44×44px** 터치 영역을 확보한다.
- 입력칸 `input / select`는 `min-height: 44px`, 글자 `16px`(모바일 자동 확대 방지).
- 버튼 글자: 14~15px / 700~800.

## 4. CSS Custom Properties

```css
:root {
  /* Typography — 모바일(390) 기준 */
  --fs-h1: 30px; --fw-h1: 800; --lh-h1: 1.2; --ls-h1: -0.02em;
  --fs-h2: 20px; --fw-h2: 700; --lh-h2: 1.3;
  --fs-h3: 17px; --fw-h3: 700; --lh-h3: 1.35;
  --fs-body: 15px; --fw-body: 400; --lh-body: 1.55;
  --fs-caption: 12.5px; --fw-caption: 400; --lh-caption: 1.45;
  --fs-badge: 11.5px; --fw-badge: 600;
  --c-body: #2c2620;
  --c-caption: #6b6258;
  /* Spacing */
  --space-1: 4px; --space-2: 8px; --space-3: 12px; --space-4: 16px;
  --space-5: 24px; --space-6: 32px; --space-7: 40px; --space-8: 48px;
  --section-gap: var(--space-6);
  --h2-gap: var(--space-4);
  --card-pad: var(--space-4);
  /* Buttons & Touch */
  --btn-primary-h: 48px; --btn-secondary-h: 44px; --btn-radius: 12px;
  --muted: var(--c-caption);
}
@media (min-width: 768px) {
  :root {
    --fs-h1: 40px; --fs-h2: 24px; --fs-h3: 18px;
    --section-gap: var(--space-7);
    --card-pad: 20px; /* 카드 내부 패딩 PC 전용 값 (스케일 밖 예외: 16+4) */
  }
}
```

## 5. 화면별 적용 위치

| 화면 | 적용 |
|---|---|
| 홈 `#landing` | `#hero h1` = H1 / `#hero p` = Body / `#landing h2`(빠른 비교·도구·최근 추가된 실) = H2 + 섹션 상단 여백 / `.pickrow` 이름 = 15px·700 / `.pickrow small` = Caption |
| 실 찾기 `#finder` | `h2`(실 찾기) = H2 / `#query` 17px 입력 / `.chip` 필터 44px / `.pickrow` / `#manualEntryRequest` 48px |
| 비교 `#tab-yarn` | `.panel > h2`(1. 도안 원작실 찾기) · `.result-h2`(2. 한눈에 절약 비교) = H2 / `.mcol-head .m-name`·`.s-name` = H3 / `.orig-card-name` = H3 / `.headline` = Body bold / `.alt-find-note`·`.photo-note`·`.matrix-hint`·`.ball-details-note`·`.score-note`·`.orig-card-meta`·`.kpi`·`.pros` = Caption / `.tier-tag`·`.score-pill` = Badge |
| 도구 `#tab-size` | `.panel > h2` = H2 / `label` = Badge / `.prompt-out` 13px·1.6 / `.btn-primary` 48px |
| 직접 입력 모달 `#directModal` | `.modal-head h3` = H3 / `.direct-lead`·`.di-send-row small` = Caption / `label` = Badge / `.di-kind button` 44px / `취소` 44px · `입력 완료` 48px |

## 6. 변경 이력

- 2026-12-25: 스타일 가이드 최초 작성과 `index.html` 전 화면 토큰 적용(홈·실 찾기·비교·도구·직접 입력 모달).
