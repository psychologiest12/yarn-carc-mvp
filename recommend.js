// Shared by comparison, yarn detail and pattern cards.
const similarCache = new WeakMap();
function rankedYarns(orig, meters = 0, order = 'price') {
  if (!similarCache.has(orig)) similarCache.set(orig, suggestOne(orig, [], true));
  function quote(yarn, score) {
    const balls = meters && yarn.lengthM > 0 ? Math.ceil(meters * (1+bufferRate) / yarn.lengthM) : 0;
    const price = yarn.lengthM > 0 && yarn.priceKrw > 0 && !yarnStockRank(yarn)
      ? yarn.priceKrw * (balls || 100 / yarn.lengthM) : Infinity;
    const quality = yarn.qualitySource && Number.isFinite(yarn.qualityScore) ? yarn.qualityScore : null;
    return {yarn, score, price, quality, balls};
  }
  const base = quote(orig,100);
  const groups = new Map();
  const origKey=yarnGroupKey(orig);
  for (const {yarn,score} of similarCache.get(orig)) {
    const key = yarnGroupKey(yarn);
    if (key === origKey) continue;
    const row = quote(yarn,score);
    if (!groups.has(key) || row.price < groups.get(key).price) groups.set(key,row);
  }
  const rows = [...groups.values()];
  const byPrice = (a,b)=>a.price-b.price || b.score-a.score;
  rows.sort(byPrice);
  const first = rows[0];
  const winner = first && Number.isFinite(base.price) && Number.isFinite(first.price)
    ? (base.price <= first.price ? base : first) : null;
  if (order==='match') rows.sort((a,b)=>b.score-a.score || byPrice(a,b));
  if (order==='quality') rows.sort((a,b)=>(b.quality??-1)-(a.quality??-1) || byPrice(a,b));
  rows.sort((a,b)=>Number(!Number.isFinite(a.price))-Number(!Number.isFinite(b.price)));
  if (winner===first && first) rows.unshift(...rows.splice(rows.indexOf(first),1));
  return {base,rows,winner};
}

function showRanking(host, orig, meters=0) {
  function paint(order) {
    const {base,rows,winner}=rankedYarns(orig,meters,order);
    const unit=meters?'예상 구매액':'100m 기준 예시';
    const card=r=>{
      const y=r.yarn;
      const price=y.priceKrw>0?fmt(y.priceKrw)+'원':'가격 확인 필요';
      const per=y.priceKrw>0 && y.weightG>0?fmt(Math.round(y.priceKrw*100/y.weightG))+'원':'미확인';
      return `<button class="yr-card${Number.isFinite(r.price)?"":" unavailable"}" data-yarn="${esc(y.id)}" aria-label="${esc(yarnDisplayName(y))} ${price} 100g당 ${per}" title="${esc(yarnDisplayName(y))}">
        ${photoSlotHtml(yarnDisplayName(y),y.fiberGroup,{remote:yarnImageUrl(y)})}
        <strong>${price}</strong><small>100g당 ${per}</small>
        <small>${r===base?'원작실':'매칭 '+r.score+'점'} ${winner===r?r.score<50?'<b class="low">최저가 · 매칭 낮음</b>':'<b>최저가 추천</b>':''}</small>
      </button>`;
    };
    host.innerHTML=`<div class="yr-head"><strong>유사실 ${rows.length}종</strong><button class="chip" data-pick="${esc(orig.id)}">비교하기</button></div><div class="yr-head">
      <div class="yr-sort">${!rows.some(r=>r.quality!=null)?'<small>품질 데이터 준비 중</small>':''}<select aria-label="유사실 정렬"><option value="price">가격순</option><option value="match">매칭률순</option><option value="quality" ${rows.some(r=>r.quality!=null)?"":"disabled"}>퀄리티순</option></select></div></div>
      <p>${unit}${meters?' · '+fmt(Math.ceil(meters*(1+bufferRate)))+'m · 여유 '+Math.round(bufferRate*100)+'% 포함':''} · ${winner?winner.score<50?'최저가 고정 · 매칭 낮음':'최저가 추천 고정':!Number.isFinite(base.price)?'원작실 단가 미확인으로 추천 보류':'비교 가능한 대체실 가격 없음'}</p>

      <div class="yr-grid">${[base,...rows].map(card).join('')}</div>
      <p>게이지 미확인 시 최대 50점입니다. 뜨기 전에 스와치로 확인해 주세요.</p>`;
    host.comparison={base,rows,winner};
    host.compareIds=rows.slice(0,ALT_MAX).map(r=>r.yarn.id);
    const select=host.querySelector('select');
    select.value=order;
    select.onchange=()=>{paint(select.value);host.querySelector('select').focus({preventScroll:true})};
  }
  paint('price');
}

