'use strict';
// No inference from a matching company name, financial filing or store.
// Only confirmed ownership can lead to another brand. Rights always keep their territory.
let relationshipCache;
function relationsIndex(){
 if(relationshipCache)return relationshipCache;
 const nodes=new Map((D.lineage?.nodes||[]).map(n=>[n.id,n])),by=new Map(),owned=new Map(),owners=new Map();
 function push(m,k,v){if(!m.has(k))m.set(k,[]);m.get(k).push(v)}
 for(const r of D.lineage?.edges||[]){
   push(by,r.from,r);push(by,r.to,r);
   if(r.state==='现行'&&['旗下品牌','控股'].includes(r.kind)){
     push(owned,r.from,r.to);push(owners,r.to,r.from)
   }
 }
 const name=id=>byId[id]?.name||nodes.get(id)?.name||id;
 function walk(index,key){
   const found=new Set([key]),q=[key];
   for(const n of q)for(const id of index.get(n)||[])if(!found.has(id)){found.add(id);q.push(id)}
   return q.slice(1)
 }
 return relationshipCache={nodes,by,owned,owners,name,up:i=>walk(owners,i),down:i=>walk(owned,i)}
}
function kinKeys(id){
 const g=relationsIndex();
 return all([...(g.by.get(id)||[]).map(e=>e.from===id?e.to:e.from),...g.up(id),...g.down(id)])
}
function kinTerms(id){
 const g=relationsIndex();
 return kinKeys(id).flatMap(i=>[g.name(i),g.nodes.get(i)?.alias,byId[i]?.alias]).filter(Boolean)
}
function kinLabel(i){
 const g=relationsIndex();
 return byId[i]?linkB(i):btn(esc(g.name(i)),'entity',i,'text')
}
function relationLines(edges){
 return edges.map(e=>`<section class="od-line">
 <div><b>${esc(e.market)} · ${esc(e.kind)}</b><small>${esc(e.state)} · ${esc(e.checked)} 核对</small></div>
 <div class="od-pair">${kinLabel(e.from)} <span>→</span> ${kinLabel(e.to)}</div>
 <p>${esc(all([e.scope,e.note].filter(Boolean)).join('。').replaceAll('。。','。'))}</p>
 <div>${e.start||e.end?'<small>记录期间　'+esc(e.start||'起始待核')+' 至 '+esc(e.end||'末期待核')+'</small>':''}${ext(e.url,'核对原文')}</div></section>`).join('')
}
function entityPanel(id){
 const g=relationsIndex(),rows=g.by.get(id)||[];
 if(!rows.length)return;
 dialog(g.name(id),'<p class="hint">仅列有来源的关系。各市场的代理、商标和股权分别核对。</p>'+relationLines(rows))
}
function profileContext(b){
 const g=relationsIndex(),id=b.id,rows=g.by.get(id)||[],parents=g.up(id),top=parents.at(-1),children=g.down(id).filter(i=>byId[i]);
 const siblings=top?g.down(top).filter(i=>i!==id&&isProductBrand(byId[i])&&!parents.includes(i)):[];
 const summary=parents.length?'所属企业　'+parents.map(kinLabel).join('　·　'):children.length?'旗下与控股　'+children.slice(0,3).map(kinLabel).join('、')+(children.length>3?' 等':''):'';
 const sib=siblings.length?'同集团　'+siblings.slice(0,3).map(kinLabel).join('、')+(siblings.length>3?' 等':''):'';
 const more=all(parents.flatMap(i=>g.by.get(i)||[]).filter(e=>parents.includes(e.from)&&(parents.includes(e.to)||siblings.includes(e.to))&&!rows.includes(e)));
 
 const rowlist=rows.concat(more).sort((a,b)=>Number(a.state!=='现行')-Number(b.state!=='现行'));
 const light=summary||'查看关联企业与经营关系';
 return (!rows.length?'':`<section class="od-family"><div class="od-fact">${light}${sib?'<span>'+sib+'</span>':''}</div>
 <details><summary>关系与依据 <span>${rowlist.length}</span></summary><div class="od-lines">${relationLines(rowlist)}</div></details></section>`)
 +groupContext(id)
}
function groupContext(id){
 const related=E.filter(e=>e.impactIds?.includes(id)&&!e.ids.includes(id));
 return (!related.length?'':`<details class="od-related"><summary>集团与分部动态　${related.length} <span>单独列示</span></summary>${related.map(e=>`<div class="od-cross"><small>${esc(e.date)} · ${esc(e.reach)}</small>${btn(esc(e.title),'event',e.id,'text')}</div>`).join('')}</details>`)
}
function eventMatch(e){
 if(e.ids.some(isStar)||L.questions.includes(track(e)))return true;
 // Subscriptions do not flow between siblings. Only explicitly reviewed impacts travel.
 return (e.impactIds||[]).some(isStar)||selectedLenses().some(x=>x.events.includes(e.id))
}
function originLine(e){
 if(!e.impactIds?.length)return '';
 const linked=e.impactIds.filter(i=>byId[i]);
 const hint=e.reach==='控制权'?'提议涉及母公司，尚不能据此认定品牌转手。':e.reach==='分部'?'分部口径，未单列品牌数字。':'集团披露日程，品牌业绩需另核。';
 return `<div class="od-origin">${esc(hint)} <span>涉及　${linked.map(i=>linkB(i)).join('、')}</span></div>`
}
function observationsFor(id){
 return (D.observations||[]).filter(x=>x.brand===id).map(x=>{
  const ev=E.find(e=>e.id===x.reference);
  return `<section class="od-origin"><b>业内人士透露 · ${esc(x.market)} · ${esc(x.period)}</b><p>${esc(x.scope)} · ${esc(x.metric)}　${esc(x.text)}</p>
   ${ev?`<p>公开资料　${esc(ev.summary)} ${ext(ev.links[0],'原文')}</p><p>差异　${esc(x.difference)}</p>`:''}<small>${esc(x.checked)} 核对 · 未计入正式报表</small></section>`
 }).join('')
}
function channelGap(rows,f){
 if(f.op!=='unknown')return '';
 const count=rows.filter(r=>r.channel==='已有渠道线索').length;
 return `<div class="od-gap"><strong>${esc(f.market||'中国')} · ${count} 家已有线索，${rows.length-count} 家暂无记录</strong><p>有门店记录，先查进货渠道。没有记录，先查品牌官网和当地公司。两种情况都不能认定代理权开放。</p></div>`
}
const lensItems=()=>D.lens?.items||[],lensByKey=k=>lensItems().find(x=>x.key===k),
 caseHref=x=>'#research/case/'+encodeURIComponent(x.key),
 versionsKey=x=>[x.checked,x.status,x.delta,x.due].join('|'),
 selectedLenses=()=>lensItems().filter(x=>(L.lenses||[]).includes(x.key));
