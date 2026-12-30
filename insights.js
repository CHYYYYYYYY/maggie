"use strict";
// Each link carries a scope. A document uses b0001-001 in URLs, b0001/001 on disk.
const scopeSlug=scope=>scope.replace("/","-");
const statLink=(mode,value,scope="all",p=0)=>"stats/"+mode+"/"+scopeSlug(scope)+"/"+p+"/"+encodeURIComponent(value);
const dashboard=(scope,topic="")=>scope==="all"&&!topic?"stats":statLink("view",topic,scope);
const pct=(n,total)=>total?(100*n/total).toFixed(1).replace(/\.0$/,"")+"%":"0%";
const labelFor=id=>"记录 "+pad(docs.findIndex(d=>d.id===id)+1);
function scopeName(scope){
  if(scope==="all")return "全部聊天";
  if(fileById.has(scope))return labelFor(scope);
  return "第 "+(db.batches.findIndex(b=>b.batch===scope)+1)+" 批";
}
function scopeSelect(scope){
  const option=(id,name)=>'<option value="'+esc(id)+'"'+(scope===id?" selected":"")+'>'+esc(name)+'</option>';
  return '<label class="select">'+svg("folder")+'<select id="scope" aria-label="统计范围">'+option("all","全部聊天")+
    db.batches.map((b,i)=>'<optgroup label="第 '+(i+1)+' 批 · '+b.documents.length+' 份">'+option(b.batch,"第 "+(i+1)+" 批全部")+
      b.documents.map(d=>option(d.id,labelFor(d.id))).join("")+'</optgroup>').join("")+'</select>'+svg("down")+'</label>';
}
function ranking(s,scope,topic){
  const ranks=Metrics.rank(s,db.topics[topic]);
  const tabs=Object.keys(db.topics).map(g=>link(dashboard(scope,g),g,"chip"+(g===topic?" active":""))).join("");
  return '<section class="panel chart ranking"><div class="between"><h2>对话里的关键词</h2><small>按行计</small></div>'+
    '<div class="chips">'+tabs+'</div><div class="ranks">'+
    ranks.slice(0,8).map(([word,n],i)=>link(statLink("word",word,scope),'<small>'+pad(i+1)+'</small><span>'+esc(word)+'</span><progress aria-hidden="true" max="'+(ranks[0][1]||1)+'" value="'+n+'"></progress><b>'+num(n)+'</b>'+svg("right"),"rank")).join("")+
    '</div>'+(reader?"":'<form id="checkword" data-scope="'+esc(scope)+'">'+svg("search")+'<input type="search" aria-label="自定义关键词" placeholder="查一个词，比如「好想你」" required maxlength="100"><button class="outline">查次数</button></form>')+
    '<small class="caption">每行只计一次，点词查看分布。</small></section>';
}
function countPanel(s,value,custom){
  const count=d=>custom?custom[d.id]:d.words[value];
  const items=s.docs.map(d=>({id:d.id,n:Number(count(d))||0})).filter(d=>d.n>0).sort((a,b)=>b.n-a.n);
  const total=items.reduce((n,d)=>n+d.n,0);
  const summary=num(total)+" 行 · "+items.length+" 份记录 · 占可读行的 "+pct(total,s.count);
  return '<p class="hint">'+summary+'</p><div class="ranks">'+items.map(({id,n})=>
    '<div class="rank metric-row"><span>'+labelFor(id)+'</span><progress aria-hidden="true" max="'+items[0].n+'" value="'+n+'"></progress><b>'+num(n)+'</b></div>').join("")+'</div>';
}
async function showFrequency(scope,word){
  try{
    const route=location.hash;
    const results=await request("/frequency",{word});
    if(location.hash===route)showSheet("「"+word+"」",countPanel(Metrics.build(Metrics.filter(docs,scope)),word,results));
  }catch(e){toast(e.message);}
}
function drill(s,scope,value){
  const heading="「"+value+"」";
  return link(dashboard(scope),svg("back")+" 数据统计","text-link return")+
    head(heading,scopeName(scope)+" · 按记录分布")+
    '<div class="panel chart">'+countPanel(s,value)+'</div>';
}
function stats(){
  if(arg==="year")return yearReview();
  const [mode,slug,,...parts]=arg.split("/"),value=parts.join("/");
  const requested=slug?.replace("-","/");
  const scope=fileById.has(requested)||db.batches.some(b=>b.batch===requested)?requested:"all";
  const s=scope==="all"?allStats:Metrics.build(Metrics.filter(docs,scope));
  if(mode==="word")return drill(s,scope,value);
  const topic=Object.hasOwn(db.topics,value)?value:Object.keys(db.topics)[0];
  const n=s.count;
  const metrics=[
    ["pages","聊天总字数",num(s.written),"其中汉字 "+num(s.han)],
    ["chat","可读行数",num(n),num(s.total)+" 行原始文本"],
    ["folder","非空白字符",num(s.chars),"含标点和表情标记"],
    ["plans","表情标记",num(s.emotes),s.emoji.length+" 种方括号表情"],
  ];
  return head("数据统计",s.docs.length+" 份聊天记录 · 两人合计",scopeSelect(scope))+
    '<div class="overview figures">'+metrics.map(([ic,label,v,note])=>'<div class="meter"><span>'+svg(ic)+label+'</span><strong>'+v+'</strong><small>'+esc(note)+'</small></div>').join("")+'</div>'+
    '<div class="word-breakdown"><span>汉字 <b>'+num(s.han)+'</b></span><span>其他字母 <b>'+num(s.otherLetters)+'</b></span><span>数字 <b>'+num(s.numbers)+'</b></span><small>总字数不计标点、空白和表情</small></div>'+
    (scope==="all"||scope==="b0001"?'<div class="year-link">'+link("stats/year","翻开 2026 年度手记","text-link")+'</div>':"")+
    '<div class="stat-layout">'+(scope==="all"||scope==="b0001"?'<section id="trend" class="panel chart">'+trendPanel()+'</section>':"")+
    ranking(s,scope,topic)+'</div>';
}

