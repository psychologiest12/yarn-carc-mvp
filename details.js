function expandPlyOptions(rows){
  return rows.flatMap(y=>{
    if(!y.plyOptions)return [y];
    const {plyOptions,...common}=y;
    return plyOptions.map(o=>({...common,...o,parentId:y.id,name:y.name+' '+o.ply+'합'}));
  });
}
function scarfAd(p){
  if(!p?.name.includes('목도리')) return '';
  return `<aside id="scarf-ad" style="margin-top:20px;padding:16px;background:#f6f3ed;color:#372e25;border-radius:14px;font-size:14px;line-height:1.6">
    <strong>실타기 · 제휴 광고</strong>
    <p>이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.</p>
    <p>위 도안의 원작실과 별개인 상품입니다.</p>
    <a href="https://link.coupang.com/a/jOgHiSYCPY" target="_blank" rel="sponsored noopener noreferrer" style="display:inline-block;background:#394f41;color:white;padding:10px 14px;border-radius:10px">쿠팡에서 핸즈온 목도리 상품 보기 ↗</a>
  </aside>`;
}
function chooseColor(y,c){
  if(!c||!y.colors?.includes(c))return y;
  const v=y.colorOptions?.find(o=>o.color===c);
  return {...y,selectedColor:c,...(v&&Object.hasOwn(v,'priceKrw')?{priceKrw:v.priceKrw}:{}),...(v?.stockStatus?{stockStatus:v.stockStatus}:{})};
}
function originalPhoto(y){
  const src=y && y.retailer==='솜솜뜨개' && yarnImageUrl(y);
  return src ? `<img class="original-photo" src="${esc(src)}" alt="${esc(y.name)} 대표 사진" referrerpolicy="no-referrer" style="display:block;width:100%;height:180px;object-fit:contain;margin:10px auto" onerror="this.remove()">` : '';
}
// #808: 실 상세 색상 선택기 — <select> 대신 색상 칩 그리드. colorOptions의 swatchUrl(실제 확인한 색상별 스와치 이미지)·hex(판매처 옵션에서 확인한 색상값)만 쓰고, 없으면 텍스트 칩으로 둔다. 추측 이미지·임의 hex 금지.
function colorDetails(y){
  const colors=Array.isArray(y.colors)?y.colors.filter(c=>typeof c==='string'&&c.trim()):[];
  if(!colors.length)return '';
  const opts=Array.isArray(y.colorOptions)?y.colorOptions:[];
  const byColor=new Map(opts.filter(o=>o&&typeof o.color==='string').map(o=>[o.color,o]));
  const selected=colors.includes(y.selectedColor)?y.selectedColor:'';
  const chip=c=>{
    const o=byColor.get(c)||{};
    const img=typeof o.swatchUrl==='string'&&/^https:\/\//i.test(o.swatchUrl)?o.swatchUrl:'';
    const hex=typeof o.hex==='string'&&/^#[0-9a-f]{6}$/i.test(o.hex)?o.hex:'';
    const on=c===selected;
    const media=img
      ?'<span class="color-swatch"><img src="'+esc(img)+'" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"></span>'
      :hex?'<span class="color-swatch color-swatch--hex" style="background-color:'+esc(hex)+'" aria-hidden="true"></span>':'';
    return '<button type="button" class="color-chip'+(img?' has-img':hex?' has-hex':' is-text')+'" data-color-chip="'+esc(c)+'" aria-pressed="'+on+'" title="'+esc(c)+'">'+media+'<span class="color-chip-name">'+esc(c)+'</span></button>';
  };
  return '<div class="color-picker" role="group" aria-label="색상 선택 ('+colors.length+'종)">'
    +'<div class="color-head"><span class="color-count">색상 <b>'+colors.length+'</b>종</span>'
    +(selected?'<span class="color-picked" data-color-picked><span aria-hidden="true">✓</span> '+esc(selected)+'</span>':'')
    +'</div><div class="color-grid">'+colors.map(chip).join('')+'</div></div>';
}
// #802: 실 상세 팝업에 판매처(사이트) 링크. source(판매처 URL)가 없으면 referenceUrl을 참고 페이지로 보여 주고, 둘 다 없으면 숨긴다.
function yarnSiteLink(y){
  const seller=safeExternalUrl(y);
  const ref=seller?'':(y.referenceUrl?safeExternalUrl({sourceUrl:y.referenceUrl}):'');
  const href=seller||ref;
  if(!href)return '';
  return `<div class="detail-link-row yr-site-row"><a class="m-btn-link" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${seller?'사이트 방문하기':'참고 페이지 보기'} ↗</a></div>`;
}
// #802: 실 상세 스펙 줄의 게이지 문구. gaugeNote → 10cm 코수 → gaugeSamples 순으로 보여 준다.
function gaugeSpec(y){
  if(y.gaugeNote)return '참고 게이지 '+y.gaugeNote;
  if(y.gaugeSts10cm)return '10cm당 '+y.gaugeSts10cm+'코';
  const s=Array.isArray(y.gaugeSamples)?y.gaugeSamples.filter(a=>Array.isArray(a)&&a.length>=3):[];
  return s.length?'참고 게이지 '+s.map(a=>[a[0]&&a[0]+'mm',a[1]+'코',a[2]+'단'].filter(Boolean).join(' ')).join(' / '):'';
}
function installDetails(items,manual) {
  const dlg=document.createElement('dialog');
  dlg.className='yr-dialog';
  dlg.setAttribute('aria-label','실과 도안 상세');
  document.body.append(dlg);
  const byId=new Map(items.map(y=>[y.id,y]));
  let stack=[];
  let keepScroll=null;
  // #814/#816: 좌측 정보 열의 스크롤 요소 — 도안 상세는 .yr-info-col, 실 상세는 .yr-info가 독립 스크롤한다.
  const leftScroller=()=>dlg.querySelector('.yr-info-col')||(dlg.classList.contains('yr-dialog--yarn')?dlg.querySelector('.yr-info'):null);
  // #808: 색상 스와치 이미지 로드 실패 시 빈 프레임을 남기지 않고 텍스트 칩으로 자동 fallback.
  dlg.addEventListener('error',e=>{
    const t=e.target;
    if(t&&t.tagName==='IMG'&&t.parentNode&&t.parentNode.classList&&t.parentNode.classList.contains('color-swatch')){
      t.parentNode.classList.add('is-fallback');
      t.remove();
    }
  },true);
  function open(ys,p=null,index=0,size=0,color='') {
    if(!ys.length){
      dlg.classList.remove('yr-dialog--yarn','yr-dialog--pattern');
      dlg.innerHTML=`<div class="yr-head"><strong>도안 상세</strong><button class="chip" data-close>닫기</button></div>
        ${patternInfo(p)}
        <h3>사용실 정보 확인 중</h3>
        <p>원작실이 확인되면 대체실과 예상 비용을 비교할 수 있어요.</p>
        <button class="chip" data-edit>도안 정보 보완하기</button>${scarfAd(p)}`;
      dlg.onclick=e=>{
        if(e.target.closest('[data-close]'))dlg.close();
      if(e.target.closest('[data-edit]')){dlg.close();manual(p)}
      };
      dlg.showModal();
      dlg.scrollTop=0;
      return;
    }
    const y=chooseColor(ys[index],color);
    const parent=y.parentId?byId.get(y.parentId):y.plyOptions?y:null;
    const chips=parent&&!p?'<div role="group" aria-label="합수 선택">'+parent.plyOptions.map(o=>
      '<button type="button" class="chip'+(o.id===y.id?' active':'')+'" aria-pressed="'+(o.id===y.id)+'" data-ply="'+esc(o.id)+'">'+o.ply+'합</button>').join(' ')+'</div><small>'+esc(parent.plyNote)+'</small>':'';
    if(y.plyOptions){
      dlg.classList.add('yr-dialog--yarn');dlg.classList.remove('yr-dialog--pattern');
      dlg.innerHTML='<div class="yr-head"><strong>실 상세</strong><button class="chip" data-close>닫기</button></div><h3>'+esc(yarnDisplayName(y))+'</h3><p>비교할 합수를 선택하세요.</p>'+chips;
      dlg.onclick=e=>{
        if(e.target.closest('[data-close]'))dlg.close();
        const chip=e.target.closest('[data-ply]');
        if(chip)open([byId.get(chip.dataset.ply)]);
      };
      if(!dlg.open)dlg.showModal();
      return;
    }
    const amounts=p?.gramsByYarn?.[y.id] || p?.amountPerSizeG;
    const n=Math.max(amounts?.length||0,p?.ballsPerSize?.length||0);
    let meters=patternMeters(p,y,size);
    const sizeLabels=patternSizeLabels(p,n);
    const specs=[y.weightG && y.weightG+'g',y.lengthM && y.lengthM+'m',y.fiber,
      y.needleMm && '바늘 '+y.needleMm+'mm', gaugeSpec(y),
      y.isPack ? '1볼 가격 확인 중' : (y.priceKrw && fmt(y.priceKrw)+'원'),y.retailer,yarnStockLabel(y)].filter(Boolean);
    const yarnMode=!p;
    dlg.classList.toggle('yr-dialog--yarn',yarnMode);
    dlg.classList.toggle('yr-dialog--pattern',!yarnMode);
    // #814: 도안 상세도 PC(≥1024px)에서 실 상세처럼 가로 2열로 펼칠 수 있게, 도안 정보·원작실 정보를 왼쪽 열(.yr-info-col)로 묶는다. 모바일에서는 일반 블록으로 흐른다.
    const colOpen=yarnMode?'':'<div class="yr-info-col">',colClose=yarnMode?'':'</div>';
    dlg.innerHTML=`<div class="yr-head"><strong>${p?'도안':'실'} 상세</strong><button class="chip" data-close>${stack.length?'뒤로':'닫기'}</button></div>
      <div class="yr-body${yarnMode?' yr-body--yarn':' yr-body--pattern'}">
      ${colOpen}
      ${p?patternInfo(p):''}
      ${ys.length>1?'<select aria-label="원작실" data-original>'+ys.map((a,i)=>`<option value="${i}">${esc(yarnDisplayName(a))}</option>`).join('')+'</select>':''}
      <div class="yr-info">
      <h3>${p?'원작실 · ':''}${esc(yarnDisplayName(y))}</h3>
      ${originalPhoto(y)}${chips}<p>${esc(specs.join(' · '))}</p>
      ${colorDetails(y)}
      ${yarnSiteLink(y)}
      ${p && !meters?'<p>필요 길이를 알면 실 구매액을 계산할 수 있어요.</p><label>선택 사이즈에 필요한 길이(m) <input type="number" min="1" step="any" placeholder="예: 250" data-meters></label><p>여유분을 제외한 길이를 입력하세요.</p>':''}
      ${n>1 && (ys.length===1 || p?.gramsByYarn?.[y.id])?'<select aria-label="도안 사이즈" data-size>'+Array.from({length:n},(_,i)=>{const amt=amounts?.[i]?amounts[i]+'g':(p.ballsPerSize?.[i]||'–')+esc(p.ballUnit||'');return `<option value="${i}">${sizeLabels?esc(sizeLabels[i])+' · ':'도안 순서 '+(i+1)+' · '}${amt}</option>`;}).join('')+'</select>':''}
      ${p?'<button class="chip" data-edit>도안 정보 보완</button>':''}
      </div>
      ${colClose}
      <div class="yr-results"><section class="yr"></section></div>
      ${scarfAd(p)}
      </div>`;
    showRanking(dlg.querySelector('.yr'),y,meters);
    const input=dlg.querySelector('[data-meters]');
    if(input)input.oninput=()=>{
      meters=input.validity.valid && input.valueAsNumber>0 ? input.valueAsNumber : 0;
      showRanking(dlg.querySelector('.yr'),y,meters);
    };
    for(const [key,value] of [['original',index],['size',size]]){
      const s=dlg.querySelector('[data-'+key+']');
      if(s){s.value=value;s.onchange=()=>open(ys,p,key==='original'?+s.value:index,key==='size'?+s.value:0,key==='size'?color:'')}
    }
    dlg.onclick=e=>{
      if(e.target.closest('[data-close]')){if(stack.length)stack.pop()();else dlg.close()}
      // #808: 색상 칩 선택 — 같은 팝업을 선택 색상으로 다시 그리고, 스크롤 위치(팝업·칩 그리드)는 그대로 유지한다.
      const colorChip=e.target.closest('[data-color-chip]');
      if(colorChip){
        if(colorChip.getAttribute('aria-pressed')==='true')return;
        const grid=dlg.querySelector('.color-grid');
        const col=leftScroller();
        keepScroll={top:dlg.scrollTop,grid:grid?grid.scrollTop:0,col:col?col.scrollTop:0};
        open(ys,p,index,size,colorChip.dataset.colorChip);
        const field=dlg.querySelector('[data-meters]');
        if(field&&meters){field.value=meters;field.oninput()}
        return;
      }
      const option=e.target.closest('[data-ply]');
      if(option){open([byId.get(option.dataset.ply)]);return;}
      if(e.target.closest('[data-edit]')){dlg.close();manual(p)}
      if(e.target.closest('[data-pick]')){
        e.stopPropagation();dlg.close();location.hash='compare';
        const panel=dlg.querySelector('.yr');
        const ids=panel.compareIds;
        document.getElementById('allCompare').innerHTML=fullComparison(panel.comparison);
        syncAllCompareSticky();requestAnimationFrame(()=>requestAnimationFrame(syncAllCompareSticky));
        altList=ids.map(yarnId=>({key:'db:'+yarnId,kind:'db',yarnId}));
        applyOrigYarn(meters?{...y,patternTotalM:meters}:y,false);
        requestAnimationFrame(()=>document.getElementById("allCompare").scrollIntoView());
      }
      if(e.target.closest('[data-yarn]')){
        const order=dlg.querySelector('.yr select').value,top=dlg.scrollTop,grid=dlg.querySelector('.yr-grid').scrollTop;
        const col=leftScroller(),colTop=col?col.scrollTop:0;
        stack.push(()=>{
        open(ys,p,index,size,color);
        const restored=dlg.querySelector('[data-meters]');
        if(restored && meters){restored.value=meters;restored.oninput()}
        const sort=dlg.querySelector('.yr select');
        sort.value=order;sort.onchange();
        dlg.scrollTop=top;dlg.querySelector('.yr-grid').scrollTop=grid;
        const col=leftScroller();
        if(col)col.scrollTop=colTop;
        });
      }
    };
    if(!dlg.open)dlg.showModal();
    dlg.querySelector('[data-close]').focus({preventScroll:true});
    if(keepScroll){
      dlg.scrollTop=keepScroll.top;
      const grid=dlg.querySelector('.color-grid');
      if(grid)grid.scrollTop=keepScroll.grid;
      const col=leftScroller();
      if(col)col.scrollTop=keepScroll.col||0;
      keepScroll=null;
    }else dlg.scrollTop=0;
  }
  document.addEventListener('click',e=>{
    if(e.target.closest('[data-pick]'))return;
    const hit=e.target.closest('[data-yarn]');
    if(!hit)return;
    const y=byId.get(hit.dataset.yarn);
    if(y){if(!dlg.open)stack=[];open([y])}
  });
  window.addEventListener('hashchange',()=>dlg.close());
  const openPattern=p=>{stack=[];open((p.yarnIds||[]).map(id=>byId.get(id)).filter(y=>y&&!y.plyOptions),p)};
  // #816: 비교 화면의 '자세히 보기'에서도 검색에서 여는 것과 같은 '실 상세'(통합 뷰)를 연다. 등록 실 id를 받는다.
  openPattern.openYarn=id=>{const y=byId.get(id);if(!y)return false;stack=[];open([y]);return true};
  return openPattern;
}

