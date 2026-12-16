(() => {
  "use strict";

  const $ = selector => document.querySelector(selector);
  const $$ = selector => Array.from(document.querySelectorAll(selector));
  const PDF_JS_URL = "https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.min.js";
  const PDF_WORKER_URL = "https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.worker.min.js";
  const MAMMOTH_URL = "https://unpkg.com/mammoth@1.9.0/mammoth.browser.min.js";

  let ROOTS = [];
  let CATALOG = [];
  let currentNode = null;
  let folderStack = [];
  let activeRootIndex = -1;
  let lastTrigger = null;
  let folderRefs = new Map();
  let nextFolderId = 0;
  let filesById = new Map();
  let pdfDocument = null;
  let pdfRenderTask = null;
  let pdfPageObserver = null;
  let pdfRenderQueue = Promise.resolve();
  let pdfRenderedPages = new Set();
  let pdfPage = 1;
  let pdfZoom = 1;
  let viewerGeneration = 0;
  let pdfScriptPromise = null;
  let mammothScriptPromise = null;

  const ROOT_LABELS = ["1-й сервис", "2-й сервис", "3-я папка с бонусами"];
  const ROOT_DESCRIPTIONS = [
    "Видеоурок расположен первым. Посмотрите его, затем переходите к руководству и дополнительным материалам.",
    "Видео-пример расположен первым. Сначала посмотрите демонстрацию, затем изучите рекомендации и дополнительные материалы.",
    "AI-навигатор и тематическая библиотека промптов."
  ];

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, char => ({
      "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
    }[char]));
  }

  function fileUrl(file) {
    const path = String(file.path || "");
    return /^https?:\/\//i.test(path) ? path : new URL(path, location.href).href;
  }

  function formatSize(bytes) {
    const n = Number(bytes) || 0;
    if (n < 1024) return n + " Б";
    if (n < 1048576) return Math.round(n / 1024) + " КБ";
    return (n / 1048576).toFixed(1) + " МБ";
  }

  function countFiles(node) {
    if (!node) return 0;
    if (node.kind === "file") return 1;
    return (node.children || []).reduce((total, child) => total + countFiles(child), 0);
  }

  function countDirect(node) {
    return (node.children || []).length;
  }

  function countType(node, type) {
    if (!node) return 0;
    if (node.kind === "file") return node.type === type ? 1 : 0;
    return (node.children || []).reduce((total, child) => total + countType(child, type), 0);
  }

  function indexFiles(node) {
    if (!node) return;
    if (node.kind === "file") {
      filesById.set(String(node.id), node);
      return;
    }
    (node.children || []).forEach(indexFiles);
  }

  function getFile(id) {
    const source = filesById.get(String(id));
    const catalogItem = CATALOG.find(item => String(item.id) === String(id));
    return source && catalogItem ? { ...catalogItem, ...source } : source || catalogItem;
  }

  function setStatus(message, isError = false) {
    const status = $("#loadStatus");
    status.textContent = message;
    status.classList.toggle("error", isError);
    $("#retryLoad").hidden = !isError;
  }

  async function loadData() {
    setStatus("Загружаем структуру папок и список документов…");
    $$("#categoryGrid [data-root]").forEach(button => { button.disabled = true; });
    try {
      const version = "20261211-final-polish1";
      const [catalogResponse, hierarchyResponse] = await Promise.all([
        fetch("catalog.json?v=" + version, { cache: "no-cache" }),
        fetch("hierarchy.json?v=" + version, { cache: "no-cache" })
      ]);
      if (!catalogResponse.ok) throw new Error("Каталог: HTTP " + catalogResponse.status);
      if (!hierarchyResponse.ok) throw new Error("Структура папок: HTTP " + hierarchyResponse.status);
      const [catalog, hierarchy] = await Promise.all([
        catalogResponse.json(), hierarchyResponse.json()
      ]);
      if (!Array.isArray(catalog.items) || !Array.isArray(hierarchy.roots) || hierarchy.roots.length !== 3) {
        throw new Error("Файлы каталога имеют неверный формат.");
      }
      CATALOG = catalog.items;
      ROOTS = hierarchy.roots;
      filesById.clear();
      ROOTS.forEach(indexFiles);
      const total = ROOTS.reduce((sum, root) => sum + countFiles(root), 0);
      const videos = ROOTS.reduce((sum, root) => sum + countType(root, "MP4"), 0);
      if (total !== CATALOG.length + videos || !CATALOG.length) {
        throw new Error("Проверка комплекта не пройдена: число документов и видео не совпадает с каталогом.");
      }
      $$("#categoryGrid [data-root]").forEach(button => { button.disabled = false; });
      setStatus("Готово: 3 раздела, " + CATALOG.length + " документов и " + videos + " обучающих видео.");
    } catch (error) {
      setStatus("Не удалось загрузить каталог. " + (error.message || "Проверьте интернет и повторите попытку."), true);
    }
  }

  function focusElement(element) {
    if (!element || !element.isConnected) return;
    try { element.focus({ preventScroll: true }); }
    catch (_) { try { element.focus(); } catch (_) {} }
  }

  function focusCurrent() {
    const target = $("#modalItems").querySelector("[data-folder], [data-read]");
    if (target) focusElement(target);
    else focusElement($("#modalItems").querySelector("[data-folder-back]") || $("#modalClose"));
  }

  function focusViewer() {
    const host = $("#videoPlayer");
    const target = host.querySelector(".doc-toolbar button:not(:disabled)") || host.querySelector("[data-view-back]");
    if (target) focusElement(target);
  }

  function renderFolder() {
    if (!currentNode) return;
    const root = ROOTS[activeRootIndex];
    const chain = [...folderStack, currentNode];
    const breadcrumbs = chain.map((node, index) => {
      const label = index === 0 ? ROOT_LABELS[activeRootIndex] : node.name;
      return '<button type="button" data-crumb="' + index + '">' + esc(label) + '</button>';
    }).join('<span aria-hidden="true">/</span>');

    $("#modalTitle").textContent = folderStack.length ? currentNode.name : ROOT_LABELS[activeRootIndex];
    $("#modalDesc").textContent = folderStack.length
      ? (currentNode.description || "Выберите нужный материал в этом подразделе.")
      : ROOT_DESCRIPTIONS[activeRootIndex];
    $("#modalCount").textContent = countFiles(currentNode) + " материалов · " + countDirect(currentNode) + " элементов";
    $("#modalEyebrow").textContent = activeRootIndex === 2 ? "ТЕМАТИЧЕСКАЯ БИБЛИОТЕКА" : "МАТЕРИАЛЫ РАЗДЕЛА";
    $("#videoPlayer").hidden = true;
    $("#modalItems").hidden = false;

    folderRefs.clear();
    nextFolderId = 0;
    const children = [...(currentNode.children || [])];
    if (activeRootIndex === 2) {
      const natural = new Intl.Collator("ru", { numeric: true, sensitivity: "base" });
      children.sort((a, b) => {
        if (a.kind === "folder" && b.kind === "folder") return natural.compare(a.name, b.name);
        if (a.kind === "folder") return -1;
        if (b.kind === "folder") return 1;
        return 0;
      });
    }
    const rows = children.map(child => {
      if (child.kind === "folder") {
        const id = String(++nextFolderId);
        folderRefs.set(id, child);
        return '<article class="modal-row folder-row"><button type="button" class="folder-open" data-folder="' + id + '">' +
          '<span class="row-main"><span class="row-icon">▰</span><span class="row-copy"><strong>' + esc(child.name) +
          '</strong><small>' + countFiles(child) + ' файлов · ' + countDirect(child) + ' элементов</small></span></span>' +
          '<span class="folder-arrow" aria-hidden="true">›</span></button></article>';
      }
      const isVideo = child.type === "MP4";
      const icon = isVideo ? "▶" : child.type === "DOCX" ? "W" : "PDF";
      const actions = isVideo
        ? '<button type="button" class="open-btn" data-read="' + esc(child.id) + '">Смотреть видео</button>'
        : '<button type="button" class="guide-btn" data-guide="' + esc(child.id) + '">Как пользоваться</button><button type="button" class="open-btn" data-read="' + esc(child.id) + '">Открыть материал</button><button type="button" data-download="' + esc(child.id) + '">Скачать</button>';
      return '<article class="modal-row file-row"><div class="row-main"><span class="row-icon">' + icon +
        '</span><span class="row-copy"><strong>' + esc(child.title) + '</strong><small>' + esc(child.type) +
        ' · ' + formatSize(child.bytes) + '</small></span></div><div class="row-actions">' + actions + '</div></article>';
    }).join("");

    $("#modalItems").innerHTML =
      '<div class="tree-toolbar"><button type="button" class="tree-back" data-folder-back>← ' +
      (folderStack.length ? "Назад" : "К разделам") + '</button><div class="tree-breadcrumb">' + breadcrumbs + '</div></div>' +
      '<div class="tree-list">' + (rows || '<div class="empty-folder">В этой папке пока нет файлов.</div>') + '</div>';
    // Never inherit a stale scroll offset from the parent folder.
    $("#modalScroll").scrollTop = 0;
  }

  function closeArchiveConfirm() {
    $("#archiveConfirm").hidden = true;
    $("#archiveConfirm").setAttribute("aria-hidden", "true");
    const trigger = archiveTrigger;
    archiveTrigger = null;
    if (trigger && trigger.isConnected) focusElement(trigger);
  }

  function openRoot(index, trigger) {
    const root = ROOTS[index];
    if (!root) return;
    lastTrigger = trigger || document.activeElement;
    activeRootIndex = index;
    currentNode = root;
    folderStack = [];
    closeViewer();
    $("#modal").hidden = false;
    $("#modal").setAttribute("aria-hidden", "false");
    document.body.classList.add("section-open");
    renderFolder();
    focusCurrent();
  }

  function openFolder(id) {
    const folder = folderRefs.get(String(id));
    if (!folder) return;
    closeViewer();
    folderStack.push(currentNode);
    currentNode = folder;
    renderFolder();
    focusCurrent();
  }

  function closeViewer() {
    viewerGeneration++;
    if (pdfPageObserver) {
      try { pdfPageObserver.disconnect(); } catch (_) {}
      pdfPageObserver = null;
    }
    pdfRenderQueue = Promise.resolve();
    pdfRenderedPages.clear();
    if (pdfRenderTask) {
      try { pdfRenderTask.cancel(); } catch (_) {}
      pdfRenderTask = null;
    }
    if (pdfDocument) {
      try { pdfDocument.destroy(); } catch (_) {}
      pdfDocument = null;
    }
    const video = $("#videoPlayer").querySelector("video");
    if (video) {
      try { video.pause(); } catch (_) {}
      video.removeAttribute("src");
      try { video.load(); } catch (_) {}
    }
    $("#videoPlayer").replaceChildren();
    $("#videoPlayer").hidden = true;
    $("#modalItems").hidden = false;
  }

  function closeModal() {
    closeViewer();
    $("#modal").hidden = true;
    $("#modal").setAttribute("aria-hidden", "true");
    document.body.classList.remove("section-open");
    const trigger = lastTrigger;
    lastTrigger = null;
    if (trigger && trigger.isConnected) {
      focusElement(trigger);
      try { trigger.scrollIntoView({ block: "center", behavior: "auto" }); } catch (_) {}
    }
    currentNode = null;
    folderStack = [];
    activeRootIndex = -1;
  }

  function goBack() {
    if (!$("#videoPlayer").hidden) {
      closeViewer();
      focusCurrent();
      return;
    }
    if (folderStack.length) {
      currentNode = folderStack.pop();
      renderFolder();
      focusCurrent();
      return;
    }
    closeModal();
  }

  function viewerToolbar(file) {
    return '<div class="viewer-toolbar"><div><h3 class="viewer-title">' + esc(file.title) +
      '</h3><div class="viewer-meta">' + esc(file.type) + ' · ' + formatSize(file.bytes) +
      '</div></div><div class="viewer-toolbar-actions doc-toolbar">' +
      (file.type !== "MP4" ? '<button type="button" data-download="' + esc(file.id) + '">Скачать оригинал ↓</button>' : '') +
      (file.type === "MP4" ? '<button type="button" data-video-toggle aria-label="Воспроизвести или поставить на паузу">▶ Воспроизвести</button><button type="button" data-video-seek="-10" aria-label="Перемотать назад на 10 секунд">↶ 10 сек.</button><button type="button" data-video-seek="10" aria-label="Перемотать вперёд на 10 секунд">10 сек. ↷</button><button type="button" data-video-fullscreen aria-label="Полный экран">⛶ Полный экран</button>' : '') +
      '<button type="button" data-view-back>← К папке</button></div></div>';
  }

  function showViewerError(message, file) {
    const host = $("#videoPlayer");
    const link = file && file.type !== "MP4" ? '<p><a class="viewer-download" href="' + esc(fileUrl(file)) + '" download>Скачать оригинал</a></p>' : "";
    const box = document.createElement("div");
    box.className = "viewer-error";
    if (file && file.type === "MP4") message = "Не удалось загрузить видео. Проверьте подключение к интернету, при необходимости включите VPN и попробуйте открыть ролик ещё раз.";
    const nativePdf = file && file.type === "PDF"
      ? '<iframe class="pdf-fallback" title="Просмотр PDF" src="' + esc(fileUrl(file)) + '#toolbar=1&navpanes=0"></iframe>'
      : "";
    box.innerHTML = "<strong>Не удалось открыть встроенный просмотр</strong><p>" + esc(message) +
      "</p><p>Попробуйте встроенный просмотр браузера или скачайте оригинал.</p>" + nativePdf + link;
    host.append(box);
  }

  function loadExternalScript(url, globalName, currentPromise) {
    if (window[globalName]) return Promise.resolve(window[globalName]);
    if (currentPromise) return currentPromise;
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        script.remove();
        reject(new Error("Внешняя библиотека не ответила за 12 секунд."));
      }, 12000);
      script.src = url;
      script.async = true;
      script.onload = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (window[globalName]) resolve(window[globalName]);
        else reject(new Error("Библиотека загрузилась, но не запустилась."));
      };
      script.onerror = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(new Error("Не удалось загрузить библиотеку просмотра."));
      };
      document.head.appendChild(script);
    });
  }

  function loadPdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (!pdfScriptPromise) {
      pdfScriptPromise = loadExternalScript(PDF_JS_URL, "pdfjsLib", null).then(lib => {
        lib.GlobalWorkerOptions.workerSrc = PDF_WORKER_URL;
        return lib;
      }).catch(error => {
        pdfScriptPromise = null;
        throw error;
      });
    }
    return pdfScriptPromise;
  }

  function loadMammoth() {
    if (window.mammoth) return Promise.resolve(window.mammoth);
    if (!mammothScriptPromise) {
      mammothScriptPromise = loadExternalScript(MAMMOTH_URL, "mammoth", null).catch(error => {
        mammothScriptPromise = null;
        throw error;
      });
    }
    return mammothScriptPromise;
  }

  async function renderPdfPage(pageNumber, generation, force = false) {
    if (!pdfDocument || generation !== viewerGeneration) return;
    if (pdfRenderedPages.has(pageNumber) && !force) return;
    const page = await pdfDocument.getPage(pageNumber);
    if (generation !== viewerGeneration) return;
    const item = $("#pdf-page-" + pageNumber);
    const wrap = $("#pdfCanvasWrap");
    if (!item || !wrap) return;
    let canvas = item.querySelector("canvas");
    if (!canvas) {
      canvas = document.createElement("canvas");
      item.appendChild(canvas);
    }
    const baseViewport = page.getViewport({ scale: 1 });
    const fit = Math.min(1.35, Math.max(0.45, (wrap.clientWidth - 28) / baseViewport.width));
    const viewport = page.getViewport({ scale: fit * pdfZoom });
    item.style.minHeight = Math.ceil(viewport.height + 45) + "px";
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.floor(viewport.width * ratio);
    canvas.height = Math.floor(viewport.height * ratio);
    canvas.style.width = viewport.width + "px";
    canvas.style.height = viewport.height + "px";
    canvas.style.maxWidth = "100%";
    const context = canvas.getContext("2d", { alpha: false });
    pdfRenderTask = page.render({
      canvasContext: context,
      viewport,
      transform: ratio !== 1 ? [ratio, 0, 0, ratio, 0, 0] : null
    });
    try {
      await pdfRenderTask.promise;
      await addPdfLinks(page, viewport, canvas, item);
      pdfRenderedPages.add(pageNumber);
    } catch (error) {
      if (!error || error.name !== "RenderingCancelledException") throw error;
    } finally {
      pdfRenderTask = null;
    }
    if (generation !== viewerGeneration || !pdfDocument) return;
    item.classList.add("pdf-page-ready");
  }


  async function addPdfLinks(page, viewport, canvas, item) {
    try {
      const annotations = await page.getAnnotations({ intent: "display" });
      const links = annotations.filter(a => a && a.subtype === "Link" && (a.url || (a.action && a.action.url)));
      if (!links.length) return;
      const previous = item.querySelector(".pdf-annotation-layer");
      if (previous) previous.remove();
      item.style.position = "relative";
      const layer = document.createElement("div");
      layer.className = "pdf-annotation-layer";
      Object.assign(layer.style, {
        position: "absolute", left: canvas.offsetLeft + "px", top: canvas.offsetTop + "px",
        width: viewport.width + "px", height: viewport.height + "px",
        pointerEvents: "none", zIndex: "3"
      });
      links.forEach(annotation => {
        const href = annotation.url || (annotation.action && annotation.action.url);
        if (!/^https?:\/\//i.test(href) && !/^mailto:/i.test(href)) return;
        const rect = viewport.convertToViewportRectangle(annotation.rect);
        const left = Math.min(rect[0], rect[2]), top = Math.min(rect[1], rect[3]);
        const anchor = document.createElement("a");
        anchor.href = href;
        anchor.target = "_blank";
        anchor.rel = "noopener noreferrer";
        anchor.title = "Открыть ссылку из документа";
        Object.assign(anchor.style, {
          position: "absolute", left: left + "px", top: top + "px",
          width: Math.abs(rect[2] - rect[0]) + "px",
          height: Math.abs(rect[3] - rect[1]) + "px",
          pointerEvents: "auto", display: "block", background: "transparent"
        });
        layer.appendChild(anchor);
      });
      if (layer.childElementCount) item.appendChild(layer);
    } catch (_) {}
  }

  function queuePdfPage(pageNumber, generation, force = false) {
    pdfRenderQueue = pdfRenderQueue
      .then(() => renderPdfPage(pageNumber, generation, force))
      .catch(error => {
        if (generation === viewerGeneration) showActionError(error);
      });
    return pdfRenderQueue;
  }

  async function openPdf(file, generation) {
    const host = $("#videoPlayer");
    host.insertAdjacentHTML("beforeend", '<div class="viewer-loading" id="viewerLoading">Подготавливаем непрерывный просмотр PDF…</div>');
    try {
      const pdfjs = await loadPdfJs();
      if (generation !== viewerGeneration) return;
      pdfDocument = await pdfjs.getDocument({ url: fileUrl(file) }).promise;
      if (generation !== viewerGeneration) {
        try { pdfDocument.destroy(); } catch (_) {}
        pdfDocument = null;
        return;
      }
      pdfPage = 1;
      pdfZoom = 1;
      pdfRenderedPages.clear();
      const totalPages = pdfDocument.numPages;
      const loading = $("#viewerLoading");
      if (!loading) return;
      loading.outerHTML =
        '<div class="pdf-viewer"><div class="pdf-controls">' +
        '<span id="pdfPageInfo">Страница 1 / ' + totalPages + '</span>' +
        '<button type="button" data-pdf-zoom-out aria-label="Уменьшить масштаб">−</button>' +
        '<span id="pdfZoomInfo">По ширине</span>' +
        '<button type="button" data-pdf-zoom-in aria-label="Увеличить масштаб">+</button>' +
        '<span class="pdf-scroll-hint">Листайте вниз — все страницы подряд</span></div>' +
        '<div class="pdf-pages" id="pdfCanvasWrap" aria-label="Все страницы PDF">' +
        Array.from({length: totalPages}, (_, index) =>
          '<section class="pdf-page" id="pdf-page-' + (index + 1) + '" data-pdf-page="' + (index + 1) + '">' +
          '<div class="pdf-page-label">Страница ' + (index + 1) + '</div></section>'
        ).join("") + '</div></div>';

      const wrap = $("#pdfCanvasWrap");
      if ("IntersectionObserver" in window) {
        pdfPageObserver = new IntersectionObserver(entries => {
          entries.forEach(entry => {
            const pageNumber = Number(entry.target.dataset.pdfPage);
            if (!Number.isInteger(pageNumber)) return;
            if (!entry.isIntersecting) {
              if (pdfRenderedPages.has(pageNumber)) {
                const item = entry.target;
                item.style.minHeight = item.offsetHeight + "px";
                const canvas = item.querySelector("canvas");
                if (canvas) canvas.remove();
                item.classList.remove("pdf-page-ready");
                pdfRenderedPages.delete(pageNumber);
              }
              return;
            }
            pdfPage = pageNumber;
            $("#pdfPageInfo").textContent = "Страница " + pageNumber + " / " + totalPages;
            queuePdfPage(pageNumber, generation);
          });
        }, { root: $("#modalScroll"), rootMargin: "900px 0px", threshold: 0.01 });
        wrap.querySelectorAll("[data-pdf-page]").forEach(item => pdfPageObserver.observe(item));
      } else {
        for (let pageNumber = 1; pageNumber <= totalPages; pageNumber++) {
          await queuePdfPage(pageNumber, generation);
          if (generation !== viewerGeneration) return;
        }
      }
      queuePdfPage(1, generation);
    } catch (error) {
      if (generation !== viewerGeneration) return;
      const loading = $("#viewerLoading");
      if (loading) loading.remove();
      showViewerError(error.message + " На этом устройстве можно открыть или скачать оригинальный PDF.", file);
    }
  }

  async function refreshPdfZoom() {
    if (!pdfDocument) return;
    const generation = viewerGeneration;
    const rendered = Array.from(pdfRenderedPages);
    pdfRenderedPages.clear();
    for (const pageNumber of rendered) {
      await queuePdfPage(pageNumber, generation, true);
      if (generation !== viewerGeneration) return;
    }
    $("#pdfZoomInfo").textContent = Math.round(pdfZoom * 100) + "%";
  }

  async function openDocx(file, generation) {
    const host = $("#videoPlayer");
    host.insertAdjacentHTML("beforeend", '<div class="viewer-loading" id="viewerLoading">Подготавливаем просмотр Word…</div>');
    try {
      const mammoth = await loadMammoth();
      if (generation !== viewerGeneration) return;
      const response = await fetch(fileUrl(file));
      if (!response.ok) throw new Error("Файл Word: HTTP " + response.status);
      const buffer = await response.arrayBuffer();
      if (generation !== viewerGeneration) return;
      const result = await mammoth.convertToHtml({ arrayBuffer: buffer });
      if (generation !== viewerGeneration) return;
      const box = document.createElement("article");
      box.className = "doc-content";
      box.tabIndex = 0;
      box.setAttribute("role", "region");
      box.setAttribute("aria-label", "Текст документа Word");
      box.innerHTML = result.value || "<p>В документе нет текстового содержимого.</p>";
      box.querySelectorAll("a[href]").forEach(link => {
        const href = link.getAttribute("href") || "";
        if (/^(https?:\\/\\/|mailto:)/i.test(href)) {
          link.target = "_blank";
          link.rel = "noopener noreferrer";
        } else {
          link.removeAttribute("href");
        }
      });
      const loading = $("#viewerLoading");
      if (loading) loading.replaceWith(box);
      focusViewer();
    } catch (error) {
      if (generation !== viewerGeneration) return;
      const loading = $("#viewerLoading");
      if (loading) loading.remove();
      showViewerError(error.message + " Можно скачать DOCX и открыть его в Word или совместимом редакторе.", file);
    }
  }

  function openFile(file) {
    if (!file) return;
    closeViewer();
    const generation = viewerGeneration;
    $("#modalItems").hidden = true;
    $("#videoPlayer").hidden = false;
    $("#videoPlayer").innerHTML = viewerToolbar(file);
    $("#modalScroll").scrollTop = 0;
    focusViewer();

    if (file.type === "MP4") {
      const video = document.createElement("video");
      video.className = "video-frame";
      video.controls = true;
      video.playsInline = true;
      video.preload = "metadata";
      video.setAttribute("controlslist", "nodownload");
      video.disablePictureInPicture = true;
      video.tabIndex = 0;
      video.setAttribute("aria-label", file.title);
      video.src = fileUrl(file);
      const playButton = $("#videoPlayer").querySelector("[data-video-toggle]");
      video.addEventListener("play", () => { if (playButton) playButton.textContent = "Ⅱ Пауза"; });
      video.addEventListener("pause", () => { if (playButton) playButton.textContent = "▶ Воспроизвести"; });
      video.addEventListener("ended", () => { if (playButton) playButton.textContent = "↻ Повторить"; });
      video.addEventListener("error", () => {
        if (generation === viewerGeneration) showViewerError("Браузер не смог воспроизвести видео. Скачайте оригинал и откройте его в видеоплеере.", file);
      }, { once: true });
      $("#videoPlayer").append(video);
      focusViewer();
      return;
    }
    if (file.type === "PDF") {
      openPdf(file, generation);
      return;
    }
    if (file.type === "DOCX") {
      openDocx(file, generation);
      return;
    }
    showViewerError("Этот формат можно скачать, но встроенный просмотр для него не предусмотрен.", file);
  }

  function showGuide(file) {
    if (!file) return;
    closeViewer();
    $("#modalItems").hidden = true;
    $("#videoPlayer").hidden = false;
    const section = file.section || "выбранной темы";
    const guide = document.createElement("section");
    guide.className = "guide-sheet doc-content";
    guide.tabIndex = 0;
    guide.setAttribute("role", "region");
    guide.setAttribute("aria-label", "Краткое руководство по материалу");
    guide.innerHTML =
      '<div class="eyebrow">КРАТКОЕ РУКОВОДСТВО</div><h3>' + esc(file.title) + '</h3>' +
      '<p>Материал относится к теме «' + esc(section) + '». Сначала изучите оригинальный документ, затем адаптируйте примеры под свою задачу.</p>' +
      '<h4>КАК РАБОТАТЬ С МАТЕРИАЛОМ</h4><ol>' +
      '<li>Откройте оригинальный документ и просмотрите его структуру и примеры.</li>' +
      '<li>Определите задачу и выберите подходящий раздел или шаблон.</li>' +
      '<li>Замените примеры на информацию своего проекта. Не передавайте AI-сервисам пароли, платёжные данные и конфиденциальную информацию.</li>' +
      '<li>Скопируйте подходящий запрос в выбранный AI-сервис.</li>' +
      '<li>Проверьте результат, уточните запрос и повторите при необходимости.</li></ol>' +
      '<div class="guide-note">Оригинальный документ доступен отдельно через кнопку «Открыть материал» и для скачивания.</div>';
    $("#videoPlayer").innerHTML = viewerToolbar(file);
    $("#videoPlayer").append(guide);
    $("#modalScroll").scrollTop = 0;
    focusViewer();
  }

  function downloadFile(file) {
    if (!file) return;
    const anchor = document.createElement("a");
    anchor.href = fileUrl(file);
    anchor.download = String(file.path || "").split("/").pop() || "download";
    anchor.rel = "noopener";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  }

  function elementFromEvent(event, selector) {
    const target = event.target instanceof Element ? event.target : event.target && event.target.parentElement;
    return target && target.closest ? target.closest(selector) : null;
  }

  function showActionError(error) {
    if ($("#modal").hidden) {
      setStatus(error && error.message ? error.message : String(error), true);
      return;
    }
    if (!$("#videoPlayer").hidden) {
      showViewerError(error && error.message ? error.message : String(error));
    } else {
      const box = document.createElement("div");
      box.className = "viewer-error";
      box.textContent = error && error.message ? error.message : String(error);
      $("#modalItems").prepend(box);
    }
  }

  document.addEventListener("click", event => {
    try {
      let button = elementFromEvent(event, "[data-root]");
      if (button) {
        event.preventDefault();
        if (button.disabled) return;
        openRoot(Number(button.dataset.root), button);
        return;
      }

      button = elementFromEvent(event, "[data-folder]");
      if (button) {
        event.preventDefault();
        openFolder(button.dataset.folder);
        return;
      }

      button = elementFromEvent(event, "[data-folder-back]");
      if (button) { event.preventDefault(); goBack(); return; }

      button = elementFromEvent(event, "[data-crumb]");
      if (button) {
        event.preventDefault();
        const index = Number(button.dataset.crumb);
        const chain = [...folderStack, currentNode];
        if (!Number.isInteger(index) || !chain[index]) return;
        currentNode = chain[index];
        folderStack = chain.slice(0, index);
        renderFolder();
        focusCurrent();
        return;
      }

      button = elementFromEvent(event, "[data-guide]");
      if (button) { event.preventDefault(); showGuide(getFile(button.dataset.guide)); return; }

      button = elementFromEvent(event, "[data-read]");
      if (button) { event.preventDefault(); openFile(getFile(button.dataset.read)); return; }

      button = elementFromEvent(event, "[data-download]");
      if (button) { event.preventDefault(); downloadFile(getFile(button.dataset.download)); return; }

      button = elementFromEvent(event, "[data-video-toggle]");
      if (button) {
        event.preventDefault();
        const video = $("#videoPlayer").querySelector("video");
        if (video) {
          if (video.paused || video.ended) {
            if (video.ended) video.currentTime = 0;
            const play = video.play();
            if (play && play.catch) play.catch(showActionError);
          } else {
            video.pause();
          }
          focusElement(button);
        }
        return;
      }

      button = elementFromEvent(event, "[data-video-seek]");
      if (button) {
        event.preventDefault();
        const video = $("#videoPlayer").querySelector("video");
        if (video && Number.isFinite(video.duration)) {
          const delta = Number(button.dataset.videoSeek) || 0;
          video.currentTime = Math.max(0, Math.min(video.duration, video.currentTime + delta));
          focusElement(button);
        }
        return;
      }

      button = elementFromEvent(event, "[data-video-fullscreen]");
      if (button) {
        event.preventDefault();
        const video = $("#videoPlayer").querySelector("video");
        if (video) {
          if (document.fullscreenElement) {
            document.exitFullscreen().catch(showActionError);
          } else if (video.requestFullscreen) {
            video.requestFullscreen().catch(showActionError);
          } else if (video.webkitEnterFullscreen) {
            video.webkitEnterFullscreen();
          }
          focusElement(button);
        }
        return;
      }

      button = elementFromEvent(event, "[data-view-back]");
      if (button) { event.preventDefault(); closeViewer(); focusCurrent(); return; }

      button = elementFromEvent(event, "[data-pdf-zoom-in]");
      if (button) {
        event.preventDefault();
        pdfZoom = Math.min(2.4, pdfZoom + 0.15);
        refreshPdfZoom().catch(showActionError);
        return;
      }

      button = elementFromEvent(event, "[data-pdf-zoom-out]");
      if (button) {
        event.preventDefault();
        pdfZoom = Math.max(0.55, pdfZoom - 0.15);
        refreshPdfZoom().catch(showActionError);
        return;
      }

      button = elementFromEvent(event, "#modalClose, #sectionBackBottom");
      if (button) { event.preventDefault(); goBack(); return; }
    } catch (error) {
      showActionError(error);
    }
  });

  $("#modal").addEventListener("click", event => {
    if (event.target === $("#modal")) {
      if (!$("#videoPlayer").hidden) { closeViewer(); focusCurrent(); }
      else if (folderStack.length) goBack();
      else closeModal();
    }
  });

  document.addEventListener("keydown", event => {
    if (event.key !== "Escape") return;
    if (!$("#modal").hidden) {
      event.preventDefault();
      goBack();
    }
  });

  $("#retryLoad").addEventListener("click", loadData);
  loadData();
})();