const phases=[
  ["9 月",16,18],["10 月",12,15,0],["11 月",6,10,1],["12 月",1,5]
];
const trends=["总字数","想你","哈哈","晚安"];
function firstYear(){return Metrics.build(Metrics.filter(docs,"b0001"));}
function phaseStats([,a,b,part]){
  const phase=firstYear().docs.flatMap(d=>{
    const number=Number(d.id.split("/")[1]);
    if(number===11&&part!=null&&d.parts)return [{...d.parts[part],partial:true}];
    return number>=a&&number<=b?[d]:[];
  });
  return Metrics.build(phase);
}
let trendId=0;
function trendPanel(){
  const word=trends[trendId];
  const data=phases.map(phase=>{
    const s=phaseStats(phase);
    return trendId?Number(((s.words[word]||0)*100/(s.count||1)).toFixed(2)):s.written;
  });
  const top=Math.max(...data,1);
  return '<h2>从九月聊到年末</h2><div class="chips">'+
    trends.map((name,i)=>btn("trend",name,"chip"+(i===trendId?" active":""),'aria-pressed="'+(i===trendId)+'" data-id="'+i+'"')).join("")+'</div>'+
    '<p class="trend-hint">'+(trendId?'包含「'+word+'」的行占可读行的比例':'每月聊天字数')+' · 点柱子看明细</p><div class="periods">'+
    data.map((v,i)=>{
      const height=Math.round(100*v/top);
      return btn("period",'<b>'+num(v)+(trendId?"%":"")+'</b><svg viewBox="0 0 80 106" preserveAspectRatio="none" aria-hidden="true"><rect rx="5" x="10" y="'+(106-height)+'" width="60" height="'+height+'"/></svg><span>'+phases[i][0]+'</span>',"period",'data-id="'+i+'"');
    }).join("")+'</div><small class="caption">按记录顺序估算月份，混合片段只计入总数。</small>';
}
function selectTrend(id){
  trendId=id;
  $("#trend").innerHTML=trendPanel();
  $('#trend button[aria-pressed="true"]').focus({preventScroll:true});
}
function openPeriod(id){
  const p=phases[id],s=phaseStats(p),word=trends[trendId];
  showSheet(p[0]+" · 阶段小记",'<div class="breakdown"><h3>'+num(s.written)+' 字 · '+num(s.count)+' 行</h3>'+
    (trendId?'<p>有 '+num(s.words[word]||0)+' 行提到了「'+word+'」。</p>':"")+
    s.docs.map(d=>link(dashboard(d.id),'<span>'+labelFor(d.id)+(d.partial?' · '+p[0]+'部分':'')+'</span><b>'+num(d.han+d.otherLetters+d.numbers)+' 字</b>',"date-card")).join("")+'</div>');
}
function yearReview(){
  const s=firstYear();
  const chapter=[
    ["九月","这段距离，开车要多久？","刚把定位发过去，那头已经说要开车来接我了。","timeline/22"],
    ["十月","人群里想起一个人","十月十二日，在一桌人的说笑声里，忽然确定了自己的心意。","timeline/62"],
    ["十一月","前桌和后桌，在一起了","十一月六日。以前坐在同一间教室的两个人，这回隔着太平洋谈起了恋爱。","timeline/7"],
    ["十二月","一个风雨交加的星期天","耳边是雨声，手边是李若桃。等下次见面，我们一起去取。","timeline/122"]
  ];
  return link("stats","回到统计","text-link")+
    '<section class="year-intro">'+fish()+'<h1>我们的 2026</h1><p>再读一遍，从九月到十二月。</p></section>'+
    '<div class="chapters">'+chapter.map(([m,h,p,href])=>link(href,'<div><small>'+m+'</small><h2>'+h+'</h2><p>'+p+'</p></div>',"chapter")).join("")+'</div>'+
    '<div class="year-end"><h2>那些说过很多遍的话</h2><p>最初收下的 '+s.docs.length+' 份记录里，'+
    '「想你」在 '+num(s.words["想你"]||0)+' 行里出现过，「晚安」有 '+num(s.words["晚安"]||0)+' 行。最长的一次笑，连着打了 '+s.longest+' 个哈。</p>'+
    '<div class="actions">'+link("letter","读年末的信","btn coral")+link("plans","看看想一起做的事","outline")+'</div></div>';
}
