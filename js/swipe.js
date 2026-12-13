// Riga che scorre di lato e scopre il cestino (proposta del mattino, P7). Il cestino si conferma con un tocco.
// Tastiera (R09): Canc, Backspace o freccia sinistra scoprono il cestino e ci portano il focus; Esc o freccia destra lo richiudono.
// Struttura: <li><button class="trash">…</button><div class="slide" tabindex="0">…</div></li>

const OPEN = -88, SNAP = -44;

export function swipeRow(li, { onDelete }) {
  const slide = li.querySelector(".slide"), trash = li.querySelector(".trash");
  let x0 = null, dx = 0, base = 0, moved = false;
  const set = (x, drag) => { slide.style.transform = x ? `translateX(${x}px)` : ""; slide.classList.toggle("dragging", !!drag); };
  const open = focus => { base = OPEN; set(OPEN); trash.tabIndex = 0; li.dataset.open = "1"; if (focus) trash.focus({ preventScroll: true }); };
  const close = () => { base = 0; set(0); trash.tabIndex = -1; delete li.dataset.open; };
  trash.tabIndex = -1;
  close();

  slide.addEventListener("pointerdown", e => { x0 = e.clientX; dx = 0; moved = false; slide.setPointerCapture?.(e.pointerId); });
  slide.addEventListener("pointermove", e => {
    if (x0 == null) return;
    dx = e.clientX - x0;
    if (Math.abs(dx) > 6) moved = true;
    if (moved) set(Math.max(OPEN - 24, Math.min(0, base + dx)), true);
  });
  const end = () => {
    if (x0 == null) return;
    x0 = null;
    if (!moved) { if (li.dataset.open) close(); return; }
    (base + dx < SNAP) ? open(false) : close();
  };
  slide.addEventListener("pointerup", end);
  slide.addEventListener("pointercancel", end);
  slide.addEventListener("keydown", e => {
    if (["Delete", "Backspace", "ArrowLeft"].includes(e.key)) { e.preventDefault(); open(true); }
    else if (["Escape", "ArrowRight"].includes(e.key) && li.dataset.open) { e.preventDefault(); e.stopPropagation(); close(); }
  });
  trash.addEventListener("keydown", e => { if (e.key === "Escape" || e.key === "ArrowRight") { e.preventDefault(); e.stopPropagation(); close(); slide.focus(); } });
  trash.addEventListener("click", e => { e.preventDefault(); onDelete(); });
  return { open, close };
}
