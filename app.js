const API_URL='https://script.google.com/macros/s/AKfycbx18ZnXy67dFkLdyNB5f9mOOmmOa_pHsFUnIMbGcalOXOGsLj-H_WNMbfJWbKn0XANOXg/exec';
const $=s=>document.querySelector(s), num=x=>Number(x)||0;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const fmt=n=>num(n).toLocaleString('id-ID');
const CAT=['Fashion','Beauty & Skincare','Elektronik','Perlengkapan Rumah','Perlengkapan Dapur','Kesehatan & Wellness','Ibu & Bayi','Otomotif','Olahraga & Outdoor','Aksesori','Hobi & Lifestyle','Lainnya'];
const STATUS=['Idea','Drafting','Designing','Ready','Published','Cancelled'];
// field: [nama, tipe, opsi]
const f=s=>s.split(',').map(x=>x.split(':'));
const M={
products:{t:'Product Research',i:'search',s:'Product Research',f:[...f('Product Name'),['Category','sel',CAT],...f('Product URL:url,Affiliate URL:url,Total Sales:number')],cols:['Product Name','Category','Total Sales'],filter:['Category']},
calendar:{t:'Content Calendar',i:'calendar',s:'Content Calendar',f:[...f('Date:date,Time:time,Theme,Campaign / Topic'),['Product Category','sel',CAT],...f('Hook / Headline,Caption:area,CTA,Asset Folder'),['Post Status','sel',STATUS],...f('Published URL:url,Notes:area')],cols:['Date','Time','Theme','Post Status'],filter:['Post Status','Product Category'],date:'Date'},
carousel:{t:'Carousel Planner',i:'layers',s:'Carousel Planner',f:[['Post ID','post'],['Slide','sel',['1','2','3','4','5']],['Product ID','product'],...f('Product Image URL:url,Slide Headline,Description:area,Price:number'),['Design Status','sel',['Belum','Proses','Selesai']],...f('Asset URL:url,Notes:area')],cols:['Post ID','Slide','Product Name','Slide Headline','Design Status'],filter:['Post ID']},
tracker:{t:'Publishing Tracker',i:'send',s:'Publishing Tracker',f:[['Post ID','post'],...f('Publish Date:date,Published URL:url,Views:number,Likes:number,Replies:number,Reposts:number,Link Clicks:number,Orders:number,Revenue:number,Commission:number,Notes:area')],cols:['Post ID','Publish Date','Views','Link Clicks','Orders','Commission','CTR','Conversion Rate'],date:'Publish Date'},
weekly:{t:'Weekly Review',i:'clipboard-check',s:'Weekly Review',f:f('Week:week,Start Date:date,Key Findings:area,Next Actions:area'),cols:['Week','Start Date','End Date','Total Posts','Total Views','Total Clicks','Total Orders','Total Commission','Best Post ID','Best Product']}
};
M.bank={t:'Bank Konten',i:'library',s:'Content Bank',f:[['Category','sel',CAT],...f('Hook / Headline,Caption:area,CTA')],cols:['Category','Hook / Headline','CTA'],filter:['Category']};
const NAV=[['dashboard','Dashboard','layout-dashboard'],...Object.entries(M).map(([k,m])=>[k,m.t,m.i]),['settings','Settings','settings']];
let DB=null, st={}, busy=false, lastError='';
const page=()=>location.hash.slice(1)||'dashboard';
const keyOf=m=>({products:'Product ID',calendar:'Post ID',carousel:'Row ID',tracker:'Post ID',weekly:'Week',bank:'Content ID'})[m];

function toast(msg,bad){const t=$('#toast');t.textContent=msg;t.style.background=bad?'#DC2626':'#16A34A';t.style.display='block';clearTimeout(t.h);t.h=setTimeout(()=>t.style.display='none',4000);}
async function api(body,msg){
  if(busy)return false;busy=true;document.body.style.cursor='wait';
  try{
    const r=await fetch(API_URL,{method:'POST',body:JSON.stringify(body)});
    const j=await r.json();
    if(!j.ok)throw Error(j.error);
    DB=j.data;st.file=j.spreadsheet;lastError='';if(msg)toast(msg);return true;
  }catch(e){lastError=e.message;toast(e.message,true);return false;}
  finally{busy=false;document.body.style.cursor='';}
}
const table=(head,rows)=>rows.length?`<table><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr>${rows.join('')}</table>`:'<p>Belum ada data.</p>';
const link=(u,l)=>/^https?:\/\//i.test(u)?`<a href="${esc(u)}" target="_blank" rel="noopener">${l}</a> <button data-copy="${esc(u)}">Salin</button>`:'';

