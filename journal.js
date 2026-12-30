"use strict";
function clocks(){
  const now=new Date();
  const city=(name,zone)=>{
    const v=new Intl.DateTimeFormat("en-GB",{hour:"2-digit",minute:"2-digit",hourCycle:"h23",timeZone:zone}).format(now);
    return '<span>'+svg(+v.slice(0,2)<6||+v.slice(0,2)>=18?"moon":"sun")+name+' <b>'+v+'</b></span>';
  };
  return city("圣迭戈","America/Los_Angeles")+city("苏州","Asia/Shanghai");
}
const ideaGroup="约会灵感";
const categories=["约好了","想一起","愿望",ideaGroup];
const themes=["校园","心事","日常","吃喝","旅行","运动","游戏","影音","其他"];
const stages=["高中时","毕业以后","2026 年 9 月","2026 年 10 月","2026 年 11 月","2026 年 12 月"];
const onList=p=>p.group!==ideaGroup;
const option=(value,label,selected=false)=>'<option value="'+esc(value)+'"'+(selected?" selected":"")+'>'+esc(label)+'</option>';
function orderedMoments(){
  // Keep the storage index for editing and old links. Unknown stages follow the existing ones.
  const groups=[...new Set([...stages,...db.timeline.map(x=>x.group)])];
  return db.timeline.map((x,i)=>({...x,i})).sort((a,b)=>groups.indexOf(a.group)-groups.indexOf(b.group));
}
function matchesGroup(x,g){
  if(page==="timeline")return !g||x.group===g;
  if(g==="待完成")return onList(x)&&!x.done;
  if(g==="已完成")return x.done;
  return g?x.group===g:onList(x);
}
function shelf(list,groups,size){
  const focus=/^\d+$/.test(arg)?Number(arg):-1;
  const params=arg.startsWith("browse?")?new URLSearchParams(arg.slice(7)):new URLSearchParams();
  const legacy=page==="timeline"&&arg.startsWith("g/")?arg.slice(2):arg;
  const requested=params.get("g")||legacy;
  const selected=list.find(x=>x.i===focus);
  const group=selected?(page==="plans"&&!onList(selected)?ideaGroup:""):groups.includes(requested)?requested:"";
  const theme=themes.includes(params.get("t"))?params.get("t"):"";
  const url=(g,t,n=1)=>{
    const q=new URLSearchParams();
    if(g)q.set("g",g);
    if(t)q.set("t",t);
    if(n>1)q.set("p",n);
    return page+(q.size?"/browse?"+q:"");
  };
  const inGroup=list.filter(x=>matchesGroup(x,group));
  const byTheme=x=>!theme||(x.theme||"其他")===theme;
  const count=g=>list.filter(x=>matchesGroup(x,g)&&byTheme(x)).length;
  const visible=inGroup.filter(byTheme);
  const pages=Math.max(1,Math.ceil(visible.length/size));
  const found=visible.findIndex(x=>x.i===focus);
  const index=found>=0?Math.floor(found/size)+1:Math.min(pages,Math.max(1,parseInt(params.get("p"),10)||1));
  const start=(index-1)*size;
  const rows=visible.slice(start,start+size);
  const chips=["",...groups].map(g=>{
    const label=g?g.replace(/^2026 年 (?=\d+ 月)/,""):(page==="plans"?"全部清单":"全部");
    return link(url(g,theme),esc(label)+" <b>"+count(g)+"</b>","chip"+(g===group?" active":"")+(g===ideaGroup?" idea-chip":""));
  }).join("");
  const available=themes.map(t=>[t,inGroup.filter(x=>(x.theme||"其他")===t).length]);
  const picker='<label class="topic-select"><select aria-label="按主题筛选" data-jump>'+
    option(url(group,""),"全部主题 · "+inGroup.length,!theme)+
    available.filter(([t,n])=>n||t===theme).map(([t,n])=>option(url(group,t),t+" · "+n,theme===t)).join("")+
    '</select>'+svg("down")+'</label>';
  const pager=pages<=1?"":'<div class="leaf-pages" role="group" aria-label="翻页">'+
    (index>1?link(url(group,theme,index-1),svg("back")+"上一页"):'<span>'+svg("back")+'上一页</span>')+
    '<select data-jump aria-label="跳到第几页">'+
    Array.from({length:pages},(_,k)=>option(url(group,theme,k+1),"第 "+(k+1)+" / "+pages+" 页",k+1===index)).join("")+'</select>'+
    (index<pages?link(url(group,theme,index+1),"下一页"+svg("arrow")):'<span>下一页'+svg("arrow")+'</span>')+'</div>';
  const range=rows.length?((start+1)+"–"+(start+rows.length)+" / "+visible.length):"0";
  const clean=(group||theme)?link(page,"清除筛选","reset-shelf"):"";
  const controls='<div class="shelf-tools"><div>'+picker+'<small>'+range+'</small>'+clean+'</div>'+pager+'</div>';
  return {focus,group,count,url,theme,rows,controls,pager,chips};
}
function timeline(){
  const desc=getPref("timeorder","desc")==="desc";
  const dense=getPref("timeline")==="compact";
  const list=orderedMoments();
  if(desc)list.reverse();
  const groups=[...new Set(list.map(x=>x.group))];
  const {rows,count,focus:selected,group:current,chips,controls,pager,url,theme}=shelf(list,groups,10);
  const groupUrl=g=>url(g,theme);
  const order=btn("order",(desc?"从新到旧":"从旧到新"),"sub-button");
  const view=btn("density",(dense?"展开详情":"精简视图"),"sub-button");
  let old="";
  const cards=rows.map(x=>{
    const newGroup=old!==x.group;
    old=x.group;
    return (newGroup?'<div class="month"><i></i><h2>'+esc(x.group)+'</h2><small>'+count(x.group)+' 件</small></div>':"")+
    '<article id="item'+x.i+'" class="moment'+(selected===x.i?" picked":"")+'"><i class="node"></i>'+
    '<div class="moment-content">'+
    '<div class="between"><span class="order">'+esc(x.theme||"其他")+'</span><div class="actions">'+
    (reader?"":icon("edit","edit","编辑"+x.title,'data-id="'+x.i+'"'))+'</div></div>'+
    '<div class="moment-row"><div class="body"><h3>'+esc(x.title)+'</h3>'+
    '<p>'+esc(x.note)+'</p></div></div>'+
    '</div></article>';
  }).join("");
  return head("我们的时光","从高中到现在，记下了 "+list.length+" 件事。",(reader?"":btn("new",svg("plus")+"记一件事")))+
    '<div class="time-layout"><div class="journal">'+timeStrip(view,order)+'<div class="filters">'+
    '<div class="chips">'+chips+'</div>'+controls+'</div>'+
    '<div class="stream'+(dense?" dense":"")+'">'+(cards||empty('这个组合还没有时光，试试其他主题。'))+'</div>'+pager+'</div>'+
    '<aside class="context"><div class="directory"><h3>时光索引</h3>'+
    ["",...groups].map(g=>link(groupUrl(g),'<span>'+esc(g||"全部时光")+'</span><strong>'+count(g)+'</strong>',"index-link"+(g===current?" chosen":""))).join("")+
    '</div><div class="side-clock">'+fish()+'<div class="clocks">'+clocks()+'</div></div></aside></div>';
}
function tick(i){
  const done=db.plans[i].done;
  if(reader)return '<span aria-hidden="true" class="readonly-mark'+(done?" filled":"")+'">'+(done?svg("tick"):"")+"</span>";
  return btn("toggle",done?svg("tick"):"","tick"+(done?" done":""),'aria-pressed="'+done+'" aria-label="'+(done?"标记未完成":"标记完成")+'：'+esc(db.plans[i].title)+'" data-id="'+i+'"');
}
function planProgress(){
  const list=db.plans.filter(onList),done=list.filter(x=>x.done).length;
  return '<div class="plan-progress"><div><small>共同完成</small><strong>'+done+' / '+list.length+'</strong></div><progress aria-label="清单完成进度" max="'+(list.length||1)+'" value="'+done+'"></progress><span>'+Math.round(done*100/(list.length||1))+'%</span></div>';
}
function plans(){
  const list=db.plans.map((p,i)=>({...p,i}));
  const groups=[...new Set(["待完成","已完成",...categories.slice(0,3),...list.filter(onList).map(x=>x.group),ideaGroup])];
  const {rows,focus,group,chips,controls,pager}=shelf(list,groups,12);
  const n=list.filter(onList).length;
  const cards=rows.map(x=>{
    const id='data-id="'+x.i+'"';
    return '<article id="item'+x.i+'" class="card panel'+(x.done?" checked":"")+(x.i===focus?" picked":"")+'">'+
      '<div class="between"><div class="actions">'+(onList(x)?tick(x.i):"")+
      '<span class="tag kind-'+categories.indexOf(x.group)+'">'+esc(x.done?"已完成":x.group)+'</span>'+
      '<small>'+esc(x.theme||"其他")+'</small></div>'+
      (reader?"":icon("edit","edit","编辑"+x.title,id))+'</div>'+
      '<div class="card-title"><h3>'+esc(x.title)+'</h3></div><p>'+esc(x.note)+'</p>'+
      (reader||onList(x)?"":btn("adopt",svg("plus")+"加入「想一起」","adopt",id))+
      '</article>';
  }).join("");
  const note=group===ideaGroup&&reader?"从我们聊过的小事里想出的约会点子，还没约定。":group===ideaGroup?"从我们聊过的细节延伸出的点子，还没约定。加入「想一起」后才计入清单。":
    group==="愿望"?"这里也收着各自提过的小愿望，不一定是两个人已经说好的事。":"";
  return head("共同约定","清单里有 "+n+" 件事，另有 "+(list.length-n)+" 条约会灵感。",(reader?"":btn("new",svg("plus")+"添加约定")))+
    planPicker()+planProgress()+'<div class="filters"><div class="chips">'+chips+'</div>'+
    (note?'<p class="shelf-note">'+note+'</p>':"")+controls+'</div>'+
    '<div class="grid">'+(cards||empty("这个分类暂时没有条目。"))+'</div>'+pager;
}
