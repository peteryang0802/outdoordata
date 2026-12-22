'use strict';
// Product data has one record for all participants. Views share the same observations.
let gooutIndex;
let gooutFilters = {};
let gooutLimit = 16;
const gooutKinds = ['联名', '渠道别注', 'IP 合作', '常规'];
const magazinePartyName = party => party.id ? brand(party.id) : party.label;
const magazineGroupKey = item => item.parties.map(p=>p.id||p.label).sort().join('\x1f');

function magazineData() {
 return D.goout || {};
}
function magazineIndex() {
 if (gooutIndex) return gooutIndex;
 const bundle = magazineData();
 const items = bundle.items || [];
 const byBrand = new Map();
 for (const item of items) {
  for (const party of item.parties) {
   if (!party.id) continue;
   if (!byBrand.has(party.id)) byBrand.set(party.id, []);
   byBrand.get(party.id).push(item);
  }
 }
 const issues = new Map((bundle.issues || []).map(issue => [issue.id, issue]));
 const latest = item => item.refs.reduce((a,b) => a.issue > b.issue ? a : b);
 for (const row of byBrand.values()) row.sort((a,b) => latest(b).issue.localeCompare(latest(a).issue));
 const byId = new Map(items.map(item => [item.id,item]));
 const partnerships = new Map((bundle.partnerships || []).map(row=>[magazineGroupKey(byId.get(row.items[0])),row]));
 const comparisons = new Map();
 for (const pair of bundle.comparisons || []) {
  for (const id of [pair.special,pair.standard]) {
   if (!comparisons.has(id)) comparisons.set(id,[]);
   comparisons.get(id).push(pair);
  }
 }
 gooutIndex = {items, byBrand, issues, latest, byId, partnerships, comparisons};
 return gooutIndex;
}
function magazineItems(id) {
 return magazineIndex().byBrand.get(id) || [];
}
function magazineEditorial(id) {
 return (magazineData().editorial || []).filter(row => row.brand === id)
  .sort((a,b) => b.ref.issue.localeCompare(a.ref.issue));
}
function magazineEnabled() {
 return magazineIndex().items.length > 0;
}
function magazineURL(args = {}) {
 const values = new URLSearchParams();
 for (const [key,value] of Object.entries(args)) {
  if (value !== '' && value != null) values.set(key, String(value));
 }
 return '#industry/goout' + (values.size ? '?' + values.toString() : '');
}
function magazineBrandURL(id, args = {}) {
 return magazineURL({brand:id, ...args});
}
function showMagazineBrand(id) {
 return Boolean(magazineItems(id).length || magazineEditorial(id).length);
}
function magazineMonth(ref) {
 return (magazineIndex().issues.get(ref.issue)?.month || '').replace('-', ' 年 ') + ' 月号';
}
function magazinePeriod(ref) {
 return magazineMonth(ref).replace(/ 年 0/, ' 年 ');
}
function magazineRefText(ref) {
 return '《GO OUT》' + magazinePeriod(ref) + (ref.print ? ' · 第 ' + ref.print + ' 页' : ' · PDF 第 ' + ref.pdf + ' 页');
}
function magazineRef(ref) {
 const issue = magazineIndex().issues.get(ref.issue);
 const links = [ref.url ? ext(ref.url, '补充出处') : '', issue?.url ? ext(issue.url, '出版方刊期页') : ''].filter(Boolean);
 return '<div class="mag-source"><strong>' + esc(magazineRefText(ref)) + '</strong><span>' +
  esc([issue?.vol ? 'Vol.' + issue.vol : '', ref.print ? 'PDF 第 ' + ref.pdf + ' 页' : '', ref.spot].filter(Boolean).join(' · ')) +
  '</span>' + (links.length ? '<div class="mag-links">' + links.join('') + '</div>' : '') + '</div>';
}
function magazinePrice(jpy) {
 const rate = D.financeFx?.rates?.JPY;
 const jpn = jpy.toLocaleString('zh-CN') + ' 日元';
 return '<b>' + esc(jpn) + '</b>' + (rate ? '<span>约 ¥' + Math.round(jpy*rate).toLocaleString('zh-CN') + '</span>' : '');
}
function magazinePriceNote() {
 const fx = D.financeFx;
 return '<details class="mag-method"><summary>价格与来源说明</summary><p>价格取《GO OUT》当期日本刊载值，税别以原刊为准。样本来自杂志选品。功能描述出自刊文。</p>' +
  (fx?.rates?.JPY ? '<p>人民币仅作换算。1 日元约合 ' + fx.rates.JPY.toFixed(6) +
   ' 元，采用 ' + esc(fx.date) + ' 报价。' + ext(fx.source,'欧洲央行') + '</p>' : '') + '</details>';
}
function magazineParties(item) {
 return item.parties.map(p => p.id ? linkB(p.id,'text') : '<span>' + esc(p.label) + '</span>').join('<span class="mag-mult"> × </span>');
}
function magazineTag(item) {
 return item.kind === '常规' ? item.cat : item.kind + ' · ' + item.cat;
}
function magazineMini(item, args = {}) {
 const ref = (args.issue && item.refs.find(r=>r.issue===args.issue && (!args.page || r.pdf===Number(args.page)))) || magazineIndex().latest(item);
 const names = item.parties.map(p=>p.id?brand(p.id):p.label).join(' × ');
 return '<a class="mag-mini" href="' + magazineURL({...args,item:item.id}) + '">' +
  '<div><small>' + esc(magazinePeriod(ref) + ' · ' + magazineTag(item)) + '</small><strong>' + esc(item.name) +
  '</strong><small class="mag-mini-brand">' + esc(names) + '</small></div><div class="mag-value">' + magazinePrice(ref.jpy) + '</div></a>';
}
function magazineProfile(b, overview) {
 if (!showMagazineBrand(b.id)) return '';
 const rows = magazineItems(b.id);
 const quotes = magazineEditorial(b.id);
 const brandQuote = quotes.find(q => q.scope === '品牌') || (overview ? null : quotes[0]);
 const selected = [];
 if (rows.length) {
  const priorities = [rows.find(x => x.kind === '常规'), rows.find(x => x.kind !== '常规'), ...rows];
  const limit = overview ? 1 : 3;
  for (const item of priorities) {
   if (item && !selected.includes(item)) selected.push(item);
   if (selected.length >= limit) break;
  }
 }
 const heading = overview ? '日本媒体怎么看' : '日本杂志选品';
 const quotesView = q => '<details class="mag-quote"><summary><span>' + esc(q.zh) + '</span><small>' +
  esc(q.credit + ' · ' + magazinePeriod(q.ref)) + '</small></summary>' +
  (q.ja ? '<p lang="ja">' + esc(q.ja) + '</p>' : '') + magazineRef(q.ref) + '</details>';
 const visible = brandQuote ? quotesView(brandQuote) :
  overview && selected.length ? '<p class="mag-overview-note">可查日本刊载款式、合作方和当期标价。</p>' : '';
 const archive = rows.some(item=>item.kind!=='常规') ? '<a class="mag-more mag-archive-link" href="' +
  magazineBrandURL(b.id,{mode:'partners'}) + '">查合作历程 →</a>' : '';
 const prices = rows.some(item=>item.kind==='常规') && !overview ? '<a class="mag-more" href="' +
  magazineBrandURL(b.id,{mode:'prices'}) + '">看常规刊价 →</a>' : '';
 return '<section class="mag-profile"><div class="mag-headline"><h2>' + (overview && !brandQuote ? '《GO OUT》刊载' : heading) +
  '</h2>' + (rows.length ? '<a href="' + magazineBrandURL(b.id) + '">查看 ' + rows.length + ' 款 →</a>' : '') +
  '</div>' + visible + (archive||prices?'<div class="mag-profile-links">'+archive+prices+'</div>':'') +
  (overview && brandQuote ? '' : selected.map(x => magazineMini(x,{brand:b.id})).join('')) +
  (!overview ? magazinePriceNote()+opDiscovery(b.id) : '') + '</section>';
}
function magazineMatches(item, f) {
 const partners = item.parties.filter(p => p.id);
 if (f.brand && !partners.some(p => p.id === f.brand)) return false;
 if (f.partner && !partners.some(p => p.id === f.partner)) return false;
 if (f.brand && f.brand === f.partner) return false;
 if (f.partner && item.kind === '常规') return false;
 if (f.kind && (f.kind === '合作' ? item.kind === '常规' : item.kind !== f.kind)) return false;
 if (f.cat && item.cat !== f.cat) return false;
 if (!magazineRefs(item,f).length) return false;
 const needle = norm(f.q || '');
 if (!needle) return true;
 return norm([item.name,item.note,item.line,item.cat,item.kind, ...item.parties.map(p => p.id ? brand(p.id) + ' ' + byId[p.id]?.alias : p.label)].join(' ')).includes(needle);
}
function magazineRefs(item, f) {
 return item.refs.filter(r => (!f.year || r.issue.slice(3,7) === f.year) &&
  (!f.issue || r.issue === f.issue) && (!f.page || String(r.pdf) === f.page) &&
  (!f.min || r.jpy >= Number(f.min)) && (!f.max || r.jpy <= Number(f.max)));
}
function magazineRows(f) {
 return magazineIndex().items.filter(item => magazineMatches(item, f || {}));
}
const magazineFilterKeys = ['brand','partner','cat','kind','year','min','max','q','issue','page','sort','item','study','mode'];
function readMagazineRoute(part, params) {
 gooutFilters = {};
 gooutLimit = 16;
 if (part !== 'goout') return;
 for (const key of magazineFilterKeys) {
  const value = params.get(key) || '';
  if (key==='min'||key==='max'||key==='page') {
   if (/^[0-9]{1,8}$/.test(value) && Number(value)>0) gooutFilters[key]=value;
  } else if (value) gooutFilters[key]=value.slice(0,120);
 }
}
function magazineOptions(key,label,values,active) {
 return '<select data-goout="' + key + '" aria-label="' + label + '">' +
  [['',label],...values].map(([v,t]) => '<option value="' + esc(v) + '"' + (v===active?' selected':'') + '>' + esc(t) + '</option>').join('') + '</select>';
}
function magazineFields(f) {
 const {items,byBrand,issues}=magazineIndex();
 const pairs = [...byBrand.keys()].sort((a,b) => brand(a).localeCompare(brand(b))).map(id => [id,brand(id)]);
 const suppliers = new Set(items.filter(x => x.kind !== '常规')
  .flatMap(x => x.parties.map(p => p.id).filter(Boolean)));
 const strings = arr => all(arr).sort().map(x => [x,x]);
 const active = Object.keys(f).filter(k => ['cat','kind','partner','year','min','max','sort'].includes(k)).length;
 const timeline = f.mode==='partners';
 const specialView = timeline || f.mode==='prices';
 return '<div class="mag-form"><div class="mag-top-inputs"><input data-goout="q" class="in" type="search" value="' +
  esc(f.q||'') + '" placeholder="'+(timeline?'搜合作方、款式或改动':'搜款式、品牌或合作方')+'" aria-label="搜索刊载商品">' + magazineOptions('brand','全部品牌',pairs,f.brand) + '</div>' +
  '<details class="mag-filter"><summary>筛选<span id="magActive">' + (active?' · '+active+' 项':'') + '</span></summary><div class="mag-fields">' +
  magazineOptions('cat','全部细品类',strings(items.map(x => x.cat)),f.cat) +
  (f.mode==='prices'?'':magazineOptions('partner','选择合作方',pairs.filter(([id]) => suppliers.has(id)),f.partner)) +
  (specialView?'':magazineOptions('kind','所有款式',[['合作','联名与别注'],...gooutKinds.map(k=>[k,k])],f.kind)) +
  magazineOptions('year','所有刊年',strings([...issues.values()].map(r=>r.month.slice(0,4))).reverse(),f.year) +
  (specialView?'':magazineOptions('sort','最近刊期',[['low','刊载价从低到高'],['high','刊载价从高到低']],f.sort)) +
  '<div class="mag-range"><span>日元价格</span><input data-goout="min" class="in" type="number" inputmode="numeric" min="1" max="999999" value="' +
  esc(f.min||'') + '" placeholder="最低价" aria-label="最低刊载价（日元）"><input data-goout="max" class="in" type="number" inputmode="numeric" min="1" max="999999" value="' +
  esc(f.max||'') + '" placeholder="最高价" aria-label="最高刊载价（日元）"></div></div></details></div>';
}
function magazinePriceBand(entries,f) {
 if (!(f.brand && f.cat && (f.year || f.issue) && f.kind==='常规') || entries.length<10) return '';
 const issues = new Set(entries.flatMap(r=>magazineRefs(r.item,f).map(x=>x.issue)));
 if (issues.size<3) return '';
 const prices = entries.map(r=>r.ref.jpy).sort((a,b)=>a-b);
 const quantile = v => {
  const i=(prices.length-1)*v, a=Math.floor(i);
  return Math.round(prices[a]+(i-a)*((prices[a+1]||prices[a])-prices[a]));
 };
 return '<p class="mag-band"><strong>' + esc(brand(f.brand)+' · '+f.cat) + '</strong>　' + prices.length + ' 款常规商品。刊价中位数 ' +
  quantile(.5).toLocaleString('zh-CN') + ' 日元，中间一半 ' + quantile(.25).toLocaleString('zh-CN') + '–' +
  quantile(.75).toLocaleString('zh-CN') + ' 日元。</p>';
}
function magazinePriceComparison(pair, f) {
 const special = magazineIndex().byId.get(pair.special);
 const standard = magazineIndex().byId.get(pair.standard);
 const getRef = item => item.refs.find(r=>r.issue===pair.issue);
 const delta = getRef(special).jpy-getRef(standard).jpy;
 const pct = (Math.abs(delta)/getRef(standard).jpy*100).toFixed(1);
 const label = delta ? (delta>0?'贵 ':'便宜 ') + Math.abs(delta).toLocaleString('zh-CN') + ' 日元 · ' + pct + '%' : '两款同价';
 const prices = [[special,special.kind+'款'],[standard,'常规款']].map(([item,kind]) => {
  const ref = getRef(item);
  return '<div class="mag-compare-side"><small>' + esc(kind) + '</small><a href="' +
   magazineURL({brand:f.brand,mode:f.mode,issue:pair.issue,item:item.id}) + '">' + esc(item.name) + '</a>' +
   '<div class="mag-value">' + magazinePrice(ref.jpy) + '</div><small>' + esc(magazineRefText(ref)) + '</small></div>';
 });
 return '<div class="mag-pair"><div class="mag-pair-top"><span>' + esc(pair.scope) + '参照</span><strong>' +
  esc(label) + '</strong></div><div class="mag-compare-sides">' + prices.join('') + '</div><p>' + esc(pair.note) + '</p></div>';
}
function magazinePartnerGroups(f) {
 const {byId,partnerships,comparisons,latest} = magazineIndex();
 const grouped = new Map();
 const selected = magazineRows({...f,kind:'合作'});
 for (const item of selected) {
  const key = magazineGroupKey(item);
  if (!grouped.has(key)) grouped.set(key,[]);
  grouped.get(key).push(item);
 }
 const archive = [...grouped].map(([key,items]) => {
  items.sort((a,b)=>latest(b).issue.localeCompare(latest(a).issue)||a.name.localeCompare(b.name));
  const periods = all(items.flatMap(item=>magazineRefs(item,f).map(ref=>ref.issue))).sort();
  return {items,periods,verified:partnerships.get(key)};
 });
 archive.sort((a,b)=>Number(Boolean(b.verified))-Number(Boolean(a.verified)) ||
  b.periods.length-a.periods.length || b.periods.at(-1).localeCompare(a.periods.at(-1)));
 if (!archive.length) return '<p class="empty panel" role="status">当前条件下暂无已核对的合作款。</p>';
 const section = archive.slice(0,gooutLimit).map(({items,periods,verified})=>{
  const partners = items[0].parties.filter(p=>p.id!==f.brand || !f.brand);
  const title = partners.map(magazinePartyName).join(' × ');
  const dates = periods.length>1 ? periods[0].slice(3).replace('-','.') + '–' + periods.at(-1).slice(3).replace('-','.') : magazinePeriod({issue:periods[0]});
  const proof = verified ? '<div class="mag-continuity"><p>' + esc(verified.summary) + '</p><div class="mag-links">' +
   (verified.sources||[]).map(s=>ext(s.url,s.text)).join('') +
   verified.items.slice(0,3).map(id=>'<a href="'+magazineURL({brand:f.brand,mode:'partners',item:id})+'">'+
    esc(magazinePeriod(latest(byId.get(id))))+'刊例</a>').join('') + '</div></div>' : '';
  const records = items.map(item=>{
   const refs = magazineRefs(item,f).slice().sort((a,b)=>b.issue.localeCompare(a.issue));
   const r = refs[0];
   return '<div class="mag-history-item">' + magazineMini(item,{...f,issue:r.issue}) +
    '<p>' + esc(item.note) + '</p><div class="mag-links">' +
    (refs.length>1?'<small>'+refs.length+' 处刊载</small>':'') +
    (comparisons.has(item.id) ? '<a href="'+magazineURL({...f,item:item.id})+'">查常规款价差 →</a>' : '') +
    '</div></div>';
  }).join('');
  const partnerLinks = partners.filter(p=>p.id).map(p=>linkB(p.id,'text')).join('');
  return '<details class="mag-partner"><summary><strong>' + esc(title) + '</strong><span>' + esc(dates) +
   ' · '+items.length+' 款' + (verified?.label?' · '+esc(verified.label):'') + '</span></summary><div class="mag-partner-body">' +
   proof + (partnerLinks?'<div class="mag-links mag-partner-links">'+partnerLinks+'</div>':'') + records + '</div></details>';
 });
 return '<p class="mag-results-label" role="status">' + archive.length + ' 组合作 · ' + selected.length + ' 款</p>' + section.join('') +
  (archive.length>gooutLimit?'<button type="button" class="soft mag-load" data-mag-more>再显示 '+Math.min(16,archive.length-gooutLimit)+' 组</button>':'');
}
function magazinePrices(f) {
 const filters = {...f,kind:'常规',partner:''};
 const selected = magazineRows(filters);
 const buckets = new Map();
 for (const item of selected) {
  if (!buckets.has(item.cat)) buckets.set(item.cat,[]);
  buckets.get(item.cat).push(item);
 }
 if (!selected.length) return '<p class="empty panel" role="status">当前条件下暂无已核对的常规款。</p>';
 const groups = [...buckets].map(([cat,items]) => {
  const refs = items.map(item=>magazineRefs(item,filters).reduce((a,b)=>a.issue>b.issue?a:b));
  const prices = refs.map(ref=>ref.jpy).sort((a,b)=>a-b);
  const issues = new Set(items.flatMap(item=>magazineRefs(item,filters).map(ref=>ref.issue)));
  const quantile = p => {
   const i = (prices.length-1)*p, a = Math.floor(i);
   return Math.round(prices[a] + (i-a)*((prices[a+1]??prices[a])-prices[a]));
  };
  return {cat,items,issues:issues.size,mid:quantile(.5),low:quantile(.25),high:quantile(.75)};
 }).sort((a,b)=>b.items.length-a.items.length || a.cat.localeCompare(b.cat));
 const ranges = groups.filter(g=>g.items.length>=10 && g.issues>=3 && (f.brand || f.cat));
 const maximum = Math.max(1,...ranges.map(g=>g.high));
 const label = '<p class="mag-results-label" role="status">'+selected.length+' 款常规商品 · '+groups.length+' 类 · '+esc(f.year||'全部刊年')+'</p>';
 return label + (ranges.length?'':'<p class="mag-results-label">选品牌或细品类查价格带。适用样本至少 10 款、跨 3 期。</p>') +
  '<div class="mag-price-groups">'+groups.slice(0,gooutLimit).map(g=>{
   const name = esc(g.cat);
   const range = ranges.includes(g) ? '<div class="mag-range-plot" aria-hidden="true"><i style="left:'+g.low/maximum*100+
    '%;width:'+(g.high-g.low)/maximum*100+'%"></i><b style="left:'+g.mid/maximum*100+'%"></b></div><div class="mag-range-values">中间一半 '+
    g.low.toLocaleString('zh-CN')+'–'+g.high.toLocaleString('zh-CN')+' 日元 <strong>中位 '+g.mid.toLocaleString('zh-CN')+' 日元</strong></div>' : '';
   const href = magazineURL({brand:f.brand,cat:g.cat,kind:'常规',year:f.year});
   return '<article class="mag-entry mag-category-price"><h2><a href="'+href+'">'+name+'</a></h2><p class="mag-meta">'+
    g.items.length+' 款 · '+g.issues+' 期</p>'+range+'<a class="mag-evidence-link" href="'+href+'">查刊价和出处 →</a></article>';
  }).join('')+'</div>'+(groups.length>gooutLimit?'<button type="button" class="soft mag-load" data-mag-more>再显示 '+Math.min(16,groups.length-gooutLimit)+' 类</button>':'');
}
function magazineResults(f) {
 if (f.mode==='partners') return magazinePartnerGroups(f);
 if (f.mode==='prices') return magazinePrices(f);
 const selected = magazineRows(f).map(item => ({item,ref:magazineRefs(item,f).reduce((a,b)=>a.issue>b.issue?a:b)}));
 selected.sort((a,b) => (f.sort==='low'?a.ref.jpy-b.ref.jpy:f.sort==='high'?b.ref.jpy-a.ref.jpy:0) ||
  b.ref.issue.localeCompare(a.ref.issue) || a.ref.pdf-b.ref.pdf || a.item.name.localeCompare(b.item.name));
 const status = '<p class="mag-results-label" role="status">' + selected.length + ' 款已核对商品' +
  ((f.issue||f.page)?' · '+esc(magazinePeriod({issue:f.issue})) + (f.page?' · PDF 第 '+esc(f.page)+' 页':''):'') + '</p>';
 if (!selected.length) return status + '<div class="empty panel"><h3>这些条件下暂无刊载样本</h3><p>可调整品牌、刊期或价格范围。</p><a href="#industry/goout">清除条件 →</a></div>';
 return status + magazinePriceBand(selected,f) + '<div class="mag-grid">' +
  selected.slice(0,gooutLimit).map(({item,ref}) => '<article class="mag-entry"><p class="mag-meta">' +
  esc(magazinePeriod(ref) + ' · ' + magazineTag(item)) + '</p><h2><a href="' + magazineURL({...f,item:item.id}) +
  '">' + esc(item.name) + '</a></h2><p class="mag-parts">' + magazineParties(item) + '</p><div class="mag-value">' +
  magazinePrice(ref.jpy) + '</div><a class="mag-evidence-link" href="' + magazineURL({...f,item:item.id}) + '">' +
  esc(ref.print?'查第 '+ref.print+' 页':'查刊载出处') + ' →</a></article>').join('') + '</div>' +
  (selected.length>gooutLimit?'<button type="button" class="soft mag-load" data-mag-more>再显示 '+Math.min(16,selected.length-gooutLimit)+' 款</button>':'');
}
function magazineProduct(item,f) {
 const {items,comparisons}=magazineIndex();
 const args = {...f};
 delete args.item;
 const latest = magazineIndex().latest(item);
 const comp = items.filter(x => x.id!==item.id && x.cat===item.cat &&
   x.refs.some(r => r.issue===latest.issue && r.pdf===latest.pdf));
 const series = item.batch ? items.filter(x=>x.id!==item.id && x.batch===item.batch) : [];
 const partners = item.parties.filter(p=>p.id);
 const roles = item.kind === '常规' || item.parties.every(p=>p.role==='联名方') ? '' : '<p class="mag-roles">' + item.parties.map(p => esc((p.id?brand(p.id):p.label) +
  (p.role==='联名方'?'':' · '+p.role))).join('　/　') + '</p>';
 const pairs = comparisons.get(item.id) || [];
 if (args.mode==='partners') delete args.issue;
 return '<article class="deepRead mag-detail"><div class="deepBar"><a href="' + magazineURL(args) +
  '">' + (args.mode==='partners'?'← 返回合作历程':'← 返回选品') + '</a></div><div class="byline">' + esc(magazineTag(item)) + '</div><h1>' + esc(item.name) + '</h1>' +
  '<p class="mag-parts">' + magazineParties(item) + '</p>' + roles +
  (item.line ? '<p class="mag-line">' + esc(item.line) + '</p>' : '') +
  '<p class="mag-noted">' + esc(item.note) + '</p><div class="mag-records">' +
  item.refs.slice().sort((a,b)=>b.issue.localeCompare(a.issue)).map(ref => '<section><div class="mag-value">' +
  magazinePrice(ref.jpy) + '</div>' + magazineRef(ref) + '</section>').join('') + '</div>' +
  (item.kind!=='常规' ? '<div class="mag-related-links">' + partners.map(p=>'<a class="soft" href="' + magazineBrandURL(p.id,{mode:'partners'}) +
  '">查 ' + esc(brand(p.id)) + ' 的合作历程</a>').join('') + '</div>' : '') +
  (pairs.length ? '<section class="mag-compare mag-price-comparison" id="mag-price-comparison"><h2>同期常规款价差</h2>' +
   pairs.map(pair=>magazinePriceComparison(pair,f)).join('') + '<p class="mag-compare-note">差幅以常规款刊价为基数。材料、结构和渠道也会影响定价。</p></section>' : '') +
  (comp.length ? '<section class="mag-compare"><h2>同期同页的' + esc(item.cat) + '</h2>' +
  comp.map(x=>magazineMini(x,{issue:latest.issue,page:latest.pdf,cat:item.cat})).join('') +
  '<p><a href="' + magazineURL({issue:latest.issue,page:latest.pdf,cat:item.cat}) + '">查看这一页的同类款 →</a></p></section>' : '') +
  (series.length ? '<section class="mag-compare"><h2>同一合作系列</h2>' + series.map(x=>magazineMini(x)).join('') + '</section>' : '') +
  magazinePriceNote() + '</article>';
}
function magazineStudyPeriod(study) {
 const issues=all(study.sections.flatMap(s=>s.items).flatMap(id=>magazineIndex().byId.get(id).refs.map(ref=>ref.issue))).sort();
 const label=issue=>magazinePeriod({issue});
 return issues.length===1?label(issues[0]):label(issues[0])+' 至 '+label(issues.at(-1));
}
function magazineStudy(study) {
 return '<article class="deepRead mag-detail mag-study"><div class="deepBar"><a href="' + magazineURL({mode:'studies'}) + '">← 历史选品案例</a><a href="#industry/goout">查刊载商品</a></div>' +
  '<div class="byline">日本历史选品案例 · ' + esc(magazineStudyPeriod(study)) + '</div><h1>' + esc(study.title) +
  '</h1><p class="mag-study-intro">' + esc(study.intro) + '</p>' +
  study.sections.map(s => '<section><h2>' + esc(s.title) + '</h2><p>' + esc(s.text) + '</p>' +
   '<details class="mag-proof"><summary>查件号与出处 · ' + s.items.length + ' 款</summary>' +
   s.items.map(id=>magazineMini(magazineIndex().byId.get(id))).join('') +
   (s.sources?.length?'<div class="mag-links">' + s.sources.map(x=>ext(x.url,x.text)).join('') + '</div>':'') + '</details></section>').join('') +
  '<p class="mag-meta">资料最近核查于 ' + esc(study.checked) + '</p>' + magazinePriceNote() + '</article>';
}
function magazineResearchLinks() {
 if (!(magazineData().studies || []).length) return '';
 return '<section class="mag-study-links">' + magazineData().studies.map(t => '<a class="paperLink" href="' +
  magazineURL({study:t.id}) + '"><div><span>刊例 · ' + esc(magazineStudyPeriod(t)) + '</span><strong>' + esc(t.title) +
  '</strong></div><b>→</b></a>').join('') + '</section>';
}
function magazinePage() {
 const f=gooutFilters;
 const study = (magazineData().studies||[]).find(s=>s.id===f.study);
 if (study) return magazineStudy(study);
 if (f.item && magazineIndex().byId.has(f.item)) return magazineProduct(magazineIndex().byId.get(f.item),f);
 if (f.mode==='studies') return heading('日本杂志历史选品案例','用当期刊价和版面，回看商品定价、搭档合作和编辑写法。') + sectionTabs('goout') +
  '<p class="mag-backlink"><a href="#industry/goout">← 刊载商品</a></p>' + magazineResearchLinks();
 const partners=f.mode==='partners';
 const prices=f.mode==='prices';
 const tabs = [['','刊载商品'],['partners','合作历程'],['prices','常规款价格']].map(([mode,word])=>'<a href="' +
  magazineURL({brand:f.brand,mode}) + '"'+(mode===(f.mode||'')?' aria-current="page"':'')+'>'+word+'</a>').join('');
 const title = partners?'合作历程':prices?'常规款价格':'日本杂志选品';
 const intro=partners?'按合作方查款式改动、刊载时间和已核实的合作轮次。':
  prices?'按品牌、品类和刊年看日本刊价。价格带只统计已经核对的常规商品。':'按品牌、品类和合作方查《GO OUT》刊载款与原价。';
 return heading((partners||prices)&&f.brand?brand(f.brand)+' '+title:title,intro) + sectionTabs('goout') +
  '<div class="mag-view-tabs">'+tabs+'</div>' +
  '<a class="mag-evidence-link mag-history-link" href="'+magazineURL({mode:'studies'})+'">历史案例 →</a>' +
  (f.brand ? '<div class="mag-backlink">'+linkB(f.brand)+'</div>' : '') +
  magazineFields(f) +
  (partners?'<p class="mag-results-label">时间范围为已核对的刊期。合作季数以公告或刊文明确说明为准。</p>':
   prices?'<p class="mag-results-label">按款计数，同款取所选期间最后一次的刊价。价格带反映收录的样本。</p>':'') +
  '<div id="magResults">' + magazineResults(f) + '</div>' + magazinePriceNote();
}
function magazineFinderEnabled(f) {
 return magazineEnabled() && (f.collection==='goout' || f.magCat || f.magPartner || f.magYear || f.magMin || f.magMax);
}
function magazineFinderFilter(b,f) {
 if (!magazineFinderEnabled(f)) return true;
 return magazineItems(b.id).some(item => magazineMatches(item,{
  brand:b.id,cat:f.magCat,partner:f.magPartner,year:f.magYear,min:f.magMin,max:f.magMax
 })) || (f.collection==='goout' && ![f.magCat,f.magPartner,f.magYear,f.magMin,f.magMax].some(Boolean) && magazineEditorial(b.id).length>0);
}
function magazineLastIssue(id) {
 const row=magazineItems(id)[0];
 return row ? magazineIndex().latest(row).issue : '';
}
function magazineFinderPanel(f) {
 if (!magazineFinderEnabled(f)) return '';
 const {items,issues}=magazineIndex();
 const names=all(items.filter(x=>x.kind!=='常规').flatMap(x=>x.parties.map(p=>p.id).filter(Boolean)))
  .sort((a,b)=>brand(a).localeCompare(brand(b))).map(k=>[k,brand(k)]);
 const keys=(arr)=>all(arr).sort().map(k=>[k,k]);
 const open=!!(f.magCat||f.magPartner||f.magYear||f.magMin||f.magMax);
 return '<details class="mag-filter mag-finder"'+(open?' open':'')+'><summary>刊载筛选</summary><div class="mag-fields">' +
  opt('magCat','全部细品类',[['','全部细品类'],...keys(items.map(x=>x.cat))],f.magCat) +
  opt('magPartner','合作方',[['','选择合作方'],...names],f.magPartner) +
  opt('magYear','刊年',[['','所有刊年'],...keys([...issues.values()].map(i=>i.month.slice(0,4))).reverse()],f.magYear) +
  '<div class="mag-range"><span>日元价格</span><input data-k="magMin" type="number" class="in" inputmode="numeric" min="1" value="' +
   esc(f.magMin) + '" aria-label="最低刊载价（日元）" placeholder="最低价">' +
   '<input data-k="magMax" type="number" class="in" inputmode="numeric" min="1" value="'+esc(f.magMax)+'" aria-label="最高刊载价（日元）" placeholder="最高价"></div>' +
  '<a href="'+magazineURL({cat:f.magCat,partner:f.magPartner,year:f.magYear,min:f.magMin,max:f.magMax})+'">按单品查看 →</a></div></details>';
}
function updateMagazine(event) {
 const el = event.target;
 const key = el.dataset.goout;
 if (!key || cur!=='industry' || industryView!=='goout' || !el.isConnected || !location.hash.startsWith('#industry/goout')) return;
 const liveParams = new URLSearchParams(location.hash.split('?')[1] || '');
 if (liveParams.has('item') || liveParams.has('study')) return;
 const expectedEvent = el.tagName==='SELECT'?'change':'input';
 if (event.type!==expectedEvent) return;
 const value = el.value;
 if (key==='partner' && value===gooutFilters.brand) { el.value=''; return; }
 if (value && !((key==='min'||key==='max') && !(Number.isInteger(Number(value)) && Number(value)>0))) gooutFilters[key]=value;
 else delete gooutFilters[key];
 if (key==='brand') {
  const options=doc.querySelector('[data-goout="partner"]');
  if (options) {
   for (const option of options.options) option.disabled=option.value && option.value===value;
   if (gooutFilters.partner===value) {
    delete gooutFilters.partner;
    options.value='';
   }
  }
  if (['partners','prices'].includes(gooutFilters.mode)) {
   location.hash=magazineURL(gooutFilters);
   return;
  }
 }
 gooutLimit=16;
 history.replaceState(history.state,'',magazineURL(gooutFilters));
 const count = ['cat','kind','partner','year','min','max','sort'].filter(k=>gooutFilters[k]).length;
 if ($('magActive')) $('magActive').textContent=count?' · '+count+' 项':'';
 const entries=$('magResults');
 if (entries) entries.innerHTML=magazineResults(gooutFilters);
}
document.addEventListener('input',updateMagazine);
document.addEventListener('change',updateMagazine);
document.addEventListener('click',e=>{
 const btn=e.target.closest('[data-mag-more]');
 if (!btn || !$('magResults')) return;
 const prev=gooutLimit;
 gooutLimit+=16;
 $('magResults').innerHTML=magazineResults(gooutFilters);
 const firstAdded=$('magResults').querySelectorAll(gooutFilters.mode==='partners'?'.mag-partner summary':'.mag-entry h2 a')[prev];
 if (firstAdded) firstAdded.focus({preventScroll:true});
});

