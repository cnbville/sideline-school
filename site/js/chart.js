/* Small charts: bars lying down, columns standing up, and one line with a marker. One series, one color; the numbers are written out. */
(function () {
"use strict";
const { $, $$, esc, md } = window.UI;
const minus = s => String(s).replace(/^-/, "\u2212"), f = x => Math.round(x * 100) / 100;

// block from a lesson: { title, unit, rows: [{ label, v, note }] }
function bars(b) {
  const V = b.rows.map(r => r.v), lo = Math.min(0, ...V), hi = Math.max(0, ...V), span = (hi - lo) || 1, unit = b.unit || "", per = /^%/.test(unit), at = x => (x - lo) / span * 100, dec = Math.min(3, Math.max(...V.map(v => (String(v).split(".")[1] || "").length))), base = at(0);
  return `<div class="hb"><p class="hb-h"><b>${md(b.title)}</b>${unit ? `<small>${esc(per && unit.length < 3 ? "in percent" : unit.replace(/^%/, "in percent"))}</small>` : ""}</p><ul class="${lo < 0 ? "neg" : ""}">${b.rows.map((r, i) => {
    const a = Math.min(at(r.v), base), w = Math.abs(at(r.v) - base); return `<li style="--i:${i}"><span class="hb-l">${md(r.label)}</span><span class="hb-t"><i class="${r.v < 0 ? "less" : ""}" style="left:${f(a)}%;width:${f(w)}%"></i><b style="left:${f(r.v < 0 ? base : a + w)}%">${minus(r.v.toFixed(dec).replace(/\B(?=(\d{3})+$)/, ","))}${per ? "%" : ""}</b></span>${r.note ? `<small class="hb-n">${md(r.note)}</small>` : ""}</li>`; }).join("")}</ul></div>`;
}

// columns: { labels, values, fmt, on: index or list, label }
function cols(c) {
  const top = c.max || Math.max(...c.values, 1e-9), on = [].concat(c.on == null ? [] : c.on);
  return `<div class="vb" role="img" aria-label="${esc(c.label || "")}">${c.values.map((v, i) => `<div class="${on.includes(i) ? "on" : ""}" title="${esc(`${c.labels[i]}: ${c.fmt ? c.fmt(v) : v}`)}"><span><i style="height:${f(v / top * 100)}%"></i></span><small>${esc(c.labels[i])}</small></div>`).join("")}</div>`;
}

/* a line: { x: [], y: [], yMin, yMax, xt: [[value, text]], yt: [[value, text]], refs: [{ y, text }], tip: (x, y) => text, label, head: [x name, y name], row: (x, y) => [a, b] }
   Returns { mark(x) } to move the marker. */
function line(el, c) {
  const W = 640, H = 270, L = 44, R = 16, T = 16, B = 34, x0 = c.x[0], x1 = c.x[c.x.length - 1], y0 = c.yMin, y1 = c.yMax, X = x => L + (x - x0) / (x1 - x0) * (W - L - R), Y = y => T + (y1 - y) / (y1 - y0) * (H - T - B);
  const val = x => { const G = c.x; let i = 0; while (i < G.length - 2 && G[i + 1] <= x) i++; const k = Math.max(0, Math.min(1, (x - G[i]) / (G[i + 1] - G[i]))); return c.y[i] + (c.y[i + 1] - c.y[i]) * k; };
  const d = c.x.map((x, i) => `${i ? "L" : "M"}${f(X(x))} ${f(Y(c.y[i]))}`).join("");
  el.innerHTML = `<div class="ln"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(c.label)}"><path class="ln-g" d="${c.yt.map(t => `M${L} ${f(Y(t[0]))}H${W - R}`).join("")}"/>${c.yt.map(t => `<text class="ln-y" x="${L - 8}" y="${f(Y(t[0])) + 4}">${esc(minus(t[1]))}</text>`).join("")}${c.xt.map(t => `<text class="ln-x" x="${f(X(t[0]))}" y="${H - 10}">${esc(t[1])}</text>`).join("")}${(c.refs || []).map(r => `<path class="ln-r" d="M${L} ${f(Y(r.y))}H${W - R}"/><text class="ln-t" x="${W - R}" y="${f(Y(r.y)) - 7}">${esc(r.text)}</text>`).join("")}<path class="ln-l" d="${d}"/><g class="ln-m" hidden><path d="M0 0V${H - T - B}"/><circle r="6"/></g><g class="ln-h" hidden><circle r="5"/></g><rect class="ln-hit" x="${L}" y="${T}" width="${W - L - R}" height="${H - T - B}"/></svg><div class="ln-tip" hidden></div></div>${c.head ? `<details class="ln-tab"><summary>As a table</summary><div class="st-table"><table><thead><tr><th>${esc(c.head[0])}</th><th>${esc(c.head[1])}</th></tr></thead><tbody>${c.rows.map(x => { const r = c.row(x, val(x)); return `<tr><td>${esc(r[0])}</td><td>${esc(minus(r[1]))}</td></tr>`; }).join("")}</tbody></table></div></details>` : ""}`;
  const svg = $("svg", el), m = $(".ln-m", el), h = $(".ln-h", el), tip = $(".ln-tip", el), hit = $(".ln-hit", el);
  const off = () => { h.setAttribute("hidden", ""); tip.hidden = true; }, over = e => { const r = svg.getBoundingClientRect(), px = (e.clientX - r.left) / r.width * W, x = Math.max(x0, Math.min(x1, x0 + (px - L) / (W - L - R) * (x1 - x0))), y = val(x); h.removeAttribute("hidden"); h.setAttribute("transform", `translate(${f(X(x))} ${f(Y(y))})`); tip.hidden = false; tip.textContent = minus(c.tip(x, y)); tip.style.left = Math.max(12, Math.min(88, X(x) / W * 100)) + "%"; tip.style.top = Y(y) / H * 100 + "%"; };
  hit.addEventListener("pointermove", over); hit.addEventListener("pointerdown", over); hit.addEventListener("pointerleave", off);
  return { mark(x) { m.removeAttribute("hidden"); m.setAttribute("transform", `translate(${f(X(x))} 0)`); const p = m.firstElementChild, y = Y(val(x)); p.setAttribute("d", `M0 ${f(y)}V${H - B}`); m.lastElementChild.setAttribute("cy", f(y)); }, val };
}
window.Chart = { bars, cols, line, minus };
})();
