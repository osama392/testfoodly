/* =====================================================================
   لوحة التحكم: الإطار (الشريط الجانبي)، الحماية، وأدوات مشتركة.
   كل صفحة إدارة تعرّف adminInit(main) و adminRender().
   ===================================================================== */

const ADMIN_NAV = [
  { href: "admin.html", label: "لوحة التحكم", icon: "dashboard", id: "dashboard" },
  { href: "admin-requests.html", label: "طلبات المطاعم", icon: "clipboard", id: "requests", badge: () => state.requests.filter((r) => r.status === "pending").length },
  { href: "admin-reports.html", label: "بلاغات التقييمات", icon: "flag", id: "reports", badge: () => state.reports.filter((r) => r.status === "pending").length },
  { href: "admin-restaurants.html", label: "المطاعم", icon: "store", id: "restaurants" },
  { href: "admin-settings.html", label: "إعدادات الموقع", icon: "settings", id: "settings" },
];

let shellBuilt = false;

function renderPage() {
  if (!Store.isAdmin) { shellBuilt = false; return renderGuard(); }
  if (!shellBuilt) {
    buildShell();
    shellBuilt = true;
    if (typeof adminInit === "function") adminInit($("#admin-main"));
  }
  $$("[data-sidebar]").forEach((el) => (el.innerHTML = sidebarHtml()));
  const pending = state.requests.filter((r) => r.status === "pending").length + state.reports.filter((r) => r.status === "pending").length;
  $("#admin-dot").classList.toggle("hidden", !pending);
  adminRender();
}

function renderGuard() {
  // غير مسجّل كمسؤول: إلى صفحة دخول الإدارة ثم العودة لهذه الصفحة
  $("#admin-root").innerHTML = "";
  location.replace(`admin-login.html?next=${encodeURIComponent(currentPage())}`);
}

function sidebarHtml() {
  const me = Store.currentUser;
  const page = document.body.dataset.admin;
  return `<div class="flex h-full flex-col">
    <div class="flex items-center justify-between px-5 pb-6 pt-6">
      ${logo({ href: "admin.html", light: true })}
      <span class="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-pista-light">الإدارة</span>
    </div>
    <nav class="flex-1 space-y-1 overflow-y-auto px-3" aria-label="قائمة الإدارة">
      ${ADMIN_NAV.map((n) => {
        const on = n.id === page;
        const badge = n.badge ? n.badge() : 0;
        return `<a href="${n.href}" ${on ? 'aria-current="page"' : ""}
          class="flex min-h-12 items-center gap-3 rounded-2xl px-3.5 py-2.5 text-[15px] transition-colors lg:min-h-0 ${on ? "bg-cream font-semibold text-forest" : "text-white/80 hover:bg-white/8 hover:text-white"}">
          ${icon(n.icon, "size-[18px] shrink-0")}<span class="flex-1">${n.label}</span>
          ${badge ? `<span class="min-w-6 rounded-full px-1.5 text-center text-xs font-bold tabular-nums ${on ? "bg-leaf text-white" : "bg-pista text-forest"}">${badge}</span>` : ""}
        </a>`;
      }).join("")}
    </nav>
    <div class="space-y-1 border-t border-white/10 p-3">
      <a href="index.html" class="flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-[15px] text-white/80 hover:bg-white/8 hover:text-white">${icon("externalLink", "size-[18px]")} عرض الموقع</a>
      <button type="button" data-logout class="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-[15px] text-white/80 hover:bg-white/8 hover:text-white">${icon("logOut", "size-[18px]")} تسجيل الخروج</button>
      <div class="mt-2 flex items-center gap-3 rounded-2xl bg-white/5 px-3 py-2.5">
        ${avatar(me.fullName, null, 34)}
        <div class="min-w-0 leading-tight">
          <p class="truncate text-sm font-semibold text-white">${esc(me.fullName)}</p>
          <p class="truncate text-xs text-white/60" dir="ltr">${esc(me.email)}</p>
        </div>
      </div>
    </div>
  </div>`;
}

