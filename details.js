function installDetails(items,manual) {
  const dlg=document.createElement('dialog');
  dlg.className='yr-dialog';
  dlg.setAttribute('aria-label','실과 도안 상세');
  document.body.append(dlg);
  const byId=new Map(items.map(y=>[y.id,y]));
  let stack=[];
  function open(ys,p=null,index=0,size=0) {
    if(!ys.length){
      const spec=[p.needleMm && '바늘 '+p.needleMm+'mm',
        p.gaugeSts10cm && '10cm당 '+p.gaugeSts10cm+'코'].filter(Boolean);
      const amounts=p.amountPerSizeG?.length?p.amountPerSizeG:p.ballsPerSize;
      const unit=p.amountPerSizeG?.length?'g':p.ballUnit;
      const url=safeExternalUrl(p);
      dlg.innerHTML=`<div class="yr-head"><strong>도안 상세</strong><button class="chip" data-close>닫기</button></div>
        <h2>${esc(p.nameClean||p.name)}</h2>
        <p>${esc(spec.join(' · '))}</p>
        ${amounts?.length && unit?'<p>소요량'+(amounts.length>1?' (도안 사이즈 순)':'')+'<br>'+esc(amounts.map(a=>a>0?a+unit:'–').join(' · '))+'</p>':''}
        <h3>사용실 정보 확인 중</h3>
        <p>원작실이 확인되면 대체실과 예상 비용을 비교할 수 있어요.</p>
        ${url?'<p><a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">원본 도안 보기 ↗</a></p>':''}
        <button class="chip" data-edit>도안 정보 보완하기</button>`;
      dlg.onclick=e=>{
        if(e.target.closest('[data-close]'))dlg.close();
        if(e.target.closest('[data-edit]')){dlg.close();manual(p)}
      };
      dlg.showModal();
      dlg.scrollTop=0;
      return;
    }
    const y=ys[index];
    const n=Math.max(p?.amountPerSizeG?.length||0,p?.ballsPerSize?.length||0);
    let meters=patternMeters(p,y,size);
    const specs=[y.weightG && y.weightG+'g',y.lengthM && y.lengthM+'m',y.fiber,
      y.needleMm && '바늘 '+y.needleMm+'mm', y.gaugeSts10cm && '10cm당 '+y.gaugeSts10cm+'코',
      y.priceKrw && fmt(y.priceKrw)+'원',y.retailer,yarnStockLabel(y)].filter(Boolean);
    dlg.innerHTML=`<div class="yr-head"><strong>${p?'도안':'실'} 상세</strong><button class="chip" data-close>${stack.length?'뒤로':'닫기'}</button></div>
      ${p?'<h2>'+esc(p.nameClean||p.name)+'</h2>':''}
      ${ys.length>1?'<select aria-label="원작실" data-original>'+ys.map((a,i)=>`<option value="${i}">${esc(yarnDisplayName(a))}</option>`).join('')+'</select>':''}
      <h3>${esc(yarnDisplayName(y))}</h3>
      <p>${esc(specs.join(' · '))}</p>
      ${p && !meters?'<p>소요량을 입력하기 전에는 100m 기준으로 비교해요.</p><label>선택 사이즈에 필요한 길이(m) <input type="number" min="1" step="any" placeholder="예: 250" data-meters></label><p>여유분을 제외한 길이를 입력하세요.</p>':''}
      ${n>1 && ys.length===1?'<select aria-label="도안 사이즈" data-size>'+Array.from({length:n},(_,i)=>`<option value="${i}">도안 순서 ${i+1} · ${p.amountPerSizeG?.[i]?p.amountPerSizeG[i]+'g':(p.ballsPerSize?.[i]||'–')+esc(p.ballUnit||'')}</option>`).join('')+'</select>':''}
      ${p?'<button class="chip" data-edit>도안 정보 보완</button>':''}
      <section class="yr"></section>`;
    showRanking(dlg.querySelector('.yr'),y,meters);
    const input=dlg.querySelector('[data-meters]');
    if(input)input.oninput=()=>{
      meters=input.validity.valid && input.valueAsNumber>0 ? input.valueAsNumber : 0;
      showRanking(dlg.querySelector('.yr'),y,meters);
    };
    for(const [key,value] of [['original',index],['size',size]]){
      const s=dlg.querySelector('[data-'+key+']');
      if(s){s.value=value;s.onchange=()=>open(ys,p,key==='original'?+s.value:index,key==='size'?+s.value:0)}
    }
    dlg.onclick=e=>{
      if(e.target.closest('[data-close]')){if(stack.length)stack.pop()();else dlg.close()}
      if(e.target.closest('[data-edit]')){dlg.close();manual(p)}
      if(e.target.closest('[data-pick]')){
        e.stopPropagation();dlg.close();location.hash='compare';
        const panel=dlg.querySelector('.yr');
        const ids=panel.compareIds;
        document.getElementById('allCompare').innerHTML=fullComparison(panel.comparison);
        altList=ids.map(yarnId=>({key:'db:'+yarnId,kind:'db',yarnId}));
        applyOrigYarn(meters?{...y,patternTotalM:meters}:y,false);
        requestAnimationFrame(()=>document.getElementById("allCompare").scrollIntoView());
      }
      if(e.target.closest('[data-yarn]')){
        const order=dlg.querySelector('.yr select').value,top=dlg.scrollTop,grid=dlg.querySelector('.yr-grid').scrollTop;
        stack.push(()=>{
        open(ys,p,index,size);
        const restored=dlg.querySelector('[data-meters]');
        if(restored && meters){restored.value=meters;restored.oninput()}
        const sort=dlg.querySelector('.yr select');
        sort.value=order;sort.onchange();
        dlg.scrollTop=top;dlg.querySelector('.yr-grid').scrollTop=grid;
        });
      }
    };
    if(!dlg.open)dlg.showModal();
    dlg.scrollTop=0;
    dlg.querySelector('[data-close]').focus();
  }
  document.addEventListener('click',e=>{
    if(e.target.closest('[data-pick]'))return;
    const hit=e.target.closest('[data-yarn]');
    if(!hit)return;
    const y=byId.get(hit.dataset.yarn);
    if(y){if(!dlg.open)stack=[];open([y])}
  });
  window.addEventListener('hashchange',()=>dlg.close());
  return p=>{stack=[];open((p.yarnIds||[]).map(id=>byId.get(id)).filter(Boolean),p)};
}
