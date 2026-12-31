"use strict";
const sharedDates=[
 ["2026-11-06","在一起的日子","十一月六日，我们正式在一起了。","timeline/7"],
 ["2026-10-12","确定喜欢你的那天","那天没有发生什么特别的事，只是做着自己的事，也一直想到你。","timeline/62"],
 ["2026-12-31","给 Maggie 的新年信","两页纸，最后写下年年有余，年年有宇。","letter"],
 ["2027-01-01","一起迎新年","从前就有的习惯，今年也照旧。","timeline/11"]
].map(([date,title,note,url])=>({date,title,note,url,yearly:true}));
const dayMs=86400000;
const iso=d=>new Date(d).toISOString().slice(0,10);
const midnight=s=>Date.parse(s+"T00:00:00Z");
function suzhouToday(){
  const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Shanghai",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
  const obj=Object.fromEntries(parts.map(o=>[o.type,o.value]));
  return [obj.year,obj.month,obj.day].join("-");
}
const dateName=key=>key.slice(0,4)+" 年 "+Number(key.slice(5,7))+" 月 "+Number(key.slice(-2))+" 日";
function fish(){
  return '<span class="minnow" aria-hidden="true"></span>';
}
function bunny(alt=""){
  return '<img class="bunny" src="./fish-bunny.png" width="448" height="448" alt="'+alt+'">';
}
function datePickerButton(){
  return btn("pick-plan",bunny()+"抽个约会","sub-button date-pick");
}
function home(){
  const n=db.plans.filter(onList).length, d=suzhouToday();
  const days=Math.floor((midnight(d)-midnight(sharedDates[0].date))/dayMs)+1;
  const latest=orderedMoments().reverse().slice(0,3);
  const next=db.plans.map((x,i)=>({...x,i})).filter(x=>!x.done&&onList(x)).slice(0,3);
  return '<section class="intro"><div class="intro-copy"><div class="since">SINCE　2026.11.06</div>'+
    '<h1>Maggie <i>&amp;</i> 我</h1>'+
    '<div class="actions">'+link("letter",svg("letter")+"拆开新年信","btn")+link("timeline","翻阅时光","outline")+'</div>'+
    '<div class="clocks">'+clocks()+'</div></div>'+
    '<div class="fish-friends" role="img" aria-label="戴蝴蝶结的小猫趴在一条蓝鱼上，另一条小蓝鱼游了过来">'+
      '<span class="cat"></span><span class="bubbles"></span><span class="friend"></span></div></section>'+
    '<section class="totals">'+[
      ["在一起的第",Math.max(0,days),"天","calendar"],
      ["记下的时光",db.timeline.length,"件","timeline"],
      ["一起写下的字",num(allStats.written),"字","stats"],
      ["约定与心愿",n,"件","plans"]
    ].map(([label,v,u,to])=>link(to,'<span>'+label+'</span><strong>'+v+'<em>'+u+'</em></strong>',"total")).join("")+'</section>'+
    '<div class="duet"><section><div class="bar"><h2>最近的时光</h2>'+btn("pick-memory","随手翻一件","sub-button")+'</div>'+
    latest.map(x=>link("timeline/"+x.i,'<span>'+esc(x.title)+'</span><small>'+esc(x.group.replace(/^2026 年 /,""))+'</small>',"line-item")).join("")+'</section>'+
    '<section><div class="bar"><h2>下次见面</h2>'+datePickerButton()+'</div>'+
    (next.map(x=>'<div class="wish-row">'+(reader?"":tick(x.i))+link("plans/"+x.i,'<span>'+esc(x.title)+'</span><small>'+esc(x.theme)+'</small>',"line-item")+'</div>').join("")||link("plans","看看完成的约定"))+'</section></div>'+
    link("stats/year",'<span>我们的 2026</span><small>翻开年度手记</small>',"almanac");
}
function refreshTime(){
  if(!db)return;
  if(lastDate!==suzhouToday()){lastDate=suzhouToday();if(["home","calendar"].includes(page))draw(true);}
  document.querySelectorAll(".clocks").forEach(c=>c.innerHTML=clocks());
}
function timeStrip(view,order){
  return '<div class="ribbon">'+link("calendar",svg("calendar")+"纪念日历","sub-button")+
   btn("pick-memory","随手翻一件","sub-button")+'<div class="actions">'+view+order+'</div></div>';
}
function planPicker(){
  return '<div class="ribbon">'+datePickerButton()+link("calendar",svg("calendar")+"看看日历","sub-button")+'</div>';
}
let previousChoice=-1;
function randomPlan(){
  const items=db.plans.map((x,i)=>({...x,i})).filter(x=>onList(x)&&!x.done);
  if(!items.length){toast("清单里的事都完成了。");return;}
  const pool=items.length===1?items:items.filter(x=>x.i!==previousChoice);
  const x=pool[Math.floor(Math.random()*pool.length)];
  previousChoice=x.i;
  showSheet("这次做什么？",'<div class="pick">'+bunny("一条在水下吐泡泡的兔子鱼")+'<small>'+esc(x.group)+" · "+esc(x.theme)+'</small><h3>'+esc(x.title)+'</h3><p>'+esc(x.note)+'</p><div class="actions">'+
    link("plans/"+x.i,"去清单看看","btn")+(items.length>1?btn("pick-plan","换一件","outline"):"")+"</div></div>");
}