function patternMeters(p,y,i=0) {
  if (!p || p.yarnIds?.length!==1 || !y.lengthM) return 0;
  const grams=p.amountPerSizeG?.[i];
  if(grams>0 && y.weightG>0) return grams*y.lengthM/y.weightG;
  return p.ballUnit==='볼' && p.ballsPerSize?.[i]>0 ? p.ballsPerSize[i]*y.lengthM : 0;
}

function patternPreview(p,y) {
  if(!y) return '<small>원작실 확인 중</small>';
  const meters=patternMeters(p,y);
  const {base,rows,winner}=rankedYarns(y,meters);
  const alt=rows[0];
  return `<small>원작실 · ${esc(yarnDisplayName(y))}${winner===base?' ✓ 최저가 추천':''}${p.yarnIds.length>1?' 외 '+(p.yarnIds.length-1)+'종':''}</small>
    <small>${alt&&Number.isFinite(alt.price)?'최저가 대체실':'대체실(매칭순)'} · ${alt?esc(yarnDisplayName(alt.yarn))+" · 매칭 "+alt.score+"점":'후보 없음'}${winner===alt && alt?alt.score<50?' · 최저가 · 매칭 낮음':' ✓ 최저가 추천':''} (${meters?'첫 사이즈 예상':'100m 기준 예시'}${alt&&Number.isFinite(alt.price-base.price)?' · '+(alt.price>base.price?'+':'')+fmt(Math.round(alt.price-base.price))+'원':''})</small>${Number.isFinite(base.price)?"":"<small>원작실 단가 미확인으로 추천 보류</small>"}`;
}

function fullComparison({base,rows,winner}) {
  const lines=[base,...rows].map(r=>{
    const y=r.yarn;
    const price=y.priceKrw>0?fmt(y.priceKrw)+'원':'미확인';
    const unit=y.weightG>0 && y.priceKrw>0?fmt(Math.round(100*y.priceKrw/y.weightG))+'원':'미확인';
    const gauge=[y.weightG && y.lengthM?fmt(Math.round(100*y.lengthM/y.weightG))+'m/100g':'',y.gaugeSts10cm?y.gaugeSts10cm+'코/10cm':''].filter(Boolean).join(' · ');
    return `<tr><th scope="row">${photoSlotHtml(y.name,y.fiberGroup,{remote:yarnImageUrl(y)})}${esc(yarnDisplayName(y))}</th><td>${price}</td><td>${unit}</td><td>${esc(y.fiber||'미확인')}</td><td>${esc(gauge||'미확인')}</td><td>${r===base?'원작실':r.score+'점'}${winner===r?r.score<50?' · 최저가 · 매칭 낮음':' · 최저가 추천':''}</td><td>${esc(yarnSellerLabel(y))}</td></tr>`;
  });
  return `<h3>전체 추천실 비교 · ${rows.length}종</h3><p>${base.balls?'필요량 구매액':'100m 기준 예시'} 기준으로 최저가를 선정합니다.</p><div class="all-scroll" tabindex="0"><table><thead><tr>${['사진 · 실명','가격','100g당','소재','굵기 · 게이지','매칭','판매처'].map(t=>'<th>'+t+'</th>').join('')}</tr></thead><tbody>${lines.join('')}</tbody></table></div><h3>선택 실 상세 비교</h3>`;
}
