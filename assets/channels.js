'use strict';
// This predicate applies only to the subject of a market record. Any company can still be its operator.
const productCategories=['鞋服','装备','包袋'];
function isProductBrand(b){return b?.type==='品牌'&&productCategories.includes(b.category)}
function isBrandGroup(b){return b?.category==='多品牌集团'}
function isRetailer(b){return b?.category==='多品渠道店'}
function profilePane(b,pane){return pane==='market'&&!isProductBrand(b)?'overview':pane}
function productRelations(){return D.relations.filter(r=>isProductBrand(byId[r.id]))}
function productNameMatch(b,q){
 return [b.id,b.name,b.alias,b.company,...kinTerms(b.id)].some(t=>t&&norm(t).includes(q))
}
function retailNotes(b){
 if(!isRetailer(b))return '';
 const records=brandRelations(b.id);
 const labels=b.privateLabels||[];
 const business=records.map(r=>`<div class="relpart"><b>${esc([r.market,r.operator].filter(Boolean).join(' · '))}</b><p>${esc(r.note)}</p>${relationSource(r)}</div>`).join('');
 const own=labels.map(t=>`<div class="relpart"><b>${esc(t.name)}</b><p>${esc(t.text)}</p><div class="proofs">${ext(t.url,'品牌原文')}${t.detail?ext(t.detail,'产品发布资料'):''}<small>核查于 ${esc(t.checkedAt)}</small></div></div>`).join('');
 return (business?`<section class="section retail-facts"><h2>零售业务</h2>${business}</section>`:'')+
        (own?`<section class="section retail-facts private-labels"><h2>自有品牌</h2>${own}</section>`:'')
}
const mainMarkets=['中国','日本','韩国','欧洲','美国'];
// A country counts towards its region, never the reverse. A European site
// alone cannot establish activity in any individual country.
const euroMarkets='欧洲 欧洲站 欧盟 英国 意大利 爱尔兰 荷兰 法国 冰岛 奥地利 挪威 瑞典 德国 丹麦 芬兰 瑞士 西班牙 比利时 葡萄牙 波兰 捷克 斯洛文尼亚 罗马尼亚 卢森堡 列支敦士登 立陶宛 爱沙尼亚 拉脱维亚 匈牙利 保加利亚 希腊 斯洛伐克 塞尔维亚 克罗地亚 乌克兰 白俄罗斯 摩尔多瓦 安道尔 摩纳哥 圣马力诺 马耳他 黑山 波黑 北马其顿 阿尔巴尼亚'.split(' ');
function marketTest(c,target){return !target||(target==='欧洲'?euroMarkets.includes(c):c===target)}
function partnerMode(r){
 if(r.mode)return r.mode;
 if(r.channel==='代理'&&r.exclusive==='独家')return '独家代理';
 if(r.channel==='经销'&&r.exclusive==='独家')return '独家经销';
 return r.channel
}
function brandRelations(id){return D.relations.filter(r=>r.id===id)}
function relationSource(r){
 return `<div class="proofs">${ext(r.url,'核对原文')}${(r.supplement||[]).map(t=>ext(t.url,t.label)).join('')}<small>核查于 ${esc(r.checkedAt)}</small></div>`
}
function ownershipDetails(r){
 return [r.exclusive==='未披露'&&!partnerMode(r).includes('独家')?'独家性未披露':'',r.term||(['代理','经销','合资运营','品牌授权'].includes(r.channel)?'到期日未查明':'')].filter(Boolean).join('　·　')
}
function opCandidate(r){
 return !!r.operator&&r.status==='有合作记录'&&['集团运营','品牌运营','合资运营','代理','经销','品牌授权','电商运营','自营电商'].includes(r.channel)&&!/中国地区页面/.test(r.mode||'')
}
function relLevel(r){
 if(!r)return 0;
 if(opCandidate(r))return ['电商运营','自营电商'].includes(r.channel)?3:4;
 if(r.status==='有合作记录'&&['经销','品牌授权','品牌运营'].includes(r.channel))return 2;
 if(['已结束','历史披露，续期待核','已签约，待启动','未核实','已宣布，交接进度待核'].includes(r.status))return 1;
 return 2
}
function orderRel(r){
 if(r.status==='历史披露，续期待核'&&r.operator&&['代理','经销','品牌授权'].includes(r.channel))return 240;
 return (r.priority&&r.market==='欧洲'&&r.status==='有合作记录'?510:relLevel(r)*100)+(r.priority?35:0)+(r.exclusive==='独家'?15:0)+(['代理','品牌授权','合资运营','集团运营'].includes(r.channel)?8:0)+(r.channel==='直营店'?12:0)+(r.channel==='实体店'?4:0)-(r.channel==='配送'?25:0)-(r.mode==='零售目录'?14:0)-(r.status==='已结束'?25:0)
}
function inZone(rows,k){return rows.filter(r=>marketTest(r.market,k)).sort((a,b)=>Number(opCandidate(b))-Number(opCandidate(a))||orderRel(b)-orderRel(a)||b.checkedAt.localeCompare(a.checkedAt))}
function relBadge(r){
 if(!r)return '待补资料';
 if(relLevel(r)===1)return r.status;
 if(r.channel==='电商运营'||r.channel==='自营电商')return opCandidate(r)?'网店经营':'网站线索';
 if(opCandidate(r))return r.channel;
 if(r.channel==='零售商')return '零售记录';
 return partnerMode(r)
}
function publicMode(r){
 if(r.exclusive==='非独家'&&!partnerMode(r).includes('非独家'))return partnerMode(r)+' · 非独家';
 if(r.exclusive==='独家'&&!partnerMode(r).includes('独家'))return partnerMode(r)+' · 独家';
 return partnerMode(r)
}
function marketOverview(b){
 if(!isProductBrand(b))return '';
 const rows=brandRelations(b.id),extra=all(rows.map(r=>r.market).filter(m=>!mainMarkets.some(k=>marketTest(m,k))));
 const entry=(r,k,top)=> {
  const spot=r.market===k?'':r.market+' · ';
  const level=relLevel(r),terms=ownershipDetails(r);
  return `<div class="relpart"><div class="row wrap"><b>${esc(spot+(r.operator||(['商品页','配送','实体店'].includes(r.channel)?'仅有渠道线索':'当地运营方未查明')))}</b><span class="badge tier${level}">${esc(publicMode(r))}</span>${level===1?'<span class="relwarn">'+esc(r.status)+'</span>':''}</div>${terms?'<small>'+esc(terms)+'</small>':''}<p>${esc(r.note)}</p>${relationSource(r)}</div>`
 };
 function one(k){
  const rel=inZone(rows,k),hero=rel[0];
  let shown=hero?[hero]:[];
  if(k!=='欧洲'&&hero){
   const next=rel.find((r,i)=>i>0&&r.operator&&r.operator!==hero.operator&&(opCandidate(r)||r.channel==='直营店'&&['snowpeak','helinox'].includes(r.id)&&r.operator!=='品牌直营'));
   if(next&&['aku','altra','nemo','adidas','snowpeak','eider','puma','nike'].includes(b.id))shown.push(next)
  }
  const rest=rel.filter(r=>!shown.includes(r));
  return `<div class="zone ${hero?'':'unknown'}" data-zone="${esc(k)}"><strong>${esc(k)}</strong><div>${!hero?'本站尚无可核实记录，不能据此判断代理权空缺。':shown.map(r=>entry(r,k,true)).join('')+(rest.length?`<details><summary>另外 ${rest.length} 条记录 · ${esc(all(rest.map(r=>r.market!==k?r.market:relBadge(r))).slice(0,4).join('、'))}</summary>${rest.map(r=>entry(r,k,false)).join('')}</details>`:'')}</div></div>`
 }
 return `<section class="section markets"><div class="row wrap"><h2>谁在当地经营 ${esc(b.name)}</h2><a href="#channels/${b.id}" class="soft">逐条查证 →</a></div><p class="sub">按产品线和渠道列出负责方。欧洲注明具体国家，网店与零售资料只说明相应渠道。</p>${mainMarkets.map(one).join('')}${extra.length?'<h3>其他市场</h3>'+extra.map(one).join(''):''}</section>`
}
function businessOperator(r){return opCandidate(r)&&relLevel(r)===4}
const matrixKeys=['待补资料','待核或历史','渠道线索','网店经营','经营或分销'];
function matrixRows(){
 const f=chFilter,q=norm(f.q),base=B.filter(b=>isProductBrand(b)&&marketTest(b.origin,f.geo)&&(!f.cat||b.category===f.cat));
 const grouped=new Map();
 for(const r of productRelations()){if(!grouped.has(r.id))grouped.set(r.id,[]);grouped.get(r.id).push(r)}
 return base.map(b=>{
  const rel=grouped.get(b.id)||[],zones=mainMarkets.map(k=>inZone(rel,k));
  return {b,zones,rel}
 }).filter(({b,rel,zones})=>(!q||productNameMatch(b,q)||rel.some(r=>norm([r.operator,r.mode,r.note].join(' ')).includes(q)))&&(!f.focus||f.focus==='core'&&zones[0].some(businessOperator)||f.focus==='fivecore'&&zones.every(z=>z.some(businessOperator))||f.focus==='five'&&zones.every(z=>z.some(opCandidate))||f.focus==='china'&&zones[0].some(opCandidate)||f.focus==='missing'&&!zones[0].some(opCandidate)||f.focus==='exclusive'&&zones[0].some(r=>opCandidate(r)&&r.exclusive==='独家')))
}

