/* Combine per-document summaries without requesting individual messages. */
const Metrics = (() => {
  const spans=["1–4","5–10","11–20","21–50","51+"];
  function build(docs){
    const totals={docs,count:0,total:0,chars:0,han:0,otherLetters:0,numbers:0,hidden:0,blanks:0,lengths:[0,0,0,0,0],
                  words:Object.create(null),emotes:0,longest:0};
    const emoji=new Map();
    for(const d of docs){
      for(const k of ["count","total","chars","han","otherLetters","numbers","hidden","blanks"])totals[k]+=d[k];
      d.lengths.forEach((n,i)=>totals.lengths[i]+=n);
      for(const [word,n] of Object.entries(d.words))totals.words[word]=(totals.words[word]||0)+n;
      for(const [label,n] of Object.entries(d.emoji)){
        totals.emotes+=n;
        emoji.set(label,(emoji.get(label)||0)+n);
      }
      totals.longest=Math.max(totals.longest,d.longest);
    }
    totals.written=totals.han+totals.otherLetters+totals.numbers;
    totals.emoji=[...emoji].sort((a,b)=>b[1]-a[1]);
    totals.mean=(totals.chars/(totals.count||1)).toFixed(1);
    return totals;
  }
  function rank(s,terms){
    return terms.map(w=>[w,s.words[w]||0]).sort((a,b)=>b[1]-a[1]);
  }
  function filter(docs,scope){
    return docs.filter(d=>!scope||scope==="all"||scope===d.id||d.id.startsWith(scope+"/"));
  }
  return {build,rank,filter,spans};
})();
if(typeof module!=="undefined")module.exports=Metrics;
