/* صفحة «أضف مطعمك»: نموذج من 4 خطوات */

const STEPS = ["معلومات صاحب المطعم", "معلومات المطعم", "المنيو والصور", "المراجعة والإرسال"];
const EMPTY_FORM = { ownerName: "", email: "", restaurantName: "", governorate: "", cuisine: "", address: "", mapsUrl: "", dishes: [], photos: [] };

let step = 0;
let f = clone(EMPTY_FORM);
let done = null;      // رقم الطلب بعد الإرسال

function validate(i) {
  const e = {};
  if (i === 0) {
    if (f.ownerName.trim().length < 3) e.ownerName = "اكتب الاسم الكامل (3 أحرف على الأقل).";
    if (!f.email.trim()) e.email = "البريد الإلكتروني مطلوب لنبلغك بنتيجة الطلب.";
    else if (!isEmail(f.email)) e.email = "صيغة البريد غير صحيحة، مثال: name@example.com";
  }
  if (i === 1) {
    if (f.restaurantName.trim().length < 2) e.restaurantName = "اكتب اسم المطعم الرسمي.";
    if (!f.governorate) e.governorate = "اختر المحافظة التي يقع فيها المطعم.";
    if (!f.cuisine) e.cuisine = "اختر نوع المطبخ.";
    if (f.address.trim().length < 8) e.address = "اكتب العنوان بالتفصيل: الشارع والمنطقة وأقرب معلم.";
    if (!isMapsUrl(f.mapsUrl)) e.mapsUrl = "الصق رابطًا من Google Maps يبدأ بـ https://maps.app.goo.gl أو https://www.google.com/maps";
  }
  if (i === 2) {
    if (!f.dishes.length) e.dishes = "أضف طبقًا واحدًا على الأقل إلى المنيو.";
    if (f.photos.length < 1) e.photos = "أضف صورة واحدة على الأقل. الأولى ستكون صورة الغلاف.";
  }
  return e;
}

const scrollTop = () => $("#add").scrollIntoView({ behavior: "smooth", block: "start" });

// لا تُعاد كتابة النموذج عند تغيّر بيانات الموقع حتى لا يضيع ما كُتب
let rendered = false;
function renderPage() {
  if (!rendered) { rendered = true; render(); }
}

