/* طلبات المطاعم: مراجعة، موافقة، رفض مع سبب */

const PRESET_REASONS = ["رابط Google Maps غير صالح", "العنوان غير مكتمل", "الصور غير واضحة أو لا تخص المطعم", "تعذّر التحقق من ملكية المطعم", "المطعم مسجّل مسبقًا"];
let filter = "pending";
let viewing = null;   // النافذة المفتوحة لمراجعة طلب

function adminInit(main) {
  main.addEventListener("click", (e) => {
    const t = e.target.closest("[data-tab]");
    if (t) { filter = t.dataset.tab; return adminRender(); }
    const v = e.target.closest("[data-view]");
    if (v) return openRequest(v.dataset.view);
    const a = e.target.closest("[data-approve]");
    if (a) return approve(a.dataset.approve);
    const r = e.target.closest("[data-reject]");
    if (r) return openReject(r.dataset.reject);
  });
}

const findReq = (id) => state.requests.find((r) => r.id === id);

function adminRender() {
  const count = (s) => state.requests.filter((r) => r.status === s).length;
  const list = state.requests.filter((r) => filter === "all" || r.status === filter).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  const rows = list.map((r) => `<tr class="hover:bg-cream/60">
      <td class="${TD}"><span class="font-semibold">${esc(r.restaurantName)}</span><span class="block text-xs text-muted" dir="ltr">${esc(r.id.toUpperCase())}</span></td>
      <td class="${TD}" data-label="صاحب المطعم">${esc(r.ownerName)}</td>
      <td class="${TD}" data-label="المحافظة">${esc(govLabel(r.governorate))}</td>
      <td class="${TD} whitespace-nowrap" data-label="تاريخ الإرسال">${formatDate(r.submittedAt)}</td>
      <td class="${TD}" data-label="الحالة">${statusBadge(r.status)}</td>
      <td class="${TD}"><div class="flex items-center gap-1.5">
        <button type="button" data-view="${r.id}" class="${btn("outline", "sm")}">${icon("eye", "size-4")} التفاصيل</button>
        ${r.status === "pending" ? `
          <button type="button" data-approve="${r.id}" aria-label="قبول ${esc(r.restaurantName)}" class="${btn("primary", "sm")}">${icon("check", "size-4")} قبول</button>
          <button type="button" data-reject="${r.id}" aria-label="رفض ${esc(r.restaurantName)}" class="${btn("danger", "sm")}">${icon("x", "size-4")} رفض</button>` : ""}
      </div></td>
    </tr>`).join("");

  $("#admin-main").innerHTML = `
    ${pageHead("طلبات المطاعم", "راجع طلبات الانضمام. المطعم لا يظهر للزوار قبل موافقتك.")}
    <div class="mb-5">${tabsHtml(filter, [
      { id: "pending", label: "قيد المراجعة", count: count("pending") },
      { id: "approved", label: "تمت الموافقة", count: count("approved") },
      { id: "rejected", label: "مرفوضة", count: count("rejected") },
      { id: "all", label: "الكل", count: state.requests.length },
    ])}</div>
    ${tableHtml(["المطعم", "صاحب المطعم", "المحافظة", "تاريخ الإرسال", "الحالة", "الإجراءات"], rows,
      filter === "pending" ? "لا طلبات تنتظر المراجعة. أحسنت!" : "لا طلبات بهذه الحالة.")}`;
}

function approve(id) {
  const r = findReq(id);
  if (viewing) viewing.close();
  Store.approveRequest(id);
  toast(`تمت الموافقة على ${r.restaurantName}. أصبح ظاهرًا في ${govLabel(r.governorate)}.`);
}