function lensByEvent(e){return lensItems().filter(x=>x.events.includes(e.id))}
function followLens(x){
 const on=(L.lenses||[]).includes(x.key);
 return `<button class="od-track" data-act="followLens" data-v="${esc(x.key)}" aria-pressed="${on}">${icon("bell",15)}${on?'已跟踪':'跟踪进展'}</button>`
}
function lensRefs(x){
 return x.sources.map(s=>ext(s.url,s.label)).join(' ')
}
function checkpointText(x){
 if(!x.due||x.status==='已结束')return x.status;
 const time=x.due.slice(0,4)===date.slice(0,4)?short(x.due):dated(x.due);
 return x.due<date?'已到核查日 · 结果待核':x.due===date?'今天核对':time+'核对'
}
function lensLink(x,style=''){
 return `<a href="${caseHref(x)}" class="od-case-link ${style}"><span><small>${esc(x.kind)}　·　${esc(x.markets.join(' / '))}${x.due?'　·　'+esc(checkpointText(x)):''}</small>
 <b>${esc(x.title)}</b></span><span aria-hidden="true">→</span></a>`
}
function lensSummary(x,related=[]){
 const links=related.map(e=>`<a class="signalSource" data-act="event" data-v="${e.id}" href="#story/${e.id}">${esc(e.region)} · ${esc(e.actionStage||e.kind)}　${esc(excerpt(e)[0])} →</a>`).join('');
 return `<details class="od-idea" data-decision="${esc(x.decision)}"><summary><span class="od-caption"><b>${esc(x.decision)}</b>${esc(x.kind)} · ${esc(x.markets.join(' / '))}</span><strong>${esc(x.title)}</strong><span class="od-nudge">⌄</span></summary>
 <div class="od-short">${links}<p>${esc(x.fact)}</p><p><b>下一步　</b>${esc(x.next)}</p>
 <div class="od-sourceline">${ext(x.sources[0].url,'查看原文')}<a class="text" href="${caseHref(x)}">验证办法 →</a>${followLens(x)}</div></div></details>`
}
function lensTeasers(list,title='值得查的事'){
 if(!list.length)return '';
 return `<section class="od-casegroup"><h2>${esc(title)}</h2>${list.map(x=>lensLink(x)).join('')}</section>`
}
function researchCases(t){
 return lensTeasers(lensItems().filter(x=>x.research.includes(t.key)),'继续验证')
}
function followedChecks(full=false){
 const sel=selectedLenses(),follow=x=>sel.includes(x)||x.ids.some(isStar)||x.events.some(i=>E.some(e=>e.id===i&&L.questions.includes(track(e))));
 const allRows=lensItems().filter(x=>x.due&&days(x.due)>=-7&&!['已结束'].includes(x.status)).sort((a,b)=>a.due.localeCompare(b.due));
 const changed=sel.filter(x=>L.lensRead?.[x.key]&&L.lensRead[x.key]!==versionsKey(x));
 if(full){
  const sub=lensItems().filter(follow).sort((a,b)=>Number(changed.includes(b))-Number(changed.includes(a))||(a.due||'9999').localeCompare(b.due||'9999'));
  if(!sub.length)return '';
  return `<div class="od-checks"><h2>跟踪中的判断 <small>${sub.length}</small></h2>${sub.map(x=>`<div class="od-check"><a href="${caseHref(x)}"><small>${changed.includes(x)?'有更新 · ':''}${esc(checkpointText(x))}${!sel.includes(x)?' · 关注关联':''}</small><b>${esc(x.title)}</b></a>${followLens(x)}</div>`).join('')}</div>`
 }
 const picked=new Set(issueItems().filter(p=>p.event).map(p=>p.event.id));
 const shortlist=all([...changed,...allRows.filter(x=>!x.events.some(id=>picked.has(id)))]);
 const newNotes=changedResearch();
 if(newNotes.length)return `<a href="#fav" class="od-notify">${newNotes.length} 条关注的研究已修订　查看变化 →</a>`;
 if(!shortlist.length)return '';
 return `<details class="od-calendar"><summary>${icon('bell',16)} <b>${changed.length?changed.length+' 条跟踪有更新':esc(checkpointText(shortlist[0]))}</b><span>${esc(shortlist[0].title)}</span><i>⌄</i></summary>
 ${shortlist.map(x=>`<div class="od-check"><a href="${caseHref(x)}"><small>${esc(checkpointText(x))}</small><b>${esc(x.dueText||x.next)}</b></a>${followLens(x)}</div>`).join('')}</details>`
}
function workbench(){
 return `<aside class="od-desk"><div><b>经营案例与机会</b><a href="#research/cases">查看全部 →</a></div>${lensItems().filter(x=>['trail-first','shanghai-climb'].includes(x.key)).map(x=>lensLink(x)).join('')}</aside>`
}

