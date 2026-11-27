window.CareerGame = (() => {
  const d=window.CareerData, b=d.balance;
  const key='career-simulation-v1', version=1;
  const between=(n,a,z)=>Number.isSafeInteger(n)&&n>=a&&n<=z;
  const fresh=()=>({version, week:0,left:b.actions,points:d.skills.map(()=>b.start),max:d.skills.map(()=>b.start),
    counts:d.activities.map(()=>0),practice:d.skills.map(()=>0),log:[],history:[],offers:{},deck:[],active:null,volume:0.35,mute:false});
  const recover=(s,n)=>{s.points=s.points.map((value,i)=>Math.min(s.max[i],value+n));};
  const growth=(s,id)=>Object.fromEntries(Object.entries(d.activities[id][1]).map(([i,n])=>{
    const interval=1+Math.floor(s.max[i]/12);
    const gain=Math.min(b.cap-s.max[i],Math.floor((s.practice[i]+n)/interval));
    return [i,gain];
  }));
  const earned=(s,card)=>s.counts[card.index]>=card.count;
  function train(s,id) {
    if(s.active||!d.activities[id])return;
    const previous=d.cards.filter(card=>earned(s,card));
    const gains=growth(s,id), rest=id===d.activities.length-1;
    const before=s.points.slice();
    if(rest)recover(s,b.rest);
    for(const [i,n] of Object.entries(d.activities[id][1])){
      s.practice[i]=(s.practice[i]+n)%(1+Math.floor(s.max[i]/12));
      s.max[i]+=gains[i];
      s.points[i]+=gains[i];
    }
    s.counts[id]++;
    const week=s.week;
    if(--s.left===0){s.left=b.actions;s.week++;recover(s,b.recovery);}
    const cards=d.cards.filter(card=>earned(s,card)&&!previous.includes(card));
    s.log.unshift({id,week,gains,restored:s.points.reduce((total,p,i)=>total+p-before[i]-(gains[i]||0),0)});
    s.log.length=Math.min(s.log.length,80);
    return {gains,cards,advanced:s.week!==week};
  }
  function cost(a,x,b,y){return a===b?{[a]:x+y}:{[a]:x,[b]:y};}
  function plan(c){
    const q=[];
    c.flow.forEach((stage,index)=>{
      const count=stage>=4&&c.difficulty>=3?2:1;
      for(let step=0;step<count;step++){
        const i=q.length, main=c.focus[i%3];
        const stageSkill=[3,3,2,1,0,6,9][stage];
        const secondary=[stageSkill,c.cultureSkill,b.sizeSkill[c.size]][i%3];
        const difficulty=c.difficulty;
        const alt1=(main+3+(c.group%2))%10, alt2=(main+6)%10;
        const lastQuestion=index===c.flow.length-1&&step===count-1;
        q.push({stage,index,text:d.questions[lastQuestion?'c'+c.id:'s'+stage+'-'+((c.id+index+step)%2)], options:[
          {text:d.answers[main],cost:cost(main,difficulty+1,secondary,Math.ceil(difficulty/2))},
          {text:d.answers[alt1],cost:cost(alt1,difficulty+2,(secondary+2)%10,Math.ceil(difficulty/2))},
          {text:d.answers[alt2],cost:cost(alt2,difficulty+1,(secondary+5)%10,Math.ceil(difficulty/2)+1)}
        ]});
      }
    });
    return q;
  }
  function required(q){
    const sum={};
    for(const item of q)for(const [i,n] of Object.entries(item.options[0].cost))sum[i]=(sum[i]||0)+n;
    return sum;
  }
  const affordable=(s,costs)=>Object.entries(costs).every(([i,n])=>s.points[i]>=n);
  const gap=(s,c)=>Object.entries(required(plan(c))).reduce((sum,[i,n])=>sum+Math.max(0,n-s.points[i]),0);
  function adjusted(costs,card){
    if(!card||!costs[card.skill])return costs;
    return {...costs,[card.skill]:Math.max(0,costs[card.skill]-card.discount)};
  }
  function toggle(s,id){
    const card=d.cards[id];
    if(s.active||!card||!earned(s,card))return false;
    if(s.deck.includes(id))s.deck=s.deck.filter(n=>n!==id);
    else if(s.deck.length<3)s.deck.push(id);
    else return false;
    return true;
  }
  function start(s,id){
    if(s.active||!d.companies[id])return;
    s.active={id,step:0,deck:s.deck.slice(),used:[],token:(s.history[0]?.token||0)+1};
    return resolve(s);
  }
  function options(s){
    const a=s.active;
    if(!a)return [];
    const question=plan(d.companies[a.id])[a.step];
    return question.options.map(option=>{
      const cards=a.deck.filter(id=>!a.used.includes(id)&&option.cost[d.cards[id].skill]);
      return [null,...cards].map(id=>({id,text:option.text,cost:adjusted(option.cost,d.cards[id])}));
    });
  }
  function finish(s,result){
    const a=s.active;
    if(!a)return;
    const entry={id:a.id,week:s.week,result,step:a.step,token:a.token};
    if(result==='内定'&&!Object.hasOwn(s.offers,a.id))s.offers[a.id]=s.week;
    s.history.unshift(entry);
    s.active=null;
    return {entry};
  }
  function resolve(s){
    const a=s.active, q=plan(d.companies[a.id]);
    if(a.step===q.length)return finish(s,'内定');
    if(!options(s).some(group=>group.some(option=>affordable(s,option.cost))))return finish(s,'不合格');
    return {active:true};
  }
  function answer(s,token,step,index,card){
    const a=s.active;
    if(!a||a.token!==token||a.step!==step)return;
    const selected=options(s)[index]?.find(option=>option.id===card);
    if(!selected||!affordable(s,selected.cost))return;
    const q=plan(d.companies[a.id]);
    for(const [i,n] of Object.entries(selected.cost))s.points[i]-=n;
    if(card!==null)a.used.push(card);
    a.step++;
    return {...resolve(s),passed:q[step].index!==q[a.step]?.index};
  }
  const validArray=(value,length,predicate)=>Array.isArray(value)&&value.length===length&&value.every(predicate);
  const cardList=value=>Array.isArray(value)&&value.length<=3&&new Set(value).size===value.length&&value.every(id=>between(id,0,d.cards.length-1));
  const validCompany=id=>between(id,0,d.companies.length-1);
  const validWeek=n=>between(n,0,Number.MAX_SAFE_INTEGER-100);
  const validToken=n=>between(n,1,Number.MAX_SAFE_INTEGER-100);
  function parse(text){
    const s=JSON.parse(text);
    if(!s||s.version!==version||!validWeek(s.week)||!between(s.left,1,b.actions)||
      !validArray(s.max,10,n=>between(n,b.start,b.cap))||!validArray(s.points,10,(n,i)=>between(n,0,s.max[i]))||
      !validArray(s.practice,10,n=>between(n,0,2))||
      !validArray(s.counts,d.activities.length,validWeek)||!cardList(s.deck)||!s.deck.every(id=>earned(s,d.cards[id]))||
      !s.offers||Array.isArray(s.offers)||typeof s.offers!=='object'||
      !Object.entries(s.offers).every(([id,week])=>String(Number(id))===id&&validCompany(Number(id))&&validWeek(week))||
      !Array.isArray(s.log)||!s.log.every(r=>r&&between(r.id,0,d.activities.length-1)&&validWeek(r.week)&&between(r.restored,0,100)&&
        r.gains&&typeof r.gains==='object'&&Object.entries(r.gains).every(([id,n])=>String(Number(id))===id&&between(Number(id),0,9)&&between(n,0,5)))||
      !Array.isArray(s.history)||!s.history.every(r=>r&&validCompany(r.id)&&validWeek(r.week)&&validToken(r.token)&&
        between(r.step,0,plan(d.companies[r.id]).length)&&['内定','不合格','辞退'].includes(r.result))||
      typeof s.mute!=='boolean'||typeof s.volume!=='number'||s.volume<0||s.volume>1)throw new Error('セーブデータの形式が無効です。');
    const a=s.active;
    if(a!==null&&(!a||!validCompany(a.id)||!validToken(a.token)||!between(a.step,0,plan(d.companies[a.id]).length-1)||
      !cardList(a.deck)||!cardList(a.used)||!a.deck.every(id=>s.deck.includes(id))||!a.used.every(id=>a.deck.includes(id))))throw new Error('選考データの形式が無効です。');
    if(a&&!options(s).some(group=>group.some(option=>affordable(s,option.cost))))finish(s,'不合格');
    return s;
  }
  function search(s,{query='',industry='',size='',difficulty='',offered='',sort='fit'}={}){
    const term=query.normalize('NFKC').trim().toLowerCase();
    return d.companies.filter(c=>(!industry||c.industry===industry)&&(size===''||c.size===Number(size))&&
      (!difficulty||c.difficulty===Number(difficulty))&&(!offered||Object.hasOwn(s.offers,c.id)===(offered==='yes'))&&
      (!term||[c.name,c.business,c.industry,c.culture].join(' ').normalize('NFKC').toLowerCase().includes(term)))
      .map(c=>({company:c,missing:gap(s,c)}))
      .sort((a,b)=>sort==='salary'?b.company.salary-a.company.salary:sort==='fit'?a.missing-b.missing||a.company.difficulty-b.company.difficulty||a.company.id-b.company.id:a.company.id-b.company.id);
  }
  const date=week=>{const months=Math.floor(week/4);return (3+Math.floor((months+3)/12))+'年生 '+((months+3)%12+1)+'月 第'+(week%4+1)+'週';};
  return {key,fresh,parse,train,growth,earned,toggle,plan,required,gap,start,options,answer,affordable,finish,search,date};
})();
