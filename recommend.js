// Shared by comparison, yarn detail and pattern cards.
const similarCache = new WeakMap();
// #575/#577 보강: 최저가 고정·배지는 게이지가 확인된 후보에게만 준다.
function yarnGaugeConfirmed(y){ return !!(y && Number(y.gaugeSts10cm) > 0); }
function rankedYarns(orig, meters = 0, order = 'price') {
  if (!similarCache.has(orig)) similarCache.set(orig, suggestOne(orig, [], true));
  function quote(yarn, score, opt) {
    const balls = meters && yarn.lengthM > 0 ? Math.ceil(meters * (1+bufferRate) / yarn.lengthM) : 0;
    const price = yarn.lengthM > 0 && yarn.priceKrw > 0 && !yarnStockRank(yarn) && !yarn.isPack
      ? yarn.priceKrw * (balls || 100 / yarn.lengthM) : Infinity;
    const quality = yarn.qualitySource && Number.isFinite(yarn.qualityScore) ? yarn.qualityScore : null;
    // #547: 게이지·바늘 미확인 실의 완화 폴백 후보(relaxed)는 추천 이유 문구용 reasons를 함께 넘긴다.
    return {yarn, score, price, quality, balls, tentative: !!(opt && opt.tentative), reasons: (opt && opt.reasons) || [], relaxed: !!(opt && opt.relaxed)};
  }
  const base = quote(orig,100);
  const groups = new Map();
  const origKey=yarnGroupKey(orig);
  for (const {yarn,score,tentative,reasons,relaxed} of similarCache.get(orig)) {
    // 팩/묶음/세트 가격(1볼 가격 아님)은 자동 추천·최저가 후보에서 제외한다.
    if (yarn && yarn.isPack) continue;
    // 질감 유형 가드(이중 확인): suggestOne이 이미 걸러내지만, 다른 질감 유형은 유사실 목록에 넣지 않는다.
    if (typeof sameTexture === 'function' && !sameTexture(orig, yarn)) continue;
    // #575/#577: 주재료 가드(이중 확인) — 같은 주재료 계열이 아닌 실·소재 불명 실은 유사실 목록에서 뺀다.
    if (typeof fiberFamilyCompatible === 'function' && !fiberFamilyCompatible(orig, yarn)) continue;
    const key = yarnGroupKey(yarn);
    if (key === origKey) continue;
    const row = quote(yarn,score,{tentative,reasons,relaxed});
    if (!groups.has(key) || row.price < groups.get(key).price) groups.set(key,row);
  }
  const rows = [...groups.values()];
  const byPrice = (a,b)=>a.price-b.price || b.score-a.score;
  rows.sort(byPrice);
  // 게이지 미확인 후보는 가격이 싸도 '최저가' 승자가 될 수 없다(후보 게이지 확인 필요).
  // 게이지 확인 후보가 하나도 없으면 winner 없이 가격순으로만 보여준다.
  const eligible = rows.filter(r => yarnGaugeConfirmed(r.yarn));
  const first = eligible[0] || null;
  const winner = first && Number.isFinite(base.price) && Number.isFinite(first.price)
    ? (base.price <= first.price ? base : first) : null;
  // 가격순에서 winner보다 싼 게이지 미확인 후보가 아래에 깔린 경우(최저가 고정이 실제 최저가가 아님을 표시하는 플래그).
  // winner가 원작실(기준가)이어도, 더 싼 후보의 게이지가 미확인이면 같은 문구를 붙인다.
  const cheaperUnconfirmed = !!(winner && rows[0] && rows[0] !== winner && rows[0].price < winner.price && !yarnGaugeConfirmed(rows[0].yarn));
  if (order==='match') rows.sort((a,b)=>b.score-a.score || byPrice(a,b));
  if (order==='quality') rows.sort((a,b)=>(b.quality??-1)-(a.quality??-1) || byPrice(a,b));
  rows.sort((a,b)=>Number(!Number.isFinite(a.price))-Number(!Number.isFinite(b.price)));
  // 최저가 고정(1순위 이동)은 매칭·퀄리티 정렬에서만 한다. 가격순은 오름차순을 그대로 유지한다.
  if (order!=='price' && winner===first && first) rows.unshift(...rows.splice(rows.indexOf(first),1));
  return {base,rows,winner,cheaperUnconfirmed};
}