function render() {
  const root = $("#add");
  if (done) return renderDone(root);

  root.className = "mx-auto max-w-6xl scroll-mt-24 px-4 pt-12 sm:px-6 lg:px-8";
  root.innerHTML = `
    <div class="grid gap-10 lg:grid-cols-[300px_1fr] lg:gap-14">
      <aside>
        <h1 class="text-3xl font-bold sm:text-4xl">أضف مطعمك</h1>
        <p class="mt-3 text-ink/75">قدّم طلب انضمام إلى Foodly. نراجع الطلبات عادة خلال يومي عمل.</p>
        <ol class="mt-8 hidden space-y-1 lg:block" aria-label="خطوات التسجيل">
          ${STEPS.map((t, i) => {
            const st = i < step ? "done" : i === step ? "current" : "todo";
            return `<li ${st === "current" ? 'aria-current="step"' : ""} class="flex items-center gap-3 rounded-2xl px-3 py-3 ${st === "current" ? "bg-white shadow-soft" : ""}">
              <span class="flex size-9 shrink-0 items-center justify-center rounded-full font-display font-bold ${st === "done" ? "bg-pista text-forest" : st === "current" ? "bg-leaf text-white" : "bg-cream-2 text-muted"}">${st === "done" ? icon("check", "size-4") : i + 1}</span>
              <span class="${st === "todo" ? "text-muted" : "font-semibold text-forest"}">${t}</span>
            </li>`;
          }).join("")}
        </ol>
      </aside>

      <div class="rounded-[28px] border border-line bg-white p-6 shadow-soft sm:p-10" id="wizard">
        <div class="mb-8 lg:hidden">
          <p class="text-sm text-muted">الخطوة ${step + 1} من ${STEPS.length}</p>
          <div class="mt-2 flex gap-1.5">${STEPS.map((_, i) => `<span class="h-1.5 flex-1 rounded-full ${i <= step ? "bg-leaf" : "bg-cream-2"}"></span>`).join("")}</div>
        </div>
        <h2 class="mb-1 text-2xl font-bold sm:text-3xl">${STEPS[step]}</h2>
        ${[step0, step1, step2, step3][step]()}
        <div class="mt-10 flex items-center justify-between gap-3 border-t border-line pt-6">
          ${step > 0 ? `<button type="button" data-prev class="${btn("outline")}">${icon("chevronRight", "size-4")} السابق</button>`
                     : `<a href="index.html" class="text-sm text-muted hover:text-leaf">إلغاء</a>`}
          ${step < 3 ? `<button type="button" data-next class="${btn("primary", "lg")}">التالي ${icon("chevronLeft", "size-4")}</button>`
                     : `<button type="button" data-submit class="${btn("primary", "lg")}">إرسال الطلب</button>`}
        </div>
      </div>
    </div>`;

  // ربط الحقول بالحالة f
  $$("[data-k]", root).forEach((el) => {
    el.value = f[el.dataset.k];
    el.addEventListener(el.tagName === "SELECT" ? "change" : "input", () => { f[el.dataset.k] = el.value; });
  });
  if (step === 2) wireStep2(root);

  const prev = $("[data-prev]", root), next = $("[data-next]", root), submit = $("[data-submit]", root);
  if (prev) prev.onclick = () => { step--; render(); };
  if (next) next.onclick = () => {
    const e = validate(step);
    showErrors($("#wizard"), e);
    if (Object.keys(e).length) return;
    step++; render(); scrollTop();
  };
  if (submit) submit.onclick = submitRequest;
  $$("[data-goto]", root).forEach((b) => (b.onclick = () => { step = +b.dataset.goto; render(); }));
}

/* ---------- الخطوات ---------- */

function step0() {
  return `<div class="mt-6 space-y-5">
    <p class="text-muted">الشخص المسؤول عن المطعم، ونتواصل معه بخصوص الطلب.</p>
    ${field({ label: "الاسم الكامل", name: "ownerName", htmlFor: "ownerName", inner: '<input id="ownerName" data-k="ownerName" class="field" autocomplete="name">' })}
    ${field({ label: "البريد الإلكتروني", name: "email", htmlFor: "email", hint: "نرسل نتيجة المراجعة إلى هذا البريد.",
      inner: '<input id="email" data-k="email" type="email" dir="ltr" class="field text-left" autocomplete="email" placeholder="name@example.com">' })}
  </div>`;
}

function step1() {
  return `<div class="mt-6 grid gap-5 sm:grid-cols-2">
    <div class="sm:col-span-2">${field({ label: "اسم المطعم", name: "restaurantName", htmlFor: "restaurantName", hint: "الاسم الرسمي كما يظهر على اللافتة.",
      inner: '<input id="restaurantName" data-k="restaurantName" class="field">' })}</div>
    ${field({ label: "المحافظة", name: "governorate", htmlFor: "gov", inner: `<select id="gov" data-k="governorate" class="field">${govOptions("اختر المحافظة")}</select>` })}
    ${field({ label: "نوع المطبخ", name: "cuisine", htmlFor: "cuisine",
      inner: `<select id="cuisine" data-k="cuisine" class="field"><option value="">اختر النوع</option>${cuisines.map((c) => `<option value="${c.id}">${c.label}</option>`).join("")}</select>` })}
    <div class="sm:col-span-2">${field({ label: "العنوان التفصيلي", name: "address", htmlFor: "address",
      inner: '<textarea id="address" data-k="address" rows="2" class="field" placeholder="مثال: شارع الرينبو، قرب الدوار الأول، جبل عمّان"></textarea>' })}</div>
    <div class="sm:col-span-2">${field({ label: "رابط Google Maps", name: "mapsUrl", htmlFor: "maps", hint: "من تطبيق الخرائط: مشاركة ← نسخ الرابط.",
      inner: '<input id="maps" data-k="mapsUrl" dir="ltr" class="field text-left" placeholder="https://maps.app.goo.gl/…">' })}</div>
  </div>`;
}