function matrixCell(k,z,b){
 const r=z[0],level=z.some(opCandidate)?Math.max(...z.map(relLevel)):relLevel(r);
 const name=!r?'暂无可核实记录':level===1?r.status:r.operator||(r.channel==='经销'?'分地区经销':relBadge(r));
 const second=!r?'':(r.market===k?'':r.market+' · ')+(level===1?[r.operator,partnerMode(r)].filter(Boolean).join(' · '):level===2&&r.channel==='零售商'?'零售记录':name===publicMode(r)?'经营方待查':publicMode(r));
 return `<a class="mcell tier${level}" data-country="${k}" href="#brand/${b.id}/market/${k}" aria-label="${esc(b.name+' · '+k+' · '+name+' '+second+'，查看依据')}" title="${esc(k+' · '+name+' '+second)}"><b>${esc(name)}</b>${second?'<small>'+esc(second)+'</small>':''}</a>`
}
const defaultChLimit=()=>matchMedia('(max-width: 820px)').matches?6:15;
let chLimit=defaultChLimit(),chMoreOpen=false;
const nextCh=n=>n>chLimit?`<button class="soft morech" data-morech>继续查看 · 还剩 ${n-chLimit} 条</button>`:'';
function pinnedBrands(){return all(chFilter.pin.split(',').filter(id=>isProductBrand(byId[id]))).slice(0,3)}
function pinnedMatrix(ids,shown){
 if(!ids.length)return '';
 const items=ids.map(id=>byId[id]);
 const tags=items.map(b=>`<button class="od-pin-clear" aria-label="取消对比 ${esc(b.name)}" data-pin="${esc(b.id)}">${esc(b.name)} ×</button>`).join('');
 const lines=shown.map(k=>`<div class="od-compare-market"><strong>${k}</strong>${items.map(b=>matrixCell(k,inZone(brandRelations(b.id),k),b)).join('')}</div>`).join('');
 return `<section class="od-pinned panel"><div class="od-pins-top"><b>${ids.length===1?'再选一个品牌':'已选品牌对照'}</b><button class="text" data-pin="">清空</button></div><div class="od-mxcompare" style="--pinned:${ids.length}"><div class="od-pins">${tags}</div>${ids.length>1?lines:'<small>可换关键词继续添加，最多比较 3 家。</small>'}</div></section>`
}
function matrixPanel(){
 const arr=matrixRows(),ids=pinnedBrands(),shown=chFilter.zone==='all'?mainMarkets:[chFilter.zone];
 if(chFilter.sort==='name')arr.sort((x,y)=>x.b.name.localeCompare(y.b.name,'en'));
 else if(chFilter.sort!=='original'){
  const score=entry=>entry.zones.reduce((t,z,j)=>t+((shown.length===1&&shown[0]===mainMarkets[j])?100:1)*(z.some(opCandidate)?15:z.length?1:0),0);
  arr.sort((x,y)=>score(y)-score(x))
 }
 const headers=shown.map(k=>`<div>${k}<small>${arr.filter(v=>v.zones[mainMarkets.indexOf(k)].some(opCandidate)).length} 个有经营方</small></div>`).join('');
 const rows=arr.slice(0,chLimit).map(({b,zones})=>`<article class="mxrow"><div class="od-mxname"><a class="mxname" href="#brand/${b.id}/market">${esc(b.name)}<small>${esc([b.origin,b.category].filter(Boolean).join(' · '))}</small></a><label><input type="checkbox" data-compare-brand="${esc(b.id)}" aria-label="对比 ${esc(b.name)}" ${ids.includes(b.id)?'checked':''}>对比</label></div>${shown.map(k=>matrixCell(k,zones[mainMarkets.indexOf(k)],b)).join('')}</article>`).join('');
 const count=check=>arr.filter(v=>shown.some(k=>v.zones[mainMarkets.indexOf(k)].some(check))).length;
 const n=count(opCandidate),other=count(businessOperator);
 const summ=`<div class="mxsum"><b>${arr.length} 个品牌</b><small>${shown.length===1?shown[0]:'至少一地'}经营或分销 ${other} · 仅核实网店方 ${n-other}</small><details><summary>统计口径</summary><div>${[4,3,2,1,0].map(l=>`<span class="tier${l}">${matrixKeys[l]}</span>`).join('')}</div><p>当前范围查到经营方 ${n} 个，其中 ${n-other} 个仅能确认网店经营方。五地均查到经营方 ${arr.filter(v=>v.zones.every(z=>z.some(opCandidate))).length} 个。经营方含网店运营方，有网店不代表取得经销权。欧洲查到其中一国即计入。每格先列主要记录，点开查其他合作方与原文。</p></details></div>`;
 return pinnedMatrix(ids,shown)+summ+(arr.length?`<div class="matrix od-matrix panel ${shown.length===1?'od-single':''}"><div class="mxrow mxhead"><div>品牌 / 起源地</div>${headers}</div>${rows}</div>`:none('没有符合条件的品牌','试试其他品牌名或合作方。'))+nextCh(arr.length)
}
function chSelect(k,label,ls){
 return opt('ch-'+k,label,[['',label],...ls],chFilter[k]).replace('data-k=','data-ch=')
}
function channelSwitchURL(){
 const {view,market,zone,pin,q,geo,only}=chFilter;
 const records=view==='matrix';
 const props=records?{view:'records',market:zone==='all'?'':zone}:{view:'matrix',zone:channelZone(market)};
 // With brands pinned the text box is used to find the next brand. Do
 // not let the last search hide the other selected brands on inspection.
 return '#channels/'+new URLSearchParams(Object.entries({...props,pin:pin||only,...(!pin?{q,geo}:{})}).filter(([,v])=>v));
}
function channelHeader(records,options,filters){
 const f=chFilter,filtered=filters.filter(key=>f[key]).length;
 const actions=records?'<button class="text" data-chexport>导出结果</button>':'<button class="text" data-mxexport>导出五地对照</button>';
 const current=records?'逐条查证':'品牌对照';
 const alt='<a class="text" href="'+esc(channelSwitchURL())+'">'+(records?'品牌对照':'逐条查证')+' →</a>';
 const primary=records?chSelect('market','经营市场',all([...mainMarkets,...productRelations().map(r=>r.market)])):opt('ch-zone','对照市场',[['all','五地对照'],...mainMarkets],f.zone).replace('data-k=','data-ch=');
 return `<div class="od-ch-tools"><div class="chquick"><h1>${current}</h1>${alt}</div>
 <div class="od-ch-main">${primary}<input id="chQ" type="search" class="in" value="${esc(f.q)}" placeholder="搜品牌或合作方" aria-label="查品牌或合作方"></div>
 <details class="od-ch-more" ${chMoreOpen?'open':''}><summary>更多筛选${filtered?' · '+filtered:''}</summary>
 <div class="row wrap sectorcontrols">${options}</div>
 <div class="od-ch-shortcuts"><a href="#channels/market=中国&channel=distribution&op=known">中国代理与经销</a><a href="#channels/geo=日本&market=中国&op=unknown">日本品牌 · 中国运营方待查</a><a href="#channels/market=中国&rights=独家&op=known">中国独家合作（含指定品类）</a></div>
 <div class="od-ch-shortcuts"><a href="#channels/view=${records?'records':'matrix'}">清除筛选</a>${actions}</div></details>
 ${f.only?linkB(f.only,'chip'):''}${records&&f.pin?'<p class="mxhint">仅看已选品牌　'+esc(pinnedBrands().map(brand).join('、'))+'</p>':''}<p class="mxhint">${records?'查看经营方、合作范围和核查时间。':'勾选 2–3 个品牌查看对照，点经营方查依据。'}缺少记录不代表代理权空缺。</p></div>`;
}
function channelMatrix(){
 const options=chSelect('geo','品牌起源地',all(['欧洲',...B.filter(isProductBrand).map(b=>b.origin).filter(Boolean).sort()]))+chSelect('cat','全部品类',productCategories)+chSelect('focus','按合作关系筛选',[['core','中国有经营或分销方（不含仅有网店）'],['china','中国有经营方（含网店）'],['exclusive','中国有独家安排（含单一品类）'],['missing','中国运营方待查'],['five','五地均查到经营方（含网店）'],['fivecore','五地均有经营或分销方（不含仅有网店）']])+chSelect('sort','资料多的在前',[['name','按品牌名称'],['original','按收录顺序']]);
 return channelHeader(false,options,['geo','cat','focus','sort'])+`<div id="channelResult">${matrixPanel()}</div>`
}
function setPinned(id){
 const ids=pinnedBrands();
 if(id&&ids.length===3&&!ids.includes(id)){notice('最多比较 3 个品牌，请先取消一个');return false}
 chFilter.pin=id?toggle(ids,id).join(','):'';
 updateChannel(false,true);
 if(pinnedBrands().length>=2)document.querySelector('.od-pinned')?.scrollIntoView({block:'center'});
 return true
}
document.addEventListener('click',e=>{
 const pin=e.target.closest('[data-pin]');
 if(pin){setPinned(pin.dataset.pin);return}
 if(e.target.closest('[data-morech]')){
  chLimit+=defaultChLimit();$('channelResult').innerHTML=chFilter.view==='matrix'?matrixPanel():channelList()
 }
 if(e.target.closest('[data-mxexport]')){
  const ids=pinnedBrands();
  const rows=ids.length?ids.map(id=>({b:byId[id],zones:mainMarkets.map(k=>inZone(brandRelations(id),k))})):matrixRows();
  csv('五地合作_'+date,[['品牌','品类','品牌起源地',...mainMarkets],...rows.map(({b,zones})=>[b.name,b.category,b.origin,...zones.map(z=>z.length?z.map(r=>[r.market,r.operator||'运营方未明',publicMode(r),r.status,r.term,r.url].filter(Boolean).join(' · ')).join('\n'):'暂无资料')])])
 }
});
document.addEventListener('change',e=>{
 const key=e.target.dataset.compareBrand;
 if(key&&!setPinned(key))e.target.checked=false
});

