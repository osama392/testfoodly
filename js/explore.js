/* =====================================================================
   استكشاف المطاعم: البحث والفلاتر والترتيب وشبكة البطاقات.
   تستخدمه الصفحة الرئيسية وصفحة «استكشف المطاعم».
   ===================================================================== */

const EMPTY_FILTERS = { q: "", gov: "", cuisine: "", sort: "rating" };

/** ترجع المطاعم المعتمدة بعد تطبيق الفلاتر والترتيب */
function filterRestaurants(f) {
  const enabled = new Set(state.settings.categories.filter((c) => c.enabled).map((c) => c.id));
  const q = f.q.trim().replace(/^مطعم\s+/, "");
  const list = Store.publicRestaurants
    .filter((r) => enabled.has(r.cuisine))
    .filter((r) => !f.gov || r.governorate === f.gov)
    .filter((r) => !f.cuisine || r.cuisine === f.cuisine)
    .filter((r) => !q || r.name.includes(q) || r.area.includes(q))
    .map((r) => ({ r, s: Store.stats(r.id) }));
  const by = {
    rating: (a, b) => b.s.avg - a.s.avg || b.s.count - a.s.count,
    newest: (a, b) => b.r.createdAt.localeCompare(a.r.createdAt),
    popular: (a, b) => b.s.count - a.s.count,
    name: (a, b) => a.r.name.localeCompare(b.r.name, "ar"),
  };
  return list.sort(by[f.sort]).map((x) => x.r);
}

/**
 * يرسم أدوات البحث والنتائج داخل root.
 * getFilters / setFilters: الصفحة تملك حالة الفلاتر.
 * ترجع { render } لإعادة رسم النتائج بعد أي تغيير.
 */
function mountExplore(root, getFilters, setFilters) {
  const set = (p) => setFilters({ ...getFilters(), ...p });
  root.innerHTML = `
    <div class="grid grid-cols-2 gap-2 rounded-3xl border border-line bg-white p-2.5 shadow-soft sm:gap-3 sm:p-3 md:grid-cols-[1.6fr_1fr_1fr]">
      <label class="relative col-span-2 block md:col-span-1">
        <span class="sr-only">ابحث باسم المطعم</span>
        ${icon("search", "pointer-events-none absolute right-4 top-1/2 size-5 -translate-y-1/2 text-muted")}
        <input data-x="q" type="search" enterkeyhint="search" placeholder="ابحث باسم المطعم أو المنطقة" class="field !border-transparent !bg-cream-2 !py-3 pr-11">
      </label>
      <label class="block">
        <span class="sr-only">المحافظة</span>
        <select data-x="gov" class="field !border-transparent !bg-cream-2 !py-3">${govOptions()}</select>
      </label>
      <label class="block">
        <span class="sr-only">الترتيب</span>
        <select data-x="sort" class="field !border-transparent !bg-cream-2 !py-3">
          <option value="rating">الأعلى تقييمًا</option>
          <option value="newest">الأحدث على Foodly</option>
          <option value="popular">الأكثر تقييمًا</option>
          <option value="name">أبجديًا</option>
        </select>
      </label>
    </div>
    <div data-x="chips" class="no-scrollbar rail -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 sm:mt-4" role="group" aria-label="نوع المطبخ"></div>
    <p data-x="count" class="mt-4 text-sm text-muted sm:mt-6" aria-live="polite"></p>
    <div data-x="results"></div>`;

  const el = (k) => $(`[data-x="${k}"]`, root);
  el("q").addEventListener("input", (e) => set({ q: e.target.value }));
  el("gov").addEventListener("change", (e) => set({ gov: e.target.value }));
  el("sort").addEventListener("change", (e) => set({ sort: e.target.value }));
  el("chips").addEventListener("click", (e) => {
    const b = e.target.closest("[data-cuisine]");
    if (b) set({ cuisine: b.dataset.cuisine });
  });
  el("results").addEventListener("click", (e) => {
    if (e.target.closest("[data-clear]")) setFilters({ ...EMPTY_FILTERS });
  });

  function render() {
    const f = getFilters();
    if (el("q").value !== f.q) el("q").value = f.q;
    el("gov").value = f.gov;
    el("sort").value = f.sort;

    const enabled = cuisines.filter((c) => (state.settings.categories.find((x) => x.id === c.id) || {}).enabled);
    el("chips").innerHTML = [{ id: "", label: "الكل" }, ...enabled].map((c) => {
      const on = f.cuisine === c.id;
      return `<button type="button" data-cuisine="${c.id}" aria-pressed="${on}"
        class="min-h-11 shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${on ? "border-leaf bg-leaf text-white" : "border-line bg-white text-ink/80 hover:border-pista"}">${esc(c.label)}</button>`;
    }).join("");

    const list = filterRestaurants(f);
    const n = list.length;
    el("count").textContent = n ? `${n} ${n > 10 ? "مطعمًا" : n > 2 ? "مطاعم" : n === 2 ? "مطعمان" : "مطعم واحد"}` : "";
    const dirty = f.q || f.gov || f.cuisine;
    el("results").innerHTML = n
      ? `<div class="mt-3 grid gap-3 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">${list.map((r) => restaurantCard(r)).join("")}</div>`
      : `<div class="mt-3">${emptyState({
          iconName: "searchX",
          title: "لا توجد مطاعم تطابق بحثك",
          body: f.gov ? "لم تُسجَّل مطاعم بهذه المواصفات في هذه المحافظة بعد. جرّب محافظة أخرى أو امسح الفلاتر." : "جرّب كلمة بحث أقصر أو امسح الفلاتر.",
          action: dirty ? `<button type="button" data-clear class="${btn("secondary")}">امسح الفلاتر</button>` : "",
        })}</div>`;
  }

  return { render };
}
