"use strict";
const $ = s=>document.querySelector(s);
const reader=document.documentElement.dataset.edition==="reader";
const title={home:"首页",timeline:"时光",plans:"约定",calendar:"日历",stats:"统计",letter:"信箱"};
document.body.classList.toggle("reading",reader);
const paths = {
 calendar:"M4 5h16v16H4zM8 3v4M16 3v4M4 10h16M9 14h1M14 14h1M9 17h1",
 letter:"M2 5h20v14H2zM3 6l9 7 9-7M3 18l6-6m12 6-6-6",
 shuffle:"M3 6h2c6 0 7 12 14 12M3 18h2c3 0 4-2 5-4m4-5q2-3 5-3m-2-3 3 3-3 3m0 6 3 3-3 3",
 zoom:"M20 20l-5-5M10 4a6 6 0 1 0 0 12 6 6 0 1 0 0-12M7 10h6m-3-3v6",
 minimize:"M20 20l-5-5M10 4a6 6 0 1 0 0 12 6 6 0 1 0 0-12M7 10h6",
 stats:"M4 20V9h4v11zm7 0V3h4v17zm7 0v-8h3v8z",
 settings:"M5 6h14M3 12h18M7 18h10",save:"M6 3h12v18l-6-4-6 4zM9 9l2 2 4-4",
 sort:"M7 20V4L3 8m14-4v16l4-4M7 4l4 4m6 12-4-4",
 right:"m9 5 7 7-7 7",down:"m5 9 7 7 7-7",pluscircle:"M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M8 12h8m-4-4v8",
 sun:"M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M20 4l-2 2M6 18l-2 2",
 moon:"M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z",
 pages:"M12 6c-2-2-6-2-10-2v15c3-1 7-1 10 1 3-2 7-2 10-1V4c-4 0-8 0-10 2Zm0 0v14",
 folder:"M2 7V4h7l3 3h10v13H2ZM2 10h20",
 home:"M3 10 12 3l9 7v10H3Zm6 10v-7h6v7",
 chat:"M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-9l-6 4v-4H3V6a2 2 0 0 1 2-2ZM7 9h10M7 13h6",
 timeline:"M5 5A9 9 0 1 1 3 13M5 1v5H1m11 1v6l4 2",
 people:"M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21a8 7 0 1 1 16 0",
 plans:"M12 21 4 13C-2 6 6 0 12 7c6-7 14-1 8 6Z",
 search:"M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6",
 arrow:"M4 12h16m-6-6 6 6-6 6",plus:"M12 4v16M4 12h16",edit:"M5 15 17 3l4 4L9 19l-6 2Zm9-9 4 4",
 close:"m6 6 12 12M6 18 18 6",tick:"m4 12 6 6L21 6",
 upload:"M12 16V3m-5 5 5-5 5 5M4 16v5h16v-5",back:"M20 12H4m6-6-6 6 6 6"
};
const svg = k => ['right','back','arrow'].includes(k)?'': '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[k]+'"/></svg>';
const esc = s => String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const link = (to,txt,c="text-link")=>'<a class="'+c+'" href="#'+esc(to)+'">'+txt+'</a>';
const btn = (action,txt,c="btn",attrs="")=>'<button type="button" class="'+c+'" data-action="'+action+'" '+attrs+'>'+txt+'</button>';