function brandStats(b){
 if(!isProductBrand(b))return '';
 const rows=brandRelations(b.id),countries=all(rows.filter(r=>!['历史合作','招募信息','配送','市场联络','官网主体'].includes(r.channel)&&['有合作记录','仅零售或配送'].includes(r.status)&&!['国际站','欧洲','欧洲站'].includes(r.market)).map(r=>r.market)),stores=rows.filter(r=>r.storeSample);
 const p=b.prices.map(z=>z.rmb).filter(num),f=b.finance.map(k=>F[k]).find(f=>f.scope==='单品牌'&&f.rev.some(num));
 const last=f?.rev.findLastIndex(num),single=brandSale(b.id);
 const current=inZone(rows,'中国').find(opCandidate);
 if(!b.prices.length&&!b.products.length&&!f)return '<div class="cnpartner">'+(current?'中国　<b>'+esc(current.operator)+'</b> · '+esc(publicMode(current)):'按地区查看运营方和渠道资料')+' '+btn('看五地合作 →','detail','market','text')+'</div>';
 const tile=(label,top,sub)=>`<div><small>${esc(label)}</small><b>${esc(top)}</b><small>${esc(sub)}</small></div>`
 const min=Math.min(...p),max=Math.max(...p),pp=x=>Math.round(x).toLocaleString('zh-CN');
 return `<section class="briefStats"><div class="stattiles">${tile('渠道记录',countries.length?countries.length+' 个国家或地区':'待核查',stores.length?'可定位门店 '+stores.length+' 家（样本）':rows.length+' 条依据，未统计店数')}${tile('标价样本 · 人民币',p.length?(min===max?pp(min):pp(min)+'–'+pp(max))+' 元':'暂无标价',p.length?p.length+' 条 · '+priceDateLabel(b):'尚无公开价格记录')}${tile('代表产品',b.products.length?b.products.length+' 款':'暂无样本','仅计已收录款式')}${tile('单品牌收入',f?money(f.rev[last]):single?single.value.split('（')[0]:'暂无单列数据',f?fiscalStamp(f,last):single?single.period:b.finance.length?'另有公司或集团报表':'可参考渠道和产品')}</div>${current?`<div class="cnpartner">中国　<b>${esc(current.operator)}</b> · ${esc(publicMode(current))} ${btn('看五地合作 →','detail','market','text')}</div>`:''}</section>`
}
let chFilter;
function channelZone(market){
 return marketTest(market,'欧洲')?'欧洲':mainMarkets.includes(market)?market:'all'
}
function rememberChannel(){
 const {view,market,zone,pin}=chFilter;
 // Only remember public brand IDs and a market, never the search text.
 const selected=view==='matrix'?zone:channelZone(market);
 if(L.channelView?.zone===selected&&L.channelView.pin===pin)return;
 L.channelView={zone:selected,pin};persist()
}
function routeChannel(s,back){
 const params=new URLSearchParams(s?.includes('=')?s:'');
 chLimit=back?.limit||defaultChLimit();chMoreOpen=back?.more||false;chFilter={zone:'',pin:'',cat:'',focus:'',sort:'',view:s&&(s.includes('=')&&!params.get('view')&&!['market','channel','op','state','rights','only'].some(k=>params.has(k)))?'matrix':s?'records':'matrix',geo:'',market:'',channel:'',op:'',q:'',state:'',rights:'',only:''};
 for(const key in chFilter)chFilter[key]=params.get(key)||chFilter[key];
 if(!s&&L.channelView){
  chFilter.zone=L.channelView.zone;
  chFilter.pin=typeof L.channelView.pin==='string'?L.channelView.pin:''
 }
 if(chFilter.view==='matrix'&&!['all',...mainMarkets].includes(chFilter.zone))chFilter.zone=matchMedia('(max-width: 820px)').matches?'中国':'all';
 chFilter.pin=pinnedBrands().join(',');
 if(s&&Object.hasOwn(byId,s))chFilter.only=s; if(!['matrix','records'].includes(chFilter.view))chFilter.view='records';if(chFilter.op==='unknown'&&!chFilter.market)chFilter.market='中国';
 if(s==='view=matrix'||s==='view=records')rememberChannel()
}
function chMatches(){
 const {geo,market,channel,op,q,state,rights,only}=chFilter;
 const word=norm(q),selected=pinnedBrands();
 const keep=b=>isProductBrand(b)&&(!geo||marketTest(b.origin,geo))&&(!only||only===b.id)&&(!selected.length||selected.includes(b.id));
 const live=D.relations.filter(r=>keep(byId[r.id])&&marketTest(r.market,market));
 if(op==='unknown'){
  const seen=new Set(live.filter(opCandidate).map(r=>r.id));
  return B.filter(b=>keep(b)&&!seen.has(b.id)&&(!word||productNameMatch(b,word))).map(b=>{
   const rs=live.filter(r=>r.id===b.id).sort((a,b)=>Number(opCandidate(b))-Number(opCandidate(a))||orderRel(b)-orderRel(a)||b.checkedAt.localeCompare(a.checkedAt)),example=rs[0];
   return {id:b.id,market,channel:rs.length?'已有渠道线索':'暂无渠道记录',operator:'',status:'尚未查明',note:rs.length?'有 '+rs.length+' 条相关记录，尚不能确认经营权。'+example.note:'本库还没有该市场的运营方依据。',url:example?.url,checkedAt:example?.checkedAt}
  })
 }
 return live.filter(r=>(!channel||channel==='distribution'&&['代理','经销'].includes(r.channel)||channel===r.channel)&&(!state||r.status===state)&&(!rights||r.exclusive===rights)&&(!op||opCandidate(r))&&(!word||productNameMatch(byId[r.id],word)||norm([r.operator,r.note,r.mode].join(' ')).includes(word)))
}
function channelList(){
 const rows=chMatches().sort((a,b)=>orderRel(b)-orderRel(a)||brand(a.id).localeCompare(brand(b.id),'en')),f=chFilter;
 return channelGap(rows,f)+`<div class="sectorline"><b>${all(rows.map(x=>x.id)).length} 个品牌</b>　${rows.length} 条结果<span class="sp"></span>${f.op==='unknown'?'未查明经营方，不等于可以取得代理权':'独家与有效期按来源分别核实'}</div>`+(rows.length?`<div class="chgrid panel"><div class="chrow chhead"><div>品牌 / 市场</div><div>运营方或合作方</div><div>合作方式及期限</div><div>范围、来源与核查日</div></div>${rows.slice(0,chLimit).map(r=>`<article class="chrow"><div>${linkB(r.id,'cname')}<small>${esc(r.market)}</small></div><div><strong>${esc(r.operator||'当地运营方未查明')}</strong><small>${esc(r.status)}</small></div><div><b>${esc(publicMode(r))}</b><small>${esc(ownershipDetails(r))}</small></div><div>${esc(r.note)}${r.url?relationSource(r):''}<a class="text" href="#brand/${r.id}/market">五地合作 →</a></div></article>`).join('')}</div>`+nextCh(rows.length):none('没有符合条件的记录','可以放宽地区或合作方式。'))
}
function channelsPage(){
 if(chFilter.view==='matrix')return channelMatrix();
 const rows=productRelations(),geo=all(['欧洲',...B.filter(isProductBrand).map(b=>b.origin).filter(Boolean).sort()]);
 const options=chSelect('geo','品牌起源地',geo)+chSelect('op','不限运营方',[['known','有具名运营或分销方'],['unknown','运营方待查']])+(chFilter.op==='unknown'?'':chSelect('channel','合作方式',[['distribution','代理或经销'],...all(rows.map(r=>r.channel))])+chSelect('rights','独家性',['独家','非独家','未披露','不适用'])+chSelect('state','关系状态',all(rows.map(r=>r.status))));
 return channelHeader(true,options,['geo','op','channel','rights','state'])+`<div id="channelResult">${channelList()}</div>`
}
function updateChannel(rerender=false,keepLimit=false){
 if(!keepLimit)chLimit=defaultChLimit();
 chMoreOpen=!!document.querySelector('.od-ch-more[open]');
 rememberChannel();
 const vals=new URLSearchParams(Object.entries(chFilter).filter(([k,v])=>v));
 history.replaceState(history.state,'','#channels/'+vals);
 if(rerender)render(true);
 else{
  document.querySelector('.chquick a').setAttribute('href',channelSwitchURL());
  $('channelResult').innerHTML=chFilter.view==='matrix'?matrixPanel():channelList()
 }
}
document.addEventListener('input',e=>{if(e.target.id==='chQ'){chFilter.q=e.target.value;if(chFilter.only){chFilter.only='';document.querySelector('.od-ch-tools .chip')?.remove()}updateChannel()}});
document.addEventListener('change',e=>{let k=e.target.dataset.ch;if(!k)return;k=k.slice(3);chFilter[k]=e.target.value;if(k==='op'&&chFilter.op==='unknown'){chFilter.channel=chFilter.rights=chFilter.state='';if(!chFilter.market)chFilter.market='中国'}if(k==='market'&&!chFilter.market&&chFilter.op==='unknown')chFilter.op='';updateChannel(true)});
document.addEventListener('click',e=>{if(e.target.closest('[data-chexport]'))csv('渠道关系_'+date,[['品牌','起源地','经营市场','合作方','合作类型','独家性','期限','状态','说明','核查日','来源','其他依据'],...chMatches().map(r=>[brand(r.id),byId[r.id].origin,r.market,r.operator||'未查明',partnerMode(r),r.exclusive,r.term,r.status,r.note,r.checkedAt,r.url,r.supplement?.map(t=>t.url).join(' ')])])});