// #575/#577 후속(문구 정합성): 가격순은 오름차순을 그대로 유지해 최저가 후보를 1순위로 끌어올리지 않는다.
// 그래서 가격순에서는 '고정' 대신 '게이지 확인 후보 중 최저가'로 표시하고, 매칭률순·퀄리티순(실제 1순위 고정)에서만 '고정' 문구를 쓴다.
function orderLabel(order){ return order==='match'?'매칭률순':order==='quality'?'퀄리티순':'가격순'; }
function winnerNote(order, winner, base, cheaperUnconfirmed){
  const note=order==='price'
    ? (winner===base?'원작실이 최저가':(winner.score<50?'게이지 확인 후보 중 최저가 · 매칭 낮음':'게이지 확인 후보 중 최저가'))
    : (winner.score<50?'최저가 고정 · 매칭 낮음':'최저가 추천 고정');
  return note+(cheaperUnconfirmed?' (게이지 미확인 저가 후보 제외)':'');
}
function noWinnerNote(order){ return order==='price'?'게이지 확인된 후보가 없어 최저가 표시 없음':'게이지 확인된 후보가 없어 최저가 고정 없음'; }
// #575/#577 후속(전체 비교표 원작 가격 안내): 실 상세 요약과 전체 비교표 머리말이 같은 안내를 쓰도록 한 곳에서 정한다.
// 원작 가격을 비교할 수 없으면(판매 중단·원화 판매가 확인 중·길이 확인 중) 후보 유무와 무관하게 원작 가격 상태를 먼저 알린다.
function priceNote(order, ranked, orig){
  const {base,rows,winner,cheaperUnconfirmed}=ranked;
  if(winner) return winnerNote(order,winner,base,cheaperUnconfirmed);
  if(!Number.isFinite(base.price)) return priceIssue(orig || base.yarn);
  if(rows.some(r=>Number.isFinite(r.price))) return noWinnerNote(order);
  return '비교 가능한 대체실 가격 없음';
}

function showRanking(host, orig, meters=0) {
  function paint(order) {
    const {base,rows,winner,cheaperUnconfirmed}=rankedYarns(orig,meters,order);
    const unit=meters?'예상 구매액':'길이 환산 가격순';
    // #558: 유사실 카드에 실 이름 표시 + 배지 한 줄 고정 + 후보 0종 사유 안내.
    const emptyInfo=!rows.length && typeof recEmptyInfo==='function'?recEmptyInfo(orig):null;
    const card=r=>{
      const y=r.yarn;
      const name=yarnDisplayName(y);
      const price=y.isPack?'1볼 가격 확인 중':(y.priceKrw>0?fmt(y.priceKrw)+'원':'가격 확인 필요');
      const per=y.priceKrw>0 && y.weightG>0 && !y.isPack?fmt(Math.round(y.priceKrw*100/y.weightG))+'원':'미확인';
      return `<button class="yr-card${Number.isFinite(r.price)?"":" unavailable"}" data-yarn="${esc(y.id)}" aria-label="${esc(name)} ${price} 100g당 ${per}" title="${esc(name)}">
        ${photoSlotHtml(name,y.fiberGroup,{remote:yarnImageUrl(y)})}
        <span class="yr-name">${esc(name)}</span>
        <strong>${price}</strong><small>100g당 ${per}</small>
        <small class="yr-match"><span>${r===base?'원작실':'매칭 '+r.score+'점'}</span>${winner===r?r.score<50?'<b class="low">최저가 · 매칭 낮음</b>':'<b>최저가 추천</b>':''}</small>
      </button>`;
    };
    const unitText=`${order==='price'?unit:orderLabel(order)}${meters?' · '+fmt(Math.ceil(meters*(1+bufferRate)))+'m · 여유 '+Math.round(bufferRate*100)+'% 포함':''}`;
    const priceLine=rows.length?' · '+priceNote(order,{base,rows,winner,cheaperUnconfirmed},orig):'';
    const emptyHtml=!rows.length
      ? (emptyInfo && emptyInfo.kind==='texture'
        ? `<div class="yr-empty"><strong>같은 질감·소재(${esc(emptyInfo.label)})의 대체실 후보가 없습니다</strong><span>다른 질감의 실은 대체실로 추천하지 않아요. ‘비교하기’를 누른 뒤 ‘＋ 대체실 추가’로 직접 골라 비교해 보세요.</span></div>`
        : emptyInfo && emptyInfo.kind==='unknown_fiber'
        ? `<div class="yr-empty"><strong>원작실의 소재 정보가 확인되지 않아 자동 추천에서 제외했어요</strong><span>소재를 알 수 없는 원작실은 자동 추천하지 않아요. ‘비교하기’를 누른 뒤 ‘＋ 대체실 추가’로 직접 골라 비교해 보세요.</span></div>`
        : emptyInfo && emptyInfo.kind==='fiber'
        ? `<div class="yr-empty"><strong>같은 주재료(${esc(emptyInfo.fiberLabel)})이면서 게이지·굵기가 맞는 대체실 후보가 없습니다</strong><span>다른 소재의 실은 대체실로 자동 추천하지 않아요. ‘비교하기’를 누른 뒤 ‘＋ 대체실 추가’로 직접 골라 비교해 보세요.</span></div>`
        : `<div class="yr-empty"><strong>대체실 후보를 찾지 못했어요</strong><span>원작실의 게이지·1볼 길이·소재 정보가 부족하면 유사실을 계산할 수 없어요. ‘비교하기’를 누른 뒤 ‘＋ 대체실 추가’로 직접 골라 비교해 보세요.</span></div>`)
      : '';
    host.innerHTML=`<div class="yr-head"><strong>유사실 ${rows.length}종</strong><button class="chip" data-pick="${esc(orig.id)}">비교하기</button></div><div class="yr-head">
      <div class="yr-sort">${!rows.some(r=>r.quality!=null)?'<small>품질 데이터 준비 중</small>':''}<select aria-label="유사실 정렬"><option value="price">가격순</option><option value="match">매칭률순</option><option value="quality" ${rows.some(r=>r.quality!=null)?"":"disabled"}>퀄리티순</option></select></div></div>
      <p>${unitText}${priceLine}</p>
      ${emptyHtml}
      <div class="yr-grid">${[base,...rows].map(card).join('')}</div>
      <p>게이지 미확인 시 최대 50점입니다. 뜨기 전에 스와치로 확인해 주세요.</p>`;
    host.comparison={base,rows,winner,order,cheaperUnconfirmed};
    host.compareIds=rows.slice(0,ALT_MAX).map(r=>r.yarn.id);
    const select=host.querySelector('select');
    select.value=order;
    select.onchange=()=>{paint(select.value);host.querySelector('select').focus({preventScroll:true})};
  }
  paint('price');
}