function render(){
  const p=page(),m=M[p];
  $('nav').innerHTML=NAV.map(([k,t,i])=>`<a href="#${k}" class="${k===p?'on':''}"><i data-lucide="${i}" width="16"></i>${t}</a>`).join('');
  $('h1').textContent=NAV.find(n=>n[0]===p)?.[1]||'Dashboard';
  if(!DB)$('#view').innerHTML=lastError?`<div class="card">${esc(lastError)} <button data-act="reload">Coba lagi</button></div>`:'<div class="sk"></div>'.repeat(5);
  else if(m)list(p,m);else if(p==='settings')settings();else dashboard();
  window.lucide?.createIcons();
}
function list(p,m){
  const top=`<div class="bar"><button class="pri" data-act="add">Tambah</button><input id="q" placeholder="Cari" value="${esc(st.q)}">`+
  (m.filter||[]).map(c=>`<select data-f="${c}"><option value="">Semua ${c}</option>${[...new Set(DB[m.s].map(r=>r[c]).filter(Boolean))].map(v=>`<option ${st[c]===v?'selected':''}>${esc(v)}</option>`).join('')}</select>`).join('')+
  (m.date?`<input type="date" data-f="date" value="${st.date||''}">`:'')+
  `<select data-f="sort"><option value="">Urutan awal</option>${m.cols.map(c=>`<option ${st.sort===c?'selected':''}>${c}</option>`).join('')}</select>`+
  (p==='calendar'?`<button data-act="view">${st.cal?'Daftar':'Kalender'}</button><button data-act="gen">Buat 30 hari</button><button data-act="times">Ubah jadwal</button>`:'')+'</div><div class="card" id="list"></div>';
  $('#view').innerHTML=top;rowsOnly(p,m);
}
function rowsOnly(p,m){
  let r=DB[m.s].filter(x=>JSON.stringify(x).toLowerCase().includes((st.q||'').toLowerCase())&&(m.filter||[]).every(c=>!st[c]||x[c]===st[c])&&(!st.date||!m.date||x[m.date]===st.date));
  if(st.sort)r.sort((a,b)=>st.sort==='Total Sales'?num(b[st.sort])-num(a[st.sort]):String(a[st.sort]).localeCompare(b[st.sort],'id',{numeric:true}));
  else if(p==='calendar')r.sort((a,b)=>(a.Date+a.Time).localeCompare(b.Date+b.Time));
  else if(p==='carousel')r.sort((a,b)=>a['Post ID'].localeCompare(b['Post ID'])||a.Slide-b.Slide);
  if(p==='calendar'&&st.cal){
    const mo=st.month||new Date().toLocaleDateString('sv').slice(0,7),[y,n]=mo.split('-').map(Number);
    let h=['Min','Sen','Sel','Rab','Kam','Jum','Sab'].map(d=>`<b>${d}</b>`).join('')+'<span></span>'.repeat(new Date(y,n-1,1).getDay());
    for(let d=1;d<=new Date(y,n,0).getDate();d++){const date=mo+'-'+String(d).padStart(2,'0');h+=`<div>${d}${r.filter(x=>x.Date===date).map(x=>`<button data-edit="${esc(x['Post ID'])}">${esc(x.Time)} ${esc(x['Post Status'])}</button>`).join('')}</div>`;}
    $('#list').innerHTML=`<input type="month" data-f="month" value="${mo}"><div class="cal">${h}</div>`;return;
  }
  const pages=Math.max(1,Math.ceil(r.length/20));st.pg=Math.min(st.pg||1,pages);
  $('#list').innerHTML=table([...m.cols,'Aksi'],r.slice((st.pg-1)*20,st.pg*20).map(x=>{
    const id=esc(x[keyOf(p)]),prod=p==='carousel'&&DB['Product Research'].find(y=>y['Product ID']===x['Product ID']);
    return `<tr>${m.cols.map((c,i)=>`<td>${esc(/CTR|Rate/.test(c)?x[c]+'%':x[c])}${i?'':`<small>${esc(x['Product ID']||x['Post ID']||'')}</small>`}${c==='Product Name'&&prod?`<small>${esc(prod.Category)}</small>`:''}</td>`).join('')}<td>
    ${p==='carousel'?`<button data-move="-1" data-id="${id}">↑</button> <button data-move="1" data-id="${id}">↓</button> ${link(prod?.['Product URL'],'Produk')} ${link(x['Product Affiliate URL'],'Affiliate')}`:''}
    ${p==='bank'?`<button data-copy="${esc([x['Hook / Headline'],x.Caption,x.CTA].join('\n\n'))}">Salin</button> <button data-use="${id}">Pakai ke jadwal</button>`:''}
    ${p==='products'?['Product URL','Affiliate URL'].map(k=>{const u=String(x[k]||'').trim();if(!u)return '';const full=/^https?:\/\//i.test(u)?u:'https://'+u;return `<div>${k}: ${link(full,esc(u.length>40?u.slice(0,40)+'...':u))}</div>`;}).join(''):''}
    ${p==='tracker'?link(x['Published URL'],'Buka'):''}
    <button data-edit="${id}">Edit</button> <button class="del" data-del="${id}">Hapus</button></td></tr>`;}))+
    (pages>1?`<div class="bar"><button data-pg="-1">Sebelumnya</button> ${st.pg}/${pages} <button data-pg="1">Berikutnya</button></div>`:'');
}
function input([n,t,o],v){
  const a=`name="${n}"`;
  if(t==='area')return `<textarea ${a}>${esc(v)}</textarea>`;
  if(t==='sel'||t==='post'||t==='product'){
    const opts=t==='sel'?o.map(x=>[x,x]):t==='post'?DB['Content Calendar'].map(x=>[x['Post ID'],`${x['Post ID']} (${x.Date} ${x.Time})`]):DB['Product Research'].map(x=>[x['Product ID'],`${x['Product Name']} (${x.Category})`]);
    return `<select ${a} required><option value="">Pilih</option>${opts.map(([k,l])=>`<option value="${esc(k)}" ${k===v?'selected':''}>${esc(l)}</option>`).join('')}</select>`;
  }
  const req=/^(Product Name|Total Sales|Date|Time|Publish Date|Week|Start Date)$/.test(n)?'required':'';
  return `<input ${a} type="${t||'text'}" ${t==='number'?'min="0" step="any"':''} ${req} value="${esc(v)}">`;
}
function dialog(html,onOk){
  const d=$('dialog');d.innerHTML=`<form method="dialog">${html}<div class="bar"><button class="pri" value="ok">${/<label/.test(html)?'Simpan':'Ya, lanjutkan'}</button><button value="no" formnovalidate>Batal</button></div></form>`;
  d.querySelector('form').onsubmit=async e=>{if(e.submitter.value!=='ok')return;e.preventDefault();if(await onOk(Object.fromEntries(new FormData(e.target)))){d.close();render();}};
  d.showModal();
}
function edit(p,id){
  const m=M[p],old=id?DB[m.s].find(x=>x[keyOf(p)]===id):{};
  const extra=p==='products'&&id?`<p>${link(old['Product URL'],'Buka produk')} ${link(old['Affiliate URL'],'Buka affiliate')}</p>`:'';
  dialog(extra+m.f.map(x=>`<label>${x[0]}${input(x,old[x[0]]??'')}</label>`).join(''),data=>api({action:'save',sheet:m.s,id,data},'Data tersimpan'));
}
function dashboard(){
  const P=DB['Product Research'],C=DB['Content Calendar'],T=DB['Publishing Tracker'],sum=(a,k)=>a.reduce((s,x)=>s+num(x[k]),0);
  const v=sum(T,'Views'),c=sum(T,'Link Clicks'),o=sum(T,'Orders');
  const stats=[['Total Products',P.length],['Total Product Sales',sum(P,'Total Sales')],['Total Posts',C.length],['Published Posts',C.filter(x=>x['Post Status']==='Published').length],['Total Views',v],['Total Link Clicks',c],['Total Orders',o],['Total Revenue',sum(T,'Revenue')],['Total Commission',sum(T,'Commission')]].map(([a,b])=>[a,fmt(b)]);
  stats.push(['CTR',(v?c/v*100:0).toFixed(2)+'%'],['Conversion Rate',(c?o/c*100:0).toFixed(2)+'%']);
  const bars=(title,data)=>{const max=Math.max(1,...data.map(d=>d[1]));return `<div class="card"><h3>${title}</h3>${data.map(([l,n])=>`<small>${esc(l)}: ${fmt(n)}</small><div class="meter" style="width:${n/max*100}%"></div>`).join('')||'<p>Belum ada data.</p>'}</div>`;};
  const byDate={};T.forEach(x=>byDate[x['Publish Date']]=(byDate[x['Publish Date']]||0)+num(x.Views));
  const top=(a,k,l)=>[...a].sort((x,y)=>num(y[k])-num(x[k])).slice(0,5).map(x=>[x[l],num(x[k])]);
  $('#view').innerHTML=`<div class="card grid">${stats.map(([a,b])=>`<div><small>${a}</small><b>${b}</b></div>`).join('')}</div>`+
  bars('Views per tanggal',Object.entries(byDate).sort().slice(-14))+bars('Total sales per kategori',CAT.map(k=>[k,sum(P.filter(x=>x.Category===k),'Total Sales')]).filter(x=>x[1]))+
  bars('Produk terlaris',top(P,'Total Sales','Product Name'))+bars('Post dengan views tertinggi',top(T,'Views','Post ID'))+
  `<div class="card"><h3>Performa terbaru</h3>${table(['Post','Tanggal','Views','CTR'],[...T].sort((a,b)=>b['Publish Date'].localeCompare(a['Publish Date'])).slice(0,5).map(x=>`<tr><td>${esc(x['Post ID'])}</td><td>${esc(x['Publish Date'])}</td><td>${fmt(x.Views)}</td><td>${esc(x.CTR)}%</td></tr>`))}</div>`;
}
function settings(){
  $('#view').innerHTML=`<div class="card"><p>Aplikasi: Threads Affiliate OS</p><p>Koneksi API: ${lastError?'Gagal':'Terhubung'}</p><p>Google Sheets: ${lastError?'Gagal':'Terhubung'}</p><p>Spreadsheet: ${esc(st.file)}</p><p>Jumlah produk: ${DB['Product Research'].length}</p><button class="pri" data-act="reload">Test Connection</button></div>`;
}
document.addEventListener('click',async e=>{
  if(e.target.id==='menu')return $('aside').classList.toggle('open');
  if(e.target.closest('nav a'))$('aside').classList.remove('open');
  const b=e.target.closest('button');if(!b)return;const d=b.dataset,p=page(),m=M[p];
  if(d.copy){e.preventDefault();navigator.clipboard.writeText(d.copy).then(()=>toast('Disalin'));}
  else if(d.use){const x=DB['Content Bank'].find(y=>y['Content ID']===d.use);dialog('<label>Pilih jadwal'+input(['Post ID','post'],'')+'</label>',v=>api({action:'save',sheet:'Content Calendar',id:v['Post ID'],data:{'Hook / Headline':x['Hook / Headline'],Caption:x.Caption,CTA:x.CTA,'Product Category':x.Category}},'Konten masuk ke jadwal'));}
  else if(d.edit)edit(p,d.edit);
  else if(d.del)dialog('<p>Hapus data ini? Tindakan ini tidak bisa dibatalkan.</p>',()=>api({action:'delete',sheet:m.s,id:d.del},'Data dihapus'));
  else if(d.move){if(await api({action:'move',id:d.id,dir:+d.move},'Urutan diubah'))render();}
  else if(d.pg){st.pg+=+d.pg;rowsOnly(p,m);}
  else if(d.act==='add')edit(p);
  else if(d.act==='view'){st.cal=!st.cal;render();}
  else if(d.act==='gen')dialog('<label>Tanggal mulai<input type="date" name="start" required></label>',x=>api({action:'generate',start:x.start},'Kalender 30 hari dibuat'));
  else if(d.act==='times')dialog(DB.Settings.map(s=>`<label>${esc(s.Key)}<input type="time" name="${esc(s.Key)}" value="${esc(s.Value)}" required></label>`).join(''),async x=>{for(const[k,v]of Object.entries(x))if(!await api({action:'save',sheet:'Settings',id:k,data:{Value:v}}))return false;toast('Jadwal disimpan');return true;});
  else if(d.act==='reload'){await api({action:'list'},'Koneksi berhasil');render();}
});
$('#view').addEventListener('input',e=>{const p=page(),k=e.target.id==='q'?'q':e.target.dataset.f;if(!k)return;st[k]=e.target.value;st.pg=1;rowsOnly(p,M[p]);});
addEventListener('hashchange',()=>{st={file:st.file};render();});
render();api({action:'list'}).then(render);
