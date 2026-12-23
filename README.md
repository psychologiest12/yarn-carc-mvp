# 뜨개 대체실 예산·다이소 절약 비교 계산기 (MVP)

도안의 원작실을 그대로 뜨는 대신 **국내 가성비 실**이나 **다이소 실**로 바꿨을 때
필요한 볼 수, 예상 비용, 절약액, 원작실 대비 일치도(100점)를 한눈에 비교하는 정적 웹 앱입니다.

- 라이브: https://psychologiest12.github.io/yarn-calc-mvp/
- 구성 파일: `index.html` (앱 본체, 외부 의존성 없음), `yarns.json` (원작실·국내 가성비·다이소 실 DB)

## 기능 요약

1. **원작실 입력** — 내장 원작실 DB 14종 중 선택하거나 직접 입력. 1볼 가격·소요 볼 수·1볼 길이(m)·중량(g)·게이지(10cm 코수)를 넣고 여유율(0% / 5% / 10%)을 고릅니다.
2. **대체실 설정** — 국내 가성비 실(이름·1볼 m·g·가격·코수)과 다이소 실(DB 6종에서 선택, 라벨의 1볼 길이(m) 직접 입력)을 설정합니다. 합사는 1 / 2 / 3가닥을 지원합니다.
3. **3카드 비교** — `원작 그대로` / `국내 가성비로` / `다이소로 절약` 카드에 필요 볼 수, 총 무게, 예상 금액, 절약액·절약률, 일치도 점수, 계산 근거를 표시합니다.
4. **100점 일치도** — 게이지 코수 40점, 게이지 단수 10점, 굵기(m/g) 25점, 소재 15점, 권장 바늘 10점. 확인되지 않은 항목은 분모에서 빼고 환산합니다. 가격은 일치도 점수에서 제외하고 절약액으로만 보여줍니다.
5. **주의 안내** — 폭 차이 경고, 소재 차이 안내, 다이소 실 m 미표기 경고, 구매 전 체크리스트를 함께 보여줍니다.

> `index.html`은 `fetch("./yarns.json")`으로 데이터를 읽으므로 GitHub Pages 같은 HTTP 환경에서 열어야 합니다. (`file://`로 직접 열면 JSON을 불러오지 못합니다.)

## yarns.json 스키마 (schemaVersion 1.0.0)

최상위:

| 필드 | 설명 |
| --- | --- |
| `schemaVersion` | 스키마 버전 (`"1.0.0"`) |
| `updatedAt` | DB 갱신일 (`YYYY-MM-DD`) |
| `note` | DB 작성 기준 메모 |
| `yarns` | 실 레코드 배열 |

`yarns[]` 레코드:

| 필드 | 형식 | 설명 |
| --- | --- | --- |
| `id` | string | 고유 식별자 (슬러그) |
| `brand` | string | 브랜드·제조사 |
| `name` | string | 제품명 |
| `tier` | `"original"` \| `"value_kr"` \| `"daiso"` | 원작실 / 국내 가성비 / 다이소 구분 |
| `weightG` | number \| null | 1볼 중량(g) |
| `lengthM` | number \| null | 1볼 길이(m) |
| `mPerG` | number \| null | 중량 대비 길이 비율(m/g) — 일부 `value_kr` 항목에서 사용 |
| `gaugeSts10cm` | number \| null | 10cm 코수(게이지) |
| `gaugeRows10cm` | number \| null | 10cm 단수(게이지) |
| `needleMm` | string \| null | 권장 바늘(mm, 범위는 `"3.5-4"` 형식) |
| `fiber` | string \| null | 섬유 조성 |
| `fiberGroup` | string \| null | 소재 분류 (`wool`, `wool_blend`, `mohair`, `alpaca`, `acrylic`, `poly`, `other`) |
| `priceKrw` | number \| null | 1볼 가격(원) |
| `priceNote` | string \| null | 가격 출처·메모 (미확인 사유 포함) |
| `retailer` | string \| null | 판매처 |
| `source` | string \| null | 확인 출처 URL |
| `checkedAt` | string | 확인일 (`YYYY-MM-DD`) |
| `isDaiso` | boolean | 다이소 실 여부 |
| `daisoCode` | string \| null | 다이소 상품 코드(품번) |

## 데이터 원칙 — 미확인 값 추정 금지

- 제조사·판매처 **공개 라벨에서 확인된 값만** 기록합니다.
- 확인되지 않은 값(가격, 1볼 길이 m, 단수 등)은 **추정하거나 비슷한 실의 값으로 채우지 않고 `null`로 둡니다.**
- 다이소몰 온라인 표기에 1볼 길이(m)가 없는 경우처럼 값이 비어 있으면, 앱은 임의로 추정하지 않고 사용자에게 **실물 라벨에 적힌 값을 직접 입력**하라고 안내합니다. 입력 전까지 다이소 카드는 금액을 "라벨 m 입력 필요"로 표시합니다.
- 가격도 미확인 시 `null`로 두며, 가격은 일치도 점수에 반영하지 않습니다.
- 데이터 기준일: 2026-12-23 (`yarns.json`의 `updatedAt`·각 레코드의 `checkedAt`).