function patternMeters(p,y,i=0) {
  if (p?.gramsByYarn) {
    const grams=p.gramsByYarn[y.id]?.[i];
    return grams>0 && y.lengthM>0 && y.weightG>0 ? grams*y.lengthM/y.weightG : 0;
  }
  if (!p || p.yarnIds?.length!==1 || !y.lengthM) return 0;
  const grams=p.amountPerSizeG?.[i];
  if(grams>0 && y.weightG>0) return grams*y.lengthM/y.weightG;
  return p.ballUnit==='볼' && p.ballsPerSize?.[i]>0 ? p.ballsPerSize[i]*y.lengthM : 0;
}

function priceIssue(y){
  if(yarnStockRank(y))return '원작실 판매 중단';
  if(!y.priceKrw)return '원작실 원화 판매가 확인 중';
  return '원작실 길이 확인 중';
}
const patternIndex=new Map();
function offerText(p){
  const kit=p.offer==='kit'?p:patternIndex.get(p.kitId);
  if(kit?.priceKrw>0)return '실 + 도안 패키지 '+fmt(kit.priceKrw)+'원'+(kit.name.includes('별도')?' · 추가 재료 별도':'');
  const type=p.patternType==='book'||p.category?.includes('도서')?'도서':p.patternType==='pattern'||/PDF|도안 모음/.test(p.name+' '+p.category)?'도안 단품 · 실 별도':'판매가';
  return type+' '+(p.priceKrw>0?fmt(p.priceKrw)+'원':p.priceNote?.match(/€[ 0-9.,]+/)?.[0]||'원본 확인');
}
function patternPreview(p,y) {
  const price=`<strong class="kit-price">${esc(offerText(p))}</strong>${p.kitId&&p.priceKrw?'<small>도안만 구매 '+fmt(p.priceKrw)+'원</small>':''}`;
  if(!y) return price+'<small class="alt-preview">원작실 확인 중</small>';
  const {rows,winner,base}=rankedYarns(y,patternMeters(p,y));
  // #575/#577 보강: 게이지 확인 후보에게만 '최저가 대체실' 표시. 없으면 가격순 첫 후보를 '대체실'로만 보여준다.
  const winnerCand=winner && winner!==base && winner.yarn ? winner : null;
  const alt=winnerCand || rows[0];
  return price+`<small>원작실 · ${esc(yarnDisplayName(y))}${p.yarnIds.length>1?' 외 '+(p.yarnIds.length-1)+'종':''}</small>
    <small class="alt-preview">${!alt?'대체실':winnerCand&&Number.isFinite(alt.price)?'최저가 대체실':'대체실'} · ${alt?esc(yarnDisplayName(alt.yarn))+" · 매칭 "+alt.score+"점":'조건에 맞는 실 없음'}</small>`;
}

