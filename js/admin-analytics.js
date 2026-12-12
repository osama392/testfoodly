/* الإحصائيات */

function adminInit() {}

function adminRender() {
  const m = adminMetrics();
  const last30 = activitySeries[activitySeries.length - 1].reviews;
  const prev = activitySeries[activitySeries.length - 2].reviews;
  const change = Math.round(((last30 - prev) / prev) * 100);
  const decided = m.approvedReqs + m.rejectedReqs;
  const tiles = [
    { v: fmt(m.reviewers), l: "شخصًا كتب تقييمًا" },
    { v: fmt(last30), l: `تقييمًا في آخر 30 يومًا (${change >= 0 ? "+" : ""}${change}% عن الشهر السابق)` },
    { v: String(m.recent.length), l: "مطاعم أُضيفت مؤخرًا" },
    { v: `${m.approvedReqs} / ${m.rejectedReqs}`, l: `طلبات مقبولة / مرفوضة (نسبة القبول ${decided ? Math.round((m.approvedReqs / decided) * 100) : 0}%)` },
  ];

  CHARTS.reviews = (w) => trendChartSvg(w, activitySeries, "reviews", "تقييمًا", "#526b46", 240);
  CHARTS.regs = (w) => trendChartSvg(w, activitySeries, "registrations", "مطعمًا", "#7d9a68", 240);
  CHARTS.ratings = (w) => ratingsChartSvg(w, m.ratings);
  CHARTS.gov = (w) => govChartSvg(w, m.byGov, 320);

  $("#admin-main").innerHTML = `
    ${pageHead("الإحصائيات", "نشاط المنصة وتوزيع المطاعم والتقييمات.")}
    <dl class="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      ${tiles.map((t) => `<div class="rounded-3xl border border-line bg-white p-4 sm:p-5">
        <dd class="font-display text-2xl font-bold sm:text-3xl tabular-nums text-forest">${t.v}</dd>
        <dt class="mt-1 text-sm text-muted">${t.l}</dt>
      </div>`).join("")}
    </dl>
    <div class="mt-6 grid gap-6 lg:grid-cols-2">
      ${panel({ title: "التقييمات الجديدة شهريًا", body: '<div data-chart="reviews"></div>' })}
      ${panel({ title: "المطاعم المضافة شهريًا", body: '<div data-chart="regs"></div>' })}
    </div>
    <div class="mt-6 grid gap-6 xl:grid-cols-[1fr_1.5fr]">
      ${panel({ title: "توزيع التقييمات", body: `<div class="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1"><span class="font-display text-3xl font-bold text-forest">${m.avg.toFixed(2)}</span>${stars(m.avg)}<span class="text-sm text-muted">من ${fmt(m.totalReviews)} تقييمًا</span></div><div data-chart="ratings"></div>` })}
      ${panel({ title: "أكثر المحافظات نشاطًا", sub: "كل المحافظات الاثنتي عشرة، بما فيها التي لا تضم مطاعم بعد", body: '<div data-chart="gov"></div>' })}
    </div>
    ${panel({ title: "أحدث المطاعم المضافة", cls: "mt-6", body: `<ul class="divide-y divide-line">
      ${m.recent.map((r) => `<li class="flex justify-between py-3 text-[15px]"><span class="font-semibold">${esc(r.name)}، ${esc(govLabel(r.governorate))}</span><span class="text-muted">${formatDate(r.createdAt)}</span></li>`).join("")}
    </ul>` })}`;
  drawCharts();
}
