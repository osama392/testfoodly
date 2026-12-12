/* الصفحة الرئيسية: البحث، أفضل المطاعم، الاستكشاف */

const QUICK_GOVS = ["amman", "irbid", "zarqa", "aqaba", "madaba", "jerash"];
let filters = { ...EMPTY_FILTERS };
let explore;

function setFilters(f) {
  filters = f;
  renderPage();
}

function initPage() {
  $("#hero-gov").innerHTML = govOptions();
  $("#hero-q").addEventListener("input", (e) => setFilters({ ...filters, q: e.target.value }));
  $("#hero-gov").addEventListener("change", (e) => setFilters({ ...filters, gov: e.target.value }));
  $("#hero-search").addEventListener("submit", (e) => { e.preventDefault(); scrollToId("top"); });
  $$("[data-scroll]").forEach((b) => b.addEventListener("click", () => scrollToId(b.dataset.scroll)));
  $("#quick-govs").addEventListener("click", (e) => {
    const b = e.target.closest("[data-gov]");
    if (b) setFilters({ ...filters, gov: filters.gov === b.dataset.gov ? "" : b.dataset.gov });
  });
  explore = mountExplore($("#explore-box"), () => filters, setFilters);
}

function renderPage() {
  const where = filters.gov ? govLabel(filters.gov) : "الأردن";
  $("#hero-count").textContent = Store.publicRestaurants.length;
  if ($("#hero-q").value !== filters.q) $("#hero-q").value = filters.q;
  $("#hero-gov").value = filters.gov;

  // بطاقة المطعم المميّز فوق الأقواس
  const featured = Store.publicRestaurants.find((r) => r.id === "al-bayader");
  if (featured) {
    const fs = Store.stats(featured.id);
    $("#featured").innerHTML = `<a href="${restaurantUrl(featured.id)}"
      class="absolute -bottom-5 right-1/2 flex translate-x-1/2 items-center gap-3 whitespace-nowrap rounded-2xl border border-line bg-white/95 px-4 py-3 shadow-lift backdrop-blur hover:border-pista sm:right-[58%]">
      <span class="font-display text-2xl font-bold text-forest">${fs.avg.toFixed(1)}</span>
      <span class="flex flex-col leading-tight">
        <span class="text-sm font-bold text-ink">${esc(featured.name)}، ${esc(govLabel(featured.governorate))}</span>
        <span class="flex items-center gap-1.5 text-xs text-muted">${stars(fs.avg, 12)} ${reviewsWord(fs.count)}</span>
      </span>
    </a>`;
  } else $("#featured").innerHTML = "";

  $("#quick-govs").innerHTML = QUICK_GOVS.map((g) => {
    const on = filters.gov === g;
    return `<button type="button" data-gov="${g}" aria-pressed="${on}" class="min-h-10 shrink-0 rounded-full px-3.5 py-1.5 font-medium transition-colors sm:min-h-0 sm:px-3 sm:py-1 ${on ? "bg-leaf text-white" : "bg-white text-leaf ring-1 ring-line hover:bg-pista-light sm:bg-transparent sm:ring-0"}">${govLabel(g)}</button>`;
  }).join("");

  // أفضل 5 مطاعم في المحافظة المختارة
  $("#top-where").textContent = where;
  const top = filterRestaurants({ ...EMPTY_FILTERS, gov: filters.gov }).slice(0, 5);
  $("#top-list").innerHTML = top.length
    ? `<ol class="no-scrollbar rail -mx-4 mt-6 flex gap-4 overflow-x-auto px-4 pb-4 sm:mt-8 sm:gap-5 lg:mx-0 lg:grid lg:grid-cols-5 lg:overflow-visible lg:px-0">
        ${top.map((r, i) => {
          const s = Store.stats(r.id);
          return `<li class="w-[44vw] max-w-[220px] shrink-0 sm:w-[220px] lg:w-auto lg:max-w-none">
            <a href="${restaurantUrl(r.id)}" class="group block">
              <div class="relative">
                <div class="arch aspect-[3/4] overflow-hidden bg-pista-light shadow-soft transition-shadow group-hover:shadow-lift">
                  ${photo(r.cover, r.name, "size-full transition-transform duration-500 group-hover:scale-[1.05]", "(max-width: 639px) 45vw, 220px")}
                </div>
                <span class="absolute -bottom-4 right-2 flex size-10 sm:right-3 sm:size-11 items-center justify-center rounded-full border-4 border-cream bg-leaf font-display text-lg font-bold text-white">${i + 1}</span>
              </div>
              <h3 class="mt-6 text-base font-bold leading-snug group-hover:text-leaf sm:text-lg">${esc(r.name)}</h3>
              <p class="mt-0.5 flex items-center gap-1.5 text-sm">${stars(s.avg, 13)} <b>${s.avg.toFixed(1)}</b> <span class="text-muted">(${s.count})</span></p>
              <p class="truncate text-sm text-muted">${esc(govLabel(r.governorate))}، ${esc(r.area)}</p>
            </a>
          </li>`;
        }).join("")}
      </ol>`
    : `<p class="mt-6 rounded-2xl bg-cream-2 px-5 py-4 text-muted">لا توجد مطاعم معتمدة في ${esc(where)} حتى الآن. هل تعرف مطعمًا يستحق؟ شارك صاحبه رابط «أضف مطعمك».</p>`;

  $("#explore-sub").textContent = `كل المطاعم المعتمدة${filters.gov ? ` في ${govLabel(filters.gov)}` : ""}، بتقييماتها العالية والمتوسطة.`;
  explore.render();
}
