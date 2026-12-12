/* صفحة كتابة تقييم: add-review.html?id=al-bayader. بعد النشر ترجع لصفحة المطعم وتظهر التقييم */

const restaurantId = param("id");
let built = false;

function renderPage() {
  if (built) return;   // لا نعيد رسم النموذج حتى لا يضيع ما كتبه الزائر
  const root = $("#add-review");
  const r = state.restaurants.find((x) => x.id === restaurantId);
  if (!r || (r.status !== "approved" && !Store.isAdmin)) {
    root.innerHTML = `<div class="py-24">${emptyState({
      iconName: "utensils", title: "هذا المطعم غير متاح",
      body: "ربما لم تتم الموافقة عليه بعد أو أُزيل من القائمة العامة.",
      action: `<a href="restaurants.html" class="${btn()}">تصفّح المطاعم المتاحة</a>`,
    })}</div>`;
    return;
  }
  built = true;
  document.title = `قيّم ${r.name} | Foodly`;
  const back = `${restaurantUrl(r.id)}#reviews`;
  root.innerHTML = `
    <a href="${back}" class="inline-flex items-center gap-1.5 text-sm font-semibold text-leaf hover:underline">${icon("chevronRight", "size-4")} الرجوع إلى ${esc(r.name)}</a>
    <h1 class="mt-4 text-[32px] font-bold leading-tight sm:text-4xl">قيّم ${esc(r.name)}</h1>
    <p class="mt-2 text-muted">شارك تجربتك باسمك، بدون حساب. بعد النشر نرجعك لصفحة المطعم لترى تقييمك.</p>
    <div id="form-box" class="mt-6 rounded-3xl border border-line bg-white p-5 shadow-soft sm:p-8"></div>`;
  mountReviewForm($("#form-box"), {
    submitLabel: "تم، انشر التقييم",
    onCancel: () => go(back),
    onSubmit: (d) => {
      Store.addReview({ restaurantId: r.id, ...d });
      toastNext("نُشر تقييمك. شكرًا لمشاركة تجربتك!");
      go(back);
    },
  });
}