function casePage(x){
 if(!x)return none('未找到这条记录','请查看本期可用的案例。','<a href="#research/cases" class="text">全部案例 →</a>');
 if((L.lenses||[]).includes(x.key)){L.lensRead={...L.lensRead,[x.key]:versionsKey(x)};persist()}
 const slot=(a,v)=>v?`<div class="od-point"><h3>${esc(a)}</h3><p>${esc(v)}</p></div>`:'';
 const active=x.due||x.delta||x.prior?.length;
 return `<article class="deepRead od-view"><div class="deepBar"><a href="#research/cases">← 经营案例与机会</a>${followLens(x)}</div>
 <div class="byline">${esc(x.markets.join(' / '))}　·　${esc(x.kind)}　·　${esc(x.roles.join(' / '))}</div>
 <h1>${esc(x.title)}</h1>
 <div class="od-verdict"><b>${x.decision==='立即核对'?'安全提醒':'建议'}　${esc(x.decision)}</b><p>${esc(x.next)}</p></div>
 ${active?`<div class="od-update"><b>${esc(checkpointText(x))}</b> ${esc(x.delta||x.dueText||'')}${x.delta&&x.dueText?'<p>'+esc(x.dueText)+'</p>':''}</div>`:''}
 ${milestonesForCase(x)}${slot('已确认的事实',x.fact)}
 <div class="od-reason">事实依据 · ${esc(x.level)}　${esc(x.reason)}<div class="od-sourceline">${lensRefs(x)}</div></div>
 ${x.key==='trail-first'?'<p><a class="text" href="#industry/prices?market=中国&word=越野跑鞋">核对中国越野跑鞋标价和活动价 →</a></p>':''}
 ${slot('需要具备什么条件',x.condition)}${slot('要算哪些成本',x.cost)}${slot('怎么判断有效',x.metric)}${slot('什么情况要改判断',x.stop)}
 <div class="od-reason">${esc(x.checked)} 核查　·　试点方法为建议，未披露的经营结果仍待核实。</div>
 ${x.prior?.length?`<details class="od-older"><summary>历次核查</summary>${x.prior.map(v=>`<p>${esc(v.checked)} · ${esc(v.status)}　${esc(v.delta||v.fact||v.title)}</p>${v.sources?lensRefs(v):''}`).join('')}</details>`:''}
 <div class="od-nav">${x.ids.filter(i=>byId[i]).map(i=>linkB(i,'soft')).join('')}${x.research.map(k=>readerNotes().find(z=>z.key===k)).filter(Boolean).map(t=>`<a class="text" href="${perm(t)}">${esc(t.title)} →</a>`).join('')}</div>
 </article>`
}
function caseShelf(){
 const rows=lensItems(), params=new URLSearchParams((location.hash.split('?')[1]||'')),q=params.get('q')||'',f=params.get('role')||'',k=params.get('type')||'';
 const sel=(key,label,arr,active)=>`<select data-case-filter="${key}" aria-label="${label}">${['',...all(arr)].map(t=>`<option value="${esc(t)}" ${t===active?'selected':''}>${esc(t||label)}</option>`).join('')}</select>`;
 return `<div class="deepRead od-view"><div class="deepBar"><a href="#research">← 研究</a></div><h1>经营案例与机会</h1>
 <div class="od-query"><input data-case-filter="q" type="search" placeholder="搜问题、品牌或做法" aria-label="搜案例" value="${esc(q)}">${sel('role','全部岗位',rows.flatMap(x=>x.roles),f)}${sel('type','全部类型',rows.map(x=>x.kind),k)}</div>
 <div id="caseList">${caseRows(q,f,k)}</div></div>`
}
function caseRows(q,role,kind){
 const choices=lensItems().filter(x=>(!role||x.roles.includes(role))&&(!kind||kind===x.kind)&&norm([x.title,x.fact,x.next,x.condition,x.metric,x.cost,...x.markets,...x.ids.map(i=>brand(i)+' '+(byId[i]?.alias||''))].join(' ')).includes(norm(q)));
 return choices.map(x=>lensLink(x)).join('')||none('暂时没有匹配的案例','换个关键词或放宽筛选条件。')
}
function caseFilter(e){
 if(!e.target.dataset.caseFilter || location.hash.split('?')[0]!=='#research/cases' || !e.target.isConnected)return;
 const query=Object.fromEntries([...document.querySelectorAll('[data-case-filter]')].map(el=>[el.dataset.caseFilter,el.value]));
 $('caseList').innerHTML=caseRows(query.q,query.role,query.type);
 history.replaceState(history.state,'','#research/cases?'+new URLSearchParams(query))
}
document.addEventListener('input',caseFilter);
document.addEventListener('change',caseFilter);
function newsIntro(){
 if(area||newsState||kind||kw||dateMode!=='all'||newsMode!=='all'||!['7','since'].includes(range)){
   const title=[area,newsMode==='signals'?'经营变化':newsMode==='watched'?'我的关注':newsMode==='faces'?'关注外的活跃品牌':'动态',newsDates().find(t=>t[0]===range)?.[1]].filter(Boolean).join(' · ');
   return `<div class="od-scope"><h1>${esc(title)}</h1><a data-act="homeEdition" href="#news">回到今日</a></div>`
 }
 return todayPanel()+followedChecks()
}
function opportunityFeed(rows){
 const lookups=new Set(rows.map(e=>e.id)), allTopics=lensItems();
 const ideas=allTopics.filter(x=>x.events.some(i=>lookups.has(i)));
 const matching=rows.filter(e=>!ideas.some(x=>x.events.includes(e.id)));
 const topics=ideas.sort((a,b)=>Number(b.decision==='立即核对')-Number(a.decision==='立即核对')).map(x=>lensSummary(x,rows.filter(e=>x.events.includes(e.id)))).join('');
 const manual=allTopics.filter(x=>!x.events.length&&(!area||x.markets.some(m=>marketTest(m,area))));
 const open=manual.length&&!kw&&!kind&&!newsState?`<div class="od-topics"><small>专题 · 不限发布时间</small>${manual.map(x=>lensLink(x)).join('')}</div>`:'';
 return `<div class="od-deckhead"><b>${kind.startsWith('signal:')?esc(kind.slice(7))+' · ':''}${rows.length} 条动态</b><a href="#research/cases">全部经营案例 →</a></div>`+
 (topics?`<div class="signalCount">${rows.length-matching.length} 条收进 ${ideas.length} 个案例${matching.length?'，另有 '+matching.length+' 条独立动态':''}</div><section class="od-ideas">${topics}</section>`:'')+(matching.length?signalList(matching):'')+
 (!rows.length?none('这组条件下暂无经营变化','只统计已收录、已分类的动态。可以扩大日期范围。'):'')+open
}
function trackLensAction(v){
 const x=lensByKey(v);if(!x)return;
 L.lenses=toggle(L.lenses||[],v);L.lensRead={...L.lensRead,[v]:versionsKey(x)};persist();
 if(cur==='fav')render(true);
 else document.querySelectorAll('[data-act="followLens"]').forEach(el=>{if(el.dataset.v===v)el.outerHTML=followLens(x)});
 notice(L.lenses.includes(v)?'已加入关注，核查后可在关注页看结果':'已取消单独跟踪')
}

