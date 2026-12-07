/* =========================================================
   CMMS-BioAI · Bitácora
   Utilidades mínimas para history.js en una página autónoma.
   ========================================================= */

var currentView = "bitacora";
var __btToastTimer = null;
var __btConfirmAction = null;

function msym(name) {
  return '<span class="ic material-symbols-rounded" aria-hidden="true">' + name + "</span>";
}
var ICONS = {
  plus: msym("add"),
  download: msym("download"),
  trash: msym("delete"),
  refresh: msym("refresh"),
  check: msym("check_circle"),
  search: msym("search"),
  note: msym("note"),
  palette: msym("palette")
};

function esc(value) {
  return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function uuid() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}
function nowStamp() {
  const d = new Date();
  const p = function (n) { return String(n).padStart(2, "0"); };
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + "T" +
    p(d.getHours()) + ":" + p(d.getMinutes()) + ":" + p(d.getSeconds());
}
function fmtDate(v) {
  const m = String(v || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? m[3] + "/" + m[2] + "/" + m[1] : String(v || "");
}
function fmtDateTime(v) {
  const m = String(v || "").match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  return m ? m[3] + "/" + m[2] + "/" + m[1] + " " + m[4] + ":" + m[5] : fmtDate(v);
}

function openOverlay(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.add("open");
  el.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}
function closeOverlay(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove("open");
  el.setAttribute("aria-hidden", "true");
  document.body.style.overflow = document.querySelector(".overlay.open") ? "hidden" : "";
}
function toast(message) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.innerHTML = ICONS.check + "<span>" + esc(message) + "</span>";
  el.classList.add("show");
  clearTimeout(__btToastTimer);
  __btToastTimer = setTimeout(function () { el.classList.remove("show"); }, 2800);
}
function askConfirm(opts) {
  __btConfirmAction = opts.onConfirm || null;
  const title = document.getElementById("confirmTitle");
  const body = document.getElementById("confirmBody");
  const ok = document.getElementById("confirmOk");
  if (title) title.textContent = opts.title || "Confirmar";
  if (body) body.innerHTML = opts.message || "";
  if (ok) {
    ok.textContent = opts.confirmLabel || "Confirmar";
    ok.className = "btn " + (opts.tone === "primary" ? "primary" : "danger");
  }
  openOverlay("confirmOverlay");
}

document.addEventListener("DOMContentLoaded", function () {
  const ok = document.getElementById("confirmOk");
  if (ok) ok.addEventListener("click", function () {
    const fn = __btConfirmAction;
    closeOverlay("confirmOverlay");
    __btConfirmAction = null;
    if (typeof fn === "function") fn();
  });
  ["confirmCancel", "confirmClose"].forEach(function (id) {
    const el = document.getElementById(id);
    if (el) el.addEventListener("click", function () {
      closeOverlay("confirmOverlay");
      __btConfirmAction = null;
    });
  });
  const overlay = document.getElementById("confirmOverlay");
  if (overlay) overlay.addEventListener("click", function (e) {
    if (e.target !== overlay) return;
    closeOverlay("confirmOverlay");
    __btConfirmAction = null;
  });
});