function step2() {
  return `<div class="mt-6 space-y-8">
    <div id="dishes-wrap" class="space-y-3">
      ${field({ label: "أطباق المنيو", name: "dishes", hint: "أدخل كل طبق بتفاصيله: القسم والاسم والسعر والوصف، مع صورة إن توفرت.", inner: '<ul id="dish-list" class="space-y-2"></ul>' })}
      <div id="dish-form" class="space-y-4 rounded-2xl border border-line bg-cream p-4 sm:p-5">
        <div class="grid gap-4 sm:grid-cols-2">
          ${field({ label: "القسم", htmlFor: "dish-cat", inner: `<select id="dish-cat" class="field">${menuCategories.map((c) => `<option value="${c.id}">${c.label}</option>`).join("")}</select>` })}
          ${field({ label: "السعر (دينار)", name: "dishPrice", htmlFor: "dish-price", inner: '<input id="dish-price" type="number" inputmode="decimal" min="0" step="0.05" dir="ltr" class="field text-left" placeholder="3.50">' })}
          <div class="sm:col-span-2">${field({ label: "اسم الطبق", name: "dishName", htmlFor: "dish-name", inner: '<input id="dish-name" maxlength="60" class="field" placeholder="مثال: منسف بلدي">' })}</div>
          <div class="sm:col-span-2">${field({ label: "الوصف", htmlFor: "dish-desc", optional: true, inner: '<textarea id="dish-desc" rows="2" maxlength="200" class="field" placeholder="المكونات وطريقة التحضير"></textarea>' })}</div>
        </div>
        ${field({ label: "صورة الطبق", name: "dishImg", optional: true, inner: '<div id="dish-img-box"></div><input id="dish-img" type="file" accept="image/*" hidden>' })}
        <button type="button" data-add-dish class="${btn("secondary", "md", "w-full sm:w-auto")}">${icon("plus", "size-4")} أضف الطبق إلى المنيو</button>
      </div>
    </div>
    ${field({ label: "صور المطعم", name: "photos", hint: "الواجهة، الجلسات، الديكور، والأطباق. حتى 8 صور.", inner: '<div id="photos-box"></div>' })}
  </div>`;
}

let dishImg = "";   // صورة الطبق قيد الإدخال (data URL)

function renderDishList() {
  const catLabel = (id) => menuCategories.find((c) => c.id === id).label;
  $("#dish-list").innerHTML = f.dishes.map((d, i) => `<li class="flex items-center gap-3 rounded-2xl border border-line bg-white p-2.5">
    ${d.img ? `<img src="${esc(d.img)}" alt="" class="size-14 shrink-0 rounded-xl object-cover">` : `<span class="flex size-14 shrink-0 items-center justify-center rounded-xl bg-pista-light text-leaf">${icon("utensils", "size-6")}</span>`}
    <div class="min-w-0 flex-1">
      <p class="truncate font-semibold">${esc(d.name)}</p>
      <p class="text-sm text-muted">${esc(catLabel(d.cat))} · <span class="font-semibold text-leaf">${price(d.price)}</span></p>
    </div>
    <button type="button" data-edit-dish="${i}" aria-label="تعديل ${esc(d.name)}" class="rounded-full p-2 text-leaf hover:bg-pista-light">${icon("pencil", "size-4")}</button>
    <button type="button" data-del-dish="${i}" aria-label="حذف ${esc(d.name)}" class="rounded-full p-2 text-danger hover:bg-danger-soft">${icon("trash", "size-4")}</button>
  </li>`).join("");
}

