# 실 수집 기준
상품은 판매처와 상품번호로 중복 확인. id는 고정. brand는 제조 브랜드, retailer는 판매처. source는 확인한 URL, checkedAt은 YYYY-MM-DD. 미확인은 null. 추정 가격·색상 금지.

- colors는 기존 문자열 배열 ["01 아이보리","02 차콜"]. 번호는 앞자리 0 유지. colorCount는 목록 길이. 미수집은 null. 색상만 다른 동일 규격은 별도 상품으로 만들지 않는다.
- 고정 18합 등은 기존 단일 실 + ply:18. 합 선택 상품만 plyOptions 배열 사용. 부모 lengthM, needleMm은 비움. 공통 weightG, priceKrw, colors는 부모에서 상속. 각 옵션에 고유 id, ply, lengthM, needleMm 필수(미확인 값 null). 필요시 weightG, priceKrw, colors, colorCount를 함께 덮어쓴다. 길이는 표기된 판매 단위의 완성 길이. 합수를 재차 곱하지 않는다.
- 도안 yarnIds는 선택 옵션 id 사용. 문의 전용 합은 plyNote. 같은 합에서 색상별 규격·가격이 다르면 해당 조합을 검토용 별도 표로 보류. 평균값 금지.
- 예시 상품 5572882056은 knittingtoday-5572882056, 옵션은 knittingtoday-5572882056-5ply 등. 100g당 4/5/6합 각각 약 400/320/260m.
- colorOptions 배열의 각 항목은 color(colors 문자열과 동일), code, swatchUrl, hex, priceKrw, stockStatus. 차이가 없으면 가격·재고 키 생략. swatchUrl은 판매처·참고 사이트(실키키 silkiki.co.kr 등)의 실 페이지에서 실제 확인한 색상별 스와치 사진 https URL(서버 다운로드 없이 원격 연결)만 넣는다. hex는 판매처 상품 옵션에 표시된 색상값(예: 낙양모사 옵션 스와치)만 넣는다. 확인 페이지가 source와 다르면 yarn의 colorSource에 URL을 남긴다. 추측 색상 이미지·임의 hex 금지. 합별 예외는 해당 합에 전체 colorOptions 배열 지정. 게이지 gaugeSts10cm, gaugeRows10cm. 100g 환산 길이는 lengthM × 100 / weightG.