let lastDate=suzhouToday();
function letterSource(n){
  return document.getElementById("scan-"+n)?.textContent||"./letter-"+n+".png";
}
function letter(){
  const n=Number(arg);
  if(n!==1&&n!==2)return '<section class="postbox">'+
    '<div class="salute">2026 年 12 月 31 日</div><h1>给 Maggie 的新年信</h1>'+
    '<a class="envelope" href="#letter/1" aria-label="拆开信封"><span class="enclosed">亲爱的 Maggie，展信佳。</span>'+
    '<span class="fold"></span><span class="flap"></span><span class="bunny-stamp">'+bunny()+'</span>'+
    '<i class="wax">'+fish()+'</i><b>To Maggie</b></a>'+
    link("letter/1",svg("letter")+"拆开信封","btn coral")+'<p>两页手写信　·　从圣迭戈寄往苏州</p></section>';
  return '<section class="letter-view"><div class="page-tools">'+link("letter",svg("letter")+"收起","sub-button")+
    '<span>新年信　'+n+' / 2</span>'+btn("zoom",svg("zoom")+"放大看","sub-button",'aria-pressed="false"')+
    '</div><div class="paper-window" tabindex="0" aria-label="手写信">'+
    '<img fetchpriority="high" class="letter-page" src="'+letterSource(n)+'" alt="给 Maggie 的新年信原件，第 '+n+' 页" width="1344" height="1792"></div>'+
    '<div class="page-foot">'+(n===1?link("letter/2","读下一页","btn"):link("letter/1","读上一页","outline")+link("letter","合上信封","btn"))+'</div></section>';
}
function zoomLetter(ev){
  const box=$(".paper-window"),img=$(".letter-page");
  if(!box)return;
  const p=img.getBoundingClientRect(),x=ev?(ev.clientX-p.left)/p.width:.5,y=ev?(ev.clientY-p.top)/p.height:0;
  const zoom=box.classList.toggle("zoomed");
  const b=$('[data-action="zoom"]');
  b.setAttribute("aria-pressed",String(zoom));
  b.innerHTML=zoom?svg("minimize")+"缩小":svg("zoom")+"放大看";
  box.scrollLeft=zoom?img.width*x-box.clientWidth/2:0;
  box.scrollTop=zoom?img.height*y-box.clientHeight/2:0;
}
function positionLetter(){
  const box=$(".paper-window");
  if(!box)return;
  const n=Number(arg);
  let start;
  const turn=(dir)=>{if(n+dir>=1&&n+dir<=2)navigate("letter/"+(n+dir));};
  const scan=box.querySelector("img");
  scan.addEventListener("click",zoomLetter);
  function retryScan(){
    if(!scan.isConnected||scan.dataset.retried||scan.src.startsWith("data:"))return;
    scan.dataset.retried="1";
    scan.src=letterSource(n)+"?retry=1";
  }
  scan.addEventListener("error",retryScan,{once:true});
  if(scan.complete&&!scan.naturalWidth)retryScan();
  box.addEventListener("touchstart",ev=>{start=ev.touches.length===1?ev.touches[0]:null;},{passive:true});
  box.addEventListener("touchend",ev=>{
    if(!start||box.classList.contains("zoomed")||window.visualViewport?.scale>1)return;
    const end=ev.changedTouches[0],dx=end.clientX-start.clientX,dy=end.clientY-start.clientY;
    if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.4)turn(dx<0?1:-1);
    start=null;
  },{passive:true});
  const next=new Image();
  next.fetchPriority="low";next.src=letterSource(3-n);
}
function keepsakeAction(b){
  const id=Number(b.dataset.id);
  switch(b.dataset.action){
    case "pick-plan":randomPlan();break;
    case "pick-memory":{
      const next=db.timeline.map((x,i)=>i).filter(i=>String(i)!==arg);
      if(next.length)navigate("timeline/"+next[Math.floor(Math.random()*next.length)]);
      break;
    }
    case "zoom":zoomLetter();break;
    case "trend":selectTrend(id);break;
    case "period":openPeriod(id);break;
    default:return false;
  }
  return true;
}
function initKeepsakes(){
  window.addEventListener("keydown",e=>{
    if(e.metaKey||e.altKey||e.ctrlKey||e.defaultPrevented||$("dialog[open]")||!$(".paper-window"))return;
    if(e.key==="Escape")navigate("letter");
    if(!$(".paper-window.zoomed")){
      if(e.key==="ArrowRight"&&arg==="1")navigate("letter/2");
      if(e.key==="ArrowLeft"&&arg==="2")navigate("letter/1");
    }
  });
}
