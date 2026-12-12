/* إعدادات الموقع */

let d;            // المسودة قبل الحفظ

function toggleHtml(key, on, label, desc = "") {
  return `<label class="flex cursor-pointer items-center justify-between gap-4 py-3">
    <span>${label ? `<span class="block font-semibold">${label}</span>` : ""}${desc ? `<span class="block text-sm text-muted">${desc}</span>` : ""}</span>
    <button type="button" role="switch" data-toggle="${key}" aria-checked="${on}" ${label ? "" : 'aria-label="تفعيل التصنيف"'}
      class="relative h-7 w-12 shrink-0 rounded-full transition-colors ${on ? "bg-leaf" : "bg-line"}">
      <span class="absolute top-1 size-5 rounded-full bg-white shadow transition-all ${on ? "right-6" : "right-1"}"></span>
    </button>
  </label>`;
}

function adminInit(main) {
  d = clone(state.settings);
  main.addEventListener("input", (e) => {
    const k = e.target.dataset.k;
    if (k) d[k] = k === "maxPhotosPerReview" ? Math.max(1, Math.min(10, +e.target.value || 1)) : e.target.value;
    const c = e.target.dataset.cat;
    if (c !== undefined) d.categories[+c].label = e.target.value;
    updateButtons();
  });
  main.addEventListener("click", (e) => {
    const t = e.target.closest("[data-toggle]");
    if (t) {
      e.preventDefault();
      const key = t.dataset.toggle;
      if (key.startsWith("cat-")) { const c = d.categories[+key.slice(4)]; c.enabled = !c.enabled; }
      else d[key] = !d[key];
      t.outerHTML = toggleHtml(key, key.startsWith("cat-") ? d.categories[+key.slice(4)].enabled : d[key]).match(/<button[\s\S]*<\/button>/)[0];
      return updateButtons();
    }
    if (e.target.closest("[data-discard]")) { d = clone(state.settings); return draw(); }
    if (e.target.closest("[data-save]")) return save();
    if (e.target.closest("[data-reset]"))
      return confirmDialog({
        title: "إعادة ضبط البيانات؟", confirmLabel: "أعد الضبط", body: "ستعود كل البيانات إلى حالتها الأولى. لا يمكن التراجع.",
        onConfirm: () => { Store.resetDemo(); d = clone(state.settings); draw(); toast("أُعيدت البيانات التجريبية"); },
      });
  });
  draw();
}

// بعد أي حفظ من مكان آخر لا نمسح المسودة؛ نحدّث الأزرار فقط
function adminRender() { updateButtons(); }

function updateButtons() {
  const dirty = JSON.stringify(d) !== JSON.stringify(state.settings);
  $$("[data-discard],[data-save]").forEach((b) => (b.disabled = !dirty));
}

function draw() {
  const inp = (id, k, extra = "") => `<input id="${id}" data-k="${k}" value="${esc(d[k])}" class="field ${extra}" ${extra.includes("text-left") ? 'dir="ltr"' : ""}>`;
  $("#admin-main").innerHTML = `
    ${pageHead("إعدادات الموقع", "معلومات المنصة والتواصل والتصنيفات.",
      `<div class="mobile-actions flex gap-2"><button type="button" data-discard class="${btn("outline")}">تجاهل التغييرات</button><button type="button" data-save class="${btn()}">احفظ الإعدادات</button></div>`)}
    <div class="grid gap-6 xl:grid-cols-2">
      ${panel({ title: "معلومات الموقع", body: `<div class="space-y-4">
        ${field({ label: "اسم الموقع", name: "siteName", htmlFor: "s-name", inner: inp("s-name", "siteName") })}
        ${field({ label: "الشعار النصي", htmlFor: "s-tag", inner: inp("s-tag", "tagline") })}
        ${field({ label: "نبذة تظهر في التذييل", htmlFor: "s-about", inner: `<textarea id="s-about" data-k="about" rows="3" class="field">${esc(d.about)}</textarea>` })}
      </div>` })}
      ${panel({ title: "بيانات التواصل", body: `<div class="grid gap-4 sm:grid-cols-2">
        ${field({ label: "البريد الإلكتروني", name: "email", htmlFor: "s-mail", inner: inp("s-mail", "email", "text-left") })}
        ${field({ label: "الهاتف", htmlFor: "s-phone", inner: inp("s-phone", "phone", "text-left") })}
        <div class="sm:col-span-2">${field({ label: "العنوان", htmlFor: "s-addr", inner: inp("s-addr", "address") })}</div>
        ${field({ label: "إنستغرام", htmlFor: "s-ig", inner: inp("s-ig", "instagram", "text-left") })}
        ${field({ label: "فيسبوك", htmlFor: "s-fb", inner: inp("s-fb", "facebook", "text-left") })}
      </div>` })}
      ${panel({ title: "تصنيفات المطاعم", sub: "التصنيف المعطّل يختفي من فلاتر البحث مع مطاعمه.", body: `
        <p id="cat-err" class="mb-2 hidden text-sm text-danger"></p>
        <div class="divide-y divide-line">
          ${d.categories.map((c, i) => `<div class="flex items-center gap-3 py-2">
            <input data-cat="${i}" value="${esc(c.label)}" aria-label="اسم التصنيف ${i + 1}" class="field !py-2 flex-1">
            ${toggleHtml(`cat-${i}`, c.enabled, "")}
          </div>`).join("")}
        </div>` })}
      ${panel({ title: "إعدادات عامة", body: `
        <div class="divide-y divide-line">
          ${toggleHtml("requireApproval", d.requireApproval, "مراجعة المطاعم قبل النشر", "موصى به. كل طلب جديد يمر عبر الإدارة.")}
          ${toggleHtml("allowReviewPhotos", d.allowReviewPhotos, "السماح بالصور في التقييمات")}
          <div class="flex items-center justify-between gap-4 py-3">
            <span class="font-semibold">الحد الأقصى للصور في التقييم</span>
            <input type="number" min="1" max="10" data-k="maxPhotosPerReview" value="${d.maxPhotosPerReview}" class="field !w-20 !py-2 text-center" aria-label="الحد الأقصى للصور">
          </div>
        </div>
        <div class="mt-6 rounded-2xl border border-danger/25 bg-danger-soft/50 p-4">
          <p class="font-semibold text-danger">إعادة بيانات العرض التجريبي</p>
          <p class="mt-1 text-sm text-ink/75">تمسح كل التغييرات (الطلبات والتقييمات والبلاغات) وتعيد البيانات الأصلية.</p>
          <button type="button" data-reset class="${btn("danger", "sm", "mt-3")}">أعد ضبط البيانات</button>
        </div>` })}
    </div>`;
  updateButtons();
}

function save() {
  const e = {};
  if (!d.siteName.trim()) e.siteName = "اسم الموقع مطلوب.";
  if (!isEmail(d.email)) e.email = "بريد غير صحيح.";
  showErrors($("#admin-main"), e);
  const catErr = $("#cat-err");
  const noCat = !d.categories.some((c) => c.enabled);
  catErr.textContent = noCat ? "فعّل تصنيفًا واحدًا على الأقل." : "";
  catErr.classList.toggle("hidden", !noCat);
  if (Object.keys(e).length || noCat) return;
  Store.updateSettings(clone(d));
  toast("حُفظت إعدادات الموقع");
}