const num=n=>Number(n).toLocaleString("en-US");
const pad=n=>String(n).padStart(2,"0");
const icon=(action,key,label,attrs="")=>btn(action,svg(key),"icon-button",'aria-label="'+esc(label)+'" title="'+esc(label)+'" '+attrs);
const head=(name,sub,action="",kicker="")=>'<div class="headline"><div>'+(kicker?'<div class="eyebrow">'+esc(kicker)+'</div>':"")+'<h1>'+esc(name)+'</h1><p>'+esc(sub)+'</p></div><div class="actions">'+action+'</div></div>';
const empty=(msg="还没有内容。")=>'<div class="empty">'+svg("pages")+'<span>'+esc(msg)+'</span></div>';
const groupTitle=(name,to="",label="查看全部")=>'<div class="bar"><h2>'+esc(name)+'</h2>'+(to?link(to,esc(label)+svg("arrow")):"")+'</div>';
const nav=$("nav"), modal=$("#modal"), editor=$("#editor"), main=$("#page"), query=$("#query"),finder=$("#finder"),sheet=$("#sheet");
let db, docs, page, arg, total, allStats, statusTimer, fileById;
const getPref=(key,fallback="")=>{try{return localStorage.getItem("paperboat:v2:"+key)||fallback;}catch{return fallback;}};
function setPref(key,val){try{localStorage.setItem("paperboat:v2:"+key,val);}catch{toast("当前浏览器不能保存偏好。");}}
nav.innerHTML=Object.entries(title).map(([k,n])=>'<a class="nav-link" aria-label="'+n+'" href="#'+k+'">'+n+'</a>').join("");
$(".search-btn").innerHTML=svg("search")+'<span>搜索</span>';
if(reader)$("#bring").remove();
else $("#bring").innerHTML=svg("upload");
$("#search").insertAdjacentHTML("afterbegin",svg("search"));
function toast(s){
  clearTimeout(statusTimer);$("#toast").textContent=s;
  statusTimer=setTimeout(()=>$("#toast").textContent="",3500);
}
function setupMusic(){
  const audio=$("#new-year-audio"), button=$("#music-toggle");
  audio.volume=0.5;
  // Browsers that block sound on entry may allow it during a normal first tap.
  const triggers=["click","touchend","keydown","WeixinJSBridgeReady"];
  const options={capture:true,passive:true};
  function stopRetrying(){
    for(const name of triggers)document.removeEventListener(name,retry,options);
  }
  function retry(event){
    if(!button.contains(event.target)&&audio.paused&&!audio.error)play(true);
  }
  async function play(automatic){
    try{
      await audio.play();
    }catch(err){
      if(err.name==="AbortError")return;
      reflect();
      if(!automatic)toast("音乐暂时没能播放，请稍后再试。");
    }
  }
  function reflect(){
    const active=!audio.paused&&!audio.error;
    button.classList.toggle("playing",active);
    const label=(active?"暂停":"播放")+"新年音乐《零点的来信》";
    button.title=label;
    button.setAttribute("aria-label",label);
  }
  audio.addEventListener("playing",()=>{
    stopRetrying();
    reflect();
  });
  audio.addEventListener("pause",reflect);
  audio.addEventListener("error",reflect);
  button.addEventListener("click",()=>{
    stopRetrying();
    if(!audio.paused&&!audio.error){
      audio.pause();
      return;
    }
    if(audio.error)audio.load();
    play(false);
  });
  if(audio.paused){
    for(const name of triggers)document.addEventListener(name,retry,options);
    play(true);
  }else reflect();
}
setupMusic();
async function load(){
  const embedded=reader&&$("#journal-data");
  if(embedded)db=JSON.parse(embedded.textContent);
  else{
    const resp=await fetch(reader?"./journal.json":"/data",{cache:"no-store"});
    const json=await resp.json();
    if(!resp.ok)throw Error(json.error||"读取失败");
    db=json;
  }
  docs=db.batches.flatMap(b=>b.documents);
  fileById=new Map(docs.map(d=>[d.id,d]));
  allStats=Metrics.build(docs);total=allStats.total;
  $("#count").textContent="Maggie 手记　 /　 苏州与圣迭戈";
  $(".local").textContent=reader?"只读手记":"本机手记";
}
function showSheet(name,body,wide=false){
  sheet.className=wide?"wide":"";
  sheet.innerHTML='<div class="sheet-head between"><h2 id="sheetTitle">'+esc(name)+'</h2>'+icon("close","close","关闭")+'</div><div class="sheet-body">'+body+'</div>';
  if(!sheet.open)sheet.showModal();
  sheet.scrollTop=0;
}
async function request(path,v){
  if(reader)throw Error("这是只读版。");
  const res=await fetch(path,{method:"POST",headers:{"Content-Type":"application/json","X-Paperboat":db.nonce},body:JSON.stringify({...v,version:db.version})});
  const json=await res.json();
  if(!res.ok)throw Error(json.error||"未能保存。");
  return json.result;
}
async function save(v){
  const result=await request("/update",v);
  await load();return result;
}
editor.addEventListener("submit",async e=>{
  e.preventDefault();
  const submit=editor.querySelector('[type="submit"]');submit.disabled=true;
  const data=new FormData(editor);
  const obj={...Object.fromEntries(data),...editing,done:data.has("done")};
  const type=obj.type;
  try{
    if(type==="anniversaries"){
      await submitDate(data);
      return;
    }
    if(type==="import"){
      obj.files=[];
      let size=0;
      for(const f of data.getAll("files")){
        size+=f.size;
        if(size>8388608)throw Error("文件过大，请分批导入。");
        const bytes=new Uint8Array(await f.arrayBuffer());
        let str="";
        for(let i=0;i<bytes.length;i+=16384)str+=String.fromCharCode(...bytes.subarray(i,i+16384));
        obj.files.push({name:f.name,data:btoa(str)});
      }
    }
    const result=await save(obj);
    modal.close();
    if(type==="import"){navigate("stats");toast(result);}
    else{navigate(type+"/"+(obj.index??db[type].length-1));toast(result);}
  }catch(e){$("#error").textContent=e.message;}
  finally{submit.disabled=false;}
});
function navigate(hash){
  if(location.hash==="#"+hash)draw();else location.hash=hash;
}
function field(label,name,value="",attr=""){
  return '<label>'+label+'<input name="'+name+'" value="'+esc(value)+'" '+attr+'></label>';
}
function area(label,name,value="",rows=4){
  return '<label>'+label+'<textarea rows="'+rows+'" name="'+name+'" required>'+esc(value)+'</textarea></label>';
}
let editing;
function openForm(type,index=null){
  editing={type,index};
  let body="",heading=index===null?"添加条目":"编辑条目";
  if(type==="import"){
    heading="导入聊天";
    body='<p class="muted">选择 UTF-8 的 TXT，支持多选。相同文件跳过，部分重叠的内容按原样保留。不推送到远端。</p>'+
      field("选择文件 · 合计最多 8 MB","files","",'type="file" accept=".txt" multiple required')+
      field("批次说明（可选）","note","",'placeholder="例如：一月上旬，按导出顺序" maxlength="300"')+
      '<p class="muted">完整原件保存在本机。阅读副本仅按规则遮盖部分敏感信息，同步前仍需人工检查。</p>';
  }else{
    const x=index===null?{}:db[type][index];
    const kinds=[...new Set([...categories,...db.plans.map(p=>p.group)])];
    const grouping=type==="plans"
      ?'<label>分类<select name="group">'+kinds.map(k=>option(k,k,k===(x.group||"想一起"))).join("")+'</select></label>'
      :field("时间或阶段","group",x.group,'list="stages" maxlength="80" required')+
       '<datalist id="stages">'+[...new Set(db.timeline.map(t=>t.group))].map(g=>option(g,g)).join("")+'</datalist>';
    editing.ref=x.ref||"";
    body=field("标题","title",x.title,'maxlength="80" required')+grouping+
      '<label>主题<select name="theme">'+themes.map(t=>option(t,t,t===(x.theme||"其他"))).join("")+'</select></label>'+
      area("笔记","note",x.note)+
      (type==="plans"?'<label class="row"><input type="checkbox" name="done" '+(x.done?"checked":"")+'>已完成</label>':"");
  }
  editor.innerHTML='<div class="between"><h2>'+heading+'</h2>'+btn("close",svg("close"),"icon-button",'aria-label="关闭"')+'</div>'+body+'<p id="error" role="alert"></p><div class="actions">'+btn("close","取消","outline")+'<button class="btn" type="submit">'+(type==="import"?"导入本机":"保存到本机")+'</button></div>';
  if(type==="plans"){
    const done=editor.elements.done,group=editor.elements.group;
    const syncDone=()=>{
      done.disabled=group.value===ideaGroup;
      if(done.disabled)done.checked=false;
    };
    group.addEventListener("change",syncDone);
    syncDone();
  }
  modal.showModal();
}

