/* صفحة المفضلة */

function initPage() {
  $("#fav-list").addEventListener("click", (e) => {
    const b = e.target.closest("[data-remove-fav]");
    if (!b) return;
    e.preventDefault();
    const r = state.restaurants.find((x) => x.id === b.dataset.removeFav);
    Store.toggleFavorite(r.id);
    toast(`أُزيل ${r.name} من المفضلة`);
    renderPage();
  });
}

function renderPage() {
  const box = $("#fav-list");
  const list = (state.favorites[DEVICE_ID] || [])
    .map((id) => state.restaurants.find((r) => r.id === id && r.status === "approved"))
    .filter(Boolean);
  box.innerHTML = list.length
    ? `<div class="grid gap-3 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">${list.map((r) => restaurantCard(r, true)).join("")}</div>`
    : emptyState({
        iconName: "heart", title: "مفضلتك فارغة", body: "اضغط على القلب في بطاقة أي مطعم لتحفظه هنا.",
        action: `<a href="restaurants.html" class="${btn()}">استكشف المطاعم</a>`,
      });
}
