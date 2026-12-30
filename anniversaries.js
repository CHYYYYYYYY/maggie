"use strict";
// Shared dates are read-only. Custom dates belong to the local journal or this browser.
const dateStorage="paperboat:v2:anniversaries";
const minDay="1900-01-01",maxDay="2099-12-31";
function validDay(day){
  return typeof day==="string" && /^\d{4}-\d{2}-\d{2}$/.test(day) &&
    Number.isFinite(midnight(day)) && iso(midnight(day))===day;
}
function validateDayEntry(x){
  if(!x||!validDay(x.date)||x.date<minDay||x.date>maxDay)
    throw Error("请选择 1900 到 2099 年之间的有效日期。");
  if(typeof x.title!=="string"||!x.title.trim()||x.title.length>40)
    throw Error("请填写纪念日名称，最多 40 个字。");
  if(typeof x.note!=="string"||x.note.length>300||typeof x.yearly!=="boolean")
    throw Error("请检查备注和重复设置。");
}
function browserDates(){
  let list;
  try{list=JSON.parse(localStorage.getItem(dateStorage)??"[]");}
  catch{throw Error("无法读取本浏览器的纪念日，请检查网站存储设置。");}
  if(!Array.isArray(list))throw Error("本浏览器的纪念日格式有误。");
  list.forEach(validateDayEntry);
  return list;
}
function datesOn(items,day){
  return items.filter(x=>x.date===day || (x.yearly&&x.date<day&&x.date.slice(4)===day.slice(4)));
}
function occurrence(x,today){
  let target=x.date;
  if(x.yearly&&target<today){
    // Leap-day anniversaries only happen in years with a real February 29.
    let year=+today.slice(0,4);
    do{target=String(year++)+x.date.slice(4);}while(target<today||!validDay(target));
  }
  return {...x,target,left:Math.round((midnight(target)-midnight(today))/dayMs)};
}
function turnMonth(year,month,step){
  return iso(Date.UTC(year,month-1+step,1)).slice(0,7);
}
function eventCard(x){
  const time=x.left<0?(-x.left)+" 天前":x.left?"还剩 "+x.left+" 天":"就是今天";
  return link("calendar/"+x.target,'<div><h3>'+esc(x.title)+'</h3><small>'+dateName(x.target)+
    '</small></div><b>'+time+'</b>',"date-card");
}
function agendaEntry(x){
  const actions=x.url?link(x.url,x.url==="letter"?"打开信箱":"去看那段时光"):
    '<div class="anniversary-actions"><small>'+(x.yearly?"每年重复":"仅这一天")+'</small>'+
    btn("date-edit",svg("edit")+"编辑","sub-button",'data-id="'+x.index+'" aria-label="编辑纪念日：'+esc(x.title)+'"')+'</div>';
  return '<article><h3>'+esc(x.title)+'</h3>'+(x.note?'<p>'+esc(x.note)+'</p>':"")+actions+'</article>';
}

let myDates=[],dateIssue="";
function calendar(){
  dateIssue="";
  try{myDates=reader?browserDates():db.anniversaries;}
  catch(e){dateIssue=e.message;myDates=[];}
  const items=sharedDates.concat(myDates.map((x,index)=>({...x,index,url:null})));
  const now=suzhouToday();
  const requested=arg.length===7?arg+"-01":arg;
  const picked=validDay(requested)&&requested>=minDay&&requested<=maxDay?requested:now;
  const year=+picked.slice(0,4),month=+picked.slice(5,7),key=picked.slice(0,7);
  const skip=(new Date(midnight(key+"-01")).getUTCDay()+6)%7;
  const last=new Date(Date.UTC(year,month,0)).getUTCDate();
  const selected=datesOn(items,picked),monthGroup=year+" 年 "+month+" 月";
  const stage=db.timeline.filter(t=>t.group===monthGroup);
  const squares=Array.from({length:skip},()=>"<i></i>").join("")+Array.from({length:last},(_,n)=>{
    const k=key+"-"+pad(n+1),entries=datesOn(items,k);
    const label=[dateName(k),...entries.map(x=>x.title)].join(" · ");
    return '<a href="#calendar/'+k+'" aria-label="'+esc(label)+'" class="day'+(k===now?" today":"")+
      (k===picked?" chosen":"")+(entries.length?" special":"")+'"'+(k===picked?' aria-current="date"':"")+'>'+
      (n+1)+(entries.length?svg("plans"):"")+'</a>';
  }).join("");
  const sorted=items.map(x=>occurrence(x,now)).sort((a,b)=>a.left-b.left);
  const past=sorted.filter(x=>x.left<0).reverse();
  const add=btn("date-add",svg("plus")+"添加纪念日","btn",'data-date="'+picked+'"');
  return head("我们的日历","按苏州时间，记住两个人的日子。",link("calendar","今天","outline")+add)+
    (dateIssue?'<p role="alert">'+esc(dateIssue)+'</p>':"")+
    '<div class="calendar-layout"><div class="panel dates"><div class="between">'+(key==="1900-01"?"<span></span>":link("calendar/"+turnMonth(year,month,-1),"上个月"))+
    '<h2>'+monthGroup+'</h2>'+(key==="2099-12"?"<span></span>":link("calendar/"+turnMonth(year,month,1),"下个月"))+'</div>'+
    '<div class="month-grid">'+"一二三四五六日".split("").map(d=>"<small>"+d+"</small>").join("")+squares+'</div>'+
    '<div class="agenda"><small>'+dateName(picked)+'</small>'+
    (selected.length?selected.map(agendaEntry).join(""):'<p class="free-day">这一天还没有纪念日。</p>')+
    (stage.length?link("timeline/g/"+encodeURIComponent(monthGroup),"这个月的时光 · "+stage.length+" 件","month-stories"):"")+'</div></div>'+
    '<aside class="upcoming"><h2>下一次纪念日</h2>'+sorted.filter(x=>x.left>=0).map(eventCard).join("")+
    (past.length?'<details class="past-dates"><summary>过去的纪念日 · '+past.length+'</summary>'+past.map(eventCard).join("")+'</details>':"")+
    '<div class="panel city-card"><div class="clocks">'+clocks()+'</div><small>两座城市，同一刻</small></div></aside></div>';
}