function renderDishImg() {
  const box = $("#dish-img-box");
  box.innerHTML = dishImg
    ? `<div class="flex items-center gap-3">
        <img src="${esc(dishImg)}" alt="صورة الطبق" class="size-20 rounded-xl object-cover">
        <button type="button" data-pick-dish-img class="${btn("outline", "sm")}">تغيير</button>
        <button type="button" data-clear-dish-img class="rounded-full p-2 text-danger hover:bg-danger-soft" aria-label="احذف الصورة">${icon("x", "size-5")}</button>
      </div>`
    : `<button type="button" data-pick-dish-img class="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-pista-soft bg-white px-4 py-5 font-semibold text-forest transition-colors hover:border-pista hover:bg-pista-light/40">
        ${icon("upload", "size-5 text-leaf")} ارفع صورة للطبق</button>`;
}

function addDish() {
  const form = $("#dish-form");
  const name = $("#dish-name").value.trim(), p = parseFloat($("#dish-price").value);
  const e = {};
  if (name.length < 2) e.dishName = "اكتب اسم الطبق.";
  if (!(p > 0) || p > 1000) e.dishPrice = "اكتب سعرًا صحيحًا بالدينار، مثال: 3.50";
  showErrors(form, e);
  if (Object.keys(e).length) return;
  f.dishes.push({ cat: $("#dish-cat").value, name, desc: $("#dish-desc").value.trim(), price: Math.round(p * 100) / 100, img: dishImg || undefined });
  $("#dish-name").value = $("#dish-price").value = $("#dish-desc").value = "";
  dishImg = "";
  renderDishImg();
  renderDishList();
  showErrors($("#wizard"), {});
  toast(`أُضيف ${name} إلى المنيو`);
}

function wireStep2() {
  renderDishList();
  renderDishImg();
  const box = $("#dishes-wrap");
  box.addEventListener("click", (e) => {
    if (e.target.closest("[data-add-dish]")) return addDish();
    if (e.target.closest("[data-pick-dish-img]")) return $("#dish-img").click();
    if (e.target.closest("[data-clear-dish-img]")) { dishImg = ""; return renderDishImg(); }
    const del = e.target.closest("[data-del-dish]");
    if (del) { f.dishes.splice(+del.dataset.delDish, 1); return renderDishList(); }
    const ed = e.target.closest("[data-edit-dish]");
    if (ed) {
      // يرجع الطبق إلى النموذج لتعديله ثم إضافته من جديد
      const d = f.dishes.splice(+ed.dataset.editDish, 1)[0];
      $("#dish-cat").value = d.cat; $("#dish-name").value = d.name; $("#dish-price").value = d.price; $("#dish-desc").value = d.desc || "";
      dishImg = d.img || "";
      renderDishImg(); renderDishList();
      $("#dish-name").focus();
    }
  });
  $("#dish-img").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return showErrors($("#dish-form"), { dishImg: "اختر صورة (JPG أو PNG)." });
    dishImg = await fileToDataUrl(file, 600);
    showErrors($("#dish-form"), {});
    renderDishImg();
  });
  mountPhotoPicker($("#photos-box"), { value: f.photos, max: 8, onChange: (v) => { f.photos = v.slice(); } });
}

