(() => {
  const d=window.CareerData, g=window.CareerGame;
  const main=document.querySelector('#main'), nav=document.querySelector('#nav');
  const modal=document.querySelector('#modal'), modalContent=document.querySelector('#modal-content');
  const status=document.querySelector('#save-status'), toast=document.querySelector('#toast');
  const menus=[['home','活動','grid'],['skills','能力','chart'],['companies','企業','case'],['cards','カード','cards'],['book','図鑑','award'],['settings','設定','gear']];
  const paths={
    grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    chart:'M4 3v17h17M8 16v-4m5 4V8m5 8V5',
    case:'M3 7h18v13H3zM8 7V4h8v3M3 12h18m-9-2v4',
    cards:'M7 3h13v16H7zM4 7v15h13M10 8h7m-7 4h5',
    award:'M12 3l2.4 4.5 5.1.7-3.7 3.7.9 5.1L12 14.6 7.3 17l.9-5.1L4.5 8.2l5.1-.7zM8 17l-1 5 5-2 5 2-1-5',
    gear:'M9 3h6l1 3 3 1 2 5-2 5-3 1-1 3H9l-1-3-3-1-2-5 2-5 3-1zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
    bolt:'M13 2 4 14h7l-1 8 10-12h-7z', clock:'M12 7v5l3 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z',
    check:'m5 12 4 4L19 6', next:'m9 5 7 7-7 7', search:'M15 15l5 5M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0z',
    lock:'M5 10h14v10H5zM8 10V7a4 4 0 0 1 8 0v3'
  };
  const icon=name=>'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[name]+'"/></svg>';
  const emblem=(c,size='')=>{
    const frame=['M24 4 44 16v16L24 44 4 32V16Z','M8 8h32v32H8z','M24 3 45 24 24 45 3 24Z','M24 4a20 20 0 1 0 0 40 20 20 0 0 0 0-40Z','M24 5 44 13v14c0 8-10 14-20 18C14 41 4 35 4 27V13Z'][c.id%5];
    const ray=Array.from({length:5},(_,n)=>'<path d="M24 12v7" transform="rotate('+((c.group%4)*9+n*72)+' 24 24)"/>').join('');
    return '<div class="emblem '+size+'" style="--emblem:hsl('+((c.group*47+c.difficulty*9)%360)+' 56% 36%)"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="'+frame+'" opacity=".4"/>'+ray+'<circle cx="24" cy="24" r="2.4" fill="currentColor"/></svg></div>';
  };
  const btn=(label,action,cls='',extra='')=>'<button type="button" class="btn '+cls+'" data-do="'+action+'" '+extra+'>'+label+'</button>';
  const star=n=>'<span class="stars" aria-label="難易度 '+n+' / 5">'+ '★'.repeat(n)+'<span>'+'★'.repeat(5-n)+'</span></span>';
  const chip=(id,text='')=>'<span class="chip" style="--skill:'+d.skills[id][2]+'"><b aria-hidden="true">'+d.skills[id][0]+'</b>'+d.skills[id][1]+text+'</span>';
  const chips=(cost,sign='')=>Object.entries(cost).filter(([,n])=>n).map(([id,n])=>chip(id,' <strong>'+sign+n+' pt</strong>')).join('');
  const title=(section,heading,description)=>'<div class="page-heading"><p class="eyebrow">'+section+'</p><h1>'+heading+'</h1><p>'+description+'</p></div>';
  const offerCount=()=>Object.keys(state.offers).length;
  let state=g.fresh(), screen='home', companyId=null, catalogPage=1, toastTimer, audio;
  let filters={query:'',industry:'',size:'',difficulty:'',offered:'',sort:'fit'};
  try{
    const save=localStorage.getItem(g.key);
    if(save)state=g.parse(save);
  }catch{
    status.textContent='セーブを読み込めませんでした';
    announce('セーブを読み込めませんでした。設定からインポートできます。');
  }
  if(state.active)screen='interview';
  function save(){
    try{localStorage.setItem(g.key,JSON.stringify(state));status.textContent='このブラウザに自動保存';}
    catch{status.textContent='ブラウザに保存できません';announce('保存できません。設定からセーブを書き出せます。');}
  }
  function announce(message){
    toast.textContent=message;toast.classList.add('visible');
    clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('visible'),2900);
  }
  function play(kind){
    if(state.mute||!state.volume)return;
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return;
    try{
      audio=audio||new Audio();
      if(audio.state==='suspended')audio.resume().catch(()=>{});
      const notes={train:[523,659],growth:[523,659,880],card:[587,784,988],answer:[440],pass:[523,698,880],offer:[523,659,784,1047],fail:[330,247]}[kind];
      notes.forEach((frequency,i)=>{
        const osc=audio.createOscillator(), gain=audio.createGain(), time=audio.currentTime+i*.095;
        osc.frequency.value=frequency;
        gain.gain.setValueAtTime(.001,time);gain.gain.exponentialRampToValueAtTime(state.volume*.13,time+.015);
        gain.gain.exponentialRampToValueAtTime(.001,time+.2);
        osc.connect(gain);gain.connect(audio.destination);osc.start(time);osc.stop(time+.21);
      });
    }catch{}
  }
  function move(next){
    screen=next;render();window.scrollTo(0,0);main.focus({preventScroll:true});
  }
  function header(){
    const activeMenu=screen==='detail'||screen==='interview'?'companies':screen;
    nav.innerHTML=menus.map(([id,name,symbol])=>'<button data-do="nav:'+id+'" '+(id===activeMenu?'class="current" aria-current="page"':'')+'>'+icon(symbol)+'<span>'+name+'</span></button>').join('');
    document.querySelector('#topbar').innerHTML='<span class="top-date">'+icon('clock')+g.date(state.week)+'</span><div class="top-stats"><span>'+icon('bolt')+'<span class="top-label">行動 </span><b>'+state.left+' / '+d.balance.actions+'</b></span><button data-do="nav:book">'+icon('award')+'<b>'+offerCount()+'</b><span class="top-label"> 社内定</span></button></div>';
  }
  function meter(i){
    return '<div class="meter"><div>'+chip(i)+'<strong>'+state.points[i]+' <span>/ '+state.max[i]+'</span></strong></div><progress style="--skill:'+d.skills[i][2]+'" value="'+state.points[i]+'" max="'+state.max[i]+'"></progress></div>';
  }
  function home(){
    const recommended=g.search(state,{offered:'no'}).slice(0,2);
    return '<section class="hero"><svg class="hero-art" viewBox="0 0 360 260" aria-hidden="true"><defs><pattern id="tile" width="26" height="26" patternUnits="userSpaceOnUse"><path d="M26 0H0v26" fill="none" stroke="#a7c9ff" stroke-opacity=".2"/></pattern></defs><path fill="url(#tile)" d="M0 0h360v260H0z"/><g fill="none" stroke="#a7c9ff" stroke-width="2"><path opacity=".58" d="M42 217h78v-35h61v-36h60v-37h64V57h42M246 56h59v53"/><path opacity=".25" d="M42 241h100v-37h61v-36h60v-37h64V79h31"/><circle cx="246" cy="56" r="7"/><circle cx="181" cy="146" r="5"/><circle cx="120" cy="182" r="4"/></g></svg>'+
      '<p class="eyebrow">CAMPUS LIFE</p><h1>学生生活</h1><p>活動で能力を育て、自分の強みで選考を突破しよう。</p><div class="hero-actions"><span class="pips" aria-hidden="true">'+Array.from({length:d.balance.actions},(_,i)=>'<i class="'+(i<state.left?'full':'')+'"></i>').join('')+'</span><strong>今週の行動 '+state.left+' / '+d.balance.actions+'</strong></div></section>'+
      '<div class="home-layout"><section><div class="section-head"><div><h2>今週の活動</h2><p>活動を選ぶと行動を1回消費します。</p></div></div>'+
      '<div class="activity-grid">'+d.activities.map(([name,gains],id)=>{
        const rest=!Object.keys(gains).length, preview=g.growth(state,id);
        const next=d.cards.find(c=>c.index===id&&!g.earned(state,c));
        return '<button class="activity" data-do="train:'+id+'" '+(state.active?'disabled':'')+'><span class="activity-title"><span class="activity-icon">'+icon(rest?'clock':'bolt')+'</span>'+name+'</span><span class="activity-gains">'+(rest?'全能力を最大 '+d.balance.rest+' pt 回復':chips(preview,'+')||'今回は育成の進捗を蓄積')+'</span>'+(next?'<small>'+next.name+'まで '+(next.count-state.counts[id])+' 回</small>':'')+'</button>';
      }).join('')+'</div></section><aside><section class="panel compact"><div class="section-head"><h2>能力ポイント</h2>'+btn('詳細','nav:skills','text-btn')+'</div>'+d.skills.map((_,i)=>meter(i)).join('')+'</section>'+
      '<section class="panel compact"><div class="section-head"><h2>応募しやすい企業</h2></div>'+(recommended.length?recommended.map(({company:c,missing})=>'<button class="quick-company" data-do="company:'+c.id+'">'+emblem(c)+'<span><b>'+c.name+'</b><small>'+c.industry+' ・ '+(missing?'基本ルート '+missing+' pt 不足':'基本ルート応募圏内')+'</small></span>'+icon('next')+'</button>').join(''):'<p>すべての企業から内定を獲得しました。</p>')+'</section></aside></div>';
  }
  function skills(){
    return title('SKILLS','能力ステータス','現在値は選考で消費し、週の切り替えや休息で回復します。')+
      '<div class="skills-grid">'+d.skills.map(([_,__,color],i)=>'<section class="panel" style="border-top-color:'+color+'">'+meter(i)+'<p>育成できる活動</p><div class="skill-activities">'+d.activities.map(([name,gains])=>gains[i]?'<span>'+name+'</span>':'').join('')+'</div></section>').join('')+'</div>'+
      '<section class="panel history"><h2>最近の活動</h2>'+(state.log.length?state.log.slice(0,14).map(r=>'<div class="history-item"><span>'+d.activities[r.id][0]+'<small>'+g.date(r.week)+'</small></span><div>'+chips(r.gains,'+')+(r.restored?'<span class="tag">合計 '+r.restored+' pt 回復</span>':'')+'</div></div>').join(''):'<p>活動を選ぶと履歴が表示されます。</p>')+'</section>';
  }
  function select(key,label,items){
    return '<label>'+label+'<select data-filter="'+key+'">'+items.map(([v,l])=>'<option value="'+v+'" '+(filters[key]===String(v)?'selected':'')+'>'+l+'</option>').join('')+'</select></label>';
  }
  function companies(){
    return title('COMPANIES','企業を探す','基本ルートに必要なポイントを確認し、今の強みを生かせる企業を探しましょう。')+
      '<section class="panel filters" aria-label="検索条件"><label class="search-label">企業名・事業で検索<span>'+icon('search')+'<input id="company-query" type="search" data-filter="query" placeholder="例：通信、星砂工房"></span></label>'+
      select('industry','業界',[['','すべて'],...d.industries.map(x=>[x[0],x[0]])])+
      select('size','規模',[['','すべて'],...d.sizes.map((x,i)=>[i,x])])+
      select('difficulty','難易度',[['','すべて'],...Array.from({length:5},(_,i)=>[i+1,'★ '+(i+1)])])+
      select('offered','内定状況',[['','すべて'],['yes','内定済み'],['no','未獲得']])+
      select('sort','並び順',[['fit','攻略しやすい順'],['salary','想定年収順'],['default','業界順']])+
      '</section><div id="company-results"></div>';
  }
  const companyCard=({company:c,missing})=>'<article class="panel company-card"><div class="company-top">'+emblem(c,'large')+'<div><p>'+c.industry+' ・ '+d.sizes[c.size]+'</p><h2>'+c.name+'</h2></div></div><p>'+c.business+'</p><div class="company-meta">'+star(c.difficulty)+'<span>想定 '+c.salary+'万円</span></div><div class="company-bottom"><span class="tag '+(Object.hasOwn(state.offers,c.id)||!missing?'positive':'')+'">'+(Object.hasOwn(state.offers,c.id)?'内定済み':missing?'基本ルート '+missing+' pt 不足':'基本ルート応募圏内')+'</span>'+btn('企業詳細','company:'+c.id,'text-btn')+'</div></article>';
  function results(){
    const matches=g.search(state,filters), perPage=12,total=Math.max(1,Math.ceil(matches.length/perPage));
    catalogPage=Math.min(total,catalogPage);
    document.querySelector('#company-results').innerHTML='<div class="results-heading"><strong>'+matches.length+' 社</strong><span role="status">'+(matches.length?(catalogPage-1)*perPage+1+'–'+Math.min(matches.length,catalogPage*perPage)+' 件を表示':'条件に一致する企業はありません')+'</span></div>'+
      '<div class="company-grid">'+matches.slice((catalogPage-1)*perPage,catalogPage*perPage).map(companyCard).join('')+'</div>'+
      (total>1?'<div class="pagination">'+btn('前へ','page:-1','',catalogPage===1?'disabled':'')+'<span>'+catalogPage+' / '+total+'</span>'+btn('次へ','page:1','',catalogPage===total?'disabled':'')+'</div>':'');
  }
  function detail(){
    const c=d.companies[companyId], req=g.required(g.plan(c));
    const history=state.history.filter(r=>r.id===c.id);
    return btn('企業一覧','nav:companies','text-btn')+'<section class="panel detail-hero"><div class="company-top">'+emblem(c,'huge')+'<div><p class="eyebrow">'+c.industry+' / '+d.sizes[c.size]+'</p><h1>'+c.name+'</h1>'+star(c.difficulty)+'</div></div><p>'+c.intro+'</p><div class="facts"><div><small>想定年収</small><b>'+c.salary+'万円</b></div><div><small>社風</small><b>'+c.culture+'</b></div><div><small>働きやすさ</small><b>'+c.balance+' / 5</b></div><div><small>福利厚生</small><b>'+c.benefits.join('・')+'</b></div></div><p>'+c.workplace+'</p></section>'+
      '<div class="detail-layout"><section class="panel"><h2>基本ルートの必要ポイント</h2><p>各質問で最初の回答を選んだ場合の合計です。選考中は、他の能力やカードも使えます。</p>'+
      Object.entries(req).map(([id,n])=>{
        const missing=Math.max(0,n-state.points[id]);
        return '<div class="compare"><div>'+chip(id)+'<strong class="'+(missing?'warning':'')+'">'+state.points[id]+' / '+n+' pt</strong></div>'+(missing?'<small class="warning">あと '+missing+' pt ・ '+d.activities.filter(a=>a[1][id]).map(a=>a[0]).join('、')+'</small>':'')+'</div>';
      }).join('')+'</section><div><section class="panel"><h2>選考の流れ</h2><ol class="flow">'+c.flow.map(stage=>'<li>'+d.stages[stage]+'</li>').join('')+'</ol><p>装備カード '+state.deck.length+' / 3 枚</p>'+
      (state.active?btn('選考に戻る','resume','primary'):btn('選考を開始','start:'+c.id,'primary')+btn('カードを選ぶ','equip','text-btn'))+
      (Object.hasOwn(state.offers,c.id)?btn('内定通知書','certificate:'+c.id,'text-btn'):'')+'</section>'+
      '<section class="panel history"><h2>選考履歴</h2>'+(history.length?history.map(r=>'<div class="history-item"><span>'+g.date(r.week)+'</span><b>'+r.result+'</b></div>').join(''):'<p>選考履歴はまだありません。</p>')+'</section></div></div>';
  }
  function interview(){
    const a=state.active,c=d.companies[a.id],q=g.plan(c),current=q[a.step];
    const remaining=g.required(q.slice(a.step+1));
    return '<div class="interview-wrap">'+btn('中断する','nav:companies','text-btn')+
      '<div class="interview-header panel"><div class="company-top">'+emblem(c,'large')+'<div><p class="eyebrow">'+d.stages[current.stage]+' ・ '+(current.index+1)+' / '+c.flow.length+' 段階</p><h1>'+c.name+'</h1></div></div><div class="question-progress"><span>質問 '+(a.step+1)+' / '+q.length+'</span><span>残り '+(q.length-a.step-1)+' 問</span></div><progress value="'+a.step+'" max="'+q.length+'"></progress></div>'+
      '<div class="interview-layout"><section><div class="panel question" tabindex="-1"><span class="tag">採用担当</span><h2>'+current.text+'</h2></div><div class="options">'+g.options(state).map((group,i)=>'<article class="panel answer"><h3><span>'+String.fromCharCode(65+i)+'</span>'+group[0].text+'</h3>'+group.map(option=>{
        const ready=g.affordable(state,option.cost), id=option.id;
        const costHTML=Object.entries(option.cost).map(([skill,n])=>chip(skill,' <strong>'+n+' pt'+(state.points[skill]<n?' / 所持 '+state.points[skill]:'')+'</strong>')).join('');
        return '<div class="answer-option"><div>'+(id===null?'':'<span class="card-name">'+d.cards[id].name+' を使用</span>')+'<div class="costs">'+costHTML+'</div></div>'+
          btn(ready?'この方法で回答':'ポイント不足','answer:'+a.token+':'+a.step+':'+i+':'+(id===null?'none':id),ready?'primary':'',ready?'':'disabled')+'</div>';
      }).join('')+'</article>').join('')+'</div></section><aside><section class="panel compact"><h2>手持ちのポイント</h2>'+d.skills.map((_,i)=>meter(i)).join('')+'</section><section class="panel compact future"><h2>次の質問以降</h2><p>基本ルートの目安</p>'+(chips(remaining)||'<p>この質問が最後です。</p>')+'<h3>未使用カード</h3>'+(a.deck.filter(id=>!a.used.includes(id)).map(id=>'<p>'+d.cards[id].name+'</p>').join('')||'<p>なし</p>')+'</section></aside></div></div>';
  }
  let returnCompany=false;
  function cards(){
    return title('EXPERIENCE','ガクチカカード','カードは3枚まで装備できます。装備したカードは、1回の選考につき各1回使えます。')+
      '<div class="panel deck"><b>装備中 '+state.deck.length+' / 3 枚</b>'+(returnCompany?btn('企業詳細に戻る','back-detail','text-btn'):'')+'</div>'+
      '<div class="cards-grid">'+d.cards.map(c=>{
        const earned=g.earned(state,c), eq=state.deck.includes(c.id);
        return '<article class="panel exp-card '+(earned?'earned':'')+'"><div class="section-head"><span class="tag '+(earned?'positive':'')+'">'+(eq?'装備中':earned?'獲得済み':'未獲得')+'</span>'+icon(earned?'cards':'lock')+'</div><h2>'+c.name+'</h2>'+
          '<p>'+chip(c.skill,' <strong>−'+c.discount+' pt</strong>')+'</p><p>獲得条件 ・ '+c.activity+' '+c.count+' 回</p>'+
          '<progress value="'+Math.min(state.counts[c.index],c.count)+'" max="'+c.count+'"></progress>'+
          (earned?btn(eq?'外す':state.deck.length===3?'装備枠が満杯':'装備する','card:'+c.id,eq?'':'primary',state.active||!eq&&state.deck.length===3?'disabled':''):'<small>'+state.counts[c.index]+' / '+c.count+' 回</small>')+'</article>';
      }).join('')+'</div>';
  }
  function book(){
    const list=d.companies.filter(c=>Object.hasOwn(state.offers,c.id));
    return title('COLLECTION','内定図鑑','選考を突破して、企業ごとの内定通知書を集めましょう。')+
      '<div class="panel collection"><div><small>内定獲得</small><strong>'+list.length+' <span>/ '+d.companies.length+' 社</span></strong></div><div><small>図鑑完成率</small><strong>'+Math.round(100*list.length/d.companies.length)+'%</strong></div><progress value="'+list.length+'" max="'+d.companies.length+'"></progress></div>'+
      '<div class="detail-layout"><section class="panel compact"><h2>業界別</h2><div class="breakdown">'+d.industries.map(([industry])=>'<span>'+industry+' <b>'+list.filter(c=>c.industry===industry).length+' / '+d.companies.filter(c=>c.industry===industry).length+'</b></span>').join('')+'</div></section>'+
      '<section class="panel compact"><h2>難易度別</h2><div class="breakdown">'+Array.from({length:5},(_,i)=>'<span>'+star(i+1)+' <b>'+list.filter(c=>c.difficulty===i+1).length+' / '+d.companies.filter(c=>c.difficulty===i+1).length+'</b></span>').join('')+'</div></section></div>'+
      '<h2 class="section-title">内定通知書</h2><div class="company-grid">'+(list.length?list.map(c=>'<article class="panel mini-cert">'+emblem(c,'large')+'<h3>'+c.name+'</h3><p>'+g.date(state.offers[c.id])+'</p>'+btn('通知書を見る','certificate:'+c.id,'primary')+btn('企業情報','company:'+c.id,'text-btn')+'</article>').join(''):'<div class="panel"><p>最初の内定通知書はここに登録されます。</p>'+btn('企業を探す','nav:companies','primary')+'</div>')+'</div>'+
      '<section class="panel history"><h2>選考結果</h2>'+(state.history.length?state.history.map(r=>'<div class="history-item">'+btn(d.companies[r.id].name,'company:'+r.id,'text-btn')+'<span>'+g.date(r.week)+'</span><b>'+r.result+'</b></div>').join(''):'<p>選考結果はまだありません。</p>')+'</section>';
  }
  function settings(){
    return title('SETTINGS','設定','効果音とセーブデータを管理します。')+
      '<section class="panel settings"><h2>効果音</h2><label class="setting-row">ミュート <input type="checkbox" id="mute" '+(state.mute?'checked':'')+'></label><label class="setting-row">音量 <input type="range" id="volume" min="0" max="100" value="'+Math.round(state.volume*100)+'"><output id="volume-value">'+Math.round(state.volume*100)+'%</output></label>'+btn('効果音を試す','sound')+'</section>'+
      '<section class="panel settings"><h2>セーブデータ</h2><p>操作はこのブラウザに自動保存されます。ファイルに書き出して別のブラウザに移せます。</p>'+
      '<div class="buttons">'+btn('エクスポート','export')+btn('インポート','import')+'<input id="import-file" type="file" accept=".json,application/json" hidden>'+btn('初期化','reset','danger')+'</div></section>';
  }
  function render(){
    header();
    const banners=state.active&&screen!=='interview'?'<div class="resume"><span>'+icon('clock')+d.companies[state.active.id].name+'の選考を中断中</span><div>'+btn('選考を再開','resume','primary')+btn('辞退','withdraw','text-btn')+'</div></div>':'';
    main.innerHTML=banners+({home,skills,companies,detail,interview,cards,book,settings}[screen]());
    if(screen==='companies'){document.querySelector('#company-query').value=filters.query;results();}
  }
  function dialog(html){
    modalContent.innerHTML=html;
    if(!modal.open)modal.showModal();
  }
  function confirmDialog(titleText,body,action,label){
    dialog('<div class="modal-body"><h2 id="modal-title">'+titleText+'</h2><p>'+body+'</p><div class="buttons">'+btn('キャンセル','close')+btn(label,action,'danger')+'</div></div>');
  }
  function certificate(id,celebrate=false){
    const c=d.companies[id];
    dialog('<div class="certificate '+(celebrate?'celebrate':'')+'">'+emblem(c,'huge')+'<p class="eyebrow">'+(celebrate?'内定獲得！ ・ 図鑑 '+offerCount()+' / '+d.companies.length:'OFFER LETTER')+'</p><h2 id="modal-title">内定通知書</h2><h3>'+c.name+'</h3><p>選考を通過されたことをお知らせします。<br>あなたと一緒に働けることを楽しみにしています。</p><p class="cert-date">'+g.date(state.offers[id])+'</p><div class="buttons">'+btn('閉じる','close')+btn('内定図鑑','open-book','primary')+'</div></div>');
  }
  function outcome(result){
    if(!result)return;
    save();
    if(result.entry){
      const {id,result:kind}=result.entry;
      companyId=id;move('detail');
      play(kind==='内定'?'offer':'fail');
      if(kind==='内定')certificate(id,true);
      else dialog('<div class="modal-body"><h2 id="modal-title">'+kind+'</h2><p>'+d.companies[id].name+'の選考は終了しました。活動や休息でポイントを整え、再挑戦できます。</p>'+btn('企業詳細へ','close','primary')+'</div>');
    }else{
      if(screen!=='interview')move('interview');
      else{
        render();
        const prompt=document.querySelector('.question');
        prompt.focus({preventScroll:true});
        prompt.scrollIntoView({block:'nearest'});
      }
      if(result.passed)announce('選考を通過しました');
      play(result.passed?'pass':'answer');
    }
  }
  let lastTraining=-Infinity;
  document.addEventListener('click',event=>{
    const button=event.target.closest('button[data-do]');
    if(!button||button.disabled)return;
    const [action,id,step,option,card]=button.dataset.do.split(':');
    switch(action){
      case 'nav':returnCompany=false;move(id);break;
      case 'train':{
        const now=performance.now();
        if(now-lastTraining<260)return;
        const result=g.train(state,Number(id));
        if(!result)return;
        save();render();
        const again=main.querySelector('.activity[data-do="'+button.dataset.do+'"]');
        again?.classList.add('activated');again?.focus({preventScroll:true});
        const gained=Object.values(result.gains).some(Boolean);
        const levelUp=Object.entries(result.gains).some(([i,n])=>Math.floor(state.max[i]/5)>Math.floor((state.max[i]-n)/5));
        const text=result.cards.length?'カード獲得 ・ '+result.cards.map(c=>c.name).join('、'):levelUp?'能力レベルアップ':Number(id)===d.activities.length-1?'能力ポイントを回復':gained?'能力ポイント獲得':'育成の進捗を記録';
        announce(text+(result.advanced?' ・ 翌週に進みました':''));
        play(result.cards.length?'card':levelUp?'growth':'train');
        lastTraining=performance.now();
        break;
      }
      case 'company':companyId=Number(id);move('detail');break;
      case 'page':catalogPage+=Number(id);results();document.querySelector('.filters').scrollIntoView({block:'start'});break;
      case 'equip':returnCompany=true;move('cards');break;
      case 'back-detail':returnCompany=false;move('detail');break;
      case 'start':outcome(g.start(state,Number(id)));break;
      case 'resume':if(state.active)move('interview');break;
      case 'answer':outcome(g.answer(state,Number(id),Number(step),Number(option),card==='none'?null:Number(card)));break;
      case 'card':if(g.toggle(state,Number(id))){save();render();announce('カードの装備を更新しました');}break;
      case 'certificate':certificate(Number(id));break;
      case 'open-book':modal.close();move('book');break;
      case 'close':modal.close();break;
      case 'withdraw':confirmDialog('選考を辞退しますか？','消費したポイントは戻りません。準備を整えて再応募できます。','withdraw-ok','辞退する');break;
      case 'withdraw-ok':modal.close();outcome(g.finish(state,'辞退'));break;
      case 'sound':play('offer');break;
      case 'reset':confirmDialog('セーブを初期化しますか？','能力、カード、内定、選考履歴、設定がすべて消去されます。','reset-ok','初期化する');break;
      case 'reset-ok':state=g.fresh();save();modal.close();move('home');announce('ゲームを初期化しました');break;
      case 'export':{
        const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));
        const link=document.createElement('a');link.href=url;link.download='career-save-v1.json';
        document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
        announce('セーブデータを書き出しました');break;
      }
      case 'import':confirmDialog('セーブを読み込みますか？','選択したファイルで、現在のセーブデータを上書きします。','import-ok','ファイルを選ぶ');break;
      case 'import-ok':modal.close();document.querySelector('#import-file').click();break;
    }
  });
  document.addEventListener('input',event=>{
    const el=event.target;
    if(el.dataset.filter){filters[el.dataset.filter]=el.value;catalogPage=1;results();}
    if(el.id==='volume'){state.volume=Number(el.value)/100;document.querySelector('#volume-value').value=el.value+'%';save();}
  });
  document.addEventListener('change',async event=>{
    const el=event.target;
    if(el.id==='mute'){state.mute=el.checked;save();}
    if(el.id==='import-file'&&el.files[0]){
      try{state=g.parse(await el.files[0].text());save();move(state.active?'interview':'home');announce('セーブデータを読み込みました');}
      catch{el.value='';announce('読み込めませんでした。対応するセーブファイルを選んでください。');}
    }
  });
  render();
})();