function openRequest(id) {
  const v = findReq(id);
  const validUrl = /^https?:\/\//.test(v.mapsUrl);
  const footer = v.status === "pending"
    ? `<button type="button" data-reject="${v.id}" class="${btn("outline")}">${icon("x", "size-4")} رفض الطلب</button>
       <button type="button" data-approve="${v.id}" class="${btn()}">${icon("check", "size-4")} قبول ونشر المطعم</button>`
    : v.status === "approved" && v.restaurantId ? `<a href="${restaurantUrl(v.restaurantId)}" class="${btn()}">عرض صفحة المطعم</a>` : "";
  viewing = openModal({
    title: `طلب ${v.restaurantName}`, size: "lg", footer, onClose: () => (viewing = null),
    body: `<div class="space-y-6">
      <div class="flex flex-wrap items-center gap-3">
        ${statusBadge(v.status)}
        <span class="text-sm text-muted">أُرسل في ${formatDate(v.submittedAt)}${v.decidedAt ? `، وقُرّر في ${formatDate(v.decidedAt)}` : ""}</span>
      </div>
      ${v.status === "rejected" && v.rejectionReason ? `<p class="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger"><b>سبب الرفض:</b> ${esc(v.rejectionReason)}</p>` : ""}
      <div class="grid gap-4 sm:grid-cols-2">
        <dl class="rounded-2xl border border-line p-4">
          <h3 class="mb-2 font-bold">صاحب المطعم</h3>
          <div class="space-y-1.5 text-[15px]">
            <div><dt class="inline text-muted">الاسم: </dt><dd class="inline">${esc(v.ownerName)}</dd></div>
            <div><dt class="inline text-muted">البريد: </dt><dd class="inline" dir="ltr"><a href="mailto:${esc(v.email)}" class="text-leaf hover:underline">${esc(v.email)}</a></dd></div>
          </div>
        </dl>
        <dl class="rounded-2xl border border-line p-4">
          <h3 class="mb-2 font-bold">المطعم</h3>
          <div class="space-y-1.5 text-[15px]">
            <div><dt class="inline text-muted">الاسم: </dt><dd class="inline">${esc(v.restaurantName)}</dd></div>
            <div><dt class="inline text-muted">المحافظة: </dt><dd class="inline">${esc(govLabel(v.governorate))}</dd></div>
            <div><dt class="inline text-muted">المطبخ: </dt><dd class="inline">${esc(cuisineLabel(v.cuisine))}</dd></div>
          </div>
        </dl>
      </div>
      <div class="rounded-2xl border border-line p-4 text-[15px]">
        <p><span class="text-muted">العنوان: </span>${esc(v.address)}</p>
        <p class="mt-1.5 flex flex-wrap items-center gap-2">
          <span class="text-muted">رابط الخريطة: </span>
          <a ${validUrl ? `href="${esc(v.mapsUrl)}"` : ""} target="_blank" rel="noreferrer" class="break-all text-leaf hover:underline" dir="ltr">${esc(v.mapsUrl)}</a>
          ${validUrl ? icon("externalLink", "size-3.5 text-leaf") : '<span class="rounded-full bg-danger-soft px-2 py-0.5 text-xs font-semibold text-danger">رابط غير صالح</span>'}
        </p>
      </div>
      <div>
        <h3 class="mb-2 font-bold">أطباق المنيو (${(v.dishes || []).length})</h3>
        ${dishList(v.dishes)}
      </div>
      <div>
        <h3 class="mb-2 font-bold">صور المطعم (${v.photos.length})</h3>
        ${v.photos.length ? `<div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
          ${v.photos.map((p, i) => `<a href="${esc(p)}" target="_blank" rel="noreferrer">${photo(p, `صورة ${i + 1}`, "aspect-square w-full rounded-2xl")}</a>`).join("")}
        </div>` : '<p class="text-sm text-muted">لم تُرفق صور.</p>'}
      </div>
    </div>`,
  });
  viewing.el.addEventListener("click", (e) => {
    const a = e.target.closest("[data-approve]");
    if (a) return approve(a.dataset.approve);
    const r = e.target.closest("[data-reject]");
    if (r) return openReject(r.dataset.reject);
  });
}

/** قائمة أطباق الطلب كما أدخلها صاحب المطعم */
function dishList(dishes = []) {
  if (!dishes.length) return '<p class="text-sm text-muted">لم تُضف أطباق.</p>';
  const catLabel = (id) => (menuCategories.find((c) => c.id === id) || {}).label || "";
  return `<ul class="divide-y divide-line rounded-2xl border border-line">${dishes.map((d) => `<li class="flex items-start gap-3 px-4 py-3">
    ${d.img ? photo(d.img, d.name, "size-14 shrink-0 rounded-xl", "60px") : ""}
    <div class="min-w-0 flex-1">
      <p class="flex flex-wrap items-baseline justify-between gap-x-3"><span class="font-semibold">${esc(d.name)}</span><span class="font-semibold text-leaf">${price(d.price)}</span></p>
      <p class="text-xs text-muted">${esc(catLabel(d.cat))}</p>
      ${d.desc ? `<p class="mt-0.5 text-sm text-ink/80">${esc(d.desc)}</p>` : ""}
    </div>
  </li>`).join("")}</ul>`;
}

function openReject(id) {
  const req = findReq(id);
  const m = openModal({
    title: `رفض طلب ${req.restaurantName}`, size: "sm",
    body: `<p class="mb-4 text-[15px] text-ink/80">يبقى المطعم مخفيًا عن الزوار، ويصل السبب إلى صاحب الطلب على بريده.</p>
      <div class="mb-3 flex flex-wrap gap-1.5" data-presets></div>
      ${field({ label: "سبب الرفض", name: "reason", htmlFor: "reject-reason", inner: '<textarea id="reject-reason" rows="3" class="field"></textarea>' })}`,
    footer: `<button type="button" class="${btn("outline")}" data-cancel>تراجع</button><button type="button" class="${btn("danger")}" data-ok>ارفض الطلب</button>`,
  });
  const ta = $("#reject-reason", m.el);
  const paintPresets = () => {
    $("[data-presets]", m.el).innerHTML = PRESET_REASONS.map((p, i) => `<button type="button" data-preset="${i}"
      class="rounded-full border px-3 py-1 text-sm transition-colors ${ta.value === p ? "border-danger bg-danger-soft text-danger" : "border-line hover:border-pista"}">${p}</button>`).join("");
  };
  paintPresets();
  $("[data-presets]", m.el).addEventListener("click", (e) => {
    const b = e.target.closest("[data-preset]");
    if (!b) return;
    ta.value = PRESET_REASONS[+b.dataset.preset];
    showErrors(m.el, {});
    paintPresets();
  });
  ta.addEventListener("input", () => { showErrors(m.el, {}); paintPresets(); });
  $("[data-cancel]", m.el).onclick = m.close;
  $("[data-ok]", m.el).onclick = () => {
    if (ta.value.trim().length < 5) return showErrors(m.el, { reason: "اكتب سبب الرفض ليعرف صاحب المطعم ما يجب تعديله." });
    m.close();
    if (viewing) viewing.close();
    Store.rejectRequest(id, ta.value.trim());
    toast(`رُفض طلب ${req.restaurantName} وسيُبلَّغ صاحبه بالسبب`);
  };
}
