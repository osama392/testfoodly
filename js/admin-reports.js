/* بلاغات التقييمات: قبول البلاغ (حذف التقييم) أو رفضه (الإبقاء على التقييم) */

let filter = "pending";
let opened = null;

function adminInit(main) {
  main.addEventListener("click", (e) => {
    const t = e.target.closest("[data-tab]");
    if (t) { filter = t.dataset.tab; return adminRender(); }
    const o = e.target.closest("[data-open]");
    if (o) return openReport(o.dataset.open);
    const a = e.target.closest("[data-accept]");
    if (a) return acceptReport(findRep(a.dataset.accept));
    const d = e.target.closest("[data-dismiss]");
    if (d) return dismissReport(findRep(d.dataset.dismiss));
  });
}

const findRep = (id) => state.reports.find((r) => r.id === id);
const matchFilter = (r, f) => (f === "resolved" ? r.status !== "pending" : r.status === f);
const userById = (id) => state.users.find((u) => u.id === id);
const restName = (id) => (state.restaurants.find((r) => r.id === id) || {}).name || "مطعم محذوف";

function adminRender() {
  const n = (f) => state.reports.filter((r) => matchFilter(r, f)).length;
  const list = state.reports.filter((r) => matchFilter(r, filter)).sort((a, b) => b.reportedAt.localeCompare(a.reportedAt));
  const rows = list.map((r) => `<tr class="hover:bg-cream/60">
      <td class="${TD} font-semibold">${esc(restName(r.snapshot.restaurantId))}</td>
      <td class="${TD}" data-label="صاحب التعليق">${esc(authorOf(r.snapshot))}</td>
      <td class="${TD} td-wide max-w-[280px]" data-label="نص التعليق"><p class="line-clamp-2 text-ink/85">${esc(r.snapshot.text)}</p></td>
      <td class="${TD}" data-label="سبب الإبلاغ"><span class="whitespace-nowrap rounded-full bg-cream-2 px-2.5 py-1 text-xs font-semibold">${esc(reasonLabel(r.reason))}</span></td>
      <td class="${TD} whitespace-nowrap" data-label="تاريخ الإبلاغ">${formatDate(r.reportedAt)}</td>
      <td class="${TD}" data-label="الحالة"><div>${statusBadge(r.status, r.status === "pending" ? "قيد المراجعة" : r.status === "removed" ? "مُعالج – حُذف" : "مُعالج – أُبقي")}
        ${r.decidedAt ? `<span class="mt-1 block text-xs text-muted">${formatDate(r.decidedAt)}</span>` : ""}</div></td>
      <td class="${TD}"><div class="flex items-center gap-1.5">
        <button type="button" data-open="${r.id}" class="${btn("outline", "sm")}">${icon("eye", "size-4")} فتح</button>
        ${r.status === "pending" ? `
          <button type="button" data-accept="${r.id}" title="قبول البلاغ وحذف التقييم" class="${btn("danger", "sm")}">${icon("trash", "size-4")} قبول البلاغ</button>
          <button type="button" data-dismiss="${r.id}" title="رفض البلاغ والإبقاء على التقييم" class="${btn("secondary", "sm")}">${icon("shieldCheck", "size-4")} رفض البلاغ</button>` : ""}
      </div></td>
    </tr>`).join("");

  $("#admin-main").innerHTML = `
    ${pageHead("بلاغات التقييمات", "قبول البلاغ يحذف التقييم، ورفضه يُبقي التقييم ظاهرًا. لا شيء يُحذف قبل قرارك.")}
    <div class="mb-5">${tabsHtml(filter, [
      { id: "pending", label: "بلاغات معلّقة", count: n("pending") },
      { id: "resolved", label: "تمت معالجتها", count: n("resolved") },
      { id: "removed", label: "تعليقات محذوفة", count: n("removed") },
      { id: "kept", label: "تعليقات مُبقاة", count: n("kept") },
    ])}</div>
    ${tableHtml(["المطعم", "صاحب التعليق", "نص التعليق", "سبب الإبلاغ", "تاريخ الإبلاغ", "الحالة", "الإجراءات"], rows,
      filter === "pending" ? "لا بلاغات تنتظر المراجعة." : "لا بلاغات في هذا التصنيف.")}`;
}

