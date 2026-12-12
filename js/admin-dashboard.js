/* لوحة التحكم: طلبات المطاعم وبلاغات التقييمات المعلّقة */

function adminInit() {}

function adminRender() {
  const pendingRequests = state.requests.filter((r) => r.status === "pending").length;
  const pendingReports = state.reports.filter((r) => r.status === "pending").length;
  const cards = [
    { label: "طلبات قيد المراجعة", value: pendingRequests, note: pendingRequests ? "تنتظر القبول أو الرفض" : "لا طلبات معلّقة", ic: "clipboard", href: "admin-requests.html", alert: pendingRequests > 0 },
    { label: "بلاغات التقييمات", value: pendingReports, note: pendingReports ? "بلاغات لم تُعالج" : "كل البلاغات معالجة", ic: "flag", href: "admin-reports.html", alert: pendingReports > 0 },
  ];
  const pend = state.requests.filter((r) => r.status === "pending").slice(0, 4);
  const reps = state.reports.filter((r) => r.status === "pending").slice(0, 4);
  const restName = (id) => (state.restaurants.find((x) => x.id === id) || {}).name || "";

  $("#admin-main").innerHTML = `
    ${pageHead("لوحة التحكم", "ما ينتظر قرارك: طلبات المطاعم الجديدة وبلاغات التقييمات.")}
    <div class="grid grid-cols-2 gap-3 sm:gap-4">
      ${cards.map((c) => `<a href="${c.href}" class="group flex flex-col rounded-3xl border border-line bg-white p-4 transition-colors hover:border-pista active:bg-cream-2 sm:p-5">
        <div class="flex flex-col-reverse items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
          <span class="text-sm font-semibold leading-snug text-ink/80 sm:text-[15px]">${c.label}</span>
          <span class="flex size-9 shrink-0 items-center justify-center rounded-full sm:size-10 ${c.alert ? "bg-amber-soft text-[#8a6412]" : "bg-pista-light text-leaf"}">${icon(c.ic, "size-[18px] sm:size-5")}</span>
        </div>
        <p class="mt-2 font-display text-3xl font-bold tabular-nums text-forest sm:mt-3 sm:text-4xl">${fmt(c.value)}</p>
        <p class="mt-1 text-xs leading-snug text-muted sm:text-sm">${esc(c.note)}</p>
      </a>`).join("")}
    </div>

    <div class="mt-5 grid gap-5 sm:mt-6 sm:gap-6 lg:grid-cols-2">
      ${panel({ title: "أحدث الطلبات", actions: '<a href="admin-requests.html" class="text-sm font-semibold text-leaf hover:underline">كل الطلبات</a>',
        body: pend.length ? `<ul class="divide-y divide-line">${pend.map((r) => `<li class="flex items-center justify-between gap-3 py-3">
            <div><p class="font-semibold">${esc(r.restaurantName)}</p><p class="text-sm text-muted">${esc(govLabel(r.governorate))}، ${esc(r.ownerName)}، ${formatDate(r.submittedAt)}</p></div>
            ${statusBadge("pending")}</li>`).join("")}</ul>`
          : '<p class="py-6 text-center text-muted">لا طلبات تنتظر المراجعة.</p>' })}
      ${panel({ title: "بلاغات تنتظر قرارك", actions: '<a href="admin-reports.html" class="text-sm font-semibold text-leaf hover:underline">كل البلاغات</a>',
        body: reps.length ? `<ul class="divide-y divide-line">${reps.map((r) => `<li class="py-3">
            <p class="line-clamp-1 text-[15px]">«${esc(r.snapshot.text)}»</p>
            <p class="mt-0.5 text-sm text-muted">${esc(authorOf(r.snapshot))} على ${esc(restName(r.snapshot.restaurantId))}، السبب: ${esc(reasonLabel(r.reason))}</p></li>`).join("")}</ul>`
          : '<p class="py-6 text-center text-muted">لا بلاغات معلّقة.</p>' })}
    </div>`;
}
