/* Paper: things the student can print or keep. A page is drawn on a canvas (A4, 1240 by 1754 units)
   and saved as a PDF or as a picture. On claude.ai a page may not print or start a download itself,
   so there the file goes through the "downloads" capability. The small Mac app cannot either: it
   takes the file from the page and asks where to keep it. */
(function () {
"use strict";
const W = 1240, H = 1754, SCALE = 1.4, FONT = 'Archivo,"Helvetica Neue",Arial,sans-serif';
const inClaude = () => !!(window.claude && window.claude.use), inApp = location.protocol === "sideline:";
const mac = () => { try { return inApp && window.webkit.messageHandlers.keep || null; } catch (e) { return null; } }; let told = null;
let ready = null; const downloads = () => ready || (ready = inClaude() ? window.claude.use("downloads").catch(() => null) : Promise.resolve(null));
downloads();

// text helpers for the pages below: they take the canvas context first
const font = (x, size, weight, style) => { x.font = `${style || ""} ${weight || 400} ${size}px ${FONT}`; };
function wrap(x, text, width) { const out = []; let line = ""; String(text).split(/\s+/).forEach(w => { const t = line ? line + " " + w : w; if (line && x.measureText(t).width > width) { out.push(line); line = w; } else line = t; }); if (line) out.push(line); return out; }
// writes a paragraph and returns where the next line would start
function para(x, text, left, top, width, lead) { wrap(x, text, width).forEach(l => { x.fillText(l, left, top); top += lead; }); return top; }

// zoom: pixels for one unit, smaller for a preview
async function page(draw, zoom) {
  const z = zoom || SCALE;
  try { await Promise.all([400, 600, 700, 800, 900].map(w => document.fonts.load(`${w} 20px Archivo`))); } catch (e) {}
  const c = document.createElement("canvas"); c.width = W * z; c.height = H * z; const x = c.getContext("2d", { willReadFrequently: true }); x.scale(z, z); x.fillStyle = "#fff"; x.fillRect(0, 0, W, H); x.fillStyle = "#111"; x.textBaseline = "alphabetic"; await draw(x, W, H); return c;
}
// the file of a picture. Not with toBlob: Chrome does that only when it has nothing else to do, and on a busy computer the file came seconds later
function bytes(c, type, quality) { const t = atob(c.toDataURL(type, quality).split(",")[1] || ""), b = new Uint8Array(t.length); if (!t.length) throw new Error("no picture"); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return b; }
const picture = async c => new Blob([bytes(c, "image/png")], { type: "image/png" });
// one picture on every page: the smallest PDF that every program opens. list: canvases, or functions that draw one, so that only one large canvas exists at a time
async function pdf(list) {
  list = Array.isArray(list) ? list : [list]; const enc = new TextEncoder(), parts = [], at = [], jpgs = []; let n = 0;
  for (const one of list) { const c = typeof one === "function" ? await page(one) : one; jpgs.push({ w: c.width, h: c.height, b: bytes(c, "image/jpeg", .93) }); if (typeof one === "function") c.width = c.height = 1; }
  const put = b => { b = typeof b === "string" ? enc.encode(b) : b; parts.push(b); n += b.length; }, obj = (i, head, body) => { at[i] = n; put(`${i} 0 obj\n${head}\n`); if (body) { put("stream\n"); put(body); put("\nendstream\n"); } put("endobj\n"); };
  const draw = enc.encode("q 595.28 0 0 841.89 0 0 cm /Im0 Do Q"); put("%PDF-1.4\n"); put(new Uint8Array([37, 226, 227, 207, 211, 10]));
  obj(1, "<< /Type /Catalog /Pages 2 0 R >>"); obj(2, `<< /Type /Pages /Kids [${jpgs.map((_, i) => `${3 + i * 3} 0 R`).join(" ")}] /Count ${jpgs.length} >>`);
  jpgs.forEach((j, i) => { const k = 3 + i * 3; obj(k, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 ${k + 1} 0 R >> >> /Contents ${k + 2} 0 R >>`); obj(k + 1, `<< /Type /XObject /Subtype /Image /Width ${j.w} /Height ${j.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${j.b.length} >>`, j.b); obj(k + 2, `<< /Length ${draw.length} >>`, draw); });
  const x = n, m = 3 + jpgs.length * 3; put(`xref\n0 ${m}\n0000000000 65535 f \n${at.slice(1).map(v => String(v).padStart(10, "0") + " 00000 n \n").join("")}trailer\n<< /Size ${m} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`); return new Blob(parts, { type: "application/pdf" });
}
// "saved", "kept" (in a place the student chose), "asked" (the large Mac app asks where), "declined" (the student said no) or "no" (this place cannot save files)
async function save(filename, blob) {
  if (inClaude()) { const d = await downloads(); if (!d) return "no"; try { await d.save({ filename, data: blob }); return "saved"; } catch (e) { return e && ["declined", "rate_limited"].includes(e.code) ? "declined" : "no"; } }
  const app = mac(); if (app) { const data = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1] || ""); r.onerror = no; r.readAsDataURL(blob); }); if (told) told("declined"); return new Promise(ok => { told = ok; app.postMessage({ name: filename, data }); }); }
  const a = document.createElement("a"), url = URL.createObjectURL(blob); a.href = url; a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); return inApp ? "asked" : "saved";
}
// the small Mac app answers here
const kept = r => { const f = told; told = null; if (f) f(r); };
// draws the page, saves it and tells the student what happened. kind: "pdf" or "png". draw: one page, or a list of pages for a PDF
async function keep(name, kind, draw) {
  const { toast } = window.UI; let r = "no"; try { r = await save(`${name}.${kind}`, kind === "pdf" ? await pdf(draw) : await picture(await page(draw))); } catch (e) { r = "no"; }
  if (r !== "asked") toast(r === "saved" ? "Saved. Look in your downloads" : r === "kept" ? "Saved" : r === "declined" ? "Not saved" : "Files cannot be saved here. Try it in a browser on a computer, or in the Mac app"); return r;
}
// paper from the printer, made of the page's own HTML: only where the browser lets the school print
function print(html) {
  document.querySelectorAll(".paper").forEach(p => p.remove()); document.body.insertAdjacentHTML("beforeend", `<div class="paper">${html}</div>`); document.body.classList.add("printing");
  const end = () => { document.body.classList.remove("printing"); document.querySelectorAll(".paper").forEach(p => p.remove()); window.removeEventListener("afterprint", end); }; window.addEventListener("afterprint", end);
  try { window.print(); } catch (e) { end(); } setTimeout(end, 60000);
}
window.Paper = { W, H, FONT, font, wrap, para, page, pdf, picture, save, keep, kept, print, get canPrint() { return !inClaude() && !mac(); } };
})();