function step3() {
  const block = (title, s, rows) => `<div class="rounded-2xl border border-line">
    <div class="flex items-center justify-between border-b border-line px-5 py-3">
      <h3 class="text-lg font-bold">${title}</h3>
      <button type="button" data-goto="${s}" class="inline-flex items-center gap-1 text-sm font-semibold text-leaf hover:underline">${icon("pencil", "size-3.5")} تعديل</button>
    </div>
    ${rows}
  </div>`;
  const dl = (rows) => `<dl class="divide-y divide-line">${rows.map(([k, v]) => `<div class="grid grid-cols-[90px_1fr] gap-3 px-5 py-2.5 text-[15px]"><dt class="text-muted">${k}</dt><dd class="break-all">${esc(v)}</dd></div>`).join("")}</dl>`;
  return `<div class="mt-6 space-y-4">
    <p class="text-muted">راجع المعلومات قبل الإرسال. يمكنك الرجوع لأي قسم لتعديله.</p>
    ${block("صاحب المطعم", 0, dl([["الاسم", f.ownerName], ["البريد", f.email]]))}
    ${block("المطعم", 1, dl([["الاسم", f.restaurantName], ["المحافظة", f.governorate && govLabel(f.governorate)], ["المطبخ", f.cuisine && cuisineLabel(f.cuisine)], ["العنوان", f.address], ["الخريطة", f.mapsUrl]]))}
    ${block("المنيو والصور", 2, `<div class="space-y-3 px-5 py-4">
      <ul class="space-y-1 text-[15px]">${f.dishes.map((d) => `<li class="flex justify-between gap-3"><span>${esc(d.name)}</span><span class="font-semibold text-leaf">${price(d.price)}</span></li>`).join("")}</ul>
      <div class="flex flex-wrap gap-2">${f.photos.map((p) => `<img src="${esc(p)}" alt="" class="size-20 rounded-xl object-cover">`).join("")}</div>
    </div>`)}
    <p class="rounded-2xl bg-cream-2 px-5 py-3.5 text-sm text-ink/75">بإرسال الطلب تؤكد أنك مخوّل بتمثيل المطعم وأن الصور والمعلومات صحيحة. حالة الطلب الأولى: قيد المراجعة.</p>
  </div>`;
}

/* ---------- الإرسال ---------- */

function submitRequest() {
  for (let i = 0; i < 3; i++) {
    const e = validate(i);
    if (Object.keys(e).length) { step = i; render(); showErrors($("#wizard"), e); return; }
  }
  done = Store.submitRequest({
    ownerName: f.ownerName.trim(), email: f.email.trim(), restaurantName: f.restaurantName.trim(),
    governorate: f.governorate, cuisine: f.cuisine, address: f.address.trim(), mapsUrl: f.mapsUrl.trim(),
    dishes: f.dishes,
    photos: f.photos,
  });
  toast("أُرسل الطلب إلى إدارة Foodly");
  render();
  scrollTop();
}

function renderDone(root) {
  root.className = "mx-auto max-w-2xl scroll-mt-24 px-4 pt-16 text-center sm:px-6";
  root.innerHTML = `
    <span class="mx-auto flex size-20 items-center justify-center rounded-full bg-pista-light text-leaf">${icon("checkCircle", "size-10")}</span>
    <h1 class="mt-6 text-3xl font-bold sm:text-4xl">تم استلام طلب إضافة مطعمك بنجاح!</h1>
    <p class="mt-4 text-lg text-ink/80">سيتم مراجعة المعلومات من قبل إدارة Foodly وإشعارك بنتيجة الطلب على <b dir="ltr">${esc(f.email)}</b>.</p>
    <div class="mx-auto mt-8 flex max-w-md items-center justify-between rounded-2xl border border-line bg-white px-5 py-4 text-start">
      <div>
        <p class="text-sm text-muted">رقم الطلب</p>
        <p class="font-display text-lg font-bold" dir="ltr">${esc(done.toUpperCase())}</p>
      </div>
      ${statusBadge("pending")}
    </div>
    <p class="mx-auto mt-4 max-w-md text-sm text-muted">لن يظهر ${esc(f.restaurantName)} في نتائج البحث قبل موافقة الإدارة. إذا رُفض الطلب، سنرسل لك السبب لتعدّل المعلومات.</p>
    <div class="mt-8 flex flex-wrap justify-center gap-3">
      <a href="index.html" class="${btn()}">العودة للرئيسية</a>
      <button type="button" data-again class="${btn("outline")}">أضف مطعمًا آخر</button>
    </div>`;
  $("[data-again]", root).onclick = () => { done = null; f = clone(EMPTY_FORM); dishImg = ""; step = 0; render(); };
}
