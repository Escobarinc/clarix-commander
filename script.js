(() => {
  'use strict';
  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => [...root.querySelectorAll(s)];
  const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const icon = name => '<svg aria-hidden="true"><use href="#i-'+name+'"></use></svg>';
  const make = (id,name,type,size,date,target) => ({id,name,type,size,date,target});
  const M='Data › Projekty › Marketing', P='Data › Projekty › Podklady', D='Data › Projekty', ROOT='Data';
  const seed = {
    [M]: [
      make('m1','Kampaně','folder',0,'2025-01-20T10:24',M+' › Kampaně'),
      make('m2','Podklady','folder',0,'2025-01-18T16:07',P),
      make('m3','Prezentace','folder',0,'2025-01-19T09:31',M+' › Prezentace'),
      make('m4','Alpy.jpg','photo',8400,'2025-01-19T14:20'),
      make('m5','Brožura.pdf','pdf',2100,'2025-01-17T11:08'),
      make('m6','Ceník.pdf','pdf',1300,'2025-01-17T11:02'),
      make('m7','Logo.png','photo',512,'2025-01-16T18:40')
    ],
    [P]: [
      make('p1','Fotografie','folder',0,'2025-01-21T08:17',P+' › Fotografie'),
      make('p2','Ikony','folder',0,'2025-01-18T12:59',P+' › Ikony'),
      make('p3','Texty','folder',0,'2025-01-17T15:40',P+' › Texty'),
      make('p4','Produkt.pdf','pdf',4900,'2025-01-20T17:26'),
      make('p5','Specifikace.pdf','pdf',1800,'2025-01-19T09:02'),
      make('p6','Tabulka.xlsx','sheet',86,'2025-01-18T16:11'),
      make('p7','Poznámky.txt','text',12,'2025-01-18T08:36')
    ],
    [D]: [make('r1','Marketing','folder',0,'2025-01-21T08:00',M),make('r2','Podklady','folder',0,'2025-01-21T08:00',P)],
    [ROOT]: [make('r3','Projekty','folder',0,'2025-01-21T08:00',D)],
    [M+' › Kampaně']: [make('k1','Kampaň – leden.pdf','pdf',620,'2025-01-20T10:25')],
    [M+' › Prezentace']: [make('k2','Prezentace.pdf','pdf',1100,'2025-01-19T09:31')],
    [P+' › Fotografie']: [make('k3','Alpská panoramata.jpg','photo',8400,'2025-01-21T08:17')],
    [P+' › Ikony']: [make('k4','Clarix-logo.png','photo',512,'2025-01-18T12:59')],
    [P+' › Texty']: [make('k5','Produktové texty.txt','text',12,'2025-01-17T15:40')],
    'Plocha':[make('b1','Projekty','folder',0,'2025-01-21T08:00',D)],
    'Stahování':[], 'Dokumenty':[], 'Obrázky':[], 'Videa':[], 'Macintosh HD':[], 'iCloud Drive':[], 'Síť':[]
  };
  const cloned = () => JSON.parse(JSON.stringify(seed));
  let tree=cloned();
  const storageKey='clarix-commander-web-demo-v1';
  try { const saved=localStorage.getItem(storageKey); if(saved){const parsed=JSON.parse(saved);if(parsed[M]&&parsed[P])tree=parsed;} } catch(_){}
  const persist=()=>{try{localStorage.setItem(storageKey,JSON.stringify(tree));}catch(_){}};
  const panes=[{path:M,selected:'m4',history:[M],step:0,sort:null,dir:1},{path:P,selected:null,history:[P],step:0,sort:null,dir:1}];
  let active=0, photoZoom=100,pdfZoom=100,pdfPage=1,photoName='Alpy.jpg',pdfName='Brožura.pdf',photoSrc='assets/alps.webp',toastTimer;
  const app=$('.app-window'),dialog=$('#modal'),modalContent=$('#modal-content');
  const panelEls=$$('.file-pane');
  const locationMap={'Data':ROOT,'Plocha':'Plocha','Stahování':'Stahování','Dokumenty':'Dokumenty','Obrázky':'Obrázky','Videa':'Videa','Macintosh HD':'Macintosh HD','iCloud Drive':'iCloud Drive','Síť':'Síť'};
  const dateLabel=value=>{let [d,t]=value.split('T');let [y,m,day]=d.split('-');return Number(day)+'. '+Number(m)+'. '+y+' '+t;};
  const sizeLabel=n=>n===0?'—':n>=1000?(n/1000).toLocaleString('cs-CZ',{maximumFractionDigits:1})+' MB':n+' KB';
  const fileIcon=type=>type==='pdf'?'<span class="file-icon pdf">PDF</span>':type==='sheet'?'<span class="file-icon sheet">X</span>':'<span class="file-icon '+type+'">'+icon(type==='folder'?'folder':type==='photo'?'image':'file')+'</span>';
  const chosen=n=>(tree[panes[n].path]||[]).find(x=>x.id===panes[n].selected);
  const getPane=el=>{const p=el.closest('[data-pane]');return p?Number(p.dataset.pane):active;};
  const parentOf=path=>path.includes(' › ')?path.split(' › ').slice(0,-1).join(' › '):null;
  function showToast(message){const t=$('#toast');t.textContent=message;t.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('visible'),2700);}
  function renderPane(n){
    const p=panes[n],el=panelEls[n],list=tree[p.path]||[],ordered=list.slice();
    if(p.sort) ordered.sort((a,b)=>a.type==='folder'&&b.type!=='folder'?-1:b.type==='folder'&&a.type!=='folder'?1:p.dir*(p.sort==='name'?a.name.localeCompare(b.name,'cs'):p.sort==='size'?a.size-b.size:a.date.localeCompare(b.date)));
    $('.breadcrumb',el).textContent=p.path;
    $('tbody',el).innerHTML=ordered.map(x=>'<tr tabindex="0" role="row" data-id="'+escape(x.id)+'" class="'+(p.selected===x.id?'selected':'')+'" aria-selected="'+(p.selected===x.id)+'"><td><div class="file-name">'+fileIcon(x.type)+'<span>'+escape(x.name)+'</span></div></td><td>'+sizeLabel(x.size)+'</td><td>'+dateLabel(x.date)+'</td></tr>').join('');
    $('.empty-state',el).hidden=ordered.length!==0;
    $$('[data-nav=back]',el).forEach(b=>b.disabled=p.step===0);$$('[data-nav=forward]',el).forEach(b=>b.disabled=p.step===p.history.length-1);$$('[data-nav=up]',el).forEach(b=>b.disabled=!parentOf(p.path));
    $$('[data-sort]',el).forEach(b=>{b.closest('th').setAttribute('aria-sort',p.sort===b.dataset.sort?(p.dir===1?'ascending':'descending'):'none');});
  }
  function status(){const x=chosen(active);$('#selection-status').textContent=x?'Vybráno: 1 položka'+(x.size?' ('+sizeLabel(x.size)+')':''): 'Vybráno: 0 položek';}
  function render(){renderPane(0);renderPane(1);status();}
  function navigate(n,path){const p=panes[n];active=n;if(p.path===path)return;tree[path]??=[];p.path=path;p.selected=null;p.sort=null;p.history=p.history.slice(0,p.step+1);p.history.push(path);p.step++;render();}
  function history(n,action){const p=panes[n];active=n;if(action==='up'){const parent=parentOf(p.path);if(parent)navigate(n,parent);return;}const i=p.step+(action==='back'?-1:1);if(i<0||i>=p.history.length)return;p.step=i;p.path=p.history[i];p.selected=null;p.sort=null;render();}
  function choose(n,id,open=false){const p=panes[n];active=n;const item=(tree[p.path]||[]).find(x=>x.id===id);if(!item)return;p.selected=id;for(const row of $$('tr[data-id]',panelEls[n])){const selected=row.dataset.id===id;row.classList.toggle('selected',selected);row.setAttribute('aria-selected',String(selected));}status();if(item.type==='folder'){if(open)navigate(n,item.target||p.path+' › '+item.name);return;}if(item.type==='photo'){photoName=item.name;photoSrc=/logo/i.test(item.name)?'assets/clarix-mark.svg':'assets/alps.webp';photoZoom=100;updatePhoto();if(open)showPhoto();}
    else if(item.type==='pdf'){pdfName=item.name;pdfPage=1;pdfZoom=100;updatePDF();if(open)showPDF();}
    else if(open){openModal(item.name,'<p>'+escape(item.name)+' · '+sizeLabel(item.size)+'</p><p>Ukázkový soubor. Správce zobrazuje jeho název, typ, velikost a datum změny.</p>');}
  }
  function updatePhoto(){const im=$('.image-preview img');im.src=photoSrc;im.alt=photoName;im.style.objectFit=/logo/i.test(photoName)?'contain':'cover';im.style.transform='scale('+(photoZoom/100)+')';$('#photo-name').textContent=photoName;setZoomLabel('photo',photoZoom);}
  const pageTitles=['','Vše na jednom místě','Dvoupanelový správce','Fotografie','Dokumenty PDF','Přehledný pracovní prostor','Rychlá navigace','Clarix Commander'];
  function pdfMarkup(){if(pdfPage===1)return '<div class="pdf-cover-copy"><strong>CLARIX<br>Commander</strong><p>Produktivita<br>bez kompromisů</p><div class="cover-rule"></div></div><img class="cover-mark" src="assets/clarix-mark.svg" width="138" height="138" alt="">';
  return '<h3>'+escape(pageTitles[pdfPage-1])+'</h3><p>Clarix Commander · Správa souborů, fotografie a PDF v jedné aplikaci.</p><div class="page-line" style="width:92%"></div><div class="page-line" style="width:72%"></div><div class="page-line" style="width:84%"></div><p>Strana '+pdfPage+' z 8</p>';}
  function updatePDF(){const sheet=$('.pdf-sheet');sheet.classList.toggle('content-page',pdfPage!==1);sheet.innerHTML=pdfMarkup();sheet.style.transform='scale('+(pdfZoom/100)+')';$('#pdf-name').textContent=pdfName;$('.page-counter').textContent=pdfPage+' / 8';$$('[data-page="-1"]').forEach(b=>b.disabled=pdfPage===1);$$('[data-page="1"]').forEach(b=>b.disabled=pdfPage===8);setZoomLabel('pdf',pdfZoom);}
  function setZoomLabel(type,value){const button=$('[data-zoom="'+type+':reset"]');button.innerHTML=value+' % '+icon('chevron');}
  function zoom(action){let [type,amount]=action.split(':');let v=type==='photo'?photoZoom:pdfZoom;v=amount==='reset'?100:Math.max(60,Math.min(200,v+Number(amount)));if(type==='photo'){photoZoom=v;updatePhoto();}else{pdfZoom=v;updatePDF();}}
  function openModal(title,content){$('#modal-title').textContent=title;modalContent.innerHTML='';if(typeof content==='string')modalContent.innerHTML=content;else modalContent.append(content);if(!dialog.open)dialog.showModal();}
  function showPhoto(){openModal(photoName,'<img class="modal-photo" src="'+photoSrc+'" alt="'+escape(photoName)+'">');}
  function showPDF(){openModal(pdfName+' · '+pdfPage+'/8','<div class="pdf-sheet modal-paper '+(pdfPage!==1?'content-page':'')+'">'+pdfMarkup()+'</div><div class="modal-actions"><button type="button" class="button button-secondary" data-modal-page="-1" '+(pdfPage===1?'disabled':'')+'>Předchozí</button><button type="button" class="button button-primary" data-modal-page="1" '+(pdfPage===8?'disabled':'')+'>Další strana</button></div>');}
  function newFolder(n){openModal('Nová složka','<form id="folder-form"><p>Vytvořit v '+escape(panes[n].path)+'</p><label for="folder-name">Název složky</label><input id="folder-name" class="text-input" name="name" required maxlength="45" placeholder="Nová složka" autocomplete="off"><p id="folder-error" role="alert"></p><div class="modal-actions"><button type="button" class="button button-secondary" data-dialog-close>Zrušit</button><button class="button button-primary" type="submit">Vytvořit</button></div></form>');$('#folder-name').focus();$('#folder-form').addEventListener('submit',e=>{e.preventDefault();const name=$('#folder-name').value.trim();const list=tree[panes[n].path];if(!name||name.includes('›')||list.some(x=>x.name.toLowerCase()===name.toLowerCase())){$('#folder-error').textContent='Zadejte jedinečný platný název.';return;}const target=panes[n].path+' › '+name;const x=make('u'+Date.now(),name,'folder',0,new Date().toISOString().slice(0,16),target);list.unshift(x);tree[target]=[];panes[n].selected=x.id;active=n;persist();render();dialog.close();showToast('Složka vytvořena.');});}
  function copy(n){const x=chosen(n);if(!x){showToast('Nejprve vyberte položku.');return;}const to=panes[1-n].path;const list=tree[to];if(list.some(f=>f.name===x.name)){showToast('Položka s tímto názvem již existuje.');return;}let dup={...x,id:'c'+Date.now()};list.push(dup);persist();render();showToast(x.name+' zkopírováno do druhého panelu.');}
  function remove(n){const x=chosen(n);if(!x){showToast('Nejprve vyberte položku.');return;}openModal('Odstranit položku?','<p>Odstranit <strong>'+escape(x.name)+'</strong> z ukázkové složky?</p><p>Skutečné soubory v počítači nebudou ovlivněny.</p><div class="modal-actions"><button type="button" class="button button-secondary" data-dialog-close>Zrušit</button><button type="button" class="button button-primary" id="confirm-delete">Odstranit</button></div>');$('#confirm-delete').onclick=()=>{tree[panes[n].path]=tree[panes[n].path].filter(f=>f.id!==x.id);panes[n].selected=null;persist();render();dialog.close();showToast('Položka odstraněna.');};}
  function locations(n){let keys=[M,P,D,ROOT,'Plocha','Stahování','Dokumenty','Obrázky','Videa','Macintosh HD','iCloud Drive','Síť'];openModal('Vyberte umístění','<div class="action-list">'+keys.map((p,i)=>'<button type="button" data-place="'+i+'">'+escape(p)+'</button>').join('')+'</div>');$$('[data-place]',dialog).forEach(b=>b.onclick=()=>{navigate(n,keys[Number(b.dataset.place)]);dialog.close();});}
  function selectTab(name,scroll=false){app.classList.remove('collapsed','highlight-files','highlight-photos','highlight-pdf');app.classList.add('highlight-'+name);$$('[data-tab]').forEach(b=>{let on=b.dataset.tab===name;b.classList.toggle('active',on);b.setAttribute('aria-selected',on?'true':'false');});if(scroll)app.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}
  function action(name,n){
    if(name==='new-folder')newFolder(n);
    else if(name==='copy')copy(n);
    else if(name==='delete')remove(n);
    else if(name==='locations')locations(n);
    else if(name==='photo-full')showPhoto();
    else if(name==='pdf-full')showPDF();
    else if(name==='photo-menu'){openModal('Možnosti fotografie','<div class="action-list"><button type="button" data-action="photo-full">Otevřít celou fotografii</button><button type="button" data-zoom="photo:reset" data-dialog-close>Obnovit přiblížení</button><button type="button" id="save-photo">Stáhnout fotografii</button></div>');$('#save-photo').onclick=()=>{const a=document.createElement('a');a.href=photoSrc;a.download=photoName;a.click();};}
    else if(name==='pdf-menu'){openModal('Možnosti dokumentu','<div class="action-list"><button type="button" data-action="pdf-full">Zvětšit náhled</button><button type="button" data-zoom="pdf:reset" data-dialog-close>Obnovit přiblížení</button><button type="button" id="first-page">Přejít na první stranu</button></div>');$('#first-page').onclick=()=>{pdfPage=1;updatePDF();dialog.close();};}
    else if(name==='minimize'||name==='close-window'){app.classList.remove('focused');app.classList.toggle('collapsed',true);showToast('Ukázku lze opět otevřít.');}
    else if(name==='restore'){app.classList.remove('collapsed');}
    else if(name==='maximize'){app.classList.remove('collapsed');app.classList.toggle('focused');}
  }
  document.addEventListener('click',e=>{
    const button=e.target.closest('button');
    if(button){
      if(button.hasAttribute('data-download'))openModal('Stáhnout Clarix Commander',$('#download-content').content.cloneNode(true));
      else if(button.dataset.location){$$('.sidebar [data-location]').forEach(b=>b.classList.toggle('selected',b===button));navigate(active,locationMap[button.dataset.location]);}
      else if(button.dataset.feature)selectTab(button.dataset.feature,true);
      else if(button.dataset.tab)selectTab(button.dataset.tab);
      else if(button.dataset.nav)history(getPane(button),button.dataset.nav);
      else if(button.dataset.sort){let n=getPane(button),p=panes[n];p.dir=p.sort===button.dataset.sort?-p.dir:1;p.sort=button.dataset.sort;active=n;render();}
      else if(button.dataset.view){let el=panelEls[getPane(button)];el.classList.remove('compact','names');if(button.dataset.view!=='details')el.classList.add(button.dataset.view);$$('[data-view]',el).forEach(b=>b.classList.toggle('active-view',b===button));}
      else if(button.dataset.zoom)zoom(button.dataset.zoom);
      else if(button.dataset.page){pdfPage=Math.max(1,Math.min(8,pdfPage+Number(button.dataset.page)));updatePDF();}
      else if(button.dataset.modalPage){pdfPage=Math.max(1,Math.min(8,pdfPage+Number(button.dataset.modalPage)));updatePDF();showPDF();}
      else if(button.dataset.action)action(button.dataset.action,getPane(button));
      if(button.matches('.close-modal,[data-dialog-close]'))dialog.close();
      if(button.matches('.mobile-menu')){const nav=$('.site-nav');const open=nav.classList.toggle('open');button.setAttribute('aria-expanded',String(open));}
    }
    const row=e.target.closest('tr[data-id]');if(row)choose(getPane(row),row.dataset.id);
    if(e.target.closest('.site-nav a,.site-nav [data-download]')){$('.site-nav').classList.remove('open');$('.mobile-menu').setAttribute('aria-expanded','false');}
  });
  document.addEventListener('dblclick',e=>{const row=e.target.closest('tr[data-id]');if(row)choose(getPane(row),row.dataset.id,true);});
  document.addEventListener('keydown',e=>{const row=e.target.closest('tr[data-id]');if(row&&(e.key==='Enter'||e.key===' ')){e.preventDefault();choose(getPane(row),row.dataset.id,e.key==='Enter');}
    if(e.key==='Escape'&&!dialog.open){app.classList.remove('focused');$('.site-nav').classList.remove('open');$('.mobile-menu').setAttribute('aria-expanded','false');}
    if(row&&(e.key==='ArrowDown'||e.key==='ArrowUp')){e.preventDefault();let next=e.key==='ArrowDown'?row.nextElementSibling:row.previousElementSibling;if(next)next.focus();}
  });
  dialog.addEventListener('click',e=>{if(e.target===dialog){const rect=dialog.getBoundingClientRect();if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)dialog.close();}});
  window.addEventListener('scroll',()=>$('.site-header').classList.toggle('scrolled',scrollY>10),{passive:true});
  render();updatePhoto();updatePDF();
})();