function researchButton(t){
 const on=Object.hasOwn(L.researchReads,t.key);
 return `<button class="od-track" data-act="watchResearch" data-v="${esc(t.key)}" aria-pressed="${on}">${icon('book',15,on)}${on?'已关注':'关注研究'}</button>`
}
function changedResearch(){
 return readerNotes().filter(t=>Object.hasOwn(L.researchReads,t.key)&&L.researchReads[t.key]!==researchStamp(t));
}
function researchUpdates(){
 const items=readerNotes().filter(x=>Object.hasOwn(L.researchReads,x.key)),changed=changedResearch();
 if(!items.length)return '';
 return `<section class="od-checks"><h2>关注的研究 <small>${items.length} 篇</small></h2>${all([...changed,...items]).map(x=>`<div class="od-check"><a href="${perm(x)}"><small>${changed.includes(x)?'新进展 · ':''}${esc(x.checked)} · ${esc(opSchedule(x)||x.change)}</small><b>${esc(x.title)}</b>${changed.includes(x)?'<p>'+esc(x.delta||x.reason)+'</p>':''}</a>${researchButton(x)}</div>`).join('')}</section>`
}
function watchResearch(k){
 const t=readerNotes().find(x=>x.key===k);if(!t)return;
 if(Object.hasOwn(L.researchReads,k))delete L.researchReads[k];else L.researchReads[k]=researchStamp(t);
 persist();render(true);notice(Object.hasOwn(L.researchReads,k)?'已关注这篇研究，修订后可在这里查看':'已取消关注研究')
}