function fullComparison({base,rows,winner,order,cheaperUnconfirmed}) {
  const lines=[base,...rows].map(r=>{
    const y=r.yarn;
    const price=y.isPack?'1볼 가격 확인 중':(y.priceKrw>0?fmt(y.priceKrw)+'원':'미확인');
    const unit=y.weightG>0 && y.priceKrw>0 && !y.isPack?fmt(Math.round(100*y.priceKrw/y.weightG))+'원':'미확인';
    const gauge=[y.weightG && y.lengthM?fmt(Math.round(100*y.lengthM/y.weightG))+'m/100g':'',y.gaugeSts10cm?y.gaugeSts10cm+'코/10cm':''].filter(Boolean).join(' · ');
    const name=yarnDisplayName(y);
    // #543: 행 전체 클릭(탭) → 해당 실 상세(details.js yr-dialog). 키보드는 첫 칸 버튼으로 접근한다.
    return `<tr class="all-row${r===base?' is-orig':''}" data-yarn="${esc(y.id)}"><th scope="row"><button type="button" class="all-row-btn" title="${esc(name)} 상세 보기" aria-label="${esc(name)} 상세 보기">${photoSlotHtml(y.name,y.fiberGroup,{remote:yarnImageUrl(y)})}${r===base?'<b>원작실(고정)</b><br>':''}${esc(name)}</button></th><td>${price}</td><td>${unit}</td><td>${y.lengthM>0&&y.priceKrw>0&&!y.isPack?fmt(Math.round(y.priceKrw*100/y.lengthM))+"원":esc(priceIssue(y).replace("원작실 ",""))}</td><td>${esc(y.fiber||'미확인')}</td><td>${esc(gauge||'미확인')}</td><td>${r===base?'기준':r.score+'점'}${winner===r?r.score<50?'<br>최저가 · 매칭 낮음':'<br>최저가 추천':''}</td><td>${esc(yarnSellerLabel(y))}</td></tr>`;
  });
  // #558: 후보 0종이면 표 머리말에도 같은 질감·소재 후보가 없다는 이유를 적는다.
  let subline = `${orderLabel(order)} · ${base.balls?'필요량 구매액':'100m당 가격'} 기준${rows.length?' · '+priceNote(order,{base,rows,winner,cheaperUnconfirmed},base.yarn):''}`;
  if (!rows.length) {
    const info = typeof recEmptyInfo === 'function' ? recEmptyInfo(base.yarn) : null;
    subline = info && info.kind === 'texture'
      ? `같은 질감·소재(${esc(info.label)})의 대체실 후보가 없습니다 — 다른 질감의 실은 추천하지 않아요.`
      : info && info.kind === 'unknown_fiber'
      ? '원작실의 소재 정보가 확인되지 않아 자동 추천에서 제외했어요 — 소재를 알 수 없는 원작실은 자동 추천하지 않아요.'
      : info && info.kind === 'fiber'
      ? `같은 주재료(${esc(info.fiberLabel)})이면서 게이지·굵기가 맞는 대체실 후보가 없습니다 — 다른 소재의 실은 자동 추천하지 않아요.`
      : '원작실의 게이지·1볼 길이·소재 정보가 부족해 유사실을 계산하지 못했어요.';
  }
  return `<h3>전체 추천실 비교 · ${rows.length}종</h3><p>${subline}</p><div class="all-scroll" tabindex="0"><table><thead><tr>${['사진 · 실명','가격','100g당','100m당','소재','굵기 · 게이지','매칭','판매처'].map(t=>'<th>'+t+'</th>').join('')}</tr></thead><tbody>${lines.join('')}</tbody></table></div><h3>선택 실 상세 비교</h3>`;
}

// #543: 헤더(thead) 높이를 측정해 원작실(고정) 행이 바로 아래에 붙어 고정되도록 CSS 변수를 맞춘다.
function syncAllCompareSticky() {
  const host=document.getElementById('allCompare');
  const sc=host&&host.querySelector('.all-scroll');
  const head=sc&&sc.querySelector('thead tr');
  if(!sc||!head) return;
  const h=head.getBoundingClientRect().height;
  if(h>0) sc.style.setProperty('--all-head-h', h.toFixed(2)+'px');
}
if(typeof window!=='undefined'){
  window.addEventListener('resize',()=>requestAnimationFrame(syncAllCompareSticky));
  if(document.fonts&&document.fonts.ready) document.fonts.ready.then(syncAllCompareSticky);
}