function openSearch(){
  if(finder.open||modal.open||sheet.open)return;
  $("#quick").innerHTML='<div class="between"><small>常用搜索</small>'+icon("close","close","关闭搜索")+'</div><div class="chips">'+["高中","森林公园","泰山","下雪","环球"].map(q=>link("search/0/"+encodeURIComponent(q),q,"chip")).join("")+'</div>';
  finder.showModal();query.focus();query.select();
}
function search(){
  const word=arg.trim(), q=word.toLocaleLowerCase();
  if(!q)return head("搜索","输入想找的字词。");
  const matches=[];
  function check(s,url,info,aux=""){
    let i=s.toLocaleLowerCase().indexOf(q);
    if(i<0)return;
    matches.push({s,i,url,info,aux});
  }
  for(const k of ["timeline","plans"]){
    db[k].forEach((x,i)=>check([x.title,x.note,x.group,x.theme].filter(Boolean).join(" · "),k+"/"+i,title[k]+" · "+x.title));
  }
  const index=Math.min(Math.max(0,parseInt((location.hash.split("/")[1]),10)||0),Math.max(0,Math.floor((matches.length-1)/40)));
  const jump=p=>"search/"+p+"/"+encodeURIComponent(word);
  const roll='<div class="between">'+(index?link(jump(index-1),"上一页"):"<span></span>")+'<small>第 '+(index+1)+' / '+Math.max(1,Math.ceil(matches.length/40))+' 页</small>'+(matches.length>(index+1)*40?link(jump(index+1),"下一页"):"<span></span>")+'</div>';
  return head("搜索「"+word+"」","共 "+num(matches.length)+" 处结果 · 时光和约定")+
    (matches.length?roll+'<div class="panel results">'+matches.slice(index*40,index*40+40).map(({s,i,url,info,aux})=>link(url,
      '<small>'+esc(info)+'</small><div>'+(i>45?"…":"")+esc(s.slice(Math.max(0,i-45),i))+'<mark>'+esc(s.slice(i,i+word.length))+'</mark>'+esc(s.slice(i+word.length,i+word.length+90))+(s.length>i+word.length+90?"…":"")+'</div><div class="muted">'+esc(aux)+'</div>',"hit")).join("")+"</div>"+roll:empty("没找到相同的字词，试试更短的说法。"));
}

