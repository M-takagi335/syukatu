const {test}=require('node:test');
const assert=require('node:assert/strict');
global.window={};
require('../js/data.js');
require('../js/game.js');
const d=window.CareerData,g=window.CareerGame;
const take=(s,i=0,id=null)=>g.answer(s,s.active.token,s.active.step,i,id);
const clear=(s,id)=>{
  let result=g.start(s,id);
  while(result.active)result=take(s);
  return result;
};

test('20業界・100社、100問以上、30枚。全社の基本ルートが育成上限以内',()=>{
  assert.equal(new Set(d.companies.map(c=>c.name)).size,100);
  assert.equal(new Set(d.companies.map(c=>c.industry)).size,20);
  assert.ok(new Set(Object.values(d.questions)).size>=100);
  assert.equal(d.cards.length,30);
  assert.ok(new Set(d.companies.map(c=>JSON.stringify(g.required(g.plan(c))))).size>=75);
  for(const c of d.companies){
    const s=g.fresh();
    s.max.fill(d.balance.cap);s.points.fill(d.balance.cap);
    assert.ok(g.affordable(s,g.required(g.plan(c))),c.name);
    assert.equal(clear(s,c.id).entry.result,'内定',c.name);
  }
});

test('育成は両ステータスを上げ、週更新と休息が回復させる',()=>{
  const s=g.fresh();
  g.train(s,0);
  assert.equal(s.max[4],7);assert.equal(s.points[4],7);assert.equal(s.left,4);
  s.points[0]=0;
  for(let i=0;i<4;i++)g.train(s,1);
  assert.equal(s.week,1);assert.equal(s.left,5);assert.equal(s.points[0],3);
  g.train(s,d.activities.length-1);
  assert.equal(s.points[0],5);
  for(let i=0;i<150;i++)g.train(s,0);
  assert.equal(s.max[4],d.balance.cap);
  assert.deepEqual(g.parse(JSON.stringify(s)),s);
});

test('開始時から内定を取れ、再取得は図鑑で重複しない',()=>{
  const s=g.fresh();
  const candidate=g.search(s)[0].company;
  assert.equal(g.gap(s,candidate),0);
  assert.equal(clear(s,candidate.id).entry.result,'内定');
  g.train(s,d.activities.length-1);
  assert.equal(clear(s,candidate.id).entry.result,'内定');
  assert.equal(Object.keys(s.offers).length,1);
  assert.equal(s.history.length,2);
});

test('回答は現在値だけ消費し、保存後に再開でき、同じ操作トークンは二重消費されない',()=>{
  const s=g.fresh();s.max.fill(20);s.points.fill(20);
  g.start(s,4);
  const {step,token}=s.active, cost=g.options(s)[0][0].cost;
  assert.equal(g.train(s,0),undefined);
  take(s);
  const restored=g.parse(JSON.stringify(s));
  assert.deepEqual(restored,s);
  for(const [i,n] of Object.entries(cost)){assert.equal(s.points[i],20-n);assert.equal(s.max[i],20);}
  assert.equal(g.answer(s,token,step,0,null),undefined);
  assert.deepEqual(restored,s);
});

test('払えない回答は拒否し、回答が尽きたら不合格から復帰できる',()=>{
  const s=g.fresh(), c=d.companies[4], q=g.plan(c);
  const initial=q[0].options[0].cost;
  s.max.fill(20);s.points.fill(0);
  for(const [i,n] of Object.entries(initial))s.points[i]=n;
  assert.equal(g.start(s,c.id).active,true);
  assert.equal(take(s,1),undefined);
  assert.equal(take(s).entry.result,'不合格');
  assert.ok(s.points.every(n=>n===0));
  g.train(s,d.activities.length-1);
  assert.ok(s.points.every(n=>n===d.balance.rest));
  assert.ok(g.start(s,c.id));
});

test('ガクチカの解除・装備上限・軽減・使い切り・選考後の再利用',()=>{
  const s=g.fresh();
  assert.equal(g.toggle(s,0),false);
  for(const i of [0,1,2,3])for(let j=0;j<6;j++)g.train(s,i);
  const card=d.cards.find(c=>c.skill===4&&g.earned(s,c));
  assert.equal(g.toggle(s,card.id),true);
  assert.equal(g.toggle(s,2),true);assert.equal(g.toggle(s,3),true);assert.equal(g.toggle(s,4),false);
  s.max.fill(32);s.points.fill(32);
  g.start(s,4);
  const choice=g.options(s).findIndex(group=>group.some(o=>o.id===card.id));
  assert.ok(choice>=0);
  const group=g.options(s)[choice], withCard=group.find(o=>o.id===card.id);
  assert.equal(withCard.cost[4],Math.max(0,group[0].cost[4]-card.discount));
  take(s,choice,card.id);
  assert.ok(s.active.used.includes(card.id));
  assert.ok(g.options(s).every(group=>group.every(o=>o.id!==card.id)));
  g.finish(s,'辞退');g.start(s,4);
  assert.ok(g.options(s).some(group=>group.some(o=>o.id===card.id)));
});

test('企業検索、業界・規模・難易度・内定状態の複合絞り込み',()=>{
  const s=g.fresh(),c=d.companies[0];
  assert.equal(g.search(s,{query:'通信'}).length,5);
  assert.equal(g.search(s,{query:'  継波  ',industry:c.industry,size:String(c.size),difficulty:'1',offered:'no'})[0].company.id,c.id);
  clear(s,c.id);
  assert.equal(g.search(s,{query:'継波',offered:'no'}).length,0);
  assert.equal(g.search(s,{query:'継波',offered:'yes'}).length,1);
  assert.throws(()=>g.parse(JSON.stringify({...s,version:99})));
  assert.throws(()=>g.parse(JSON.stringify({...s,points:s.points.map(()=>-1)})));
});
