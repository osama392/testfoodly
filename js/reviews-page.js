/* صفحة التقييمات: reviews.html?id=al-bayader لتقييمات مطعم، وبدون id لأحدث التقييمات في كل المطاعم */

const restaurantId = param("id");
let sort = "newest";        // ترتيب التعليقات
let starFilter = 0;         // 0 = كل التقييمات
let built = false;          // هل رُسم هيكل الصفحة؟

const getRestaurant = () => state.restaurants.find((x) => x.id === restaurantId);
const visible = (r) => r && (r.status === "approved" || Store.isAdmin);

function renderPage() {
  const root = $("#reviews-page");
  if (!restaurantId) return renderAll(root);
  const r = getRestaurant();
  if (!visible(r)) {
    built = false;
    root.innerHTML = `<div class="mx-auto max-w-2xl py-24">${emptyState({
      iconName: "utensils", title: "هذا المطعم غير متاح",
      body: "ربما لم تتم الموافقة عليه بعد أو أُزيل من القائمة العامة.",
      action: `<a href="reviews.html" class="${btn()}">أحدث التقييمات</a>`,
    })}</div>`;
    return;
  }
  if (!built) build(r);
  renderReviews(r);
}

/* ---------- كل المطاعم: أحدث التقييمات ---------- */
function renderAll(root) {
  document.title = "التقييمات | Foodly";
  const list = state.reviews.filter((x) => visible(state.restaurants.find((r) => r.id === x.restaurantId)))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 30);
  const nameOf = (id) => state.restaurants.find((r) => r.id === id).name;
  root.innerHTML = `
    <h1 class="mt-6 text-4xl font-bold sm:text-5xl">التقييمات</h1>
    <p class="mb-8 mt-2 max-w-2xl text-lg text-muted">أحدث تجارب الزوار في مطاعم Foodly. اضغط على اسم المطعم لقراءة كل تقييماته أو إضافة تقييمك.</p>
    <div class="space-y-4">${list.map((x) => `<div>
      <a href="${reviewsUrl(x.restaurantId)}" class="mb-2 inline-flex items-center gap-1.5 text-sm font-semibold text-leaf hover:underline">${icon("utensils", "size-4")} ${esc(nameOf(x.restaurantId))}</a>
      ${reviewCard(x)}
    </div>`).join("")}</div>`;
}

/* ---------- مطعم واحد: الهيكل الثابت (يُرسم مرة واحدة) ---------- */
function build(r) {
  built = true;
  document.title = `تقييمات ${r.name} | Foodly`;
  const root = $("#reviews-page");
  root.innerHTML = `
    <nav aria-label="مسار التنقل" class="mb-4 flex min-w-0 items-center gap-1.5 whitespace-nowrap text-sm text-muted sm:mb-6">
      <a href="index.html" class="hover:text-leaf">الرئيسية</a>${icon("chevronLeft", "size-4")}
      <a href="${restaurantUrl(r.id)}" class="truncate hover:text-leaf">${esc(r.name)}</a>${icon("chevronLeft", "size-4")}
      <span class="text-ink">التقييمات</span>
    </nav>
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="text-[34px] font-bold leading-tight sm:text-5xl">تقييمات ${esc(r.name)}</h1>
        <p class="mt-2 text-muted">${esc(cuisineLabel(r.cuisine))} · ${esc(govLabel(r.governorate))}، ${esc(r.area)}</p>
      </div>
      <a href="${restaurantUrl(r.id)}" class="${btn("outline")}">${icon("chevronRight", "size-4")} صفحة المطعم</a>
    </div>

    <section id="reviews" class="pt-8">
      <div class="grid gap-8 lg:grid-cols-[340px_1fr]">
        <aside class="space-y-6 lg:sticky lg:top-40 lg:self-start">
          <div id="summary" class="rounded-3xl border border-line bg-white p-5 sm:p-6"></div>
          <div id="review-form" class="scroll-mt-32 rounded-3xl border border-line bg-white p-5 sm:scroll-mt-40 sm:p-6">
            <h2 class="mb-1 text-xl font-bold">أضف تقييمك</h2>
            <p class="mb-5 text-sm text-muted">شارك تجربتك باسمك، بدون حساب.</p>
            <div id="form-box"></div>
          </div>
        </aside>
        <div id="reviews-list" class="scroll-mt-40">
          <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p id="list-head" class="text-muted"></p>
            <label class="flex items-center gap-2 text-sm">
              <span class="text-muted">ترتيب:</span>
              <select id="sort" class="field !w-auto !py-2 text-sm">
                <option value="newest">الأحدث</option>
                <option value="highest">الأعلى تقييمًا</option>
                <option value="lowest">الأقل تقييمًا</option>
              </select>
            </label>
          </div>
          <div id="list"></div>
          <p class="mt-6 text-xs text-muted">يُحسب التقييم تلقائيًا من التقييمات المنشورة.</p>
        </div>
      </div>
    </section>`;

  // نموذج التقييم يُركَّب مرة واحدة حتى لا يضيع ما يكتبه الزائر
  mountReviewForm($("#form-box"), reviewFormOpts());

  root.addEventListener("click", (e) => {
    const z = e.target.closest("[data-zoom]");
    if (z) return openLightbox(r.name, [z.dataset.zoom]);
    const sf = e.target.closest("[data-star-filter]");
    if (sf) { const n = +sf.dataset.starFilter; starFilter = starFilter === n ? 0 : n; return renderReviews(getRestaurant()); }
    if (e.target.closest("[data-show-all]")) { starFilter = 0; return renderReviews(getRestaurant()); }
    const rep = e.target.closest("[data-report]");
    if (rep) return openReportDialog(state.reviews.find((x) => x.id === rep.dataset.report));
    const ed = e.target.closest("[data-edit]");
    if (ed) return editReview(state.reviews.find((x) => x.id === ed.dataset.edit));
    const del = e.target.closest("[data-delete]");
    if (del) return deleteReview(state.reviews.find((x) => x.id === del.dataset.delete));
  });
  $("#sort").addEventListener("change", (e) => { sort = e.target.value; renderReviews(getRestaurant()); });
  if (location.hash === "#review-form") setTimeout(() => scrollToId("review-form"), 50);
}