document.addEventListener("click",async e=>{
  const b=e.target.closest("[data-action]");
  if(!b||!db)return;
  const i=Number(b.dataset.id);
  try{
    if(reader&&["toggle","adopt","edit","new","import"].includes(b.dataset.action))return;
    if(keepsakeAction(b))return;
    switch(b.dataset.action){
      case "date-add":openDateEditor(b.dataset.date);break;
      case "date-edit":openDateEditor(null,i);break;
      case "date-remove":confirmDateRemoval();break;
      case "adopt":
        b.disabled=true;
        await save({...db.plans[i],type:"plans",index:i,group:"想一起",done:false});
        draw(true);toast("已加入「想一起」，可以在编辑里改回灵感。");break;
      case "toggle":
        b.disabled=true;
        await save({...db.plans[i],type:"plans",index:i,done:!db.plans[i].done});
        draw(true);toast(db.plans[i].done?"已记为完成。":"已放回待完成。");break;
      case "edit":openForm(page,i);break;
      case "new":openForm(page);break;
      case "import":openForm("import");break;
      case "close":b.closest("dialog").close();break;
      case "search":openSearch();break;
      case "order":
        setPref("timeorder",getPref("timeorder","desc")==="desc"?"asc":"desc");
        draw(true);break;
      case "density":
        setPref("timeline",getPref("timeline")==="compact"?"detail":"compact");
        draw(true);break;
    }
  }catch(e){toast(e.message);}finally{b.disabled=false;}
});
$("#search").addEventListener("submit",e=>{
  e.preventDefault();
  if(query.value.trim()){finder.close();navigate("search/0/"+encodeURIComponent(query.value.trim()));}
});
for(const popup of [finder,sheet]){
  popup.addEventListener("click",e=>{
    if(e.target.closest("a"))popup.close();
    if(e.target===popup){
      const r=popup.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)popup.close();
    }
  });
}
main.addEventListener("submit",e=>{
  const form=e.target;
  e.preventDefault();
  const value=form.querySelector("input").value.trim();
  if(!value)return;
  if(form.id==="checkword")showFrequency(form.dataset.scope,value);
});
main.addEventListener("change",e=>{
  if(e.target.matches("select[data-jump]"))navigate(e.target.value);
  if(e.target.id==="scope")navigate(dashboard(e.target.value,arg.split("/")[3]||""));
});
window.addEventListener("keydown",e=>{
  if(db&&(e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"){
    e.preventDefault();openSearch();
  }
});
window.addEventListener("hashchange",()=>{
  if(finder.open)finder.close();
  if(sheet.open)sheet.close();
  if(db)draw();
});
function draw(keep=false){
  if(/^#(?:chat|letters|people|album)(?:\/|$)/.test(location.hash))history.replaceState(null,"","#home");
  const [first,...rest]=location.hash.slice(1).split("/");
  page=Object.hasOwn(title,first)||first==="search"?first:"home";
  if(page==="search")rest.shift();
  const raw=rest.join("/");
  try{arg=(page==="timeline"||page==="plans")&&raw.startsWith("browse?")?raw:decodeURIComponent(raw);}catch{arg="";}
  const i=Object.keys(title).indexOf(page);
  Array.from(nav.children).forEach((el,n)=>{el.classList.toggle("sel",n===i);if(n===i)el.setAttribute("aria-current","page");else el.removeAttribute("aria-current");});
  query.value=page==="search"?arg:"";
  document.title=(title[page]||"搜索")+" · Maggie 手记";
  main.innerHTML=({home,timeline,stats,plans,search,calendar,letter}[page])();
  if(page==="letter")positionLetter();
  if(!keep){
    window.scrollTo(0,0);
    const focus=(/^\d+$/.test(arg)?$("#item"+arg):null);
    if(focus)focus.scrollIntoView({block:"center"});
  }
  for(const chip of main.querySelectorAll(".chip.active")){
    const strip=chip.parentElement;
    if(strip.scrollWidth>strip.clientWidth){
      strip.scrollLeft=chip.getBoundingClientRect().left-strip.getBoundingClientRect().left-(strip.clientWidth-chip.offsetWidth)/2;
    }
  }
}

setInterval(refreshTime,15000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)refreshTime()});
load().then(()=>{initKeepsakes();draw()}).catch(e=>{main.textContent="无法打开资料库："+e.message;});
