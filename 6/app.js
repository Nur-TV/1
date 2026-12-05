const TAG='nurtv-premium-files-v1';
const RELEASE_BASE=`https://github.com/Nur-TV/1/releases/download/${TAG}/`;
const CAT={install:{title:'Установка',desc:'Сначала прочитайте «ПРОЧТИ МЕНЯ». СПОСОБ 1 — универсальный способ передачи файла на телевизор или приставку; возможность установки зависит от системы и совместимости приложения. СПОСОБ 2 — установка через ПК, если на устройстве есть Google Play или обычный магазин приложений. СПОСОБ 3 — через Android-телефон или планшет. Для Сбербокса откройте отдельную инструкцию. ЯндексМодуль не поддерживается.'},iptv:{title:'Телевидение и IPTV',desc:'1. Выберите IPTV-плеер и скачайте его. 2. Откройте нужный плейлист или скопируйте ссылку. 3. В плеере найдите раздел «Плейлист» или «Добавить источник». 4. Вставьте ссылку либо выберите скачанный файл. 5. Откройте список каналов и проверьте просмотр.'},cinema:{title:'Онлайн-кинотеатры',desc:'Выберите приложение и откройте его карточку. Сначала установите APK, затем посмотрите видео настройки, если оно приложено. Lampa, NUM и TorrServe могут требовать дополнительных шагов — выполняйте их по видео рядом с приложением.'},youtube:{title:'YouTube и видеосервисы',desc:'Выберите нужное приложение, скачайте APK и установите его. Для YouTube откройте текстовую инструкцию и видео рядом с ByeByeDPI. Если видео или сервис не загружается, результат зависит от сети, провайдера и региона.'},games:{title:'Игры и эмуляторы',desc:'1. Определите систему игры: Денди (NES) или SEGA. 2. Установите эмулятор этой системы. 3. Выберите игру и скачайте файл. 4. Откройте эмулятор и через команду «Открыть игру» выберите скачанный файл. Игровые файлы не устанавливаются как обычные приложения.'},tools:{title:'Полезные приложения',desc:'Выберите программу по задаче: передать файл, управлять кнопками пульта, проверить интернет или настроить изображение. Откройте карточку, прочитайте пояснение и скачайте приложение только если оно подходит вашему устройству.'},adult:{title:'Раздел 18+',desc:'Раздел только для совершеннолетних. Выберите нужное приложение или плейлист. Для просмотра каналов сначала установите IPTV-плеер, затем добавьте плейлист. Для Lampa выполните настройку по видеоинструкции.'},docs:{title:'Документы',desc:'Общие документы пакета.'}};
const ICON={app:'▣',video:'▶',playlist:'☷',game:'⌘',document:'▤',file:'↗'};
const CHUNKS={
'Как скачать на ПК.mp4':['PART_001____NURTV_SPLIT____file_000004_chunk_0001.bin','PART_002____NURTV_SPLIT____file_000004_chunk_0002.bin'],
'Премиум +/2) Телевидение/IPTV/IPTV Инструкция.mp4':['PART_002____NURTV_SPLIT____file_000015_chunk_0001.bin','PART_003____NURTV_SPLIT____file_000015_chunk_0002.bin'],
'Премиум +/3) Кинотеатры/NUM Кино.apk':['PART_003____NURTV_SPLIT____file_000046_chunk_0001.bin','PART_004____NURTV_SPLIT____file_000046_chunk_0002.bin'],
'Премиум +/3) Кинотеатры/Просмотр Торрентов для Яндекс, Сбер и Ноу Нейм Китайцев/1.2) TorrServe на Android.mp4':['PART_004____NURTV_SPLIT____file_000056_chunk_0001.bin','PART_005____NURTV_SPLIT____file_000056_chunk_0002.bin'],
'Премиум +/5) 18+/Каналы и Казино/Плеера/OTT-Navigator-1.7.3.1.apk':['PART_005____NURTV_SPLIT____file_000077_chunk_0001.bin','PART_006____NURTV_SPLIT____file_000077_chunk_0002.bin']};
const VIDEO_ASSETS={
'Как скачать на Телефон.mp4':'PART_002__.mp4',
'Премиум +/1) Инструкции по установке/Сбербокс.MP4':'PART_002__.+__1.__.MP4',
'Премиум +/1) Инструкции по установке/СПОСОБ 2.mp4':'PART_002__.+__1.__.2.mp4',
'Премиум +/1) Инструкции по установке/СПОСОБ 3.mp4':'PART_002__.+__1.__.3.mp4',
'Премиум +/3) Кинотеатры/Lampa/Lampa Настройка.mp4':'PART_003__.+__3.__Lampa__Lampa.mp4',
'Премиум +/3) Кинотеатры/NUM Настройка.mp4':'PART_004__.+__3.__NUM.mp4',
'Премиум +/3) Кинотеатры/TorrServe Matrix/TorrServe Matrix Настройка.mp4':'PART_004__.+__3.__TorrServe.Matrix__TorrServe.Matrix.mp4',
'Премиум +/3) Кинотеатры/TorrServe Matrix/Просмотр Торрентов Инструкция.MP4':'PART_004__.+__3.__TorrServe.Matrix__.MP4',
'Премиум +/3) Кинотеатры/VimuMedia Плеер Настройка.mp4':'PART_004__.+__3.__VimuMedia.mp4',
'Премиум +/3) Кинотеатры/Просмотр Торрентов для Яндекс, Сбер и Ноу Нейм Китайцев/1.1) TorrServer на ПК.mp4':'PART_004__.+__3.__.__1.1.TorrServer.mp4',
'Премиум +/3) Кинотеатры/Просмотр Торрентов для Яндекс, Сбер и Ноу Нейм Китайцев/2) Добавляем ссылку.mp4':'PART_005__.+__3.__.__2.mp4',
'Премиум +/4) Ютуб и другое/ByeByeDPI.mp4':'PART_005__.+__4.__ByeByeDPI.mp4',
'Премиум +/5) 18+/Lampa 18+.mp4':'PART_005__.+__5.18+__Lampa.18+.mp4',
'Премиум +/5) 18+/Каналы и Казино/IPTV Инструкция.mp4':'PART_005__.+__5.18+__.__IPTV.mp4',
'Премиум +/Ускорение и оптимизация ТВ/Ускорение и оптимизация.mp4':'PART_006__.+__.__.mp4'
};
const DIRECT_ASSETS={
'Премиум +/3) Кинотеатры/Lampa/Lampa Инструкция по пользованию.mp4':'Lampa.mp4',
'Премиум +/2) Телевидение/IPTV/Плейлисты файлами/Плейлист любительский .m3u':'default.m3u'
};
const RETRIES={
'Batman 3 [p1].nes':'retry_001_Batman_3_p1.nes','Battle City (j) [p1][o2].nes':'retry_002_Battle_City_j_p1_o2.nes','Contra Force (u) [o1].nes':'retry_003_Contra_Force_u_o1.nes','Duck Tales 2 (u) [o2].nes':'retry_004_Duck_Tales_2_u_o2.nes','Lode Runner (u) [o1].nes':'retry_005_Lode_Runner_u_o1.nes','Robocop (e) [!].nes':'retry_006_Robocop_e.nes','Super C (u) [b2].nes':'retry_007_Super_C_u_b2.nes','Super Mario Bros (ju) [p1].nes':'retry_008_Super_Mario_Bros_ju_p1.nes','Super Mario Bros (ju) [p1].ns1':'retry_009_Super_Mario_Bros_ju_p1.ns1','Super Mario Bros (ju) [p1].ns9':'retry_010_Super_Mario_Bros_ju_p1.ns9',
'Aladdin (U) [T+Rus SergeyK(NewGame) (25.02.2002)].gen':'retry_011_Aladdin_RU.gen','Alien 3 (UE) (REV00) [T+Rus Pirate (03.01.2005)].gen':'retry_012_Alien_3_RU.gen','Batman - The Video Game (U) [T+Rus Pirate].gen':'retry_013_Batman_Video_Game_RU.gen','Battletoads & Double Dragon (U) [c][T+Rus NewGame (30.05.2003)][p1].gen':'retry_014_Battletoads_Double_Dragon_RU.gen','Battletoads (W) [T+Rus Pirate].gen':'retry_015_Battletoads_RU.gen','Castlevania - Bloodlines (U) [T+Rus SergeyK(NewGame) (27.11.2003)][p1].gen':'retry_016_Castlevania_Bloodlines_RU.gen','Comix Zone (U) [T-Rus Shedevr&Pirate].gen':'retry_017_Comix_Zone_RU.gen','Duke Nukem 3D (B) [T+Rus Shedevr].gen':'retry_018_Duke_Nukem_3D_RU.gen','Earthworm Jim 2 (U) [T+Rus SergeyK(NewGame) (07.01.2002)].gen':'retry_019_Earthworm_Jim_2_RU.gen','Flintstones (U) [c][T+Rus2.0 Shedevr (19.03.2001)].gen':'retry_020_Flintstones_RU.gen','Mortal Kombat (W) (REV00) [T+Rus Pirate].gen':'retry_021_Mortal_Kombat_RU.gen','Mortal Kombat 3 (U) [T+Rus Pirate].gen':'retry_022_Mortal_Kombat_3_RU.gen','Mortal Kombat II (W) [T+Rus Pirate].gen':'retry_023_Mortal_Kombat_2_RU.gen','Prince of Persia (U) [T+Rus_Shedevr].gen':'retry_024_Prince_of_Persia_RU.gen','Sylvester & Tweety in Cagey Capers (UE) [T+Rus SergeyK&Pirate].gen':'retry_025_Sylvester_Tweety_RU.gen','Teenage Mutant Ninja Turtles - Hyperstone Heist (U) [T+Rus SergeyK(NewGame) (17.07.2003)][p1].gen':'retry_026_TMNT_Hyperstone_Heist_RU.gen',"Tiny Toon Adventures - Buster's Hidden Treasure (U) [T+Rus MagicGame (27.12.2010)].gen":'retry_027_Tiny_Toon_Busters_RU.gen','Ultimate Mortal Kombat 3 (U) [T+Rus Pirate].gen':'retry_028_Ultimate_MK3_RU.gen'};
const APP_VIDEOS={
'Премиум +/3) Кинотеатры/Lampa/Lampa.apk':['Премиум +/3) Кинотеатры/Lampa/Lampa Инструкция по пользованию.mp4','Премиум +/3) Кинотеатры/Lampa/Lampa Настройка.mp4'],
'Премиум +/3) Кинотеатры/NUM Кино.apk':['Премиум +/3) Кинотеатры/NUM Настройка.mp4'],
'Премиум +/3) Кинотеатры/TorrServe Matrix/TorrServe MatriX.apk':['Премиум +/3) Кинотеатры/TorrServe Matrix/TorrServe Matrix Настройка.mp4','Премиум +/3) Кинотеатры/TorrServe Matrix/Просмотр Торрентов Инструкция.MP4'],
'Премиум +/3) Кинотеатры/VimuMedia Плеер.apk':['Премиум +/3) Кинотеатры/VimuMedia Плеер Настройка.mp4'],
'Премиум +/3) Кинотеатры/Просмотр Торрентов для Яндекс, Сбер и Ноу Нейм Китайцев/TorrServe_MatriX.135.Client-release.apk':['Премиум +/3) Кинотеатры/Просмотр Торрентов для Яндекс, Сбер и Ноу Нейм Китайцев/1.1) TorrServer на ПК.mp4','Премиум +/3) Кинотеатры/Просмотр Торрентов для Яндекс, Сбер и Ноу Нейм Китайцев/1.2) TorrServe на Android.mp4','Премиум +/3) Кинотеатры/Просмотр Торрентов для Яндекс, Сбер и Ноу Нейм Китайцев/2) Добавляем ссылку.mp4'],
'Премиум +/4) Ютуб и другое/ByeByeDPI.apk':['Премиум +/4) Ютуб и другое/ByeByeDPI.mp4'],
'Премиум +/5) 18+/Lampa.apk':['Премиум +/5) 18+/Lampa 18+.mp4']
};
const RELATED_VIDEO_PATHS=new Set(Object.values(APP_VIDEOS).flat());
let data=null,assets=[],resolved=new Map();const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s||'').toLowerCase().normalize('NFKD').replace(/[^a-zа-яё0-9]/gi,'');
const size=n=>n>1073741824?(n/1073741824).toFixed(2)+' ГБ':n>1048576?(n/1048576).toFixed(1)+' МБ':Math.max(1,Math.round(n/1024))+' КБ';
const kind=k=>({app:'Приложение',video:'Видеоинструкция',playlist:'Плейлист',game:'Игра',document:'Текстовый документ',file:'Файл'}[k]||'Файл');
const isAvailable=(x,info=resolved.get(x?.path))=>!!(x?.content||info?.inline||info?.asset||(info?.chunks?.length&&info.chunks.every(Boolean)));
const url=a=>a.url||RELEASE_BASE+encodeURIComponent(a.name);
function resolve(){
 const byName=new Map(assets.map(a=>[a.name,a])),used=new Set();
 for(const x of data.items){
  if(x.content){resolved.set(x.path,{inline:true});continue;}
  if(DIRECT_ASSETS[x.path]){const a=byName.get(DIRECT_ASSETS[x.path]);resolved.set(x.path,a?{asset:a}:null);if(a)used.add(a.name);continue;}
  if(VIDEO_ASSETS[x.path]){const a=byName.get(VIDEO_ASSETS[x.path]);resolved.set(x.path,a?{asset:a}:null);if(a)used.add(a.name);continue;}
  if(CHUNKS[x.path]){
   const parts=CHUNKS[x.path].map(n=>byName.get(n)||null);
   resolved.set(x.path,{chunks:parts});
   CHUNKS[x.path].forEach(n=>used.add(n));
   continue;
  }
  const retry=RETRIES[x.name];
  if(retry&&byName.has(retry)){resolved.set(x.path,{asset:byName.get(retry)});used.add(retry);continue;}
  const candidates=assets.filter(a=>Number(a.size)===Number(x.size)&&!used.has(a.name));
  if(!candidates.length){resolved.set(x.path,null);continue;}
  const n=norm(x.name);
  candidates.sort((a,b)=>{
   const score=v=>{const z=norm(v.name);return z===n?10000:z.endsWith(n)?5000:z.includes(n)?1000:0;};
   return score(b)-score(a);
  });
  resolved.set(x.path,{asset:candidates[0]});used.add(candidates[0].name);
 }
}
function fileHint(x){
 if(x.kind==='document')return 'Текстовая инструкция. Сначала откройте и прочитайте её; если внутри есть ссылка, скопируйте её кнопкой рядом.';
 if(x.kind==='video')return 'Видеоинструкция. Откройте видео и повторяйте действия по порядку.';
 if(x.kind==='playlist')return 'Это файл плейлиста — список каналов. Скачайте его, затем в IPTV-плеере выберите добавление плейлиста из файла. Если плеер поддерживает ссылку, используйте адрес из соответствующей текстовой инструкции.';
 if(x.kind==='game')return 'Это файл игры. Сначала установите эмулятор подходящей системы (Денди или SEGA), затем откройте игру через эмулятор.';
 if(x.extension==='.apk'){if(x.category==='iptv')return 'Это приложение для просмотра ТВ или IPTV-плеер. Скачайте APK, установите его и затем добавьте плейлист из этого раздела: откройте настройки плеера и выберите «Добавить плейлист».';if(x.category==='cinema')return 'Это приложение для фильмов и сериалов. Скачайте APK и установите его. Если ниже показана видеоинструкция, откройте её после установки и повторяйте шаги.';if(x.category==='youtube')return 'Это приложение для просмотра видео. Скачайте APK, установите его и откройте. Для дополнительных настроек сначала прочитайте инструкцию и посмотрите приложенное видео.';if(x.category==='games')return 'Это эмулятор или игровая программа. Установите её, затем откройте игровой файл подходящей системы из раздела игр.';if(x.category==='tools')return 'Это вспомогательная программа. Перед установкой прочитайте назначение файла и убедитесь, что он подходит вашей модели устройства.';return 'Это установочный файл Android-приложения. Скачайте его на устройство, откройте файл и подтвердите установку. Если система попросит разрешение — разрешите установку для приложения, которым открываете файл.';}
 if(x.extension==='.exe')return 'Это программа для компьютера Windows. Скачивайте и запускайте её только на ПК, не на телевизоре или Android-приставке.';
 return 'Это файл из выбранного раздела. Скачайте его и используйте по инструкции этого раздела.';
}
let activeVideoObjectUrl=null;
function stopVideo(){const host=$('#videoPlayer');const v=host.querySelector('video');if(v){v.pause();v.removeAttribute('src');v.load();}host.innerHTML='';if(activeVideoObjectUrl){URL.revokeObjectURL(activeVideoObjectUrl);activeVideoObjectUrl=null;}}
function revealViewer(){const modal=$('#modal');if(!modal)return;requestAnimationFrame(()=>modal.scrollTo({top:0,behavior:'smooth'}));}
function showGuide(path){const x=data.items.find(y=>y.path===path);if(!x?.guide)return;$('#modalTitle').textContent='Инструкция: '+x.name;$('#modalDesc').textContent='Порядок установки и первого запуска приложения.';renderDocument(x.guide);revealViewer();}
function openModal(title,desc,items,cat){
  stopVideo();
 $('#modalEyebrow').textContent=cat==='adult'?'ТОЛЬКО ДЛЯ СОВЕРШЕННОЛЕТНИХ':'МАТЕРИАЛЫ NUR-TV';
 $('#modalTitle').textContent=title;$('#modalDesc').textContent=desc;$('#videoPlayer').innerHTML='';
 const visibleItems=items.filter(x=>!(cat!=='item'&&RELATED_VIDEO_PATHS.has(x.path)));
 const makeRow=x=>{
  const info=resolved.get(x.path);
  const ready=isAvailable(x,info);
  let action=x.kind==='video'?(ready?'<button data-watch="'+esc(x.path)+'">Смотреть видео</button>':'<span class="asset-missing">Видео пока не опубликовано</span>'):
   x.kind==='document'?'<div class="doc-actions"><button data-read="'+esc(x.path)+'">Открыть документ</button><button data-download="'+esc(x.path)+'">Скачать</button></div>':
   x.kind==='playlist'?(ready?'<div class="doc-actions"><button data-read="'+esc(x.path)+'">Открыть плейлист</button><button data-download="'+esc(x.path)+'">Скачать плейлист</button></div>':'<span class="asset-missing">Исходный плейлист не опубликован</span>'):
   ready?'<div class="doc-actions">'+(x.extension==='.jpg'||x.extension==='.jpeg'||x.extension==='.png'?'<button data-preview-image="'+esc(x.path)+'">Открыть изображение</button>':'')+'<button data-download="'+esc(x.path)+'">Скачать файл</button></div>':'<span class="asset-missing">Файл не опубликован</span>';
  const related=(x.kind==='app'?(APP_VIDEOS[x.path]||[]):[]).map(p=>data.items.find(v=>v.path===p)).filter(Boolean).map(v=>{const vi=resolved.get(v.path);return `<div class="related-video"><span>▶ ${esc(v.name)}</span>${isAvailable(v,vi)?'<button data-watch="'+esc(v.path)+'">Смотреть видео</button>':'<span class="asset-missing">Видео пока не опубликовано</span>'}</div>`;}).join('');
  const guideAction=x.kind==='app'&&x.guide?'<button data-guide="'+esc(x.path)+'">Инструкция по установке и запуску</button>':'';
  const labels={video:'ВИДЕОИНСТРУКЦИЯ',document:'ТЕКСТОВЫЙ ДОКУМЕНТ',app:'ПРИЛОЖЕНИЕ',playlist:'ПЛЕЙЛИСТ',game:'ИГРА',file:'ФАЙЛ'};
   return `<div class="modal-row"><div><span class="type-tag ${x.kind==='document'||x.kind==='video'?'instruction-tag':'file-tag'}">${labels[x.kind]||'ФАЙЛ'}</span><b>${esc(x.name)}</b><small>${kind(x.kind)} · ${size(x.size)}</small><p class="item-hint">${esc(fileHint(x))}</p>${related}</div>${guideAction}${action}</div>`;
 };
 const instructions=visibleItems.filter(x=>x.kind==='document'||x.kind==='video');
 const files=visibleItems.filter(x=>x.kind!=='document'&&x.kind!=='video');
 const docs=visibleItems.filter(x=>x.kind==='document'),videos=visibleItems.filter(x=>x.kind==='video'),playlists=visibleItems.filter(x=>x.kind==='playlist');
 const filesOnly=files.filter(x=>x.kind!=='playlist');
 const rows=cat==='install'?(()=>{const first=visibleItems.filter(x=>/СПОСОБ\s*1/i.test(x.name));const rest=visibleItems.filter(x=>!first.includes(x));return (first.length?'<div class="modal-group-title">НАЧНИТЕ ЗДЕСЬ — СПОСОБ 1</div>'+first.map(makeRow).join(''):'')+(rest.length?'<div class="modal-group-title">ДРУГИЕ СПОСОБЫ И МАТЕРИАЛЫ</div>'+rest.map(makeRow).join(''):'')||'<p>Материалы этого раздела пока не добавлены.</p>';})():cat==='games'?(()=>{const groups=[['ЭМУЛЯТОРЫ — СНАЧАЛА УСТАНОВИТЕ НУЖНЫЙ ЭМУЛЯТОР',visibleItems.filter(x=>x.path.includes('/Эмуляторы денди, сонька, сега/'))],['ИГРЫ ДЕНДИ — ФАЙЛЫ ДЛЯ NES-ЭМУЛЯТОРА',visibleItems.filter(x=>x.path.includes('/Игры денди/'))],['ИГРЫ SEGA — ФАЙЛЫ ДЛЯ SEGA-ЭМУЛЯТОРА',visibleItems.filter(x=>x.path.includes('/Игры Сега/'))],['ДРУГИЕ ИГРЫ И ФАЙЛЫ',visibleItems.filter(x=>!x.path.includes('/Эмуляторы денди, сонька, сега/')&&!x.path.includes('/Игры денди/')&&!x.path.includes('/Игры Сега/'))]];return groups.filter(g=>g[1].length).map(g=>'<div class="modal-group-title">'+g[0]+'</div>'+g[1].map(makeRow).join('')).join('')||'<p>Материалы этого раздела пока не добавлены.</p>';})():((videos.length?'<div class="modal-group-title">ВИДЕОИНСТРУКЦИИ</div>'+videos.map(makeRow).join(''):'')+(docs.length?'<div class="modal-group-title">ТЕКСТОВЫЕ ДОКУМЕНТЫ</div>'+docs.map(makeRow).join(''):'')+(playlists.length?'<div class="modal-group-title">ПЛЕЙЛИСТЫ</div>'+playlists.map(makeRow).join(''):'')+(filesOnly.length?'<div class="modal-group-title">ФАЙЛЫ И ПРИЛОЖЕНИЯ</div>'+filesOnly.map(makeRow).join(''):'')||'<p>Материалы этого раздела пока не добавлены.</p>');
 if(cat==='adult'){
  $('#modalItems').innerHTML='<div class="adult-warning">Раздел предназначен только для лиц старше 18 лет. Продолжая, вы подтверждаете своё совершеннолетие и соблюдение законодательства своей страны.</div><button class="item-action" id="adultConfirm">Мне есть 18 лет — продолжить</button><div id="adultContent" hidden></div>';
  $('#adultConfirm').addEventListener('click',()=>{$('#adultContent').innerHTML=rows;$('#adultContent').hidden=false;$('#adultConfirm').hidden=true;});
 }else $('#modalItems').innerHTML=rows;
 $('#modal').hidden=false;$('#modalClose').focus();
}
async function combine(info,mime){const parts=[];for(let i=0;i<info.chunks.length;i++){const a=info.chunks[i];if(!a)throw Error('Не найден фрагмент файла в релизе.');const r=await fetch(url(a));if(!r.ok)throw Error('Не удалось получить часть файла.');parts.push(await r.blob());}return URL.createObjectURL(new Blob(parts,{type:mime||'application/octet-stream'}));}
async function watch(path){const x=data.items.find(y=>y.path===path),info=resolved.get(path),host=$('#videoPlayer');stopVideo();host.innerHTML='<div class="player-loading">Подготавливаем видео…</div>';revealViewer();try{let src;if(info?.asset)src=url(info.asset);else if(info?.chunks?.length){src=await combine(info,'video/mp4');activeVideoObjectUrl=src;}else throw Error('Видео пока отсутствует в хранилище.');host.innerHTML='<video class="site-video" controls controlsList="nodownload noplaybackrate" disablePictureInPicture playsinline preload="metadata"></video>';const v=host.querySelector('video');v.src=src;revealViewer();v.addEventListener('contextmenu',e=>e.preventDefault());v.play().catch(()=>{});v.addEventListener('error',()=>host.insertAdjacentHTML('beforeend','<p class="player-error">Браузер не смог воспроизвести это видео. Попробуйте другой браузер или устройство.</p>'),{once:true});}catch(e){host.innerHTML=`<p class="player-error">${esc(e.message)} Для просмотра нужен стабильный интернет.</p>`;}}
let currentDocText='';
function renderDocument(txt){
 currentDocText=txt;
 const lines=txt.split(/\r?\n/).map(line=>{
  const match=line.match(/https?:\/\/[^\s<>"']+/i);
  if(!match)return `<div class="doc-line">${esc(line)||'&nbsp;'}</div>`;
  const link=match[0].replace(/[),.;!?]+$/,'');
  return `<div class="doc-line">${esc(line)} <button class="copy-link" data-copy="${esc(link)}">Копировать ссылку</button></div>`;
 }).join('');
 $('#videoPlayer').innerHTML=`<div class="doc-toolbar"><button class="copy-all" data-copy-all="1">Скопировать весь текст</button><span id="copyStatus" aria-live="polite"></span></div><div class="doc-content">${lines}</div>`;revealViewer();
}
function renderPlaylist(txt){
 currentDocText=txt;
 $('#videoPlayer').innerHTML='<div class="doc-toolbar"><button class="copy-all" data-copy-all="1">Скопировать плейлист</button><span id="copyStatus" aria-live="polite"></span></div><textarea class="playlist-preview" readonly spellcheck="false" aria-label="Содержимое плейлиста"></textarea>';
 $('#videoPlayer').querySelector('.playlist-preview').value=txt;revealViewer();
}
async function readDoc(path){
 const x=data.items.find(y=>y.path===path),info=resolved.get(path),host=$('#videoPlayer');
 try{
  if(x?.content){if(x.kind==='playlist')renderPlaylist(x.content);else renderDocument(x.content);return;}
  let href;if(info?.asset)href=url(info.asset);else if(info?.chunks?.length&&info.chunks.every(Boolean))href=await combine(info,'text/plain');else throw Error('Текстовая инструкция пока отсутствует в хранилище.');
  const r=await fetch(href);if(!r.ok)throw Error('Не удалось открыть текст.');const text=await r.text();if(x.kind==='playlist')renderPlaylist(text);else renderDocument(text);
 }catch(e){host.innerHTML=`<p class="player-error">${esc(e.message)}</p>`;revealViewer();}
}
async function copyToClipboard(value,button){
 let ok=false;
 try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(value);ok=true;}}catch(e){}
 if(!ok){
  const area=document.createElement('textarea');area.value=value;area.setAttribute('readonly','');area.style.position='fixed';area.style.opacity='0';document.body.appendChild(area);area.select();area.setSelectionRange(0,area.value.length);
  try{ok=document.execCommand('copy');}catch(e){}area.remove();
 }
 const status=$('#copyStatus');if(status)status.textContent=ok?'Скопировано':'Выделите текст и скопируйте вручную';
 if(button){const before=button.textContent;button.textContent=ok?'Скопировано':'Выделить';setTimeout(()=>button.textContent=before,1800);}
}
async function download(path){
 const x=data.items.find(y=>y.path===path),info=resolved.get(path);
 try{
  let href;if(x?.content)href=URL.createObjectURL(new Blob([x.content],{type:'text/plain;charset=utf-8'}));
  else if(info?.asset)href=url(info.asset);else if(info?.chunks?.length&&info.chunks.every(Boolean))href=await combine(info,'application/octet-stream');else throw Error('Файл пока отсутствует в хранилище.');
  const a=document.createElement('a');a.href=href;a.download=x.siteFile?x.siteFile.split('/').pop():x.name;a.rel='noopener';document.body.appendChild(a);a.click();a.remove();
 }catch(e){alert(e.message);}
}
function previewImage(path){const x=data.items.find(y=>y.path===path),info=resolved.get(path),host=$('#videoPlayer');stopVideo();if(!info?.asset){host.innerHTML='<p class="player-error">Изображение не найдено в опубликованных файлах.</p>';revealViewer();return;}const wrap=document.createElement('figure');wrap.className='image-preview';const img=document.createElement('img');img.src=url(info.asset);img.alt=x?.name||'Изображение';img.loading='eager';img.addEventListener('error',()=>{wrap.innerHTML='<p class="player-error">Не удалось показать изображение. Проверьте подключение и попробуйте скачать файл.</p>';});const caption=document.createElement('figcaption');caption.textContent=x?.name||'Изображение';wrap.append(img,caption);host.replaceChildren(wrap);revealViewer();}
document.addEventListener('click',e=>{const openFile=e.target.closest('[data-preview-image]');if(openFile){previewImage(openFile.dataset.previewImage);return;}const copy=e.target.closest('[data-copy]');if(copy){copyToClipboard(copy.dataset.copy,copy);return;}const all=e.target.closest('[data-copy-all]');if(all){copyToClipboard(currentDocText,all);return;}const c=e.target.closest('[data-open]');if(c){const k=c.dataset.open;openModal(CAT[k].title,CAT[k].desc,data.items.filter(x=>x.category===k),k);return;}const b=e.target.closest('[data-file]');if(b){const x=data.items.find(y=>y.path===b.dataset.file);if(x)openModal(x.name,`${kind(x.kind)} · ${size(x.size)}. ${fileHint(x)}`,[x],'item');return;}const g=e.target.closest('[data-guide]');if(g){showGuide(g.dataset.guide);return;}const w=e.target.closest('[data-watch]');if(w){watch(w.dataset.watch);return;}const read=e.target.closest('[data-read]');if(read){readDoc(read.dataset.read);return;}const d=e.target.closest('[data-download]');if(d)download(d.dataset.download);});function closeModal(){stopVideo();$('#modal').hidden=true;}
$('#modalClose').addEventListener('click',closeModal);$('#modal').addEventListener('click',e=>{if(e.target.id==='modal')closeModal();});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#modal').hidden)closeModal();});
Promise.all([fetch('catalog.json').then(r=>r.json()),fetch('release-assets.json').then(r=>r.json())]).then(([d,a])=>{data=d;assets=Array.isArray(a)?a:[];resolve();}).catch(()=>{$('#modalItems').innerHTML='<p class="empty-state">Не удалось загрузить каталог или список файлов GitHub. Обновите страницу через минуту.</p>';});
