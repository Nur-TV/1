/* Nur-TV shared Android TV / D-pad navigation.
   One navigation engine for all site pages; page-specific content stays independent. */
(function(){
  "use strict";

  const FOCUS_CLASS = "tv-remote-focus";
  const KEY_MAP = {
    ArrowUp:"up", ArrowDown:"down", ArrowLeft:"left", ArrowRight:"right",
    DPAD_UP:"up", DPAD_DOWN:"down", DPAD_LEFT:"left", DPAD_RIGHT:"right"
  };
  const CODE_MAP = {19:"up",20:"down",21:"left",22:"right"};
  const BASE_SELECTOR = [
    'a[href]:not([aria-disabled="true"])',
    'button:not(:disabled):not([aria-disabled="true"])',
    'summary',
    'input:not(:disabled):not([type="hidden"])',
    'select:not(:disabled)',
    'textarea:not(:disabled)',
    'video[controls]',
    '[tabindex]:not([tabindex="-1"])'
  ].join(",");

  let lastFocusOutsideModal = null;
  let modalWasOpen = false;
  let lastRemoteTarget = null;
  const virtualFocusMode = document.body.dataset.tvVirtualFocus === "android" && /Android/i.test(navigator.userAgent);

  if(virtualFocusMode){
    document.querySelectorAll("a[href],button,summary").forEach(element=>element.setAttribute("tabindex","-1"));
  }

  function direction(event){
    return KEY_MAP[event.key] || CODE_MAP[event.keyCode || event.which || 0] || null;
  }

  function isCenter(event){
    const code = event.keyCode || event.which || 0;
    return event.key === "Enter" || event.key === " " ||
      ["DPAD_CENTER","Select","OK"].includes(event.key) || code === 13 || code === 23 || code === 66;
  }

  function isVisible(element){
    if(!element || !element.isConnected) return false;
    if(element.closest('[hidden],[aria-hidden="true"],.hidden')) return false;
    const style = window.getComputedStyle(element);
    return style.display !== "none" && style.visibility !== "hidden" && element.getClientRects().length > 0;
  }

  function activeModal(){
    const candidates = document.querySelectorAll(
      '.viewer-backdrop.open,.modal.open,#modal:not([hidden]),.modal-backdrop:not([hidden]),[role="dialog"][aria-modal="true"]'
    );
    for(const element of candidates){
      if(isVisible(element)){
        return element.closest(".viewer-backdrop") || element.closest(".modal") || element;
      }
    }
    return null;
  }

  function activeScope(){
    return activeModal() || document.body;
  }

  function landmarks(scope){
    const selector = document.body.getAttribute("data-tv-landmarks");
    if(!selector) return [];
    try{
      return Array.from(scope.querySelectorAll(selector)).map(element=>{
        if(!element.hasAttribute("tabindex")) element.setAttribute("tabindex","-1");
        return element;
      });
    }catch(error){
      return [];
    }
  }

  function controls(scope){
    const list = Array.from(scope.querySelectorAll(BASE_SELECTOR));
    list.push(...landmarks(scope));
    const unique = [];
    const seen = new Set();
    for(const element of list){
      if(seen.has(element) || !isVisible(element) || element.disabled || element.getAttribute("aria-disabled") === "true") continue;
      seen.add(element);
      unique.push(element);
    }
    return unique;
  }

  function inViewport(element){
    const rect = element.getBoundingClientRect();
    return rect.bottom > 24 && rect.top < window.innerHeight - 24 &&
      rect.right > 0 && rect.left < window.innerWidth;
  }

  function focusTarget(element){
    if(!element || !isVisible(element)) return false;
    document.querySelectorAll("."+FOCUS_CLASS).forEach(item=>item.classList.remove(FOCUS_CLASS));
    lastRemoteTarget = element;
    if(virtualFocusMode && element.matches("a[href],button,summary")){
      element.classList.add(FOCUS_CLASS);
      try{ element.scrollIntoView({block:"nearest",inline:"nearest",behavior:"auto"}); }catch(error){ element.scrollIntoView(false); }
      return true;
    }
    try{ element.focus({preventScroll:true}); }
    catch(error){ try{ element.focus(); }catch(ignore){} }
    element.classList.add(FOCUS_CLASS);
    if(document.activeElement !== element && !element.hasAttribute("tabindex")){
      element.setAttribute("tabindex","-1");
      try{ element.focus(); }catch(ignore){}
    }
    if(window.requestAnimationFrame){
      requestAnimationFrame(()=>{
        if(!isVisible(element)) return;
        try{ element.scrollIntoView({block:"nearest",inline:"nearest",behavior:"auto"}); }
        catch(error){ element.scrollIntoView(false); }
      });
    }else{
      try{ element.scrollIntoView({block:"nearest",inline:"nearest"}); }
      catch(error){ element.scrollIntoView(false); }
    }
    return true;
  }

  function nearestScrollable(element, axis){
    let current = element;
    while(current && current !== document.body && current !== document.documentElement){
      const style = window.getComputedStyle(current);
      if(axis === "y"){
        if((style.overflowY === "auto" || style.overflowY === "scroll" || current.matches(".doc-content,.viewer-doc,.playlist-preview,.modal,.modal-panel,.viewer")) &&
           current.scrollHeight > current.clientHeight + 2) return current;
      }else{
        if((style.overflowX === "auto" || style.overflowX === "scroll") &&
           current.scrollWidth > current.clientWidth + 2) return current;
      }
      current = current.parentElement;
    }
    return null;
  }

  function scrollAtEdge(active, dir, scope){
    const vertical = dir === "up" || dir === "down";
    const scroller = nearestScrollable(active, vertical ? "y" : "x");
    const amount = vertical
      ? Math.max(70, Math.min(150, (scroller ? scroller.clientHeight : window.innerHeight) * 0.18))
      : Math.max(80, Math.min(150, (scroller ? scroller.clientWidth : window.innerWidth) * 0.18));
    if(scroller){
      if(vertical){
        const max = scroller.scrollHeight - scroller.clientHeight;
        const next = Math.max(0,Math.min(max,scroller.scrollTop + (dir === "down" ? amount : -amount)));
        if(Math.abs(next-scroller.scrollTop) > 1){
          scroller.scrollTop = next;
          return true;
        }
      }else{
        const max = scroller.scrollWidth - scroller.clientWidth;
        const next = Math.max(0,Math.min(max,scroller.scrollLeft + (dir === "right" ? amount : -amount)));
        if(Math.abs(next-scroller.scrollLeft) > 1){
          scroller.scrollLeft = next;
          return true;
        }
      }
      return scope !== document.body;
    }
    if(scope !== document.body) return true;
    if(vertical){
      const root = document.scrollingElement || document.documentElement;
      const max = root.scrollHeight - window.innerHeight;
      const next = Math.max(0,Math.min(max,root.scrollTop + (dir === "down" ? amount : -amount)));
      if(Math.abs(next-root.scrollTop) > 1){
        window.scrollTo(0,next);
        return true;
      }
      return false;
    }
    return false;
  }

  function geometricTarget(list, active, dir){
    const from = active.getBoundingClientRect();
    const cx = from.left + from.width/2;
    const cy = from.top + from.height/2;
    let target = null;
    let best = Infinity;
    for(const element of list){
      if(element === active) continue;
      const rect = element.getBoundingClientRect();
      const dx = rect.left + rect.width/2 - cx;
      const dy = rect.top + rect.height/2 - cy;
      const primary = dir === "right" ? dx : dir === "left" ? -dx : dir === "down" ? dy : -dy;
      if(primary <= 2) continue;
      const secondary = (dir === "left" || dir === "right") ? Math.abs(dy) : Math.abs(dx);
      const score = primary + secondary * 1.65;
      if(score < best){ best = score; target = element; }
    }
    return target;
  }

  function premiumNavigation(event, dir, scope, active){
    if(!document.body.classList.contains("section-open")) return false;

    const topBack = scope.querySelector("#modalClose");
    const bottomBack = scope.querySelector("#sectionBackBottom");
    const reader = scope.querySelector("#videoPlayer .doc-content");
    const copyButton = scope.querySelector("#videoPlayer .doc-toolbar button:not(:disabled)");
    const ordered = Array.from(scope.querySelectorAll(
      "#videoPlayer button:not(:disabled),#modalItems button:not(:disabled),#installNotice button:not(:disabled),#sectionBackBottom"
    )).filter(element=>isVisible(element) && !element.closest(".doc-content"));
    const vertical = dir === "up" || dir === "down";

    const move = element=>{
      event.preventDefault();
      if(element) focusTarget(element);
      return true;
    };

    if(reader && active === reader && vertical){
      const max = Math.max(0,reader.scrollHeight-reader.clientHeight);
      const atTop = reader.scrollTop <= 1;
      const atBottom = reader.scrollTop >= max-2;
      if(dir === "down" && !atBottom){
        event.preventDefault();
        reader.scrollTop = Math.min(max,reader.scrollTop+56);
        return true;
      }
      if(dir === "up" && !atTop){
        event.preventDefault();
        reader.scrollTop = Math.max(0,reader.scrollTop-56);
        return true;
      }
      if(dir === "up" && atTop) return move(copyButton || topBack);
      if(dir === "down" && atBottom){
        const nextAction = ordered.find(element=>element !== copyButton && element !== topBack && element !== bottomBack);
        return move(nextAction || copyButton || bottomBack);
      }
    }

    if(active === topBack && vertical){
      if(dir === "up") return move(null);
      return move(copyButton || ordered.find(element=>element !== bottomBack) || bottomBack);
    }

    if(active === copyButton && vertical){
      if(dir === "up") return move(topBack);
      if(reader) return move(reader);
      const index = ordered.indexOf(copyButton);
      if(index >= 0 && ordered[index+1]) return move(ordered[index+1]);
      return move(bottomBack);
    }

    if(active === bottomBack && dir === "down") return move(null);

    if(vertical){
      const index = ordered.indexOf(active);
      if(index >= 0){
        if(dir === "up" && index === 0) return move(reader || topBack);
        if(dir === "up" && reader && index === 1) return move(reader);
        const nextIndex = index + (dir === "down" ? 1 : -1);
        if(nextIndex >= 0 && nextIndex < ordered.length) return move(ordered[nextIndex]);
        return move(null);
      }
      if(active === reader) return false;
    }

    if((dir === "left" || dir === "right") && active && active.closest){
      const row = active.closest(".modal-row");
      if(row){
        const rowButtons = ordered.filter(element=>element.closest(".modal-row") === row);
        const index = rowButtons.indexOf(active);
        const next = rowButtons[index + (dir === "right" ? 1 : -1)];
        if(next) return move(next);
      }
    }
    return false;
  }

  function isTextEditing(active, dir){
    if(!active || !active.matches) return false;
    if(active.matches("textarea,select,[contenteditable='true'],video,audio,input[type='range']")) return true;
    if(active.matches("input") && (dir === "left" || dir === "right")) return true;
    return false;
  }

  function currentTarget(scope){
    const actual = document.activeElement;
    if(actual && actual !== document.body && scope.contains(actual) && isVisible(actual)) return actual;
    if(lastRemoteTarget && scope.contains(lastRemoteTarget) && isVisible(lastRemoteTarget)) return lastRemoteTarget;
    return actual;
  }

  function handleKey(event){
    const dir = direction(event);
    const scope = activeScope();
    const active = currentTarget(scope);
    if(active && active !== document.body && active.classList && isVisible(active)) active.classList.add(FOCUS_CLASS);

    if(!dir){
      if(isCenter(event) && active && active !== document.body &&
         active.matches && active.matches("a[href],button:not(:disabled),summary")){
        event.preventDefault();
        event.stopImmediatePropagation();
        active.click();
      }
      return;
    }

    if(isTextEditing(active,dir)) return;

    if(document.body.dataset.tvMode === "premium" && activeModal()){
      if(premiumNavigation(event,dir,scope,active)) return;
    }

    const list = controls(scope);
    if(!list.length) return;

    if(!list.includes(active)){
      const preferred = list.find(inViewport) || list[0];
      event.preventDefault();
      event.stopImmediatePropagation();
      focusTarget(preferred);
      return;
    }

    const target = geometricTarget(list,active,dir);
    if(target){
      event.preventDefault();
      event.stopImmediatePropagation();
      focusTarget(target);
      return;
    }

    const handled = scrollAtEdge(active,dir,scope);
    if(handled){
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }

  function updateFocusClass(event){
    if(virtualFocusMode) return;
    const old = document.querySelectorAll("."+FOCUS_CLASS);
    old.forEach(element=>element.classList.remove(FOCUS_CLASS));
    const target = event.target;
    if(target && target.matches && target.matches(
      'a[href],button,input,select,textarea,summary,video,[tabindex],h1,h2,h3,h4'
    )){ target.classList.add(FOCUS_CLASS); lastRemoteTarget = target; }
  }

  document.addEventListener("focusin",updateFocusClass,true);
  document.addEventListener("focusout",event=>{
    if(event.target && event.target.classList) event.target.classList.remove(FOCUS_CLASS);
  },true);
  document.addEventListener("keydown",handleKey,true);

  if(window.MutationObserver){
    const observer = new MutationObserver(()=>{
      const open = !!activeModal();
      if(open && !modalWasOpen){
        lastFocusOutsideModal = currentTarget(document.body);
        modalWasOpen = true;
      }else if(!open && modalWasOpen){
        modalWasOpen = false;
        const restore = lastFocusOutsideModal;
        lastFocusOutsideModal = null;
        if(restore && isVisible(restore)) focusTarget(restore);
      }
    });
    observer.observe(document.body,{subtree:true,attributes:true,attributeFilter:["class","hidden","aria-hidden","style"]});
  }

  const autofocusMode = document.body.getAttribute("data-tv-autofocus");
  const shouldAutofocus = autofocusMode === "first" ||
    (autofocusMode === "android-first" && /Android/i.test(navigator.userAgent));
  if(shouldAutofocus){
    const start = ()=>{
      if(activeModal()) return;
      const list = controls(document.body);
      if(list.length) focusTarget(list[0]);
    };
    if(document.readyState === "loading") document.addEventListener("DOMContentLoaded",start,{once:true});
    else start();
  }
})();