function openDateEditor(day,index=null){
  if(dateIssue)throw Error(dateIssue);
  const x=index===null?{date:day,title:"",note:"",yearly:true}:myDates[index];
  if(!x)throw Error("找不到这条纪念日，请刷新。");
  editing={type:"anniversaries",index,original:myDates};
  const heading=index===null?"添加纪念日":"编辑纪念日";
  editor.innerHTML='<div class="between"><h2 id="date-heading">'+heading+'</h2>'+icon("close","close","关闭")+'</div>'+
    field("纪念日名称","title",x.title,'placeholder="例如：第一次一起看海" required maxlength="40"')+
    field("日期","date",x.date,'type="date" min="'+minDay+'" max="'+maxDay+'" required')+
    '<label class="row"><input name="yearly" type="checkbox" '+(x.yearly?"checked":"")+'>每年重复</label>'+
    '<label>备注（选填）<textarea rows="3" name="note" maxlength="300" placeholder="写下这一天想记住的事">'+esc(x.note)+'</textarea></label>'+
    '<p id="error" role="alert"></p><div class="actions">'+
    (index===null?"":btn("date-remove","删除","sub-button"))+btn("close","取消","outline")+
    '<button type="submit" class="btn">保存</button></div>';
  modal.setAttribute("aria-labelledby","date-heading");
  modal.addEventListener("close",()=>modal.removeAttribute("aria-labelledby"),{once:true});
  modal.showModal();
  editor.elements.title.focus();
}
async function submitDate(data){
  const {index,original,remove}=editing;
  const x=remove?original[index]:{title:data.get("title").trim(),date:data.get("date"),
    note:data.get("note").trim(),yearly:data.has("yearly")};
  if(!remove){
    validateDayEntry(x);
    if(sharedDates.some(y=>y.title===x.title&&y.date===x.date)||
       original.some((y,i)=>i!==index&&y.title===x.title&&y.date===x.date))
      throw Error("这一天已经有同名纪念日了。");
  }
  if(reader){
    const list=browserDates();
    if(JSON.stringify(list)!==JSON.stringify(original))
      throw Error("纪念日已在其他页面更新，请刷新后重试。");
    if(remove)list.splice(index,1);
    else if(index===null)list.push(x);
    else list[index]=x;
    try{localStorage.setItem(dateStorage,JSON.stringify(list));}
    catch{throw Error("保存失败，请检查浏览器存储权限和剩余空间。");}
  }else{
    await save({...x,type:"anniversaries",index,remove:!!remove});
  }
  modal.close();
  if(remove)draw(true);
  else navigate("calendar/"+x.date);
  toast(remove?"已删除纪念日":"纪念日已保存");
}
function confirmDateRemoval(){
  const x=editing.original[editing.index];
  editing.remove=true;
  editor.innerHTML='<h2 id="date-heading">删除纪念日？</h2><p class="muted">确定删除「'+esc(x.title)+
    '」吗？'+(x.yearly?"之后每年也不再标记这一天。":"")+'</p><p id="error" role="alert"></p><div class="actions">'+
    btn("close","取消","outline")+'<button type="submit" class="btn coral">确认删除</button></div>';
  editor.querySelector('[data-action="close"]').focus();
}
