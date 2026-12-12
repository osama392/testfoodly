/* إدارة المطاعم: إخفاء وإظهار */

let q = "", gov = "", status = "approved";

function adminInit(main) {
  main.innerHTML = `
    ${pageHead("المطاعم", "المطاعم المعتمدة الظاهرة للزوار، وما أخفيته منها.")}
    <div class="mb-5 flex flex-wrap items-center gap-3">
      <div id="tabs"></div>
      <label class="relative min-w-56 flex-1">
        <span class="sr-only">ابحث عن مطعم</span>
        ${icon("search", "pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-muted")}
        <input id="q" placeholder="ابحث باسم المطعم" class="field !py-2 pr-10">
      </label>
      <select id="gov" class="field !w-auto !py-2" aria-label="المحافظة">${govOptions()}</select>
    </div>
    <div id="table"></div>`;
  $("#q").addEventListener("input", (e) => { q = e.target.value; adminRender(); });
  $("#gov").addEventListener("change", (e) => { gov = e.target.value; adminRender(); });
  main.addEventListener("click", (e) => {
    const t = e.target.closest("[data-tab]");
    if (t) { status = t.dataset.tab; return adminRender(); }
    const h = e.target.closest("[data-hide]");
    if (h) {
      const r = state.restaurants.find((x) => x.id === h.dataset.hide);
      return confirmDialog({
        title: `إخفاء ${r.name}؟`, confirmLabel: "أخفِ المطعم",
        body: "سيختفي المطعم من الصفحة الرئيسية ونتائج البحث. تبقى بياناته وتقييماته محفوظة، ويمكنك إظهاره لاحقًا من تبويب «مخفية».",
        onConfirm: () => { Store.setRestaurantStatus(r.id, "hidden"); toast(`أُخفي ${r.name} عن الزوار`); },
      });
    }
    const s = e.target.closest("[data-show]");
    if (s) {
      const r = state.restaurants.find((x) => x.id === s.dataset.show);
      Store.setRestaurantStatus(r.id, "approved");
      toast(`أُعيد ${r.name} إلى القائمة العامة`);
    }
  });
}

function adminRender() {
  const all = state.restaurants;
  $("#tabs").innerHTML = tabsHtml(status, [
    { id: "approved", label: "ظاهرة", count: all.filter((r) => r.status === "approved").length },
    { id: "hidden", label: "مخفية", count: all.filter((r) => r.status === "hidden").length },
  ]);
  const list = all
    .filter((r) => r.status === status && (!gov || r.governorate === gov) && (!q || r.name.includes(q.trim())))
    .map((r) => ({ r, s: Store.stats(r.id) }))
    .sort((a, b) => b.s.avg - a.s.avg);
  const rows = list.map(({ r, s }) => `<tr class="hover:bg-cream/60">
      <td class="${TD}"><div class="flex items-center gap-3">${photo(r.cover, "", "size-11 shrink-0 rounded-xl")}<span class="font-semibold">${esc(r.name)}</span></div></td>
      <td class="${TD}" data-label="المحافظة">${esc(govLabel(r.governorate))}</td>
      <td class="${TD} whitespace-nowrap text-muted" data-label="النوع">${esc(cuisineLabel(r.cuisine))}</td>
      <td class="${TD}" data-label="متوسط التقييم">${s.count ? `<span class="flex items-center gap-2 whitespace-nowrap"><b class="tabular-nums">${s.avg.toFixed(1)}</b>${stars(s.avg, 12)}</span>` : '<span class="text-muted">لا تقييمات</span>'}</td>
      <td class="${TD} tabular-nums" data-label="التقييمات">${s.count}</td>
      <td class="${TD} whitespace-nowrap" data-label="أُضيف في">${formatDate(r.createdAt)}</td>
      <td class="${TD}" data-label="الحالة">${statusBadge(r.status === "approved" ? "active" : "hidden", r.status === "approved" ? "ظاهر" : "مخفي")}</td>
      <td class="${TD}"><div class="flex gap-1.5">
        <a href="${restaurantUrl(r.id)}" class="${btn("outline", "sm")}">عرض</a>
        ${r.status === "approved"
          ? `<button type="button" data-hide="${r.id}" class="${btn("ghost", "sm", "!text-danger hover:!bg-danger-soft")}">${icon("eyeOff", "size-4")} إخفاء</button>`
          : `<button type="button" data-show="${r.id}" class="${btn("secondary", "sm")}">${icon("rotate", "size-4")} إظهار</button>`}
      </div></td>
    </tr>`).join("");
  $("#table").innerHTML = tableHtml(["المطعم", "المحافظة", "النوع", "متوسط التقييم", "التقييمات", "أُضيف في", "الحالة", "الإجراءات"], rows, "لا مطاعم تطابق البحث.");
}
