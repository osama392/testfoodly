/* صفحة تفاصيل المطعم: restaurant.html?id=al-bayader */

const restaurantId = param("id");
let cat = "mains";          // قسم المنيو الظاهر
let sort = "newest";        // ترتيب التعليقات
let starFilter = 0;         // 0 = كل التقييمات
let built = false;          // هل رُسم هيكل الصفحة؟

function getRestaurant() {
  return state.restaurants.find((x) => x.id === restaurantId);
}

function renderPage() {
  const root = $("#restaurant");
  const r = getRestaurant();
  if (!r || (r.status !== "approved" && !Store.isAdmin)) {
    built = false;
    document.title = "مطعم غير متاح | Foodly";
    root.innerHTML = `<div class="mx-auto max-w-2xl py-24">${emptyState({
      iconName: "utensils", title: "هذا المطعم غير متاح",
      body: "ربما لم تتم الموافقة عليه بعد أو أُزيل من القائمة العامة.",
      action: `<a href="restaurants.html" class="${btn()}">تصفّح المطاعم المتاحة</a>`,
    })}</div>`;
    return;
  }
  if (!built) build(r);
  renderHeader(r);
  renderMenu(r);
  renderReviews(r);
}

/* ---------- الهيكل الثابت للصفحة (يُرسم مرة واحدة) ---------- */
function build(r) {
  built = true;
  document.title = `${r.name} | Foodly`;
  const photos = [r.cover, ...r.gallery.filter((g) => g !== r.cover)].filter(Boolean);
  const embed = `https://maps.google.com/maps?q=${encodeURIComponent(r.address)}&z=15&output=embed`;

  $("#restaurant").innerHTML = `
    <p id="hidden-note" class="mb-4 hidden rounded-2xl bg-amber-soft px-4 py-3 text-sm text-[#8a6412]">هذا المطعم مخفي عن الزوار. تراه لأنك مسؤول.</p>
    <nav aria-label="مسار التنقل" class="mb-4 flex min-w-0 items-center gap-1.5 whitespace-nowrap text-sm text-muted sm:mb-6">
      <a href="index.html" class="hover:text-leaf">الرئيسية</a>${icon("chevronLeft", "size-4")}
      <a href="restaurants.html?gov=${r.governorate}" class="hover:text-leaf">${esc(govLabel(r.governorate))}</a>${icon("chevronLeft", "size-4")}
      <span class="truncate text-ink">${esc(r.name)}</span>
    </nav>

    <!-- ========== الرأس ========== -->
    <section class="grid gap-6 sm:gap-8 lg:grid-cols-[1fr_1.1fr] lg:gap-12">
      <div class="order-2 flex flex-col lg:order-1 lg:py-6">
        <span class="w-fit rounded-full bg-pista-light px-3 py-1 text-sm font-semibold text-forest">${esc(cuisineLabel(r.cuisine))}</span>
        <h1 class="mt-3 text-[34px] font-bold leading-tight sm:mt-4 sm:text-5xl">${esc(r.name)}</h1>
        <div id="head-rating" class="mt-3 sm:mt-4 flex flex-wrap items-center gap-3 text-lg"></div>
        <p class="mt-4 max-w-lg text-base leading-relaxed text-ink/80 sm:mt-5 sm:text-lg">${esc(r.blurb)}</p>
        <dl class="mt-5 space-y-2.5 text-[15px] sm:mt-6">
          <div class="flex items-start gap-2.5">${icon("mapPin", "mt-1 size-[18px] shrink-0 text-leaf")}<dt class="sr-only">العنوان</dt><dd>${esc(govLabel(r.governorate))}، ${esc(r.address)}</dd></div>
          <div class="flex items-center gap-2.5">${icon("clock", "size-[18px] shrink-0 text-leaf")}<dt class="sr-only">ساعات العمل</dt><dd>${esc(r.hours)}</dd></div>
        </dl>
        <div class="mt-6 grid grid-cols-2 gap-2.5 sm:mt-8 sm:flex sm:flex-wrap">
          <a href="${addReviewUrl(r.id)}" class="${btn("primary", "lg")}">أضف تقييمك</a>
          <a href="${esc(r.mapsUrl)}" target="_blank" rel="noreferrer" class="${btn("outline", "lg")}">${icon("map", "size-[18px]")} الخريطة</a>
        </div>
      </div>
      <button type="button" data-gallery="0" aria-label="عرض صورة الغلاف بحجم أكبر" class="arch order-1 aspect-[4/3.4] overflow-hidden bg-pista-light shadow-lift lg:order-2">
        ${photo(r.cover, r.name, "size-full", "(max-width: 1023px) 100vw, 55vw", true)}
      </button>
    </section>

    <!-- ========== تنقل بين الأقسام ========== -->
    <nav aria-label="أقسام الصفحة" class="sticky top-16 z-30 -mx-4 mt-10 border-b lg:top-[72px] lg:mt-12 border-line bg-cream/90 px-4 backdrop-blur sm:mx-0 sm:px-0">
      <ul class="no-scrollbar flex gap-1 overflow-x-auto py-1.5 text-[15px] font-semibold sm:py-2">
        <li><a href="#gallery" class="flex min-h-10 items-center whitespace-nowrap rounded-full px-4 py-2 text-ink/75 hover:bg-pista-light hover:text-forest">الصور</a></li>
        <li><a href="#menu" class="flex min-h-10 items-center whitespace-nowrap rounded-full px-4 py-2 text-ink/75 hover:bg-pista-light hover:text-forest">المنيو</a></li>
        <li><a href="#location" class="flex min-h-10 items-center whitespace-nowrap rounded-full px-4 py-2 text-ink/75 hover:bg-pista-light hover:text-forest">الموقع</a></li>
        <li><a href="#reviews" id="nav-reviews" class="flex min-h-10 items-center whitespace-nowrap rounded-full px-4 py-2 text-ink/75 hover:bg-pista-light hover:text-forest"></a></li>
      </ul>
    </nav>

    <!-- ========== معرض الصور ========== -->
    <section id="gallery" class="scroll-mt-32 pt-8 sm:scroll-mt-36 sm:pt-12">
      <h2 class="text-2xl font-bold sm:text-3xl">معرض الصور</h2>
      <p class="mt-1 text-muted">صور من صاحب المطعم للمكان والأطباق. اضغط على أي صورة لتكبيرها.</p>
      <div class="mt-5 grid grid-cols-2 gap-2 sm:mt-6 sm:grid-cols-4 sm:grid-rows-2 sm:gap-3">
        ${photos.slice(0, 5).map((p, i) => `<button type="button" data-gallery="${i}"
            class="group relative overflow-hidden rounded-2xl bg-pista-light ${i === 0 ? "col-span-2 row-span-2 aspect-square sm:aspect-auto" : "aspect-square"}"
            aria-label="عرض الصورة ${i + 1} من ${photos.length}">
            ${photo(p, `${r.name}، صورة ${i + 1}`, "size-full transition-transform duration-500 group-hover:scale-105", i === 0 ? "(max-width: 639px) 100vw, 50vw" : "(max-width: 639px) 50vw, 25vw")}
            ${i === 4 && photos.length > 5 ? `<span class="absolute inset-0 flex items-center justify-center bg-forest/55 font-display text-2xl font-bold text-white">+${photos.length - 5}</span>` : ""}
          </button>`).join("")}
      </div>
    </section>

    <!-- ========== المنيو ========== -->
    <section id="menu" class="scroll-mt-32 pt-12 sm:scroll-mt-36 sm:pt-16"></section>

    <!-- ========== الموقع ========== -->
    <section id="location" class="scroll-mt-32 pt-12 sm:scroll-mt-36 sm:pt-16">
      <h2 class="text-2xl font-bold sm:text-3xl">الموقع</h2>
      <div class="mt-6 grid overflow-hidden rounded-3xl border border-line bg-white lg:grid-cols-[1fr_1.6fr]">
        <div class="flex flex-col justify-center gap-3 p-5 sm:gap-4 sm:p-8">
          <p class="flex items-start gap-2.5 text-lg">${icon("mapPin", "mt-1.5 size-5 shrink-0 text-leaf")}${esc(r.address)}</p>
          <p class="text-muted">محافظة ${esc(govLabel(r.governorate))}، منطقة ${esc(r.area)}</p>
          <a href="${esc(r.mapsUrl)}" target="_blank" rel="noreferrer" class="${btn("primary", "lg", "w-full sm:w-fit")}">${icon("map", "size-5")} عرض الموقع على الخريطة</a>
        </div>
        <iframe title="خريطة ${esc(r.name)}" src="${embed}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" class="h-72 w-full border-0 bg-cream-2 lg:h-full lg:min-h-80"></iframe>
      </div>
    </section>

    <!-- ========== التقييمات ========== -->
    <section id="reviews" class="scroll-mt-32 pt-12 sm:scroll-mt-36 sm:pt-16">
      <div class="flex flex-wrap items-end justify-between gap-4">
        <h2 class="text-2xl font-bold sm:text-3xl">التقييمات</h2>
        <a href="${addReviewUrl(r.id)}" class="${btn("primary")}">${icon("pencil", "size-4")} أضف تقييمك</a>
      </div>
      <div class="mt-6 grid gap-8 lg:grid-cols-[340px_1fr]">
        <aside class="lg:sticky lg:top-40 lg:self-start">
          <div id="summary" class="rounded-3xl border border-line bg-white p-5 sm:p-6"></div>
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
        </div>
      </div>
    </section>`;

  // الأحداث (تفويض)
  const root = $("#restaurant");
  root.addEventListener("click", (e) => {
    const g = e.target.closest("[data-gallery]");
    if (g) return openLightbox(r.name, photos, +g.dataset.gallery);
    const z = e.target.closest("[data-zoom]");
    if (z) return openLightbox(r.name, [z.dataset.zoom]);
    const c = e.target.closest("[data-cat]");
    if (c) { cat = c.dataset.cat; return renderMenu(getRestaurant()); }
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
  // الرجوع من صفحة إضافة التقييم: الصفحة تُرسم بالـ JS فنمرّر للقسم بعد الرسم
  if (location.hash === "#reviews") setTimeout(() => scrollToId("reviews-list"), 60);
}

/* ---------- الأجزاء المتغيرة ---------- */

function renderHeader(r) {
  const s = Store.stats(r.id);
  $("#hidden-note").classList.toggle("hidden", r.status === "approved");
  $("#head-rating").innerHTML = ratingLine(s.avg, s.count, 20);
  $("#nav-reviews").textContent = `التقييمات (${s.count})`;
}

function renderMenu(r) {
  const cats = menuCategories.filter((c) => (r.menu[c.id] || []).length);
  const active = cats.find((c) => c.id === cat) ? cat : cats[0] && cats[0].id;

  $("#menu").innerHTML = `
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 class="text-2xl font-bold sm:text-3xl">قائمة الطعام</h2>
        <p class="mt-1 text-muted">الأسعار بالدينار الأردني وتشمل الضريبة.</p>
      </div>
    </div>
    ${cats.length ? `
      <div role="tablist" aria-label="أقسام المنيو" class="no-scrollbar rail -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:mt-6 sm:px-0">
        ${cats.map((c) => `<button role="tab" type="button" data-cat="${c.id}" aria-selected="${active === c.id}"
          class="min-h-11 shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${active === c.id ? "bg-forest text-white" : "bg-white text-ink/80 ring-1 ring-line hover:ring-pista"}">
          ${c.label} <span class="opacity-60">(${r.menu[c.id].length})</span></button>`).join("")}
      </div>
      <ul role="tabpanel" class="mt-3 grid sm:mt-6 gap-x-10 gap-y-2 md:grid-cols-2">
        ${r.menu[active].map((m) => `<li class="flex items-start gap-4 border-b border-line py-4">
          ${m.img ? `<button type="button" data-zoom="${esc(m.img)}" class="shrink-0 overflow-hidden rounded-2xl" aria-label="صورة ${esc(m.name)}">${photo(m.img, m.name, "size-[72px] sm:size-20", "80px")}</button>` : ""}
          <div class="min-w-0 flex-1">
            <div class="flex items-baseline gap-3">
              <h3 class="font-display text-[17px] font-bold leading-snug sm:text-lg">${esc(m.name)}</h3>
              <span class="flex-1 translate-y-[-4px] border-b border-dotted border-pista-soft" aria-hidden="true"></span>
              <span class="shrink-0 font-semibold text-leaf">${price(m.price)}</span>
            </div>
            <p class="mt-0.5 text-[15px] text-muted">${esc(m.desc)}</p>
          </div>
        </li>`).join("")}
      </ul>`
    : `<p class="mt-6 rounded-2xl bg-cream-2 px-5 py-4 text-muted">لم يُدخل صاحب المطعم أطباق المنيو بعد.</p>`}`;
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