// #573/#574 보강: 도안 사이즈 선택 라벨. patterns.json의 sizeLabels 우선, 없으면 patterns/kit의 specFacts '사이즈'(예: "XS (S) M (L) XL (2XL) 3XL")를 파싱한다.
// 토큰 수가 소요량 배열 길이와 정확히 같은 경우에만 적용하고, 맞지 않으면 기존처럼 '도안 순서 N'을 보여준다.
function patternSizeLabels(p,n){
  if(!p||!(n>1))return null;
  if(Array.isArray(p.sizeLabels)&&p.sizeLabels.length===n)return p.sizeLabels;
  const kit=p.kitId&&typeof patternIndex!=='undefined'?patternIndex.get(p.kitId):null;
  const facts={...(kit&&kit.specFacts),...(p.specFacts)};
  const raw=facts['사이즈'];
  if(typeof raw!=='string'||!raw.trim()||raw.length>40||/cm|mm|~/.test(raw))return null;
  const toks=raw.replace(/[()]/g,' ').split(/[\s,\/]+/).filter(Boolean);
  if(toks.length!==n||!toks.every(t=>/^[A-Za-z0-9+.\-]+$/.test(t)))return null;
  return toks;
}

function patternInfo(p){
  const kit=patternIndex.get(p.kitId);
  const facts={...kit?.specFacts,...p.specFacts};
  const add=(k,v)=>{if(v&&!facts[k])facts[k]=v};
  add('판매처',p.retailer||p.source);
  if(kit&&p.priceKrw)add('도안만 구매',fmt(p.priceKrw)+'원');
  if(!Object.keys(facts).some(k=>k.includes('바늘'))&&p.needleMm)add('바늘',p.needleMm+'mm');
  if(p.gaugeSts10cm)add('게이지',[p.gaugeSts10cm+'코',p.gaugeRows10cm&&p.gaugeRows10cm+'단',p.gaugeTechnique,p.gaugeNeedleMm&&p.gaugeNeedleMm+'mm'].filter(Boolean).join(' · '));
  for(const [key,values,unit] of [['소요 중량',p.amountPerSizeG,'g'],['소요 수량',p.ballsPerSize,p.ballUnit],['길이',p.lengthPerSizeCm,'cm'],['착용 사이즈',p.sizesWorn,'']]){
    if(key.startsWith('소요') && Object.keys(facts).some(t=>t.includes('소요량')))continue;
    if(Array.isArray(values)&&values.length&&unit!=null)add(key,values.map(v=>v?v+unit:'–').join(' / '));
  }
  add('완성 치수',typeof p.finishedDimensions==='string'?p.finishedDimensions:null);
  if(p.lengthCm)add('길이',p.lengthCm+'cm');
  const link=(x,label)=>safeExternalUrl(x)?`<a href="${esc(safeExternalUrl(x))}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`:'';
  if(!Object.keys(facts).some(k=>k.includes('사이즈'))&&p.sizeCount>1)add('사이즈 수',p.sizeCount+'개');
  const img=safeExternalUrl({sourceUrl:p.imageUrl||kit?.imageUrl});
  return `<h2>${esc(p.nameClean||p.name)}</h2><strong class="kit-price">${esc(offerText(p))}</strong>
    <p>${link(p,'원본 보기')} ${kit?link(kit,'패키지 보기'):''}</p>
    ${img?photoSlotHtml(p.nameClean||p.name,'',{remote:img}):''}
    <dl class="pattern-facts">${Object.entries(facts).map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`;
}
