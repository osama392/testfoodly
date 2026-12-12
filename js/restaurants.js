/* صفحة «استكشف المطاعم». يمكن فتح محافظة مباشرة: restaurants.html?gov=irbid */

let filters = { ...EMPTY_FILTERS };
let explore;

function initPage() {
  const gov = param("gov");
  if (gov && governorates.some((g) => g.id === gov)) filters.gov = gov;
  explore = mountExplore($("#explore-box"), () => filters, (f) => { filters = f; renderPage(); });
}

function renderPage() {
  explore.render();
}
