'use strict';
// Analytical records share the article URL, version history, source list and watch state.
function opChecks(t){return (D.operatorStudies?.checks||[]).filter(r=>r.key===t.key)}
function opSchedule(t){
 const checks=opChecks(t).sort((a,b)=>a.due.localeCompare(b.due));
 if(!checks.length)return '';
 const next=checks[0];
 return (next.blocked?'待补核':next.due<=date?'已到核查日':'下次核查 '+next.due)+(checks.length>1?' · '+next.question:'')
}
function opRetail(){
 const rows=D.operatorStudies?.retail||[];
 return '<div class="opRetail">'+rows.map((v,i)=>'<details '+(i?'':'open')+'><summary><b>'+esc(v.title)+'</b><small>'+v.members.map(id=>esc(byId[id].name)).join('　/　')+'</small></summary><p>'+esc(v.finding).replace(/。(日本 Alpen|美国 REI|迪卡侬德国)/,'。</p><p>$1')+'</p><p class="opLimit">'+esc(v.limit)+'</p><p><strong>接着看　</strong>'+esc(v.next)+'</p><small>上次核实 '+esc(v.verified)+(v.blocked?' · 仍待核':v.due<=date?' · 到期待核':' · 下次核查 '+esc(v.due))+'</small><details class="opEvidence"><summary>核对 '+v.sources.length+' 份依据</summary>'+v.sources.map(s=>'<p>'+ext(s.url,s.label)+'<small>'+esc(s.locator)+'</small></p>').join('')+'</details>'+(v.prior?.length?'<details class="opEvidence"><summary>上次判断与本次变化</summary><p>'+esc(v.delta)+'</p>'+v.prior.map(x=>'<p>'+esc(x.checked+'　'+x.finding)+'</p>'+x.sources.map(y=>ext(y.url,y.label)).join(' ')).join('')+'</details>':'')+'</details>').join('')+'</div>'
}
function opTable(header,rows){
 const line=(values,tag)=>'<tr>'+values.map((v,i)=>i?'<'+tag+'>'+esc(String(v))+'</'+tag+'>':'<th scope="'+(tag==='th'?'col':'row')+'">'+esc(String(v))+'</th>').join('')+'</tr>';
 return '<table><thead>'+line(header,'th')+'</thead><tbody>'+rows.map(row=>line(row,'td')).join('')+'</tbody></table>'
}
function opCard(title,body,caption){
 return '<figure class="opVisual"><figcaption>'+esc(title)+'</figcaption>'+body+'<small>'+esc(caption)+'</small></figure>'
}
function opDtc(x,i=3){
 const pct=n=>(n>0?'+':'')+n.toFixed(1)+'%';
 const rows=x.rates[0].map((r,j)=>[j+1===x.rates[0].length?'累计':'Q'+(j+1),pct(r),pct(x.rates[i][j]),x.breadth[j]+'/4']);
 return opTable(['期间','全球','剔除后','增长区数'],rows)
}
document.addEventListener('change',e=>{
 if(e.target.id!=='opExclude')return;
 const x=D.operatorStudies.figures['columbia-dtc-regions'];
 document.getElementById('opDtcTable').innerHTML=opDtc(x,Number(e.target.value))
})
function opGraphic(t){
 const db=D.operatorStudies;if(!db||t.change==='推翻')return '';
 const x=db.figures[t.key];
 if(t.key==='europe-recovery'&&x){
  const f=x.firms.map(m=>'<a href="'+esc(D.fin[m.id].online)+'" target="_blank" rel="noopener noreferrer"><span>'+esc(D.fin[m.id].entity)+'</span>'+m.signs.map(n=>n?'<span>盈</span>':'<span class="opMinus">亏</span>').join('')+'</a>').join('');
  return opCard('亏损的公司，哪些走了出来？',opTable(['年度','上年亏','新亏','扭亏','当年亏'],x.rows)+
  '<details class="opEvidence"><summary>逐家核对 '+x.firms.length+' 家公司</summary><div class="opMatrix"><div><span>点公司名查原文</span>'+[x.rows[0][0]-1,...x.rows.map(y=>y[0])].map(y=>'<span>'+y+'</span>').join('')+'</div>'+f+'</div></details>','单位为家。按同一批法人年末净利润配对。上年亏损加新转亏，减去扭亏，得到当年亏损。')
 }
 if(t.key==='columbia-dtc-regions'&&x){
  return opCard('换个地区，直销还增长吗？','<label class="opChoice">两年同期都去掉<select id="opExclude">'+['美国','拉美及亚太','欧洲、中东和非洲','加拿大'].map((q,i)=>'<option value="'+(i+1)+'" '+(i===2?'selected':'')+'>'+q+'</option>').join('')+'</select></label><div aria-live="polite" id="opDtcTable">'+opDtc(x)+'</div>','报告美元同比。增长区数始终按全部四区统计。累计按各期金额加总后重算。')
 }
 if(t.key==='511-q3-2026'&&x){
  const fx=D.financeFx,rate=fx.rates.USD,fmt=v=>(v*rate).toLocaleString('zh-CN',{maximumFractionDigits:1});
  const heading=['期间','美国减少','亚太增加','补回'];
  const rows=convert=>x.rows.map(([us,ap,v],i)=>[i?'三季度':'上半年',convert(us),convert(ap),v==null?'不适用':v+'%']);
  return opCard('亚太增量能补回多少美国的缺口？',opTable(heading,rows(fmt))+
   '<details class="opEvidence"><summary>核对美元原数与汇率</summary>'+opTable(heading,rows(String))+'<small>单位为万美元。'+esc(fxPair('USD',rate))+'　'+ext(fx.source,fx.date+' 欧洲央行')+'</small></details>','2026 年，人民币万元。上半年取前九个月减三季度。只比两区，亚太没有单列中国。')
 }
 if(t.key==='dod-store-depth'&&t.checked==='2026-12-22'&&!t.prior?.length){
  return opCard('参加快闪的店里，几家标明展示帐篷？','<div class="opDots" aria-hidden="true">'+'<i></i>'.repeat(46)+'</div><p><b>8</b> 家标两色　<b>13</b> 家只标红色　<b>25</b> 家未标</p>','每格一家店。未标展示的门店，仍要单独确认。')
 }
 if(t.key==='danner-repeat'){
  const pairs=db.pairs.find(v=>t.ids.every(id=>v.pair.includes(id)));
  if(!pairs)return '';
  return opCard('同一对搭档，历次联名改了什么',pairs.items.map(([period,id])=>'<a class="opItem" href="'+magazineURL({brand:'danner',item:id})+'"><span>'+esc(period.slice(3))+'</span><b>'+esc(D.goout.items.find(v=>v.id===id).name)+'</b> →</a>').join(''),'按刊期排列。点击款名核对刊页。刊载日期和上市时间可能不同。')
 }
 return ''
}
function opMore(t){
 const c=opChecks(t);if(!c.length||t.change==='推翻')return '';
 const others=D.operatorStudies.checks.filter(x=>x.key!==t.key&&c.some(r=>r.method===x.method));
 const related=readerNotes().filter(q=>others.some(r=>r.key===q.key)&&q.change!=='推翻');
 return '<section class="opMore"><h2>接下来核实什么</h2>'+c.map(v=>'<p><small>'+esc(v.due)+' · '+(v.blocked?'资料待补':v.due<=date?'到期待核':'计划核查')+(v.status==='维持'?' · '+esc(v.checked)+' 维持判断':'')+'</small><b>'+esc(v.question)+'</b>'+esc(v.probe)+'</p>').join('')+
 (related.length?'<details class="opEvidence"><summary>换个品牌，看同一个问题</summary>'+related.map(researchLink).join('')+'</details>':'')+'</section>'
}
function opRevisions(){
 const vs=readerNotes().flatMap(t=>{
  const v=[...(t.prior||[]),t].filter(q=>!q.internal&&q.state==='定稿').slice(1).filter(q=>['加强','修正','削弱','推翻'].includes(q.change));
  return v.length?[{t,v:v.at(-1)}]:[]
 }).sort((a,b)=>b.v.checked.localeCompare(a.v.checked)).slice(0,2);
 if(!vs.length)return '';
 return '<div class="opRevisions">'+vs.map(({t,v})=>'<a href="'+perm(t)+'"><span>'+esc(v.checked.slice(5))+' · '+esc(v.change)+'</span><b>'+esc(v.title)+'</b></a>').join('')+'</div>'
}
function opCatalog(){
 return '<a class="opReading" href="#research/retail"><b>六家海外零售商</b><span>开店、客数与复购 →</span></a>'
}
function opDiscovery(brandId){
 const db=D.operatorStudies;
 const matches=db?.pairs.filter(v=>!brandId||v.pair.includes(brandId));if(!matches?.length)return '';
 return '<details class="opEvidence opPairs"><summary>哪些联名搭档再次登刊？</summary><p>只计公开库中分属不同刊期、不同条目的联名。同款重复引用只取最早一期，不能推算补货次数。</p>'+matches.map(v=>'<details><summary>'+v.pair.map(id=>esc(byId[id].name)).join(' × ')+' · '+new Set(v.items.map(r=>r[0])).size+' 期</summary>'+v.items.map(([m,id])=>'<a class="opItem" href="'+magazineURL({brand:v.pair[0],item:id})+'"><span>'+esc(m.slice(3))+'</span>'+esc(D.goout.items.find(x=>x.id===id).name)+' →</a>').join('')+'</details>').join('')+'</details>'
}