function buildShell() {
  $("#admin-root").innerHTML = `<div class="min-h-screen bg-cream lg:grid lg:grid-cols-[272px_1fr]">
    <aside class="sticky top-0 hidden h-screen bg-forest lg:block" data-sidebar></aside>
    <header class="sticky top-0 z-30 flex h-14 items-center gap-3 bg-forest px-2 lg:hidden">
      <button type="button" id="admin-menu-btn" aria-label="القائمة" aria-expanded="false" class="relative flex size-11 items-center justify-center rounded-full text-white hover:bg-white/10">
        ${icon("menu", "size-6")}<span id="admin-dot" class="absolute left-2 top-2 hidden size-2.5 rounded-full bg-pista ring-2 ring-forest" aria-hidden="true"></span>
      </button>
      <p class="min-w-0 flex-1 truncate font-display text-lg font-bold text-white">${(ADMIN_NAV.find((n) => n.id === document.body.dataset.admin) || {}).label || "الإدارة"}</p>
      ${logo({ href: "admin.html", light: true, compact: true })}
      <span class="w-1"></span>
    </header>
    <div id="admin-drawer" class="anim-fade fixed inset-0 z-50 hidden bg-forest/45 backdrop-blur-[2px] lg:hidden">
      <aside role="dialog" aria-modal="true" aria-label="قائمة الإدارة" class="anim-drawer relative h-dvh w-[86%] max-w-[300px] overflow-y-auto bg-forest pb-safe shadow-lift">
        <button type="button" id="admin-drawer-close" aria-label="إغلاق" class="absolute left-3 top-5 z-10 flex size-10 items-center justify-center rounded-full bg-white/10 text-white">${icon("x", "size-5")}</button>
        <div data-sidebar class="h-full"></div>
      </aside>
    </div>
    <main id="admin-main" class="min-w-0 px-4 pb-12 pt-6 sm:px-8 sm:py-8 lg:px-10 lg:py-10"></main>
  </div>`;
  const drawer = $("#admin-drawer");
  const setOpen = (open) => {
    drawer.classList.toggle("hidden", !open);
    $("#admin-menu-btn").setAttribute("aria-expanded", open);
    document.body.style.overflow = open ? "hidden" : "";
  };
  $("#admin-menu-btn").onclick = () => setOpen(true);
  $("#admin-drawer-close").onclick = () => setOpen(false);
  drawer.addEventListener("click", (e) => e.target === drawer && setOpen(false));
  document.addEventListener("keydown", (e) => e.key === "Escape" && setOpen(false));
  $("#admin-root").addEventListener("click", (e) => { if (e.target.closest("[data-logout]")) logoutAndGoHome(); });
}

/* ---------- أدوات مشتركة لصفحات الإدارة ---------- */

function pageHead(title, sub, actions = "") {
  return `<div class="mb-6 flex flex-wrap items-end justify-between gap-4 sm:mb-7">
    <div><h1 class="text-[26px] font-bold sm:text-3xl">${esc(title)}</h1>${sub ? `<p class="mt-1 text-muted">${esc(sub)}</p>` : ""}</div>
    ${actions}
  </div>`;
}

function panel({ title, sub, body, actions = "", cls = "" }) {
  return `<section class="rounded-3xl border border-line bg-white p-4 sm:p-6 ${cls}">
    ${title ? `<div class="mb-4 flex items-start justify-between gap-3">
      <div><h2 class="text-lg font-bold">${esc(title)}</h2>${sub ? `<p class="text-sm text-muted">${esc(sub)}</p>` : ""}</div>
      ${actions}
    </div>` : ""}
    ${body}
  </section>`;
}

/** تبويبات على شكل أقراص. items: [{id,label,count}] */
function tabsHtml(value, items) {
  return `<div role="tablist" class="no-scrollbar flex gap-1 overflow-x-auto rounded-full bg-cream-2 p-1">
    ${items.map((t) => `<button type="button" role="tab" data-tab="${t.id}" aria-selected="${value === t.id}"
      class="shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${value === t.id ? "bg-white text-forest shadow-soft" : "text-muted hover:text-forest"}">
      ${esc(t.label)}${t.count !== undefined ? `<span class="ms-1.5 tabular-nums opacity-70">${t.count}</span>` : ""}</button>`).join("")}
  </div>`;
}

function tableHtml(head, rows, emptyText) {
  return `<div class="rtable-wrap overflow-x-auto rounded-3xl border border-line bg-white">
    <table class="rtable w-full text-right text-[14.5px] md:min-w-[760px]">
      <thead><tr class="border-b border-line bg-cream text-sm text-muted">${head.map((h) => `<th scope="col" class="whitespace-nowrap px-4 py-3 font-semibold">${h}</th>`).join("")}</tr></thead>
      <tbody class="divide-y divide-line">${rows}</tbody>
    </table>
    ${rows ? "" : `<p class="px-6 py-12 text-center text-muted">${esc(emptyText)}</p>`}
  </div>`;
}
const TD = "px-4 py-3.5 align-middle";