// خيارات نموذج التقييم لإعادة تركيبه فارغًا بعد النشر
function reviewFormOpts() {
  const r = getRestaurant();
  return {
    submitLabel: "أضف تقييمك",
    onSubmit: (d) => {
      sort = "newest";
      starFilter = 0;
      Store.addReview({ restaurantId: r.id, ...d });
      mountReviewForm($("#form-box"), reviewFormOpts());
      toast("نُشر تقييمك. شكرًا لمشاركة تجربتك!");
      setTimeout(() => scrollToId("reviews-list"), 50);
    },
  };
}

/* ---------- الأجزاء المتغيرة ---------- */
function renderReviews(r) {
  const s = Store.stats(r.id);

  // ملخص التقييم وتوزيع النجوم
  $("#summary").innerHTML = `
    <div class="flex items-center gap-4">
      <span class="font-display text-6xl font-bold leading-none text-forest">${s.count ? s.avg.toFixed(1) : "–"}</span>
      <div>${stars(s.avg, 18)}<p class="mt-1 text-sm text-muted">من 5، بناءً على ${reviewsWord(s.count)}</p></div>
    </div>
    <div class="mt-5 space-y-1.5">
      ${[5, 4, 3, 2, 1].map((n) => {
        const pct = s.count ? (s.dist[n - 1] / s.count) * 100 : 0;
        const on = starFilter === n;
        return `<button type="button" data-star-filter="${n}" aria-pressed="${on}"
          class="flex w-full items-center gap-3 rounded-lg px-1.5 py-1 text-sm transition-colors ${on ? "bg-pista-light" : "hover:bg-cream-2"}">
          <span class="w-14 text-start text-ink/80">${n} نجوم</span>
          <span class="h-2 flex-1 overflow-hidden rounded-full bg-cream-2"><span class="block h-full rounded-full bg-star" style="width:${pct}%"></span></span>
          <span class="w-9 text-end tabular-nums text-muted">${Math.round(pct)}%</span>
        </button>`;
      }).join("")}
    </div>
    <p class="mt-3 text-xs text-muted">اضغط على صف لعرض التعليقات بهذا التقييم فقط.</p>`;

  // قائمة التعليقات
  const cmp = {
    newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
    highest: (a, b) => b.rating - a.rating || b.createdAt.localeCompare(a.createdAt),
    lowest: (a, b) => a.rating - b.rating || b.createdAt.localeCompare(a.createdAt),
  };
  const live = state.reviews.filter((x) => x.restaurantId === r.id);
  const list = live.filter((x) => !starFilter || x.rating === starFilter).sort(cmp[sort]);
  $("#sort").value = sort;
  $("#list-head").innerHTML =
    (live.length ? `${list.length} من تعليقات الزوار${starFilter ? ` بتقييم ${starFilter} نجوم` : ""}` : "") +
    (starFilter ? ` <button type="button" data-show-all class="ms-2 font-semibold text-leaf hover:underline">عرض الكل</button>` : "");
  $("#list").innerHTML = list.length
    ? `<div class="space-y-4">${list.map((x) => reviewCard(x, { canReport: true, editable: true })).join("")}</div>`
    : emptyState({
        iconName: "message",
        title: starFilter ? `لا توجد تعليقات بتقييم ${starFilter} نجوم` : "لا توجد تعليقات مكتوبة بعد",
        body: starFilter ? "اختر تقييمًا آخر أو اعرض كل التعليقات." : "كن أول من يكتب عن تجربته في هذا المطعم.",
      });
}

/* ---------- تعديل وحذف تقييم الزائر (من نفس المتصفح) ---------- */

function editReview(review) {
  const m = openModal({ title: "تعديل تقييمك", body: "<div data-form></div>" });
  mountReviewForm($("[data-form]", m.el), {
    initial: review,
    submitLabel: "احفظ التعديلات",
    onCancel: m.close,
    onSubmit: (d) => { m.close(); Store.updateReview(review.id, d); toast("حُفظت التعديلات على تقييمك"); },
  });
}

function deleteReview(review) {
  confirmDialog({
    title: "حذف التقييم؟", confirmLabel: "احذف التقييم",
    body: "سيُحذف تقييمك مع صوره، ويُعاد حساب تقييم المطعم. لا يمكن التراجع عن الحذف.",
    onConfirm: () => { Store.deleteReview(review.id); toast("حُذف تقييمك"); },
  });
}
