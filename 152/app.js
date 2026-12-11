"use strict";
(function(){
const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s));
let DATA=[],ROOTS=[],currentNode=null,folderStack=[],lastTrigger=null,folderRefs=new Map(),nextFolderId=0,FILES_BY_ID=new Map(),pdfDoc=null,pdfPage=1,pdfScale=1,pdfRenderTask=null;
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function size(n){return n<1024?n+" Б":n<1048576?Math.round(n/1024)+" КБ":(n/1048576).toFixed(1)+" МБ";}
function url(x){return /^https?:\/\//i.test(String(x.path||""))?x.path:new URL(x.path,location.href).href;}
function fixName(s){return String(s==null?"":s);}
const ROOT_LABELS=["1-й сервис","2-й сервис","3-я папка с бонусами"];
const ROOT_DESC=[
 "Первая AI-платформа: материалы, обязательное руководство и видеоурок. Открывайте папки и файлы в исходной последовательности.",
 "Вторая AI-платформа и дополнительные сервисы: рекомендации, ссылка на сервис и видео-пример работы.",
 "Все бонусные материалы. Внутри сохранена исходная структура папки «Промпты» и её тематических подразделов."
];
function page(name){$$(".page").forEach(p=>p.classList.toggle("active",p.id==="page-"+name));$$("[data-page]").forEach(b=>b.classList.toggle("active",b.dataset.page===name));window.scrollTo(0,0);}
document.addEventListener("click",e=>{const b=e.target.closest("[data-page]");if(b){e.preventDefault();page(b.dataset.page);}});
function renderHome(){
 const cards=[
  ["01","✦","ПЕРВАЯ ПЛАТФОРМА","1-й сервис","Откройте руководство, обучающие материалы и файлы первой папки."],
  ["02","✧","ВТОРАЯ ПЛАТФОРМА","2-й сервис","Рекомендации, материалы и дополнительные сервисы второй папки."],
  ["03","✺","БОНУСНЫЕ МАТЕРИАЛЫ","3-я папка с бонусами","AI-навигатор и большая библиотека промптов с исходными подразделами."]
 ];
 $("#homeFolders").innerHTML=cards.map((c,i)=>'<button class="home-folder" data-root="'+i+'"><span class="home-folder-no">'+c[0]+'</span><span class="home-folder-icon">'+c[1]+'</span><small>'+c[2]+'</small><strong>'+c[3]+'</strong><p>'+c[4]+'</p><span class="home-folder-link">Открыть раздел <b>↗</b></span></button>').join("")+
 '<a class="home-folder archive-folder" href="https://github.com/Nur-TV/1/releases/download/nurtv-ai-source-20261210-124427/_._.zip"><span class="home-folder-no">ZIP</span><span class="home-folder-icon">↓</span><small>ПОЛНЫЙ КОМПЛЕКТ</small><strong>Скачать весь архив</strong><p>Все исходные материалы одним ZIP-файлом — около 364 МБ.</p><span class="home-folder-link">Скачать архив <b>↓</b></span></a>';
}
function countFiles(n){if(n.kind==="file")return 1;return (n.children||[]).reduce((a,x)=>a+countFiles(x),0);}
function countDirect(n){return (n.children||[]).length;}
const FIRST_VIDEO_URL="https://github.com/Nur-TV/1/releases/download/nurtv-ai-source-20261210-124427/1-.mp4";
const FIRST_VIDEO_TITLE="Обучающее видео по работе с 1-м сервисом";
function folderCard(n){const id=++nextFolderId;folderRefs.set(String(id),n);return '<button class="tree-folder" data-folder="'+id+'"><span class="tree-folder-icon">▰</span><span class="tree-folder-copy"><strong>'+esc(fixName(n.name))+'</strong><small>'+countFiles(n)+' файлов · '+countDirect(n)+' элементов</small></span><span class="tree-arrow">›</span></button>';}
function fileCard(x){return '<article class="tree-file"><div class="tree-file-icon">'+(x.type==="DOCX"?"W":x.type==="MP4"?"▶":"PDF")+'</div><div class="tree-file-main"><strong>'+esc(x.title)+'</strong><small>'+x.type+' · '+size(x.bytes||0)+'</small><div class="tree-file-actions">'+(x.type==="MP4"?"":'<button class="guide-btn" data-guide="'+x.id+'">Как пользоваться</button>')+'<button class="open-btn" data-read="'+x.id+'">'+(x.type==="MP4"?"Смотреть видео":"Открыть материал")+'</button><button class="download-btn" data-download="'+x.id+'">Скачать</button></div></div></article>';}
function renderCurrent(){
 const children=[...(currentNode.children||[])];
 const rootIndex=ROOTS.indexOf(folderStack.length?folderStack[0]:currentNode);
 const rootVideo=null;
 const visibleChildren=children;
 $("#modalTitle").textContent=folderStack.length?fixName(currentNode.name):ROOT_LABELS[rootIndex]||fixName(currentNode.name);
 $("#modalDesc").textContent=folderStack.length?"Папки и файлы расположены в исходной последовательности.":ROOT_DESC[rootIndex]||"Содержимое исходной папки.";
 $("#modalCount").textContent=countFiles(currentNode)+" файлов";
 $("#modalItems").hidden=false;$("#videoPlayer").hidden=true;
 const crumbNodes=[ROOTS[rootIndex],...folderStack.slice(1),...(folderStack.length? [currentNode]:[])].filter(Boolean);
 const crumbs=crumbNodes.map((n,i)=>'<button data-crumb="'+i+'">'+esc(i===0?ROOT_LABELS[rootIndex]:fixName(n.name))+'</button>').join('<span> / </span>');
 const videoBlock="";
 $("#modalItems").innerHTML='<div class="tree-toolbar"><button class="tree-back" data-folder-back>← '+(folderStack.length?"Назад":"К главной")+'</button><div class="tree-breadcrumb">'+crumbs+'</div></div>'+
 
 videoBlock+
 '<div class="tree-file-list">'+visibleChildren.map(n=>n.kind==="folder"?folderCard(n):fileCard(n)).join("")+'</div>'+
 (!visibleChildren.length&&!rootVideo?'<p class="empty-folder">В этой папке пока нет файлов.</p>':"");
}
function openRoot(i,trigger){const n=ROOTS[i];if(!n)return;lastTrigger=trigger||document.activeElement;folderStack=[];currentNode=n;$("#modal").dataset.root=String(i);folderRefs.clear();nextFolderId=0;$("#modal").hidden=false;$("#modal").setAttribute("aria-hidden","false");document.body.classList.add("section-open");$("#modalEyebrow").textContent="ИСХОДНАЯ СТРУКТУРА КОМПЛЕКТА";renderCurrent();$("#modalClose").focus();}
function focusCurrent(){const el=$("#modalItems").querySelector("[data-folder], [data-read], [data-folder-back]");if(el){try{el.focus({preventScroll:true});}catch(e){el.focus();}}}
function focusViewer(){const el=$("#videoPlayer").querySelector("[data-view-back]");if(el){try{el.focus({preventScroll:true});}catch(e){el.focus();}}}
function openFolder(id){const n=folderRefs.get(String(id));if(!n)return;stopViewer();folderStack.push(currentNode);currentNode=n;folderRefs.clear();nextFolderId=0;renderCurrent();focusCurrent();}
function backFolder(){stopViewer();if(folderStack.length){currentNode=folderStack.pop();folderRefs.clear();nextFolderId=0;renderCurrent();focusCurrent();}else closeModal();}
function closeModal(){stopViewer();$("#modal").hidden=true;$("#modal").setAttribute("aria-hidden","true");document.body.classList.remove("section-open");if(lastTrigger&&lastTrigger.isConnected){lastTrigger.focus();lastTrigger.scrollIntoView({block:"center"});}lastTrigger=null;}
function indexFiles(n){if(n.kind==="file"){FILES_BY_ID.set(n.id,n);return;}(n.children||[]).forEach(indexFiles);}function item(id){return FILES_BY_ID.get(id)||DATA.find(x=>x.id===id);}
function toolbar(x){return '<div class="viewer-toolbar"><div><h3 class="viewer-title">'+esc(x.title)+'</h3><div class="viewer-meta">'+x.type+" · "+size(x.bytes||0)+'</div></div><div class="viewer-toolbar-actions"><button data-view-back>← К папке</button><a class="primary viewer-download" href="'+esc(url(x))+'" download="'+esc(x.path.split("/").pop())+'">Скачать оригинал ↓</a></div></div>';}
function stopViewer(){if(pdfRenderTask){try{pdfRenderTask.cancel();}catch(e){}pdfRenderTask=null;}if(pdfDoc){try{pdfDoc.destroy();}catch(e){}pdfDoc=null;}$("#videoPlayer").innerHTML="";$("#videoPlayer").hidden=true;$("#modalItems").hidden=false;}
function startViewer(x){$("#modalItems").hidden=true;$("#videoPlayer").hidden=false;$("#videoPlayer").innerHTML=toolbar(x)+'<div class="viewer-loading">Открываем оригинальный документ…</div>';focusViewer();}
async function readDoc(x){startViewer(x);const host=$("#videoPlayer");try{if(x.type==="MP4"){const v=document.createElement("video");v.className="video-frame";v.controls=true;v.playsInline=true;v.preload="metadata";v.src=url(x);host.querySelector(".viewer-loading").replaceWith(v);return;}if(x.type==="PDF"){if(!window.pdfjsLib)throw Error("Просмотр PDF не загрузился. Обновите страницу или скачайте оригинал.");pdfPage=1;pdfScale=1.15;pdfDoc=await window.pdfjsLib.getDocument({url:url(x)}).promise;const wait=host.querySelector(".viewer-loading");const box=document.createElement("div");box.className="pdf-viewer";box.innerHTML='<div class="pdf-controls"><button data-pdf-prev>← Предыдущая</button><span id="pdfPageInfo">Страница 1 / '+pdfDoc.numPages+'</span><button data-pdf-next>Следующая →</button><button data-pdf-zoom-out>−</button><span id="pdfZoomInfo">115%</span><button data-pdf-zoom-in>+</button></div><div class="pdf-canvas-wrap"><canvas id="pdfCanvas"></canvas></div>';wait.replaceWith(box);await renderPdfPage();return;}if(x.type==="DOCX"){const r=await fetch(url(x));if(!r.ok)throw Error("Файл Word недоступен: HTTP "+r.status);const data=await r.arrayBuffer();if(!window.mammoth)throw Error("Модуль просмотра DOCX не загрузился. Проверьте подключение и повторите попытку.");const result=await window.mammoth.convertToHtml({arrayBuffer:data});const box=document.createElement("div");box.className="doc-content";box.tabIndex=0;box.setAttribute("role","region");box.innerHTML=result.value||"<p>В документе нет текстового содержимого.</p>";host.querySelector(".viewer-loading").replaceWith(box);return;}throw Error("Формат файла не поддерживает просмотр.");}catch(err){const box=document.createElement("div");box.className="viewer-error";box.innerHTML="<strong>Не удалось отобразить документ</strong>"+esc(err.message)+"<p>Файл не скачивался автоматически. Используйте отдельную кнопку «Скачать оригинал» выше.</p>";const wait=host.querySelector(".viewer-loading");if(wait)wait.replaceWith(box);else host.append(box);}}
async function renderPdfPage(){if(!pdfDoc)return;const canvas=$("#pdfCanvas");if(!canvas)return;if(pdfRenderTask){try{pdfRenderTask.cancel();}catch(e){}pdfRenderTask=null;}const page=await pdfDoc.getPage(pdfPage);const viewport=page.getViewport({scale:pdfScale});const ratio=Math.min(window.devicePixelRatio||1,2);canvas.width=Math.floor(viewport.width*ratio);canvas.height=Math.floor(viewport.height*ratio);canvas.style.width=viewport.width+"px";canvas.style.height=viewport.height+"px";const ctx=canvas.getContext("2d");pdfRenderTask=page.render({canvasContext:ctx,viewport,transform:ratio!==1?[ratio,0,0,ratio,0,0]:null});try{await pdfRenderTask.promise;}catch(e){if(e&&e.name==="RenderingCancelledException")return;throw e;}finally{pdfRenderTask=null;}if(!pdfDoc)return;$("#pdfPageInfo").textContent="Страница "+pdfPage+" / "+pdfDoc.numPages;$("#pdfZoomInfo").textContent=Math.round(pdfScale*100)+"%";}
function guide(x){let intro="Этот материал — рабочая инструкция или шаблон по теме «"+(x.sub||x.section)+"». Сначала просмотрите документ целиком, затем используйте подходящие примеры на своей задаче.";let steps=["Откройте оригинальный документ и просмотрите его структуру и примеры.","Определите, какую задачу хотите решить, и выберите подходящий раздел или шаблон.","Замените примеры и условные данные на информацию своего проекта. Не отправляйте в AI-сервис пароли, платёжные данные и конфиденциальную информацию.","Скопируйте подготовленный запрос или выполните рекомендации из документа в выбранном инструменте.","Оцените результат. Если он не подходит, уточните задачу, ограничения и формат ответа, затем повторите."];
if(x.section==="AI-сервис №1"){intro="Материал относится к первой AI-платформе. Рекомендуемый порядок: сначала освоить сервис, затем использовать шаблоны запросов.";steps=["Начните с документа «Руководство пользования (1-й сервис)». Изучите интерфейс и основные действия.","Откройте Prompt Builder PRO и ознакомьтесь с его полями и логикой составления запроса.","Заполните поля конструктора: роль, задача, контекст, требования, ограничения и формат результата — если такие поля предусмотрены самим документом.","Скопируйте сформированный запрос и вставьте его в чат или поле ввода AI-сервиса.","Проверьте ответ. При необходимости уточните промпт и повторите запрос. Для знакомства с возможностями платформы используйте отдельные тестовые промпты."];}
else if(x.section==="AI-сервис №2"){intro="Это вспомогательные материалы по второй платформе. Условия и доступность сервисов могут меняться.";steps=["Откройте рекомендации и ознакомьтесь с порядком работы.","Во втором документе найдите ссылку на платформу и дополнительные ресурсы.","Перед регистрацией проверьте актуальные условия, ограничения и правила сервиса на официальной странице.","Используйте материалы как справочник; не передавайте сторонним сайтам личные пароли и платёжные данные."];}
else if(x.section==="AI-навигатор"){intro="AI-навигатор — справочный каталог. Его задача — помочь подобрать инструмент под конкретную работу.";steps=["Откройте документ и воспользуйтесь оглавлением или поиском внутри него.","Сформулируйте задачу: текст, изображение, видео, звук, исследование, автоматизация или программирование.","Сравните подходящие инструменты по возможностям и ограничениям.","Перейдите на официальный сайт выбранного сервиса и проверьте актуальные тарифы и доступность."];}
else if(["Маркетинг","YouTube и TikTok","Email-маркетинг","SMS-маркетинг","Воронки продаж","Реклама продуктов и услуг"].includes(x.section)){intro="Материал посвящён практической маркетинговой задаче. Используйте его как основу для своего проекта, а не как универсальный результат без адаптации.";steps=["Определите целевую аудиторию, продукт и конкретную цель: охват, заявки, продажи или удержание.","Откройте документ и выберите шаблон, который соответствует этой цели.","Подставьте фактические данные о продукте, аудитории, канале продвижения и желаемом действии.","Проверьте текст или план на соответствие бренду, фактам и правилам рекламной площадки.","Запустите тест на небольшой аудитории и сравните результат с исходной целью."];}
else if(["SEO","Сайты и онлайн-продажи","Копирайтинг"].includes(x.section)){intro="Материал помогает подготовить или улучшить текстовый и веб-контент. Перед публикацией проверьте факты и соответствие поисковому намерению.";steps=["Определите страницу, продукт или запрос, для которого готовится материал.","Изучите пример в документе и соберите точные исходные данные.","Адаптируйте структуру и формулировки под свою аудиторию; не копируйте чужие тексты без проверки прав.","Проверьте названия, характеристики, цены, ссылки и ключевые фразы.","Отредактируйте результат и только после проверки публикуйте его."];}
else if(["HR","Бизнес","Стартапы","Стартапинг","Производительность","Виртуальный помощник+"].includes(x.section)){intro="Материал предназначен для организации рабочего процесса или решения бизнес-задачи. Используйте его как основу и сверяйте рекомендации с реальными условиями проекта.";steps=["Опишите текущую ситуацию и желаемый результат.","Изучите структуру документа и выберите подходящий шаблон или сценарий.","Заполните его реальными вводными: сроки, ресурсы, роли, ограничения и критерии успеха.","Проверьте предложенный план на выполнимость и соответствие требованиям вашей организации.","Примените результат, зафиксируйте эффект и обновите исходные данные при необходимости."];}
return '<div class="guide-sheet"><div class="eyebrow">КРАТКОЕ РУКОВОДСТВО</div><h3>'+esc(x.title)+'</h3><p>'+esc(intro)+'</p><h4>КАК РАБОТАТЬ С МАТЕРИАЛОМ</h4><ol>'+steps.map(t=>"<li>"+esc(t)+"</li>").join("")+'</ol><div class="guide-note"><b>Важно:</b> это инструкция по использованию материала на сайте. Оригинальный документ доступен отдельно через кнопку «Открыть материал», сохранить его можно через «Скачать».</div></div>';}

function openGuide(x){$("#modalItems").hidden=true;$("#videoPlayer").hidden=false;$("#videoPlayer").innerHTML=toolbar(x)+guide(x);$("#videoPlayer").scrollIntoView({block:"start"});focusViewer();}
function download(x){const a=document.createElement("a");a.href=url(x);a.download=x.path.split("/").pop();a.rel="noopener";document.body.append(a);a.click();a.remove();}
function closestFromEvent(e,selector){
 const target=e.target instanceof Element?e.target:e.target&&e.target.parentElement;
 return target&&target.closest?target.closest(selector):null;
}
function showInteractionError(err){
 const message=err&&err.message?err.message:String(err||"Неизвестная ошибка");
 const box=document.createElement("div");
 box.className="viewer-error";
 box.innerHTML="<strong>Не удалось выполнить действие</strong><p>"+esc(message)+"</p><p>Обновите страницу и попробуйте ещё раз.</p>";
 const host=$("#videoPlayer");
 if(host&&!host.hidden){host.append(box);}
 else{$("#modalItems").prepend(box);}
}
document.addEventListener("click",e=>{
 try{
  let b=closestFromEvent(e,".archive-folder");
  if(b){if(!window.confirm("Полный архив весит около 364 МБ. Скачать весь комплект сейчас?"))e.preventDefault();return;}
  b=closestFromEvent(e,"[data-pdf-prev]");
  if(b){e.preventDefault();if(pdfDoc&&pdfPage>1){pdfPage--;renderPdfPage().catch(showInteractionError);}return;}
  b=closestFromEvent(e,"[data-pdf-next]");
  if(b){e.preventDefault();if(pdfDoc&&pdfPage<pdfDoc.numPages){pdfPage++;renderPdfPage().catch(showInteractionError);}return;}
  b=closestFromEvent(e,"[data-pdf-zoom-in]");
  if(b){e.preventDefault();pdfScale=Math.min(2.5,pdfScale+0.15);renderPdfPage().catch(showInteractionError);return;}
  b=closestFromEvent(e,"[data-pdf-zoom-out]");
  if(b){e.preventDefault();pdfScale=Math.max(0.6,pdfScale-0.15);renderPdfPage().catch(showInteractionError);return;}
  b=closestFromEvent(e,"[data-root]");
  if(b){e.preventDefault();openRoot(Number(b.dataset.root),b);return;}
  b=closestFromEvent(e,"[data-folder]");
  if(b){e.preventDefault();openFolder(b.dataset.folder);return;}
  b=closestFromEvent(e,"[data-folder-back]");
  if(b){e.preventDefault();backFolder();return;}
  b=closestFromEvent(e,"[data-crumb]");
  if(b){
   e.preventDefault();
   const i=Number(b.dataset.crumb),rootIndex=Number($("#modal").dataset.root||0);
   const nodes=[ROOTS[rootIndex],...folderStack.slice(1),...(folderStack.length?[currentNode]:[])].filter(Boolean);
   currentNode=nodes[i]||ROOTS[rootIndex];
   folderStack=nodes.slice(0,i);
   folderRefs.clear();nextFolderId=0;renderCurrent();focusCurrent();return;
  }
  b=closestFromEvent(e,"[data-guide]");
  if(b){e.preventDefault();const x=item(b.dataset.guide);if(x)openGuide(x);return;}
  b=closestFromEvent(e,"[data-read]");
  if(b){e.preventDefault();const x=item(b.dataset.read);if(x)readDoc(x).catch(showInteractionError);return;}
  b=closestFromEvent(e,"[data-download]");
  if(b){e.preventDefault();const x=item(b.dataset.download);if(x)download(x);return;}
  b=closestFromEvent(e,"[data-view-back]");
  if(b){e.preventDefault();stopViewer();focusCurrent();return;}
 }catch(err){showInteractionError(err);}
});
$("#modalClose").addEventListener("click",e=>{e.preventDefault();backFolder();});
$("#sectionBackBottom").addEventListener("click",e=>{e.preventDefault();backFolder();});
$("#modal").addEventListener("click",e=>{if(e.target===$("#modal"))backFolder();});
document.addEventListener("keydown",e=>{
 if(e.key==="Escape"&&!$("#modal").hidden){
  e.preventDefault();
  if(!$("#videoPlayer").hidden){stopViewer();focusCurrent();}
  else backFolder();
 }
});
async function init(){try{const [cr,hr]=await Promise.all([fetch("catalog.json?v=20261211-repair2"),fetch("hierarchy.json?v=20261211-repair2")]);if(!cr.ok||!hr.ok)throw Error("Не удалось загрузить структуру");const c=await cr.json(),h=await hr.json();if(!Array.isArray(c.items)||!Array.isArray(h.roots)||h.roots.length!==3)throw Error("Неверная структура каталога");DATA=c.items;ROOTS=h.roots;FILES_BY_ID.clear();ROOTS.forEach(indexFiles);renderHome();}catch(e){$("#homeFolders").textContent="Не удалось загрузить материалы. Обновите страницу.";}}
init();
})();