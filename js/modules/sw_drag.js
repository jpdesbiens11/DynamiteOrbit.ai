/* DynamiteOrbit.ai — Logiciel : a window that floats over the page moves by its title bar, as any window does (JP, 25 novembre 2026 : « la
   fenêtre de charge et équilibrage ne peut être déplacée avec la souris »). One helper for the monitoring and the charge windows : the bar
   takes the pointer (not its buttons), the window stays inside the page, and its place is kept by the browser under `key`. */

const kept = (key) => { try { const p = JSON.parse(localStorage.getItem(key) || "null"); return p && Number.isFinite(p.x) && Number.isFinite(p.y) ? p : null; } catch (e) { return null; } };
/** win : the window ; bar : what one takes it by ; key : where its place is kept. → { place(p), restore(fallback) } */
export function dragWindow(win, bar, key) {
  const place = (p) => { const w = win.offsetWidth || 400; win.style.left = `${Math.max(0, Math.min(window.innerWidth - Math.min(w, 120), p.x))}px`; win.style.top = `${Math.max(0, Math.min(window.innerHeight - 40, p.y))}px`; };
  bar.style.cursor = "move";
  bar.addEventListener("pointerdown", (e) => { if (e.button !== 0 || win.classList.contains("docked") || e.target.closest("button, input, select, a")) return; e.preventDefault();
    const r = win.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top; bar.setPointerCapture(e.pointerId);
    const move = (m) => place({ x: m.clientX - dx, y: m.clientY - dy });
    const up = () => { bar.removeEventListener("pointermove", move); bar.removeEventListener("pointerup", up); bar.removeEventListener("pointercancel", up); try { localStorage.setItem(key, JSON.stringify({ x: win.offsetLeft, y: win.offsetTop })); } catch (err) { /* the place holds until the page is left */ } };
    bar.addEventListener("pointermove", move); bar.addEventListener("pointerup", up); bar.addEventListener("pointercancel", up); });
  return { place, restore: (fallback) => place(kept(key) || fallback) };
}

/* DOCKED over a side pane (JP, 26 novembre 2026 : the monitoring in the right pane when it is open, the other window in the left pane — both with
   a × in the top-right corner to close them and see the panes again) : the window covers the pane exactly — it follows the pane when
   its border is dragged or the page resized —, and closing it shows the pane again, untouched underneath (the pane is never emptied : a screen
   that redraws its panel loses nothing). A pane hidden or too narrow : the window floats, as before. What it follows : a docked tool window. */
const paneOf = (side) => [...document.querySelectorAll(`.studio aside.side${side === "right" ? ".right" : ":not(.right)"}`)].find((a) => a.offsetWidth > 200 && a.offsetHeight > 200) || null;
/** → { on() : true when docked, off() } */
/* a pane the person HID (JP, 28 novembre 2026 : « remettre une marge droite où charge et équilibrage sont incrustés lorsque ce volet est ouvert ») : the
   window opens it again, by the button of its border (core/panes.js : the same state as a click), and folds it back when it closes */
const hiddenPane = (side) => { const s = [...document.querySelectorAll(`.studio.${side}-off`)].find((x) => x.querySelector(`:scope > aside.side${side === "right" ? ".right" : ":not(.right)"}`)); return s ? { studio: s, btn: s.querySelector(`:scope > .split.${side} .split-btn`) } : null; };
/* SHARED (JP, 28 novembre 2026 : « le volet de droite n'est pas visible avec les paramètres de simulation ») : docked with `share`, the window takes
   the TOP of the pane only — `share` of its height, kept by the browser under `dw.sw.dock.share` — and the pane's own content goes on below it, with
   its own scroll : a bar under the window moves the line between them (a drag, or ↑ ↓ on the bar), as the border of a pane does. */
const SHARE_KEY = "dw.sw.dock.share";
const keptShare = (dflt) => { try { const x = Number(localStorage.getItem(SHARE_KEY)); return x >= 0.2 && x <= 0.85 ? x : dflt; } catch (e) { return dflt; } };
export function dockOver(win, side, { share = 0 } = {}) {
  let pane = null, ro = null, opened = null, part = share ? keptShare(share) : 1, grip = null;
  const fit = () => { if (!pane || !pane.isConnected) return; const r = pane.getBoundingClientRect(), h = part < 1 ? Math.round(r.height * part) : r.height;
    Object.assign(win.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${h}px` });
    if (part < 1) { pane.style.paddingTop = `${h + 10}px`; if (grip) Object.assign(grip.style, { left: `${r.left}px`, top: `${r.top + h}px`, width: `${r.width}px` }); } };
  const setPart = (x) => { part = Math.min(0.85, Math.max(0.2, x)); try { localStorage.setItem(SHARE_KEY, String(part)); } catch (e) { /* kept for this visit only */ } fit(); if (grip) grip.setAttribute("aria-valuenow", String(Math.round(part * 100))); };
  const makeGrip = () => { const g = document.createElement("div"); g.className = "swm-share"; g.dataset.swDockShare = ""; g.tabIndex = 0; g.setAttribute("role", "separator"); g.setAttribute("aria-orientation", "horizontal");
    g.setAttribute("aria-label", "Partage du volet : la fenêtre en haut, le volet dessous — glisser, ou ↑ ↓"); g.setAttribute("aria-valuemin", "20"); g.setAttribute("aria-valuemax", "85"); g.setAttribute("aria-valuenow", String(Math.round(part * 100))); g.title = "Glisser pour partager le volet entre la fenêtre et ce qu'il montre dessous";
    g.addEventListener("pointerdown", (e) => { if (e.button !== 0 || !pane) return; e.preventDefault(); g.setPointerCapture(e.pointerId); const r = pane.getBoundingClientRect();
      const move = (m) => setPart((m.clientY - r.top) / r.height), up = () => { g.removeEventListener("pointermove", move); g.removeEventListener("pointerup", up); g.removeEventListener("pointercancel", up); };
      g.addEventListener("pointermove", move); g.addEventListener("pointerup", up); g.addEventListener("pointercancel", up); });
    g.addEventListener("keydown", (e) => { if (e.key === "ArrowUp" || e.key === "ArrowDown") { e.preventDefault(); e.stopPropagation(); setPart(part + (e.key === "ArrowUp" ? -0.05 : 0.05)); } });
    document.body.append(g); return g; };
  return {
    on() { pane = paneOf(side);
      if (!pane) { const h = hiddenPane(side); if (h && h.btn) { h.btn.click(); opened = h; pane = h.studio.querySelector(`:scope > aside.side${side === "right" ? ".right" : ":not(.right)"}`); } }
      if (!pane) return false; win.classList.add("docked", `docked-${side}`); win.classList.toggle("shared", part < 1); if (part < 1 && !grip) grip = makeGrip(); fit(); ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(fit) : null; if (ro) ro.observe(pane); window.addEventListener("resize", fit); return true; },
    off() { if (ro) ro.disconnect(); ro = null; window.removeEventListener("resize", fit); if (grip) { grip.remove(); grip = null; }
      if (pane) { win.classList.remove("docked", `docked-${side}`, "shared"); for (const k of ["width", "height"]) win.style[k] = ""; pane.style.paddingTop = ""; } pane = null;
      if (opened && opened.studio.isConnected && !opened.studio.classList.contains(`${side}-off`) && opened.btn) opened.btn.click(); opened = null; },      // hidden before : hidden again
    get docked() { return !!pane; },
  };
}