function openReport(id) {
  const rep = state.reports.find((r) => r.id === id);
  const author = userById(rep.snapshot.userId);
  const authorName = authorOf(rep.snapshot);
  const sameAuthor = (x) => (rep.snapshot.userId ? x.userId === rep.snapshot.userId : x.deviceId && x.deviceId === rep.snapshot.deviceId);
  const others = state.reports.filter((r) => r.reviewId === rep.reviewId && r.id !== rep.id).length;
  const authorReviews = state.reviews.filter(sameAuthor).length;
  const authorReports = state.reports.filter((x) => sameAuthor(x.snapshot)).length;
  const reporter = userById(rep.reporterId);

  opened = openModal({
    title: "مراجعة بلاغ", size: "lg", onClose: () => (opened = null),
    footer: rep.status === "pending"
      ? `<button type="button" data-keep class="${btn("outline")}">${icon("shieldCheck", "size-4")} رفض البلاغ (إبقاء التقييم)</button>
         <button type="button" data-remove class="${btn("danger")}">${icon("trash", "size-4")} قبول البلاغ (حذف التقييم)</button>` : "",
    body: `<div class="space-y-5">
      <div class="flex flex-wrap items-center gap-2 text-sm">
        <span class="rounded-full bg-danger-soft px-3 py-1 font-semibold text-danger">${esc(reasonLabel(rep.reason))}</span>
        <span class="text-muted">أبلغ عنه ${esc(reporter ? reporter.fullName : "زائر")} في ${formatDate(rep.reportedAt)}</span>
        ${others ? `<span class="text-muted">+ ${others} بلاغ آخر على نفس التعليق</span>` : ""}
      </div>
      ${rep.note ? `<p class="rounded-2xl bg-cream-2 px-4 py-3 text-[15px]"><span class="text-muted">ملاحظة المُبلّغ: </span>${esc(rep.note)}</p>` : ""}
      <article class="rounded-2xl border border-line p-5">
        <div class="flex items-center gap-3">
          ${avatar(authorName, null, 44)}
          <div>
            <p class="font-semibold">${esc(authorName)} ${author ? `<span class="text-sm font-normal text-muted" dir="ltr">@${esc(author.username)}</span>` : `<span class="rounded-full bg-cream-2 px-2 py-0.5 text-xs font-normal text-muted">زائر</span>`}</p>
            <p class="flex items-center gap-2 text-sm text-muted">${stars(rep.snapshot.rating, 13)} على ${esc(restName(rep.snapshot.restaurantId))}</p>
          </div>
        </div>
        <p class="mt-4 text-[16px] leading-[1.9]">${esc(rep.snapshot.text)}</p>
        ${rep.snapshot.images.length ? `<div class="mt-4 flex flex-wrap gap-2">${rep.snapshot.images.map((src, i) => photo(src, `صورة مرفقة ${i + 1}`, "size-28 rounded-2xl")).join("")}</div>` : ""}
      </article>
      <dl class="grid grid-cols-3 gap-3 text-center">
        <div class="rounded-2xl bg-cream-2 px-3 py-3"><dd class="font-display text-xl font-bold text-forest">${author ? formatDate(author.joinedAt) : "-"}</dd><dt class="text-xs text-muted">تاريخ التسجيل</dt></div>
        <div class="rounded-2xl bg-cream-2 px-3 py-3"><dd class="font-display text-xl font-bold text-forest">${authorReviews}</dd><dt class="text-xs text-muted">تعليقات منشورة</dt></div>
        <div class="rounded-2xl bg-cream-2 px-3 py-3"><dd class="font-display text-xl font-bold text-forest">${authorReports}</dd><dt class="text-xs text-muted">بلاغات على تعليقاته</dt></div>
      </dl>
      ${rep.status !== "pending" ? `<p class="rounded-2xl bg-pista-light px-4 py-3 text-[15px] text-forest">
        القرار: ${rep.status === "removed" ? "حُذف التعليق" : "أُبقي التعليق"} بتاريخ ${formatDate(rep.decidedAt)}. يُحتفظ بنسخة من نص التعليق في هذا السجل.</p>` : ""}
    </div>`,
  });
  const keep = $("[data-keep]", opened.el), remove = $("[data-remove]", opened.el);
  if (keep) keep.onclick = () => dismissReport(rep);
  if (remove) remove.onclick = () => acceptReport(rep);
}

/** رفض البلاغ: يبقى التقييم ظاهرًا */
function dismissReport(rep) {
  if (opened) opened.close();
  Store.resolveReport(rep.id, "kept");
  toast("رُفض البلاغ وبقي التقييم ظاهرًا");
}

/** قبول البلاغ: يُحذف التقييم من صفحة المطعم */
function acceptReport(rep) {
  confirmDialog({
    title: "قبول البلاغ وحذف التقييم؟", confirmLabel: "احذف التقييم",
    body: "سيُزال التقييم من صفحة المطعم ولن يظهر للزوار، ويُعاد حساب تقييم المطعم. يُسجَّل القرار في سجل البلاغات.",
    onConfirm: () => {
      if (opened) opened.close();
      Store.resolveReport(rep.id, "removed");
      toast("قُبل البلاغ وحُذف التقييم");
    },
  });
}
