'use strict';

// 화면용 데이터는 기존 계좌 및 실시간 가격 저장소와 분리한다.
function installServices() {
  const cacheKey = 'hero_services_v1';
  const data = Object.assign({
    stars:['AAPL','NVDA','MSFT'], saved:[], orders:[], fx:[], likes:[], posts:[], claims:[],
    alerts:[], triggered:[], journal:{}, comments:{}
  }, store.get(cacheKey,{}));
  const persist = () => store.set(cacheKey, data);
  const state = {
    etf:0, peer:1, sort:0, overseas:0, side:0, currency:0, fxWay:0, flow:0,
    sortFlow:0, screen:0, community:0, funds:0, bonds:0, irr:0
  };
  const tabGroups = [
    ['ETF 현재가','ETF 순위','ETF 비교'], ['해외 관심종목','해외 현재가','해외 주문'],
    ['투자자별 매매','조건검색','투자일지'], ['펀드 찾기','내 펀드','국내채권','해외채권','내 채권'],
    ['ISA 소개','ISA 현황'], ['연금 현황','연금 상품','IRP 소개','IRP 현황'],
    ['환율 조회','환전 신청'], ['공지사항','자주 묻는 질문'],
    ['커뮤니티','혜택','알림'], ['시황 브리핑','시장 동향']
  ];
  const viewsByName = {};
  const page = (name, settings={}) => {
    Object.assign(state,settings);
    go('service',{name});
  };
  const act = (key,label,i=0,extra='') => `<button type="button" data-a="${key}" data-i="${esc(i)}" ${extra}>${label}</button>`;
  const link = (title,label=title) => act('service',label,title,'class="jump"');
  const row = (k,v,css='') => `<div class="entry"><span>${k}</span><b class="${css}">${v}</b></div>`;
  const panel = (title,body,right='') => `<section class="box-card">${title?`<header><h3>${title}</h3>${right}</header>`:''}${body}</section>`;
  const hint = text => `<p class="caption">${text}</p>`;
  const sample = '<small class="stamp">샘플 데이터</small>';
  const summary = (text,value,detail='') => `<div class="figure"><small>${text}</small><strong>${value}</strong>${detail}</div>`;
  const chips = (k,items) => `<div class="svc-options hs" data-keep="opt-${k}">${items.map((v,i)=>act('choose',v,i,`data-k="${k}" aria-pressed="${state[k]===i}"`)).join('')}</div>`;
  const chooser = (k,options) => `<select data-pick="${k}" aria-label="항목 선택">${options.map((n,i)=>`<option value="${i}" ${i===state[k]?'selected':''}>${esc(n)}</option>`).join('')}</select>`;
  const main = (key,text,i=0,kind='') => act(key,text,i,`class="cta ${kind}"`);
  const empty = (txt,control) => `<div class="no-rows">${txt}${control}</div>`;
  const rate = n => `<b class="${cls(n)}">${pct(n)}</b>`;
  const fold = (title,body,open=false) => `<details ${open?'open':''}><summary>${title}</summary><div>${body}</div></details>`;
  const time = () => new Date().toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});
  const pencil = (id,label,init='') => `<textarea id="${id}" maxlength="500" rows="3" placeholder="${label}">${esc(init)}</textarea>`;
  const saved = msg => {persist();draw();toast(msg);};
  const line = (series,up=true) => {
    const a=Math.min(...series),d=Math.max(...series)-a || 1;
    const pts=series.map((v,i)=> (4+i*292/(series.length-1)).toFixed(1)+','+(82-72*(v-a)/d).toFixed(1)).join(' ');
    return `<svg class="svc-line ${up?'up':'dn'}" viewBox="0 0 300 96" aria-hidden="true">
      <path d="M0 10H300M0 46H300M0 82H300" stroke="#e8e7ed" stroke-dasharray="3 3"/>
      <polygon points="4,90 ${pts} 296,90" fill="currentColor" opacity=".06"/>
      <polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  };

  SCREENS.service = () => {
    const name=cur().name, group=tabGroups.find(g=>g.includes(name));
    return `<header class="bhd"><div class="r"><button data-a="back" aria-label="뒤로">${I.arrow}</button>
      <div class="hs svc-tabs" data-keep="svc${group[0]}">${group.map(t=>act('service',t,t,`class="${name===t?'on':''}"`)).join('')}</div>
      <button data-a="menu" aria-label="메뉴">${I.more}</button></div></header>
      <div class="scroll service" data-keep="svc-${name}">${viewsByName[name]()}</div>${foot('')}`;
  };
  Object.assign(A,{
    service:d=>page(d.i), choose:d=>{state[d.k]=+d.i;draw();},
    saveItem:d=>{const k=d.i;data.saved=data.saved.includes(k)?data.saved.filter(x=>x!==k):data.saved.concat(k); saved(data.saved.includes(k)?'관심 상품에 저장했습니다':'관심 상품에서 뺐습니다');}
  });
  document.addEventListener('change',e=>{
    const k=e.target.dataset.pick;
    if(!k) return;
    const prev=state[k];state[k]=+e.target.value;
    if((k==='peer'||k==='etf') && state.peer===state.etf) state[k==='peer'?'etf':'peer']=prev;
    draw();
  });
  const etfs=[
    ['한빛 200',36420,1.24,'국내 대형주',0.15,3518240,[35350,35200,35530,35420,35890,36200,35900,36120,36420]],
    ['가람 미국테크100',21760,2.31,'미국 기술주',0.09,1784320,[20400,20760,20600,21100,20900,20700,21200,21490,21760]],
    ['누리 단기채권',105285,0.03,'단기 채권',0.12,685200,[105130,105155,105151,105177,105210,105225,105240,105254,105285]],
    ['하늘 반도체',15940,-1.72,'국내 반도체',0.28,2256120,[16600,16500,16200,16400,16280,16110,15800,16050,15940]],
    ['다온 배당성장',12980,0.62,'배당주',0.19,452992,[12540,12600,12730,12670,12800,12850,12830,12910,12980]]
  ];
  const bookmark = k => act('saveItem',data.saved.includes(k)?I.starOn:I.star,k,`class="bookmark" aria-label="관심 상품" aria-pressed="${data.saved.includes(k)}"`);
  viewsByName['ETF 현재가']=()=>{
    const [n,p,r,g,fee,vol,curve]=etfs[state.etf];
    return panel('ETF 현재가',chooser('etf',etfs.map(a=>a[0]))+summary(g,F(p)+'원',rate(r))+line(curve,r>=0)+row('거래량',F(vol)+'주')+row('연간 보수',fee.toFixed(2)+'%')+link('ETF 비교','다른 ETF와 비교하기'),sample)
      +panel('관심 ETF',etfs.map(([name],i)=>`<div class="pick-row">${act('pickEtf',name,i)}${bookmark(name)}</div>`).join(''),`<small>${etfs.filter(([name])=>data.saved.includes(name)).length}개 저장</small>`);
  };
  viewsByName['ETF 순위']=()=>panel('ETF 순위',chips('sort',['거래량순','상승률순','낮은 보수순'])+etfs.map((a,i)=>({a,i})).sort((a,b)=>[b.a[5]-a.a[5],b.a[2]-a.a[2],a.a[4]-b.a[4]][state.sort]).map(({a,i},n)=>act('pickEtf',`<em>${n+1}</em><span>${a[0]}<small>${F(a[1])}원</small></span><b>${[F(a[5])+'주',rate(a[2]),a[4]+'%'][state.sort]}</b>`,i,'class="rank-item"')).join(''),sample);
  viewsByName['ETF 비교']=()=>{
    const a=etfs[state.etf], b=etfs[state.peer];
    return panel('ETF 비교',`<div class="duo">${['etf','peer'].map(k=>chooser(k,etfs.map(e=>e[0]))).join('')}</div>
      <div class="duo">${[a,b].map(x=>line(x[6],x[2]>0)).join('')}</div>
      ${['현재가','등락률','투자 대상','연간 보수','거래량'].map((label,i)=>`<div class="cmp"><span>${label}</span>${[a,b].map(x=>`<b>${[F(x[1]),rate(x[2]),x[3],x[4]+'%',F(x[5])][i]}</b>`).join('')}</div>`).join('')}`+link('ETF 현재가','첫 번째 ETF 상세보기'),sample);
  };
  A.pickEtf=d=>page('ETF 현재가',{etf:+d.i,peer:state.peer===+d.i?state.etf:state.peer});

  const us = [
    ['AAPL','애플',227.21,0.85,[222,224,223,225,224,226,227.21]],
    ['NVDA','엔비디아',148.16,2.36,[141,144,142,146,144,145,148.16]],
    ['MSFT','마이크로소프트',412.85,-0.72,[419,417,420,415,413,414,412.85]],
    ['TSLA','테슬라',287.32,-1.15,[298,294,296,290,286,289,287.32]],
    ['AMZN','아마존',192.57,1.09,[187,186,189,188,191,190,192.57]]
  ];
  const usd=n=>'$'+F2(n);
  const tickerSelect=()=>{
    const [code,name]=us[state.overseas];
    return `<div class="symbol-select">${av({code,name})}${chooser('overseas',us.map(([tick,name])=>tick+' · '+name))}</div>`;
  };
  const foreignRow=(t,i)=>`<div class="pick-row">${act('foreign',`${assetName(t[0],t[1],t[0])}<span>${usd(t[2])}<small>${rate(t[3])}</small></span>`,i)}${act('usStar',data.stars.includes(t[0])?I.starOn:I.star,i,'class="bookmark" aria-label="해외 관심종목"')}</div>`;
  viewsByName['해외 관심종목']=()=>panel('나의 관심종목',us.map((t,i)=>data.stars.includes(t[0])?foreignRow(t,i):'').join('')||hint('아래 목록에서 별을 눌러 관심종목을 추가하세요.'),sample)
    +panel('미국 주식',us.map(foreignRow).join(''));
  viewsByName['해외 현재가']=()=>{
    const [tick,n,p,r,curve]=us[state.overseas];
    return panel('해외 현재가',tickerSelect()+summary(n+' · NASDAQ',usd(p),rate(r))+line(curve,r>=0)+row('기간 최고',usd(Math.max(...curve)))+row('기간 최저',usd(Math.min(...curve)))+row('원화 환산',F(p*fx[0][2])+'원')+link('해외 주문',tick+' 주문 금액 계산'),sample);
  };
  const amountInput = (n,v,label) => `<label class="num-input">${label}<input id="${n}" type="number" min="1" max="100000000" inputmode="numeric" step="1" value="${v}"></label>`;
  const records = (l,title,k) => l.length?panel(title,l.map((m,i)=>`<div class="pick-row"><span>${esc(m.title)}<small>${esc(m.when)} · ${esc(m.value)}</small></span>${act('forget','삭제',i,`data-k="${k}"`)}</div>`).join('')):'';
  const amount = id => {const raw=$(id)?.value||'';if(!/^\d+$/.test(raw))return 0;const v=Number(raw); return Number.isSafeInteger(v)&&v>0&&v<=100000000?v:0;};
  const estimate=()=>{
    if($('foreignQty')){
      const n=amount('foreignQty'),p=us[state.overseas][2];
      $('usSum').textContent=n?usd(p*n)+' · '+F(n*p*fx[0][2])+'원':'양의 정수를 입력하세요';
    }
    if($('fxAmount')){
      const [symbol,,r,unit]=fx[state.currency],n=amount('fxAmount');
      $('fxSum').textContent=n?(state.fxWay?F(n*r/unit)+'원':F2(n*unit/r)+' '+symbol):'양의 정수를 입력하세요';
    }
  };
  viewsByName['해외 주문']=()=>panel('해외 주문',tickerSelect()+chips('side',['매수','매도'])+row('주당 가격',usd(us[state.overseas][2]))+amountInput('foreignQty',1,'수량 (주)')+'<output id="usSum"></output>'+hint('계산 결과는 이 기기에만 저장됩니다.')+main('saveCalc','계산 내역 저장','orders',state.side?'sell':'buy'),sample)+records(data.orders,'저장한 주문 계산','orders');
  const fx=[['USD','미국 달러',1375.25,1],['JPY','일본 엔',916.55,100],['EUR','유로',1512.80,1],['CNY','중국 위안',192.31,1],['GBP','영국 파운드',1781.88,1]];
  viewsByName['환율 조회']=()=>panel('환율 조회',hint('표시 단위는 원입니다. 통화를 선택하면 환전 금액을 계산할 수 있어요.')+fx.map(([s,n,p,u],i)=>act('currency',`<span>${s} · ${n}<small>${u} ${s} 기준</small></span><b>${F2(p)}</b>`,i,'class="rank-item"')).join(''),sample);
  viewsByName['환전 신청']=()=>{
    const [s,n,r,u]=fx[state.currency];
    return panel('환전 신청',chooser('currency',fx.map(a=>a[1]+' · '+a[0]))+chips('fxWay',['원화 → 외화','외화 → 원화'])+row(u+' '+s,F2(r)+'원')+amountInput('fxAmount',state.fxWay?100:100000,'보낼 금액 ('+(state.fxWay?s:'원')+')')+'<output id="fxSum"></output>'+hint('신청서는 이 기기에만 저장되며 외부로 전송되지 않습니다.')+main('saveCalc','신청서 저장','fx'),sample)+records(data.fx,'저장한 신청서','fx');
  };
  Object.assign(A,{
    foreign:d=>page('해외 현재가',{overseas:+d.i}),
    usStar:d=>{const t=us[+d.i][0]; data.stars=data.stars.includes(t)?data.stars.filter(k=>k!==t):data.stars.concat(t);saved('관심종목을 변경했습니다');},
    currency:d=>page('환전 신청',{currency:+d.i}),
    forget:d=>{data[d.k].splice(+d.i,1);saved('저장한 항목을 지웠습니다');},
    saveCalc:d=>{
      const isFx=d.i==='fx', n=amount(isFx?'fxAmount':'foreignQty');
      if(!n) return toast('1부터 1억까지 정수로 입력하세요');
      const title=isFx?F(n)+(state.fxWay?' '+fx[state.currency][0]:'원')+' → '+$('fxSum').textContent:us[state.overseas][0]+' '+(state.side?'매도':'매수')+' '+F(n)+'주';
      data[d.i].unshift({title,when:time(),value:isFx?'저장됨':$('usSum').textContent});
      saved('이 기기에 저장했습니다');
    }
  });
  document.addEventListener('input',e=>{if(['fxAmount','foreignQty'].includes(e.target.id)) estimate();});
  
  const flowNames=['개인','외국인','기관'];
  viewsByName['투자자별 매매']=()=>{
    const items=S.slice(0,12).map((s,i)=>{
      const a=(i*97+154)%370-185,b=(i*43+281)%310-155;
      return {s,n:[a,b,-a-b][state.flow]};
    }).sort((a,b)=>state.sortFlow?a.n-b.n:b.n-a.n);
    return panel('투자자별 매매',chips('flow',flowNames)+chips('sortFlow',['순매수','순매도'])+hint('단위 · 억원')+items.filter(x=>state.sortFlow?x.n<0:x.n>0).map(({s,n})=>act('qgo',`${assetName(s.code,s.name,s.code)}<b class="${cls(n)}">${sign(n)}${F(Math.abs(n))}억</b>`,0,`data-c="${s.code}" class="rank-item"`)).join(''),sample);
  };
  viewsByName['조건검색']=()=>{
    const pick=[s=>s.changeRate>0,s=>s.changeRate<0,s=>s.price<=100000,s=>s.volume>=1000000][state.screen];
    const matching=S.filter(pick).sort((a,b)=>b.volume-a.volume);
    return panel('조건검색',chips('screen',['상승 종목','하락 종목','10만원 이하','100만 주 이상'])+hint('거래량이 많은 순으로 표시합니다.')+(matching.map(s=>srow(s).replace('data-a="sheet"','data-a="qgo" data-i="0"')).join('')||hint('다른 조건을 선택해 주세요.')), '<small>'+matching.length+'종목</small>');
  };
  viewsByName['투자일지']=()=>panel('오늘의 기록',pencil('journal','종목과 시세에 관한 생각을 남겨 보세요.')+main('noteSave','일지 저장'))
    +panel('내 기록',Object.entries(data.journal).reverse().map(([k,v])=>fold(esc(v.when),`<p class="text-note">${esc(v.body)}</p>`+act('noteRemove','삭제',k))).join('')+
      st.tx.filter(x=>x.code!=='CASH').slice(-6).reverse().map(x=>row(esc(x.name)+' · '+(x.type==='buy'?'매수':'매도'),F(x.qty)+'주 · '+F(x.price)+'원')).join('')+link('조건검색','종목 살펴보기'));
  A.noteSave=()=>{const body=$('journal').value.trim();if(!body)return toast('내용을 입력하세요');data.journal[Date.now()]={when:time(),body};award(2);saved('일지에 기록했습니다');};
  A.noteRemove=d=>{delete data.journal[d.i];saved('기록을 지웠습니다');};

  const funds=[
    ['가람 글로벌 성장','해외주식',7.45,0.68,1120000],['다온 배당 플러스','국내주식',4.18,0.52,845000],
    ['한빛 균형 40','혼합형',1.76,0.36,0],['누리 우량채','채권형',-0.21,0.22,0]
  ];
  const bonds=[
    ['한빛 국채 28-3','국채',3.15,'2028.03',1500000],['가람 금융 29-6','금융채',3.48,'2029.06',800000],
    ['누리 에너지 30-2','회사채',3.82,'2030.02',0],['이음 지역개발 31-5','지방채',3.29,'2031.05',0]
  ];
  const globalBonds=[
    ['미국 국채 2031','미국 · USD',4.12,'2031.02',0],['유로 우량채 2029','유럽 · EUR',3.01,'2029.07',0],
    ['일본 국채 2030','일본 · JPY',1.23,'2030.09',0]
  ];
  function products(isBond,own,global=false) {
    const list=isBond?(own?bonds.concat(globalBonds):global?globalBonds:bonds):funds;
    const key=isBond?'bonds':'funds', name=isBond?'채권':'펀드';
    const filtered=list.filter(x=>own?(x[4]||data.saved.includes(x[0])):state[key]===0||data.saved.includes(x[0]));
    const head=own?summary('보유 평가금액',F(list.reduce((a,b)=>a+b[4],0))+'원',hint('보유 상품과 관심 상품을 함께 표시합니다.')):chips(key,['전체 상품','관심 상품']);
    return panel(own?'내 '+name:isBond?(global?'해외채권':'국내채권'):'펀드 찾기',head+(filtered.map(([n,kind,r,fee,balance])=>`<div class="product"><div class="pick-row"><span>${n}<small>${kind} · ${isBond?'연 수익률':'최근 3개월'} ${rate(r)}</small></span>${bookmark(n)}</div>${fold('상세 정보',row(isBond?'만기':'연간 보수',isBond?fee:fee+'%')+row('보유 평가금액',balance?F(balance)+'원':'미보유')+hint(isBond?'만기와 이자 지급 조건을 비교할 수 있습니다.':'수익률은 기준가 변화와 보수의 영향을 받습니다.'))}</div>`).join('')||empty('별을 눌러 상품을 저장하세요.',act('choose','전체 보기',0,`data-k="${key}"`))),sample);
  }
  for(const [i,k] of tabGroups[3].entries()) viewsByName[k]=()=>products(i>=2,i===1||i===4,i===3);
  const balances={
    'ISA 현황':['중개형 ISA', [['국내 주식',3820000],['인덱스 ETF',2190000],['예수금',490000]],6220000,'ISA 소개'],
    '연금 현황':['나의 연금저축',[['글로벌 주식형',7480000],['국내 채권형',3950000],['예수금',570000]],11100000,'연금 상품'],
    'IRP 현황':['개인형 퇴직연금',[['채권형 펀드',5520000],['균형형 펀드',3460000],['예수금',620000]],9260000,'IRP 소개']
  };
  for(const [name,[type,items,paid,next]] of Object.entries(balances)){
    viewsByName[name]=()=>{
      const total=items.reduce((a,x)=>a+x[1],0);
      return panel(type,summary('평가금액',F(total)+'원',rate((total/paid-1)*100))+row('납입 원금',F(paid)+'원')+row('평가 손익',sign(total-paid)+F(Math.abs(total-paid))+'원','up'),sample)+
        panel('자산 구성',`<div class="allocation">${items.map(([,v])=>`<i style="width:${100*v/total}%"></i>`).join('')}</div>`+items.map(([k,v])=>row(k+' · '+(100*v/total).toFixed(1)+'%',F(v)+'원')).join('')+link(next));
    };
  }
  for(const key of ['ISA','IRP']){
    const isa=key==='ISA';
    viewsByName[key+' 소개']=()=>panel(key+' 알아보기',summary(isa?'ISA':'IRP',isa?'개인종합자산관리계좌':'개인형 퇴직연금')+
        hint(isa?'여러 종류의 금융상품을 한 계좌에서 관리하는 방식입니다.':'퇴직급여와 개인이 납입한 금액을 함께 관리하는 계좌입니다.')+
        fold('어떤 정보를 볼 수 있나요?',hint('평가금액과 납입 원금의 차이, 상품별 구성 비중을 볼 수 있습니다.'))+link(key+' 현황','자산 현황 보기'),sample);
  }
  viewsByName['연금 상품']=()=>panel('연금 상품',chips('irr',['전체','주식형','채권형'])+funds.filter(([,kind])=>!state.irr||kind.includes(state.irr===1?'주식':'채권')).map(([n,k,r,f])=>fold(n,row('유형',k)+row('3개월 수익률',rate(r))+row('보수',f+'%')+bookmark(n))).join('')+link('내 펀드','보유·관심 펀드 보기'),sample);

  const topics=[
    ['시장노트','장 마감 후에는 뭘 살펴보세요?','저는 지수보다 거래량이 달라진 종목을 먼저 찾아봅니다.',17],
    ['차트산책','일봉과 주봉을 같이 보는 방법','차트에서 주기를 바꿔 보면 같은 종목도 흐름이 다르게 보이네요.',9],
    ['기록하는 사람','관심종목을 정리했어요','종목을 누르고 메모에 다음에 확인할 내용을 적어두니 편해요.',12]
  ];
  viewsByName['커뮤니티']=()=>panel('종목 이야기',chips('community',['최신순','인기순','내 글'])+pencil('postInput','내 기기에 남길 글을 적어주세요.')+main('writePost','글 저장'),sample)+
    [...data.posts,...topics.map(([by,title,body,likes],i)=>({by,title,body,likes,id:'seed'+i}))].filter(x=>state.community!==2||x.mine).sort((a,b)=>state.community===1?b.likes-a.likes:0).map(x=>
      panel(esc(x.by),`<h4>${esc(x.title)}</h4><p class="text-note">${esc(x.body)}</p>`+
        act('likePost',(data.likes.includes(x.id)?'♥ ':'♡ ')+(x.likes+Number(data.likes.includes(x.id))),x.id,'class="heart"')+
        fold('댓글 '+(data.comments[x.id]||[]).length,(data.comments[x.id]||[]).map(v=>hint(esc(v))).join('')+pencil('reply'+x.id,'댓글을 입력하세요.')+act('reply','댓글 저장',x.id)),x.mine?act('deletePost','삭제',x.id):'')).join('');
  const offers=[['출석 스탬프','오늘의 방문 스탬프를 남겨 보세요.'],['시장 살펴보기','주요 지수와 시장 흐름을 확인하고 스탬프를 모으세요.'],['투자일지 챌린지','오늘의 기록을 남겨 스탬프를 모으세요.']];
  viewsByName['혜택']=()=>panel('나의 스탬프',summary('참여한 이벤트',data.claims.length+' / '+offers.length)+`<div class="badges">${offers.map((v,i)=>`<span class="${data.claims.includes(i)?'filled':''}">${data.claims.includes(i)?'✓':i+1}</span>`).join('')}</div>`,sample)+offers.map(([n,m],i)=>panel(n,hint(m)+(data.claims.includes(i)?hint('스탬프를 받았습니다.'):main('claim',i===1?'시장 동향 보기':i===2?'투자일지 열기':'출석하기',i)))).join('');
  const award=i=>{if(!data.claims.includes(i)){data.claims.push(i);persist();}};
  Object.assign(A,{
    claim:d=>{if(+d.i===2)return page('투자일지');award(+d.i);if(+d.i===1)return page('시장 동향');saved('스탬프를 받았습니다');},
    writePost:()=>{const v=$('postInput').value.trim();if(!v)return toast('글을 입력하세요');data.posts.unshift({by:st.user,title:v.split('\n')[0],body:v.split('\n').slice(1).join('\n'),likes:0,id:String(Date.now()),mine:true});state.community=0;saved('이 기기에 글을 저장했습니다');},
    deletePost:d=>{data.posts=data.posts.filter(x=>x.id!==d.i);delete data.comments[d.i];saved('글을 지웠습니다');},
    likePost:d=>{const l=data.likes;data.likes=l.includes(d.i)?l.filter(x=>x!==d.i):[...l,d.i];persist();draw();},
    reply:d=>{const v=$('reply'+d.i).value.trim();if(!v)return toast('댓글을 입력하세요');(data.comments[d.i]??=[]).push(v);saved('댓글을 저장했습니다');}
  });
  viewsByName['공지사항']=()=>panel('공지사항',[
    ['홈 화면 편집 안내','홈 맨 아래에서 서비스 바로가기와 랭킹 등 원하는 카드를 선택할 수 있습니다.'],
    ['시세 알림 설정 안내','종목을 선택하고 알림에서 목표 가격을 지정하세요. 이 페이지가 열려 있을 때만 동작합니다.'],
    ['저장 데이터 안내','메모, 관심종목과 계산 기록은 현재 브라우저에 저장됩니다. 브라우저 데이터를 지우면 사라집니다.']
  ].map(([q,a],i)=>fold(q,hint(a),!i)).join(''));
  viewsByName['자주 묻는 질문']=()=>panel('자주 묻는 질문',[
    ['관심종목은 어떻게 추가하나요?','홈에서 종목을 누른 뒤 별 아이콘을 누르세요. 관심종목 탭에서 모아볼 수 있습니다.'],
    ['차트를 확대하려면 어떻게 하나요?','두 손가락을 벌리거나 확대 버튼을 누르세요. 좌우로 밀어 이전 기간을 봅니다.'],
    ['계좌와 주문은 어디에 기록되나요?','이 기기의 브라우저에만 기록됩니다. 증권사로 전송되지 않습니다.'],
    ['화면에 표시되는 이름을 바꾸고 싶어요.','아래 버튼을 눌러 이름을 저장하세요.']
  ].map(([q,a],i)=>fold(q,hint(a)+(i===3?act('name','표시 이름 편집'):''),!i)).join(''));
  viewsByName['시황 브리핑']=()=>panel('시황 브리핑',briefing()+link('시장 동향','주요 지수 살펴보기'))+panel('거래량 상위',[...S].sort((a,b)=>b.volume-a.volume).slice(0,5).map(s=>act('qgo',row(esc(s.name),F(s.volume)+'주'),0,`class="index-line" data-c="${s.code}"`)).join(''));
  viewsByName['시장 동향']=()=>panel('오늘의 시장',idx.map((x,i)=>i<2?act('idx',row(esc(x.name),F2(x.value)+'　'+rate(x.changeRate)),i,'class="index-line"'):row(esc(x.name),F2(x.value)+'　'+rate(x.changeRate))).join('')+link('투자자별 매매'));

  viewsByName['알림']=()=>panel('가격 알림',hint('이 창이 열려 있을 때 설정한 가격에 도달하면 한 번 알려드립니다.')+
    data.alerts.map(({c,above,target},i)=>`<div class="pick-row"><span>${esc(stock(c)?.name||c)}<small>${F(target)}원 ${above?'이상':'이하'}</small></span>${act('forget','삭제',i,'data-k="alerts"')}</div>`).join('')+
    act('notice','현재 종목 알림 추가',0,`class="jump" data-c="${code}"`))+
    panel('소식',data.triggered.slice(0,10).map(x=>row(esc(x.title),esc(x.when))).join('')+link('공지사항','시세와 화면 설정 안내')+link('혜택','스탬프 이벤트 보기'));
  A.notice=d=>{
    const s=stock(d.c);
    if(!s)return A.search();
    ask(s.name+' 가격 알림','현재가 '+F(s.price)+'원',()=>{},{
      f:`<div class="limit-row"><input id="limitPrice" aria-label="목표 가격" inputmode="numeric" type="number" min="1" value="${Math.round(s.price*1.03)}"><select id="limitSide" aria-label="알림 기준"><option>이상</option><option>이하</option></select></div>`,
      yes:'알림 저장', alertCode:d.c
    });
  };
  const confirm=A.yes;
  A.yes=()=>{
    const c=top_().alertCode;
    if(!c)return confirm();
    const target=amount('limitPrice'),above=$('limitSide').selectedIndex===0;
    if(!target)return toast('목표 가격을 확인해 주세요');
    data.alerts=data.alerts.filter(x=>x.c!==c||x.above!==above);
    data.alerts.unshift({c,above,target});persist();yes=null;backThen(()=>{draw();toast('가격 알림을 저장했습니다');});
  };
  function evaluateAlerts(){
    if(!data.alerts.length||offline)return;
    const before=data.alerts.length;
    data.alerts=data.alerts.filter(a=>{
      const s=stock(a.c);
      if(!s || !(a.above?s.price>=a.target:s.price<=a.target))return true;
      data.triggered.unshift({title:s.name+' '+F(a.target)+'원 도달',when:time()});data.triggered.length=Math.min(20,data.triggered.length);return false;
    });
    if(before!==data.alerts.length){
      persist();toast(data.triggered[0].title);
      if(cur().name==='알림'&&!top_().o)draw();
    }
  }
  const offlineNews=()=>S.slice(0,6).map(s=>({
    title:s.name+' · '+F(s.price)+'원 ('+pct(s.changeRate)+')',
    summary:'시가 '+F(s.open||s.price)+'원, 고가 '+F(s.high||s.price)+'원, 저가 '+F(s.low||s.price)+'원. 거래량은 '+F(s.volume||0)+'주입니다.',
    source:offline?'저장된 시세':'시세 요약',date:'',code:s.code
  }));
  const articles=()=>news.length?news:offlineNews();
  SCREENS.news=()=>{
    const c=cur().symbol,s=c&&stock(c);
    const list=s?articles().filter(n=>n.title.includes(s.name)||n.summary?.includes(s.name)):articles();
    const digest=s?panel(esc(s.name),row('현재가',F(s.price)+'원　'+rate(s.changeRate))+row('거래량',F(s.volume||0)+'주')+act('cgo','차트 보기',0,`class="jump" data-c="${s.code}"`)):'';
    return tabsHd(['주요뉴스','종목 소식'],s?1:0,'newsTab')+
      `<div class="scroll service" data-keep="news">${digest}${panel(s&&!list.length?'시장 주요 소식':news.length?'주요 소식':'종목별 시세 요약',
      (list.length?list:articles()).map(n=>fold(esc(n.title),hint(esc(n.summary||n.source))+
        hint(esc([n.source,n.date].filter(Boolean).join(' · ')))+
        (/^https:\/\//.test(n.url)?`<a href="${esc(n.url)}" target="_blank" rel="noopener noreferrer">원문 보기 ↗</a>`:n.code?act('qgo','현재가 보기',0,`data-c="${n.code}"`):''))).join(''))}</div>`+foot('news');
  };
  A.newsTab=d=>go('news',{symbol:+d.i?code:null});
  A.stockNews=d=>go('news',{symbol:d.c});
  A.mitem=d=>{
    const item=MENU[d.g===undefined?ui.mt:+d.g][1][+d.i][2][+d.j];
    const [name,t,params]=item;
    if(!t) return page(name);
    if(t==='@cash1'||t==='@cash0')return A.cash({i:t.slice(-1)});
    if(t.startsWith('@'))return A[t.slice(1)]();
    if(t==='chart'){ui.ch=0;ui.per=0;}
    if(t==='quote')ui.q=0;
    A.go({s:t,t:params?.t,acc:item[3]});
  };
  function menuResults(q){
    if(!q) return '';
    const hits=[],seen=new Set();
    MENU.forEach(([group,lists],g)=>lists.forEach(([section,,items],i)=>items.forEach(([name],j)=>{
      if(seen.has(name)||!(section+name).replace(/\s/g,'').toLowerCase().includes(q.replace(/\s/g,'')))return;
      seen.add(name);
      hits.push(act('mitem',`<span>${name}<small>${group} · ${section}</small></span>${I.next}`,i,`class="rank-item" data-g="${g}" data-j="${j}"`));
    })));
    for(const name of ['커뮤니티','알림','혜택','시장 동향'])if(name.includes(q))hits.push(link(name));
    return hits.join('');
  }
  return {estimate,evaluateAlerts,menuResults,articles,viewsByName};
}

