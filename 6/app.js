const TAG='nurtv-premium-files-v1';
const RELEASE_BASE=`https://github.com/Nur-TV/1/releases/download/${TAG}/`;
const CAT={install:{title:'Установка',desc:'Сначала прочитайте «ПРОЧТИ МЕНЯ». Используйте СПОСОБ 1 — универсальный способ передачи файла на телевизор или приставку. Возможность установки зависит от системы и совместимости приложения. Для Сбербокса откройте отдельную инструкцию. ЯндексМодуль не поддерживается.'},iptv:{title:'Телевидение и IPTV',desc:'1. Выберите IPTV-плеер и скачайте его. 2. Откройте нужный плейлист или скопируйте ссылку. 3. В плеере найдите раздел «Плейлист» или «Добавить источник». 4. Вставьте ссылку либо выберите скачанный файл. 5. Откройте список каналов и проверьте просмотр.'},cinema:{title:'Онлайн-кинотеатры',desc:'Выберите приложение и откройте его карточку. Сначала установите APK, затем посмотрите видео настройки, если оно приложено. Lampa, NUM и TorrServe могут требовать дополнительных шагов — выполняйте их по видео рядом с приложением.'},youtube:{title:'YouTube и видеосервисы',desc:'В разделе собраны приложения и справочные материалы для просмотра видео. Выберите подходящий материал, ознакомьтесь с описанием и инструкцией, затем при необходимости установите приложение. Совместимость и доступность отдельных сервисов зависят от устройства, сети и региона.'},games:{title:'Игры и эмуляторы',desc:'1. Определите систему игры: Денди (NES) или SEGA. 2. Установите эмулятор этой системы. 3. Выберите игру и скачайте файл. 4. Откройте эмулятор и через команду «Открыть игру» выберите скачанный файл. Игровые файлы не устанавливаются как обычные приложения.'},tools:{title:'Полезные приложения',desc:'Выберите программу по задаче: передать файл, управлять кнопками пульта, проверить интернет или настроить изображение. Откройте карточку, прочитайте пояснение и скачайте приложение только если оно подходит вашему устройству.'},adult:{title:'Раздел 18+',desc:'Раздел только для совершеннолетних. Выберите нужное приложение или плейлист. Для просмотра каналов сначала установите IPTV-плеер, затем добавьте плейлист. Для Lampa выполните настройку по видеоинструкции.'},docs:{title:'Документы',desc:'Общие документы пакета.'}};
function displayName(x){return (x&&x.title)||((x&&x.name)||'');}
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
'Как скачать на ПК.mp4':'default.mp4',
'Премиум +/2) Телевидение/IPTV/IPTV Инструкция.mp4':'IPTV.mp4',
'Премиум +/3) Кинотеатры/NUM Кино.apk':'NUM.apk',
'Премиум +/3) Кинотеатры/Просмотр Торрентов для Яндекс, Сбер и Ноу Нейм Китайцев/1.2) TorrServe на Android.mp4':'1.2.TorrServe.Android.mp4',
'Премиум +/5) 18+/Каналы и Казино/Плеера/OTT-Navigator-1.7.3.1.apk':'OTT-Navigator-1.7.3.1.apk',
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
let data=null,assets=[],resolved=new Map(),catalogLoadPromise=null,catalogLoadError=null;const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s||'').toLowerCase().normalize('NFKD').replace(/[^a-zа-яё0-9]/gi,'');
const size=n=>n>1073741824?(n/1073741824).toFixed(2)+' ГБ':n>1048576?(n/1048576).toFixed(1)+' МБ':Math.max(1,Math.round(n/1024))+' КБ';
const kind=k=>({app:'Приложение',video:'Видеоинструкция',playlist:'Плейлист',game:'Игра',document:'Текстовый документ',file:'Файл'}[k]||'Файл');
const isAvailable=(x,info=resolved.get(x&&x.path))=>!!((x&&x.content)||(info&&info.inline)||(info&&info.asset)||(info&&info.chunks&&info.chunks.length&&info.chunks.every(Boolean)));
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
function revealViewer(){const panel=$('#modal .modal'),host=$('#videoPlayer');if(!panel||!host)return;requestAnimationFrame(()=>{panel.scrollTo({top:0,behavior:'smooth'});host.scrollIntoView({block:'start',behavior:'smooth'});});}
function guideForItem(x){
 const lines=[],p=x.path||'',n=x.name||'',ext=(x.extension||'').toLowerCase();
 const byPath=q=>data.items.find(y=>y.path.includes(q));
 const emulator=p.includes('/Игры денди/')?byPath('/Эмуляторы денди, сонька, сега/NesEmu'):p.includes('/Игры Сега/')?byPath('/Эмуляторы денди, сонька, сега/genplusrus'):null;
 const iptvVideo=data.items.find(y=>y.category==='iptv'&&y.kind==='video'&&/IPTV Инструкция/i.test(y.name));
 const addVideo=(v,label)=>v?'<button class="guide-link" data-watch="'+esc(v.path)+'">'+esc(label||('Смотреть: '+v.name))+'</button>':'';
 lines.push('ФАЙЛ: '+n,'РАЗДЕЛ: '+((CAT[x.category]&&CAT[x.category].title)||x.category||'Каталог'),'ТИП: '+kind(x.kind),'');
 if(x.kind==='playlist'){
  const pl=n.toLowerCase();const plHint=pl.includes('15 000')||pl.includes('15000')?'Это большой тематический список: первая загрузка и обновление могут занять больше времени.':pl.includes('400')?'Компактная подборка примерно на 400 позиций.':pl.includes('650')?'Смешанная подборка каналов.':pl.includes('russia')||pl.includes('рф')?'Подборка с российскими каналами.':pl.includes('библиотека')?'Плейлист с разделом видеотеки/фильмов.':pl.includes('основной')?'Основной список каналов из комплекта.':pl.includes('любительский')?'Дополнительный любительский список; его содержимое и доступность каналов зависят от источников внутри файла.':'Дополнительная подборка каналов из комплекта.';lines.push('ЧТО ЭТО','Готовый IPTV-плейлист — файл со списком телеканалов или видеопозиций. Сам по себе он не является приложением и не устанавливается.','ОСОБЕННОСТЬ ЭТОГО ФАЙЛА',plHint,'КАК ПОДКЛЮЧИТЬ','1. Установите IPTV-плеер из раздела «Телевидение и IPTV» (например, Televizo, IPTV Pro или OTT Navigator).','2. Скачайте этот M3U-файл на телевизор, приставку или телефон. Запомните папку загрузки.','3. Откройте IPTV-плеер и найдите «Добавить плейлист», «Добавить источник» или значок «+».','4. Выберите «Из файла» / «Локальный плейлист» и укажите файл в папке Download/Загрузки.','5. Подтвердите импорт, дождитесь обработки списка и откройте нужную группу каналов.','6. Если плеер предлагает обновление плейлиста, используйте его при необходимости.','ЕСЛИ НЕ ПОЛУЧИЛОСЬ','Проверьте, что файл скачался полностью, выбран именно M3U, а плеер поддерживает импорт из файла. Если файл не открывается напрямую, добавьте его через меню плеера.','');
  return {text:lines.join('\n'),actions:addVideo(iptvVideo,'Открыть видеоинструкцию по IPTV')};
 }
 if(x.kind==='game'){
  const sys=p.includes('/Игры денди/')?'Денди / Nintendo (NES)':p.includes('/Игры Сега/')?'SEGA Mega Drive / Genesis':'игровой файл';
  lines.push('ЧТО ЭТО','Файл игры для эмулятора, а не Android-приложение. Система: '+sys+'.','КАК ЗАПУСТИТЬ','1. Установите эмулятор соответствующей системы из группы «Эмуляторы» в этом разделе.','2. Скачайте файл игры на устройство. Обычно браузер сохраняет его в Download/Загрузки.','3. Откройте эмулятор и выберите Open / Load Game / Открыть игру.','4. Перейдите в папку загрузок и выберите этот файл.','5. Для управления используйте экранные кнопки или подключите совместимый геймпад.','ВАЖНО','Не пытайтесь устанавливать файл игры как APK. Файл NES открывайте в эмуляторе Денди, а GEN — в эмуляторе SEGA. Совместимость зависит от версии эмулятора и устройства.','');
  return {text:lines.join('\n'),actions:emulator?'<button class="guide-link" data-guide="'+esc(emulator.path)+'">Инструкция к эмулятору '+esc(emulator.name)+'</button><button class="guide-link" data-download="'+esc(emulator.path)+'">Скачать эмулятор</button>':''};
 }
 if(ext==='.sav'){
  lines.push('ЧТО ЭТО','Файл сохранения игры, а не сама игра и не приложение.','КАК ИСПОЛЬЗОВАТЬ','1. Установите и запустите эмулятор, в котором играете.','2. Сначала запустите соответствующую игру хотя бы один раз.','3. Найдите папку сохранений эмулятора или его команду Load/Import Save.','4. Поместите файл только в папку, которую использует этот эмулятор, сохранив имя игры.','5. Перед заменой существующего сохранения сделайте его копию.','ВАЖНО','Формат и расположение сохранений различаются у разных эмуляторов. Если файл не распознаётся, не заменяйте другие сохранения наугад.');return {text:lines.join('\n'),actions:''};
 }
 if(ext==='.cfg'){
  lines.push('ЧТО ЭТО','Файл конфигурации — набор настроек программы или эмулятора.','КАК ИСПОЛЬЗОВАТЬ','1. Установите и один раз запустите соответствующий эмулятор.','2. Закройте его и найдите папку настроек программы.','3. Сохраните резервную копию текущего файла конфигурации.','4. Используйте этот файл только если он предназначен для вашей версии эмулятора и инструкция предусматривает импорт.','5. Запустите программу и проверьте настройки. При ошибке верните резервную копию.','ВАЖНО','Не открывайте CFG как приложение и не устанавливайте его. Путь и совместимость зависят от версии программы.');return {text:lines.join('\n'),actions:''};
 }
 if(ext==='.apk'){
  lines.push('НАЗНАЧЕНИЕ',x.guide?x.guide:'Установочный файл Android-приложения. Назначение и совместимость зависят от конкретной программы и устройства.','','КАК УСТАНОВИТЬ','1. Скачайте APK на устройство, где планируете его использовать.','2. Откройте файл через «Загрузки» или файловый менеджер.','3. Если Android запросит разрешение на установку из этого источника, разрешите его для приложения, которым открываете APK.','4. Вернитесь к файлу и завершите установку.','5. Запустите приложение и выполните первичную настройку.','ВАЖНО','APK предназначен для Android. На Windows, iPhone и большинстве телевизоров без Android он не устанавливается. Совместимость зависит от модели, версии Android, архитектуры и прошивки.','');
  const vids=(APP_VIDEOS[p]||[]).map(q=>data.items.find(v=>v.path===q)).filter(Boolean);
  return {text:lines.join('\n'),actions:vids.map(v=>addVideo(v,'Смотреть видео: '+v.name)).join('')};
 }
 if(x.kind==='video'){
  lines.push('ЧТО ЭТО','Видеоинструкция. Откройте просмотрщик кнопкой «Смотреть видео» в карточке.','КАК ПОЛЬЗОВАТЬСЯ','1. Запустите видео и досмотрите нужный этап.','2. При необходимости ставьте на паузу и повторяйте действия на своём устройстве.','3. Если слышен звук, но нет изображения, возможно, браузер не поддерживает видеокодек. Скачайте файл и откройте его через VLC или другой видеоплеер.','');
  return {text:lines.join('\n'),actions:''};
 }
 if(x.kind==='document'){
  lines.push('ЧТО ЭТО','Текстовый документ с пояснениями или инструкцией.','КАК ПОЛЬЗОВАТЬСЯ','1. Нажмите «Открыть документ», чтобы прочитать его прямо на сайте.','2. Если в тексте есть ссылка, воспользуйтесь кнопкой копирования рядом с ней.','3. Следуйте шагам по порядку. Если документ относится к приложению, сначала установите это приложение.','');
  return {text:lines.join('\n'),actions:''};
 }
 if(ext==='.exe'){
  lines.push('ЧТО ЭТО','Исполняемая программа для компьютера Windows.','КАК ИСПОЛЬЗОВАТЬ','1. Скачивайте и запускайте файл только на ПК с Windows.','2. Перед запуском проверьте источник и просканируйте файл антивирусом.','3. Следуйте мастеру установки или подсказкам программы.','4. Не пытайтесь запускать EXE на Android TV или телефоне.','');
  return {text:lines.join('\n'),actions:''};
 }
 if(['.jpg','.jpeg','.png'].includes(ext)){
  lines.push('ЧТО ЭТО','Изображение или иллюстрация к инструкции.','КАК ИСПОЛЬЗОВАТЬ','1. Нажмите «Открыть изображение», чтобы увеличить его.','2. Используйте изображение как подсказку к соответствующему этапу настройки.','3. При необходимости скачайте его на устройство.','');
  return {text:lines.join('\n'),actions:''};
 }
 lines.push('НАЗНАЧЕНИЕ','Дополнительный файл из комплекта. Его назначение зависит от формата и программы, для которой он подготовлен.','ПЕРЕД ИСПОЛЬЗОВАНИЕМ','1. Не пытайтесь устанавливать неизвестный формат как приложение.','2. Сначала прочитайте документы в этом же подразделе.','3. Используйте файл только в той программе или на том устройстве, для которых он предназначен.','4. Если файл относится к игре или эмулятору, откройте инструкцию к соответствующей системе.','');
 return {text:lines.join('\n'),actions:''};
}
function showGuide(path){const x=data.items.find(y=>y.path===path);if(!x)return;const guide=guideForItem(x);$('#modalTitle').textContent='Как использовать: '+displayName(x);$('#modalDesc').textContent='Индивидуальная инструкция для выбранного файла.';renderDocument(guide.text);if(guide.actions)$('#videoPlayer').insertAdjacentHTML('beforeend','<div class="guide-actions">'+guide.actions+'</div>');revealViewer();}
function showSectionPanel(){
 // Keep the fixed modal as a direct child of body; nesting it inside main can clip it on TV browsers.
 document.body.classList.add('section-open');
 $('#modalClose').textContent='← К разделам';
 $('#modalClose').setAttribute('aria-label','Вернуться к разделам');
}
function openModal(title,desc,items,cat){
  stopVideo();
 showSectionPanel();
 $('#modal').dataset.category=cat||'default';
 $('#modalEyebrow').textContent=cat==='adult'?'ТОЛЬКО ДЛЯ СОВЕРШЕННОЛЕТНИХ':'МАТЕРИАЛЫ NUR-TV';
 $('#modalTitle').textContent=title;$('#modalDesc').textContent=desc;$('#youtubeLegalNotice').hidden=cat!=='youtube';$('#installNotice').hidden=cat!=='install';$('#videoPlayer').innerHTML='';$('#videoPlayer').hidden=cat==='install';$('#videoPlayer').style.display=cat==='install'?'none':'';$('#modalItems').hidden=cat==='install';$('#modalItems').style.display=cat==='install'?'none':'';$('#modal').dataset.installTitle=title;$('#modal').dataset.installDesc=desc;
 const visibleItems=items.filter(x=>!(cat!=='item'&&RELATED_VIDEO_PATHS.has(x.path))&&!(cat==='youtube'&&/ByeByeDPI/i.test((x.name||'')+' '+(x.path||''))));
 const makeRow=x=>{
  const info=resolved.get(x.path);
  const ready=isAvailable(x,info);
  let action=x.kind==='video'?(ready?'<button data-watch="'+esc(x.path)+'">Смотреть видео</button>':'<span class="asset-missing">Видео пока не опубликовано</span>'):
   x.kind==='document'?'<div class="doc-actions"><button data-read="'+esc(x.path)+'">Открыть документ</button><button data-download="'+esc(x.path)+'">Скачать</button></div>':
   x.kind==='playlist'?(ready?'<div class="doc-actions"><button data-read="'+esc(x.path)+'">Открыть плейлист</button><button data-download="'+esc(x.path)+'">Скачать плейлист</button></div>':'<span class="asset-missing">Исходный плейлист не опубликован</span>'):
   ready?'<div class="doc-actions">'+(['.jpg','.jpeg','.png'].includes((x.extension||'').toLowerCase())?'<button data-preview-image="'+esc(x.path)+'">Открыть изображение</button>':'')+'<button data-download="'+esc(x.path)+'">Скачать файл</button></div>':'<span class="asset-missing">Файл не опубликован</span>';
  const related=(x.kind==='app'?(APP_VIDEOS[x.path]||[]):[]).map(p=>data.items.find(v=>v.path===p)).filter(Boolean).map(v=>{const vi=resolved.get(v.path);return `<div class="related-video"><span>▶ ${esc(v.name)}</span>${isAvailable(v,vi)?'<button data-watch="'+esc(v.path)+'">Смотреть видео</button>':'<span class="asset-missing">Видео пока не опубликовано</span>'}</div>`;}).join('');
  const zonaBlock=x.kind==='app'&&x.path==='зона/ZonaFree.apk'?'<div class="related-video"><span>▶ Установка Зоны на LG, Hisense, Samsung, MediaStation</span><div class="zona-actions"><button data-watch-url="https://github.com/Nur-TV/1/releases/download/zonafree-materials-v1/default.mp4" data-watch-title="Установка Зоны на LG, Hisense, Samsung, MediaStation">Смотреть видео</button><button data-preview-url="https://github.com/Nur-TV/1/releases/download/zonafree-materials-v1/Screenshot_20260716_132511.jpg" data-preview-title="Установка Зоны на телевизоры">Открыть изображение</button></div></div>':'';
  const guideAction='<button class="guide-open" data-guide="'+esc(x.path)+'">Как использовать этот файл</button>';
  const labels={video:'ВИДЕОИНСТРУКЦИЯ',document:'ТЕКСТОВЫЙ ДОКУМЕНТ',app:'ПРИЛОЖЕНИЕ',playlist:'ПЛЕЙЛИСТ',game:'ИГРА',file:'ФАЙЛ'};
   return `<div class="modal-row kind-${x.kind}"><div><span class="type-tag kind-tag-${x.kind} ${x.kind==='document'||x.kind==='video'?'instruction-tag':'file-tag'}">${labels[x.kind]||'ФАЙЛ'}</span><b>${esc(displayName(x))}</b><small>${kind(x.kind)} · ${size(x.size)}</small><p class="item-hint">${esc(fileHint(x))}</p>${related}${zonaBlock}</div><div class="row-actions">${guideAction}${action}</div></div>`;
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
 if(cat==='install'){$('#modalTitle').textContent='Перед открытием раздела «Установка»';$('#modalDesc').textContent='Сначала ознакомьтесь с важным предупреждением. Список файлов и способов установки появится после подтверждения.';$('#modalItems').innerHTML=rows;} 
 $('#modal').hidden=false;const focusModal=()=>{const close=$('#modalClose');if(close){close.focus();if(document.activeElement!==close){const first=$('#modal').querySelector('button:not(:disabled)');if(first)first.focus();}}};if(window.requestAnimationFrame)requestAnimationFrame(focusModal);else setTimeout(focusModal,0);
}
async function combine(info,mime){const parts=[];for(let i=0;i<info.chunks.length;i++){const a=info.chunks[i];if(!a)throw Error('Не найден фрагмент файла в релизе.');const r=await fetch(url(a));if(!r.ok)throw Error('Не удалось получить часть файла.');parts.push(await r.blob());}return URL.createObjectURL(new Blob(parts,{type:mime||'application/octet-stream'}));}
async function watch(path){
 const info=resolved.get(path),host=$('#videoPlayer');stopVideo();
 host.innerHTML='<div class="player-loading">Подготавливаем видео…</div>';revealViewer();
 try{
  let src;if(info&&info.asset)src=url(info.asset);else if(info&&info.chunks&&info.chunks.length&&info.chunks.every(Boolean)){src=await combine(info,'video/mp4');activeVideoObjectUrl=src;}else throw Error('Видео пока отсутствует в хранилище.');
  host.innerHTML='<div class="video-shell"><video class="site-video" controls controlsList="nodownload noplaybackrate" disablePictureInPicture playsinline preload="metadata"></video><div class="video-help" id="videoHelp" hidden></div></div>';
  const v=host.querySelector('video');v.autoplay=true;v.src=src;v.load();revealViewer();v.addEventListener('contextmenu',e=>e.preventDefault());const playAttempt=v.play();if(playAttempt&&playAttempt.catch)playAttempt.catch(function(){});
  const fallback=()=>{const h=$('#videoHelp');if(!h||!h.hidden)return;h.hidden=false;h.innerHTML='<strong>Не удалось показать изображение?</strong><p>Возможно, видео использует кодек, который не поддерживает браузер вашего устройства. Скачайте файл и откройте его через VLC или другой видеоплеер. На некоторых телевизорах звук может воспроизводиться без изображения.</p><button data-download="'+path.replace(/"/g,'&quot;')+'">Скачать видео</button>';};
  v.addEventListener('error',fallback,{once:true});v.addEventListener('loadedmetadata',()=>{if(!v.videoWidth||!v.videoHeight)fallback();});setTimeout(()=>{if(v.readyState>=1&&!v.videoWidth)fallback();},8000);
 }catch(e){host.innerHTML='<p class="player-error">'+esc(e.message)+' Для просмотра нужен стабильный интернет.</p><button data-download="'+path.replace(/"/g,'&quot;')+'">Скачать видео</button>';revealViewer();}
}

function watchExternal(src,title){
 const host=$('#videoPlayer');stopVideo();
 host.innerHTML='<div class="video-shell"><video class="site-video" controls controlsList="nodownload noplaybackrate" disablePictureInPicture playsinline preload="metadata"></video></div>';
 const v=host.querySelector('video');v.autoplay=true;v.src=src;v.load();revealViewer();v.addEventListener('contextmenu',e=>e.preventDefault());const playAttempt=v.play();if(playAttempt&&playAttempt.catch)playAttempt.catch(function(){});
 v.addEventListener('error',()=>{host.insertAdjacentHTML('beforeend','<p class="player-error">Не удалось воспроизвести видео в браузере этого устройства. Попробуйте открыть его в другом видеоплеере.</p>');},{once:true});
}
function previewExternalImage(src,title){
 const host=$('#videoPlayer');stopVideo();
 const wrap=document.createElement('figure');wrap.className='image-preview';
 const img=document.createElement('img');img.src=src;img.alt=title||'Изображение';img.loading='eager';
 img.addEventListener('error',()=>{wrap.innerHTML='<p class="player-error">Не удалось показать изображение. Проверьте подключение и попробуйте ещё раз.</p>';});
 const caption=document.createElement('figcaption');caption.textContent=title||'Изображение';wrap.append(img,caption);host.replaceChildren(wrap);revealViewer();
}

let currentDocText='';
function renderDocument(txt){
 currentDocText=txt;
 const lines=txt.split(/\r?\n/).map(line=>{
  const match=line.match(/https?:\/\/[^\s<>"']+/i);
  if(!match)return `<div class="doc-line">${esc(line)||'&nbsp;'}</div>`;
  const link=match[0].replace(/[),.;!?]+$/,'');
  return `<div class="doc-line">${esc(line)} <button class="copy-link" data-copy="${esc(link)}">Копировать ссылку</button></div>`;
 }).join('');
 $('#videoPlayer').innerHTML=`<div class="doc-toolbar"><button class="copy-all" data-copy-all="1">Скопировать весь текст</button><span id="copyStatus" aria-live="polite"></span></div><div class="doc-content" tabindex="0" role="region" aria-label="Текст документа. Используйте стрелки вверх и вниз для прокрутки.">${lines}</div>`;const reader=$('#videoPlayer .doc-content');if(reader){reader.scrollTop=0;reader.focus();}revealViewer();
}
function renderPlaylist(txt){
 currentDocText=txt;
 $('#videoPlayer').innerHTML='<div class="doc-toolbar"><button class="copy-all" data-copy-all="1">Скопировать плейлист</button><span id="copyStatus" aria-live="polite"></span></div><textarea class="playlist-preview" readonly spellcheck="false" aria-label="Содержимое плейлиста"></textarea>';
 $('#videoPlayer').querySelector('.playlist-preview').value=txt;revealViewer();
}
async function readDoc(path){
 const x=data.items.find(y=>y.path===path),info=resolved.get(path),host=$('#videoPlayer');
 try{
  if(x&&x.content){if(x.kind==='playlist')renderPlaylist(x.content);else renderDocument(x.content);return;}
  let href;if(x&&x.siteFile)href=x.siteFile;else if(info&&info.asset)href=url(info.asset);else if(info&&info.chunks&&info.chunks.length&&info.chunks.every(Boolean))href=await combine(info,'text/plain');else throw Error('Текстовая инструкция пока отсутствует в хранилище.');
  const r=await fetch(href);if(!r.ok)throw Error('Не удалось открыть текст.');const text=await r.text();if(x.kind==='playlist')renderPlaylist(text);else renderDocument(text);
 }catch(e){host.innerHTML=`<p class="player-error">${esc(e.message)}</p>`;revealViewer();}
}
async function copyToClipboard(value,button){
 let ok=false;
 try{if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(value);ok=true;}}catch(e){}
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
  let href;if(x&&x.content)href=URL.createObjectURL(new Blob([x.content],{type:'text/plain;charset=utf-8'}));
  else if(x&&x.siteFile)href=x.siteFile;else if(info&&info.asset)href=url(info.asset);else if(info&&info.chunks&&info.chunks.length&&info.chunks.every(Boolean))href=await combine(info,'application/octet-stream');else throw Error('Файл пока отсутствует в хранилище.');
  const a=document.createElement('a');a.href=href;a.download=(x&&x.name)?(x.kind==='playlist'&&!/\.[a-z0-9]{1,6}$/i.test(x.name)?x.name+'.m3u':x.name):'download';a.rel='noopener';document.body.appendChild(a);a.click();a.remove();
 }catch(e){alert(e.message);}
}
function previewImage(path){const x=data.items.find(y=>y.path===path),info=resolved.get(path),host=$('#videoPlayer');stopVideo();if(!info||!info.asset){host.innerHTML='<p class="player-error">Изображение не найдено в опубликованных файлах.</p>';revealViewer();return;}const wrap=document.createElement('figure');wrap.className='image-preview';const img=document.createElement('img');img.src=url(info.asset);img.alt=(x&&displayName(x))||'Изображение';img.loading='eager';img.addEventListener('error',()=>{wrap.innerHTML='<p class="player-error">Не удалось показать изображение. Проверьте подключение и попробуйте скачать файл.</p>';});const caption=document.createElement('figcaption');caption.textContent=(x&&displayName(x))||'Изображение';wrap.append(img,caption);host.replaceChildren(wrap);revealViewer();}
document.addEventListener('click',async e=>{
 const button=e.target&&e.target.closest?e.target.closest('[data-open]'):null;
 if(button){
  e.preventDefault();
  const k=button.dataset.open;
  try{
   if(!data&&catalogLoadPromise)await catalogLoadPromise;
   if(!CAT[k])throw Error('Неизвестный раздел каталога.');
   if(!data||!Array.isArray(data.items))throw catalogLoadError||Error('Каталог ещё не загружен. Проверьте подключение и обновите страницу.');
   openModal(CAT[k].title,CAT[k].desc,data.items.filter(x=>x.category===k),k);
  }catch(error){
   stopVideo();
   $('#modalEyebrow').textContent='NUR-TV PREMIUM';
   $('#modalTitle').textContent='Не удалось открыть раздел';
   $('#modalDesc').textContent=(error&&error.message)||'Не удалось подготовить раздел. Обновите страницу и попробуйте ещё раз.';
   $('#installNotice').hidden=true;
   $('#videoPlayer').hidden=true;
   $('#modalItems').hidden=false;
   $('#modalItems').innerHTML='<p class="empty-state">Проверьте интернет-соединение и обновите страницу.</p>';
   showSectionPanel();
   $('#modal').hidden=false;
   $('#modalClose').focus();
  }
  return;
 }
const externalVideo=e.target.closest('[data-watch-url]');if(externalVideo){watchExternal(externalVideo.dataset.watchUrl,externalVideo.dataset.watchTitle);return;}const externalImage=e.target.closest('[data-preview-url]');if(externalImage){previewExternalImage(externalImage.dataset.previewUrl,externalImage.dataset.previewTitle);return;}const installContinue=e.target.closest('[data-install-continue]');if(installContinue){$('#installNotice').hidden=true;$('#modalTitle').textContent=$('#modal').dataset.installTitle||'Установка';$('#modalDesc').textContent=$('#modal').dataset.installDesc||'';$('#modalItems').hidden=false;$('#modalItems').style.display='';$('#videoPlayer').hidden=false;$('#videoPlayer').style.display='';$('#modal .modal').scrollTo({top:0,behavior:'smooth'});return;}const openFile=e.target.closest('[data-preview-image]');if(openFile){previewImage(openFile.dataset.previewImage);return;}const copy=e.target.closest('[data-copy]');if(copy){copyToClipboard(copy.dataset.copy,copy);return;}const all=e.target.closest('[data-copy-all]');if(all){copyToClipboard(currentDocText,all);return;}const b=e.target.closest('[data-file]');if(b){const x=data.items.find(y=>y.path===b.dataset.file);if(x)openModal(displayName(x),`${kind(x.kind)} · ${size(x.size)}. ${fileHint(x)}`,[x],'item');return;}const g=e.target.closest('[data-guide]');if(g){showGuide(g.dataset.guide);return;}const w=e.target.closest('[data-watch]');if(w){watch(w.dataset.watch);return;}const read=e.target.closest('[data-read]');if(read){readDoc(read.dataset.read);return;}const d=e.target.closest('[data-download]');if(d)download(d.dataset.download);});function closeModal(){stopVideo();$('#modal').hidden=true;document.body.classList.remove('section-open');$('#modalClose').textContent='×';$('#modalClose').setAttribute('aria-label','Закрыть');const k=$('#modal').dataset.category;const back=document.querySelector('[data-open="'+k+'"]')||document.querySelector('#categoryGrid button');if(back){back.focus();back.scrollIntoView({block:'center',behavior:'smooth'});}}
$('#modalClose').addEventListener('click',closeModal);$('#sectionBackBottom').addEventListener('click',closeModal);$('#modal').addEventListener('click',e=>{if(e.target.id==='modal')closeModal();});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#modal').hidden)closeModal();});
catalogLoadPromise=Promise.all([
 fetch('catalog.json?v=20261207-2').then(r=>{if(!r.ok)throw Error('Каталог: HTTP '+r.status);return r.json();}),
 fetch('release-assets.json?v=20261207-2').then(r=>{if(!r.ok)throw Error('Список файлов: HTTP '+r.status);return r.json();})
]).then(([d,a])=>{
 if(!d||!Array.isArray(d.items))throw Error('Файл каталога имеет неверный формат.');
 data=d;assets=Array.isArray(a)?a:[];return fetch('site-config.json?v=20261210-editor2').then(r=>r.ok?r.json():{}).then(cfg=>{if(cfg&&cfg.sections){Object.keys(cfg.sections).forEach(k=>{if(CAT[k])Object.assign(CAT[k],cfg.sections[k]);const card=document.querySelector('[data-open=\"'+k+'\"]');if(card){const strong=card.querySelector('strong'),small=card.querySelector('small');if(strong&&cfg.sections[k].cardTitle)strong.textContent=cfg.sections[k].cardTitle;if(small&&cfg.sections[k].cardDesc)small.textContent=cfg.sections[k].cardDesc;}})}});
}).then(()=>resolve()).catch(error=>{
 catalogLoadError=error;
 $('#modalItems').innerHTML='<p class="empty-state">Не удалось загрузить каталог или список файлов GitHub. Проверьте интернет и обновите страницу.</p>';
 return null;
});
