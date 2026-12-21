/* A separate encrypted vault. No note or passphrase is put on the public data model. */
(() => {
  'use strict';
  const STORAGE='outdoordata.private-notes.v1', FORMAT='OutdoorData-Private-1';
  const UNITS=['万元','亿元'], SCOPES=['口径待核','终端零售额','公司确认收入','批发出货额','电商成交额','其他'];
  const IDLE=300000, MAX_BYTES=5000000;
  let dismiss;
  function bytes(s) { return new TextEncoder().encode(s) }
  function encode(v) {
    let s='';
    for(let i=0;i<v.length;i+=8192) s+=String.fromCharCode(...v.subarray(i,i+8192));
    return btoa(s);
  }
  function decode(s) {
    if(typeof s!=='string'||s.length>MAX_BYTES) throw Error();
    return Uint8Array.from(atob(s),x=>x.charCodeAt(0));
  }
  function random(n){return crypto.getRandomValues(new Uint8Array(n))}
  async function derive(secret,salt) {
    const input=bytes(secret);
    try {
      const source=await crypto.subtle.importKey('raw',input,'PBKDF2',false,['deriveKey']);
      return await crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},
        source,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
    } finally { input.fill(0) }
  }
  const cipher=iv=>({name:'AES-GCM',iv,additionalData:bytes(FORMAT)});
  async function seal(key,salt,rows) {
    const iv=random(12), content=bytes(JSON.stringify(rows));
    try {
      const ct=await crypto.subtle.encrypt(cipher(iv),key,content);
      const data=JSON.stringify({format:FORMAT,salt:encode(salt),iv:encode(iv),box:encode(new Uint8Array(ct))});
      if(data.length>MAX_BYTES)throw Error();
      return data;
    } finally {content.fill(0)}
  }
  const amountOK=s=>typeof s==='string' && (!s || /^\d{1,14}(?:\.\d{1,6})?$/.test(s));
  function valid(r){
    return r&&typeof r==='object'&&['brand','market','year','amount','unit','scope','source','note','edited'].every(k=>typeof r[k]==='string')
      &&r.brand&&r.brand.length<=128&&r.market.length<=80&&/^\d{4}$/.test(r.year)
      &&amountOK(r.amount)&&UNITS.includes(r.unit)&&SCOPES.includes(r.scope)
      &&r.source.length<=180&&r.note.length<=5000&&r.edited.length<=40&&!!(r.note||r.amount);
  }
  async function unseal(secret,data) {
    if(typeof data!=='string'||data.length>MAX_BYTES)throw Error();
    const envelope=JSON.parse(data);
    if(envelope.format!==FORMAT)throw Error();
    const salt=decode(envelope.salt),iv=decode(envelope.iv),box=decode(envelope.box);
    if(salt.length!==16||iv.length!==12||box.length<16)throw Error();
    const key=await derive(secret,salt);
    const plain=new Uint8Array(await crypto.subtle.decrypt(cipher(iv),key,box));
    try {
      const rows=JSON.parse(new TextDecoder().decode(plain));
      if(!Array.isArray(rows)||!rows.every(valid))throw Error();
      return {key,salt,rows};
    } finally { plain.fill(0) }
  }

  // User input goes only to value/textContent. No dynamic HTML or URLs.
  function node(tag,cls='',text=''){
    const el=document.createElement(tag);
    if(cls)el.className=cls;
    if(text)el.textContent=text;
    return el;
  }
  function button(text,click,cls=''){
    const b=node('button','pn-btn '+cls,text);
    b.type='button';b.addEventListener('click',click);
    return b;
  }
  function field(title,input){
    const label=node('label','pn-field');
    label.append(node('span','',title),input);
    return label;
  }
  function input(value='',hint='',length=80,type='text'){
    const t=node(type==='textarea'?'textarea':'input');
    if(type!=='textarea') t.type=type;
    Object.assign(t,{maxLength:length,value,placeholder:hint,autocomplete:'off',spellcheck:false});
    t.setAttribute('autocorrect','off');t.setAttribute('autocapitalize','none');
    if(type==='password'){t.setAttribute('data-1p-ignore','true');t.setAttribute('data-lpignore','true')}
    return t;
  }
  function options(list,value){
    const select=node('select');
    for(const item of list) select.add(new Option(item,item));
    select.value=value||list[0];
    return select;
  }
  function bar(...contents){const x=node('div','pn-bar');x.append(...contents);return x}
  function labelTime(){return new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(new Date())}
  window.openPrivateNotes=function(brandId=''){
    dismiss?.();
    const dialog=node('dialog','od-pn');
    if(typeof dialog.showModal!=='function'){window.alert('请用支持安全弹窗的新版本浏览器打开。');return}
    const names=new Map((window.INTEL?.brands||[]).map(x=>[x.id,x.name]));
    let selected=names.has(brandId)?brandId:'',vault=null,raw,timer,closed=false,busy=false;
    const head=node('header','pn-head'),title=node('h2','','私有笔记'),body=node('div','pn-body');
    const closeBtn=button('关闭',lock,'pn-lock');
    head.append(title,closeBtn);
    dialog.setAttribute('aria-label','私有笔记');
    dialog.setAttribute('translate','no');
    dialog.append(head,body);
    document.body.append(dialog);
    function lock(){
      if(closed)return;
      closed=true;
      clearTimeout(timer);
      vault=null;raw=null;selected='';
      for(const t of dialog.querySelectorAll('input,textarea'))t.value='';
      body.replaceChildren();
      if(dialog.open)dialog.close();
      dialog.remove();
      document.removeEventListener('visibilitychange',onHide);
      window.removeEventListener('pagehide',lock);
      window.removeEventListener('hashchange',lock);
      window.removeEventListener('storage',otherTab);
      dismiss=null;
    }
    function onHide(){if(document.hidden)lock()}
    function otherTab(e){if(e.key===STORAGE||e.key===null)lock()}
    function touch(){if(!closed){clearTimeout(timer);timer=setTimeout(lock,IDLE)}}
    dismiss=lock;
    document.addEventListener('visibilitychange',onHide);
    window.addEventListener('pagehide',lock);
    window.addEventListener('hashchange',lock);
    window.addEventListener('storage',otherTab);
    dialog.addEventListener('cancel',lock);
    dialog.addEventListener('close',lock);
    for(const kind of ['click','keydown','change','input','pointerdown','wheel','submit']){
      dialog.addEventListener(kind,e=>{e.stopPropagation();touch()});
    }
    const status=node('p','pn-msg');status.setAttribute('role','status');
    function msg(s,fail=false){status.textContent=s;status.className='pn-msg'+(fail?' pn-fail':'')}
    function reset(){
      body.replaceChildren();msg('');
      body.scrollTop=0;
    }
    function screen(...items){body.append(...items,status)}
    dialog.showModal();touch();
    if(!window.isSecureContext||!window.crypto?.subtle||!window.TextEncoder){
      screen(node('p','','此页面无法安全加密。请用新版浏览器打开 HTTPS 网址。没有保存任何笔记。'));return;
    }
    try{raw=localStorage.getItem(STORAGE)}catch{
      screen(node('p','','浏览器禁止本机存储。请允许本站保存数据后再试。'));return;
    }
    async function commit(key,salt,rows){
      const encrypted=await seal(key,salt,rows);
      function write(){
        if(closed)return;
        if(localStorage.getItem(STORAGE)!==raw){lock();return}
        localStorage.setItem(STORAGE,encrypted);
        raw=encrypted;vault={key,salt,rows};
      }
      if(navigator.locks?.request)await navigator.locks.request(STORAGE,write);
      else write();
    }
    function login(restore=false){
      reset();
      const create=raw===null&&!restore;
      const pass=input('','',512,'password'), confirm=input('','',512,'password');
      const intro=node('p','pn-tip',create?'首次使用。所有品牌共用一个暗号。建议使用长暗号，忘记后无法找回。':restore?'选取原来的加密备份，用备份时的暗号恢复。':'输入暗号，查看在此浏览器保存的私有笔记。');
      const detail=node('p','pn-muted','笔记只在当前浏览器加密保存，不随网站更新或收藏导出。清除网站数据会丢失笔记，请保留加密备份。');
      const file=node('input'); file.type='file';file.accept='.json,application/json';
      const submit=button(create?'设置并进入':restore?'验证并恢复':'解锁',authenticate,'pn-primary');
      async function authenticate(){
        if(busy||closed)return;
        if(!pass.value.trim())return msg('请填写暗号。',true);
        if(create&&pass.value!==confirm.value)return msg('两次暗号不同，请重新确认。',true);
        const backup=restore?file.files[0]:null;
        if(restore&&(!backup||backup.size>MAX_BYTES))return msg('请选择有效的加密备份。',true);
        busy=true;submit.disabled=true;msg('正在处理…');
        let secret=pass.value;
        pass.value=confirm.value='';
        let writing=false;
        try {
          if(create){
            const salt=random(16),key=await derive(secret,salt);
            if(closed)return;
            writing=true;await commit(key,salt,[]);
          }else{
            const packed=backup?await backup.text():raw;
            if(closed)return;
            const x=await unseal(secret,packed);
            if(closed)return;
            if(restore){
              writing=true;await commit(x.key,x.salt,x.rows);
            }else vault=x;
          }
          if(closed)return;
          busy=false;closeBtn.textContent='立即锁定';
          if(!selected&&vault.rows.length)selected=vault.rows[0].brand;
          browse(restore?'已在此浏览器恢复备份。':'');
        } catch {
          if(!closed){msg(writing?'无法写入本机，请检查存储权限和剩余空间。':create?'浏览器未能完成加密，没有保存。':'暗号不对或加密文件不可用。请检查后重试。',true);pass.focus()}
        } finally {secret='';busy=false;submit.disabled=false}
      }
      for(const el of [pass,confirm]){
        el.addEventListener('keydown',e=>{
          if(e.key!=='Enter'||e.isComposing)return;
          e.preventDefault();
          if(create&&el===pass)confirm.focus();else authenticate();
        });
      }
      screen(node('h3','',restore?'恢复加密备份':create?'设置暗号':'解锁笔记'),intro,
        ...(restore?[field('加密文件',file)]:[]),field(create?'新暗号':'暗号',pass),
        ...(create?[field('再次输入暗号',confirm)]:[]),submit);
      if(raw===null)body.append(button(restore?'返回设置':'从加密备份恢复',()=>login(!restore),'pn-link'));
      body.append(detail);
      (restore?file:pass).focus();
    }
    function backup(){
      if(!vault||busy||closed)return;
      const uri=URL.createObjectURL(new Blob([raw],{type:'application/json'}));
      const a=node('a');a.href=uri;a.download='OutdoorData-private-'+labelTime()+'.json';
      dialog.append(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(uri),30000);
      msg('请保管好备份和暗号。可在尚未设置暗号的浏览器恢复。');
    }
    function browse(text='',noAuto=false){
      if(closed)return;
      reset();
      const brands=node('select'),used=new Set(vault.rows.map(r=>r.brand));
      brands.add(new Option('选择品牌',''));
      const keys=Array.from(new Set([...used,...names.keys()]));
      keys.sort((a,b)=>Number(used.has(b))-Number(used.has(a))||(names.get(a)||a).localeCompare(names.get(b)||b,'zh-CN'));
      for(const key of keys)brands.add(new Option((names.get(key)||key)+(used.has(key)?' · 有记录':''),key));
      brands.value=selected;
      brands.onchange=()=>{selected=brands.value;browse()};
      const top=bar(field('品牌',brands),button('加密备份',backup,'pn-link'));
      const hint=node('p','pn-muted','仅此浏览器 · 个人记录未经核实。切换标签页、关闭或闲置 5 分钟后自动锁定。');
      screen(top,hint);
      if(text)msg(text);
      if(!selected){brands.focus();return}
      const matches=vault.rows.map((r,i)=>({r,i})).filter(t=>t.r.brand===selected);
      const launch=button('新增笔记',()=>edit(-1),'pn-primary');
      body.append(launch);
      for(const {r,i} of matches){
        const card=node('article','pn-card');
        card.append(node('h3','',[r.year+' 年',r.market].filter(Boolean).join(' · ')));
        if(r.amount)card.append(node('strong','','人民币 '+r.amount+' '+r.unit+' · '+r.scope));
        if(r.note)card.append(node('p','pn-note',r.note));
        if(r.source)card.append(node('p','pn-muted','信息来源　'+r.source));
        const controls=bar(node('small','','保存于 '+r.edited),button('修改',()=>edit(i),'pn-link'),button('删除',()=>confirmDelete(i,controls),'pn-danger'));
        card.append(controls);body.append(card);
      }
      if(!matches.length&&!noAuto)edit(-1,true);
      else launch.focus({preventScroll:true});
    }
    function confirmDelete(i,row){
      if(busy)return;
      row.replaceChildren(node('b','','确认删除这条笔记？'),button('取消',()=>browse(),'pn-link'),button('确认删除',()=>save(i,null),'pn-danger'));
      row.querySelector('button').focus();
    }
    function edit(i,first=false){
      if(busy||closed)return;
      reset();
      const r=vault.rows[i]||{};
      const year=input(r.year||labelTime().slice(0,4),'',4), market=input(r.market||'','例如 中国大陆');
      const amount=input(r.amount||'','可不填',21), unit=options(UNITS,r.unit),scope=options(SCOPES,r.scope);
      year.inputMode='numeric';amount.inputMode='decimal';
      const source=input(r.source||'','可填来源和获悉时间',180);
      const note=input(r.note||'','例如，业务变化、销售估值的依据、待查事项',5000,'textarea');
      const submit=button('加密保存',()=>{
        const record={brand:selected,year:year.value.trim(),market:market.value.trim(),amount:amount.value.trim(),
          unit:unit.value,scope:scope.value,source:source.value.trim(),note:note.value.trim(),edited:labelTime()};
        if(!/^\d{4}$/.test(record.year))return msg('请填写四位年份。',true);
        if(!amountOK(record.amount))return msg('金额只填数字，最多保留 6 位小数。',true);
        if(!valid(record))return msg('请填写销售估值或个人备注。',true);
        save(i,record);
      },'pn-primary');
      const cancel=button(first?'切换品牌或备份':'取消',()=>browse('',true),'pn-link');
      screen(node('h3','',(names.get(selected)||selected)+' · '+(i<0?'新增笔记':'修改笔记')),
        node('p','pn-muted','个人记录，未经核实。只在此浏览器保存。切走或闲置 5 分钟将自动锁定，未保存的内容会丢失。'),
        bar(field('年份',year),field('市场',market)),
        bar(field('销售估值 · 人民币',amount),field('单位',unit)),field('销售口径',scope),
        field('信息来源',source),field('个人备注',note),bar(submit,cancel));
      if(!first)year.focus({preventScroll:true});else cancel.focus({preventScroll:true});
    }
    async function save(i,r){
      if(closed||busy)return;
      busy=true;msg('正在加密保存…');
      const next=vault.rows.slice();
      if(i>=0)next.splice(i,1);
      if(r)next.unshift(r);
      try{
        await commit(vault.key,vault.salt,next);
        if(!closed)browse(r?'已在此浏览器加密保存。':'已删除。',true);
      }catch{if(!closed)msg('未能保存。请检查存储权限和空间，原有记录仍保留。',true)}
      finally{busy=false}
    }
    login();
  };
})();
