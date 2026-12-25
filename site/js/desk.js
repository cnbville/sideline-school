/* The school as an app of its own. The Claude app on a computer can install this page with its own window and icon, and a card on the You page offers that
   where it works. In the app's own window the school brings its icon, its size and its menu. Everywhere else nothing of this shows. */
(function () {
"use strict";
const { $, toast } = window.UI, ICON = "icon.png", SIZE = { width: 1320, height: 900, minWidth: 400, minHeight: 560, backgroundColor: "#07080b" }; let api = null, state = "";
const line = { type: "separator" }, go = (label, hash, key) => ({ label, ...(key ? { accelerator: "CmdOrCtrl+" + key } : {}), click: () => { location.hash = hash; } });
const GO = { label: "Go", submenu: [go("Home", "home", "1"), go("Courses", "courses", "2"), go("Play", "play", "3"), go("Class", "class", "4"), go("Library", "library", "5"), go("You", "you", "6"), line, go("Practice Drive", "call-drive", "D"), go("Two-Minute Drill", "call-two", "T"), go("Full Game", "call-full"), go("Game Against a Friend", "live"), line, go("Today's Five", "daily", "Y"), go("All Drills", "train", "L"), go("Film Room", "watch"), go("Play Designer", "designer"), go("Call Sheet", "sheet"), line, go("This Week", "plan"), go("Notebook", "notebook"), go("Game-Day Log", "gamelog", "G")] };
const VIEW = { label: "View", submenu: [{ role: "resetZoom" }, { role: "zoomIn" }, { role: "zoomOut" }, line, { role: "togglefullscreen" }] };
async function picture() { const im = new Image(), c = document.createElement("canvas"); im.src = ICON; await im.decode(); c.width = c.height = 256; c.getContext("2d", { willReadFrequently: true }).drawImage(im, 0, 0, 256, 256); return c.toDataURL("image/png"); }
// the options are the same every time: other ones would build the window anew and load the page again
async function dress() {
  const quiet = () => {}; picture().then(p => api.app.dock.setIcon(p)).catch(quiet); api.window.setOptions({ ...SIZE }).catch(quiet);
  const mac = await api.os.platform().catch(() => "") === "darwin"; if (mac) api.Menu.setApplicationMenu([{ role: "editMenu" }, GO, VIEW, { role: "windowMenu" }]).catch(() => api.Menu.setApplicationMenu([{ role: "editMenu" }, GO])).catch(quiet);
}
function card(el) {
  if (!el) return; const have = state === "installed", on = have || state === "available"; el.hidden = !on; if (!on) { el.innerHTML = ""; return; }
  el.innerHTML = `<h2>The school as an app</h2><div class="app-row"><img src="${ICON}" alt="" width="76" height="76"><p class="note">${have ? `The school is installed on this computer.${api.install.open ? "" : " Open it from your apps."}` : "Give the school its own window and icon on this computer. Your class, the coach and your progress are all in it."}</p></div>${have && !api.install.open ? "" : `<div class="st-actions"><button type="button" class="st-btn glass small" id="app-get">${have ? "Open the app" : "Install the app"}</button></div>`}`;
  // the call has to come straight from the click
  const b = $("#app-get", el); if (b) b.onclick = () => { b.disabled = true; api.install[have ? "open" : "request"]().catch(() => "failed").then(r => { b.disabled = false; if (r === "installed" && !have) { state = r; toast("The school is being installed"); if (el.isConnected) card(el); } else if (r === "failed" || r === "unavailable") toast("That did not work. Try Install as app in the menu of this page."); }); };
}
async function start() {
  if (!window.claude || !window.claude.use) return; try { api = await window.claude.use("desktop"); } catch (e) {} if (!api) return;
  if (api.window && api.app) return dress(); if (api.install) { state = await api.install.state().catch(() => ""); card($("#app-card")); }
}
window.Desk = { card }; start();
})();
