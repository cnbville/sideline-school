/* The Mac app keeps the school up to date. It looks on GitHub by itself, fetches a new version and tells this page about it. The page shows what is going on
   (a card on the You page, a button in the top bar) and picks the moment to switch, so that nobody is pulled out of a hand: at once when nobody has touched the
   page yet, otherwise together with the next page. In a browser there is no such app, and nothing here runs. The same file is in all three schools. */
(function () {
"use strict";
let app = null; try { app = window.webkit.messageHandlers.update; } catch (e) {} if (!app) return;
const tell = what => app.postMessage(what); let now = null, touched = false, said = "";

// a new version counts as good once it shows its first page. Until then the app is ready to go back to the one before
const started = () => { if (window.Page && document.querySelector("#view h1")) tell("started"); else setTimeout(started, 250); };
window.addEventListener("load", started);
// for looking into a problem: the app writes these lines to its log, which stays on this Mac
window.addEventListener("error", e => tell(`note ${e.message} (${(e.filename || "").split("/").pop()}:${e.lineno})`));
window.addEventListener("unhandledrejection", e => tell(`note ${e.reason && e.reason.message || e.reason}`));

for (const t of ["pointerdown", "keydown"]) window.addEventListener(t, () => { touched = true; }, { capture: true, passive: true });
// the new version comes in with the next page, once the address has been still for a moment: a page that moves on right then can make the Mac lose the new one
let still = 0; const settle = at => { clearTimeout(still); still = setTimeout(() => { if (location.hash !== at) settle(location.hash); else if (now && now.ready) tell("use"); }, 120); };
window.addEventListener("hashchange", () => settle(location.hash));

const when = s => { const d = new Date(s * 1000), today = d.toDateString() === new Date().toDateString(); return `${today ? "today" : d.toLocaleDateString("en-GB", { day: "numeric", month: "long" })} at ${d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`; };
function card(el) {
  if (!el || !now) return; const { $, esc } = window.UI, day = now.date ? ` from ${new Date(now.date + "T12:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}` : "";
  const news = now.ready ? `Version ${now.ready} is ready. Your progress stays as it is.` : now.busy ? "Looking for a new version." : now.failed || (now.skipped ? `Version ${now.skipped} did not start on this Mac, so you are back on this one. The next version replaces it.` : now.looked ? `Up to date, checked ${when(now.looked)}.` : "");
  el.hidden = false; el.innerHTML = `<h2>The Mac app</h2><div class="app-row"><img src="icon.png" alt="" width="76" height="76"><p class="note">You have version ${esc(now.version)}${day}. ${esc(news)}</p></div><div class="st-actions"><button type="button" class="st-btn glass small" id="app-look"${now.busy && !now.ready ? " disabled" : ""}>${now.ready ? "Update now" : "Look for a new version"}</button></div>${now.app === "hand" ? `<p class="note">There is a newer app as well, and this one cannot replace itself from where it is. Download it, then drag it into Applications.</p><div class="st-actions"><button type="button" class="st-btn glass small" id="app-get">Download the app</button></div>` : ""}`;
  $("#app-look", el).onclick = () => tell(now.ready ? "use" : "look"); const get = $("#app-get", el); if (get) get.onclick = () => tell("download");
}
// next to the name of the school, and in its place where the top bar has no room for both
const css = document.createElement("style"); css.textContent = "@media (max-width:1140px){.bar:has(#update-now) .st-brand{display:none}}"; document.head.append(css);
function button() {
  const old = document.getElementById("update-now"), brand = document.querySelector(".bar .st-brand"); if (!now.ready || !brand) { if (old) old.remove(); return; } if (old) return;
  const b = document.createElement("button"); b.type = "button"; b.id = "update-now"; b.className = "st-btn primary small"; b.textContent = "Update"; b.title = `Version ${now.ready} is ready`; b.onclick = () => tell("use"); brand.after(b);
}
// the app calls this whenever something changes
function show(state) {
  now = state; if (state.updated) window.UI.toast(`Updated to version ${state.version}`);
  if (state.ready && !touched) return tell("use");
  card(document.getElementById("app-card")); button();
  if (state.ready && said !== state.ready) { said = state.ready; window.UI.toastLater("A new version is ready"); }
}
window.Update = { show, card };
})();
