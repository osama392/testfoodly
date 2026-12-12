/* =====================================================================
   التقييمات: بطاقة التقييم، نموذج إضافة/تعديل، ونافذة الإبلاغ.
   لا حاجة لحساب: الزائر يكتب اسمه، ويعدّل تقييمه أو يحذفه من نفس المتصفح.
   ===================================================================== */

/**
 * بطاقة تقييم.
 * opts.canReport: زر «إبلاغ» (لتقييمات الآخرين)
 * opts.editable: زرّا «تعديل» و«حذف» لتقييمات هذا المتصفح
 */
function reviewCard(review, opts = {}) {
  const author = state.users.find((u) => u.id === review.userId);
  const name = authorOf(review);
  const mine = Store.isMine(review);
  const reported = state.reports.some((r) => r.reviewId === review.id && r.reporterId === DEVICE_ID && r.status === "pending");

  return `<article class="rounded-3xl border border-line bg-white p-5 sm:p-6">
    <header class="flex items-start gap-3">
      ${avatar(name, author && author.avatar, 44)}
      <div class="min-w-0 flex-1">
        <p class="font-semibold text-ink">${esc(name)}
          ${mine ? '<span class="ms-2 rounded-full bg-pista-light px-2 py-0.5 text-xs font-semibold text-forest">تقييمك</span>' : ""}</p>
        <p class="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
          ${stars(review.rating, 14)}
          <time datetime="${review.createdAt}">${formatDate(review.createdAt)}</time>
          ${review.editedAt ? "<span>(عُدِّل)</span>" : ""}
        </p>
      </div>
      ${opts.canReport && !mine ? `<button type="button" data-report="${review.id}" ${reported ? "disabled" : ""}
          class="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-muted transition-colors hover:bg-danger-soft hover:text-danger disabled:pointer-events-none disabled:opacity-60">
          ${icon("flag", "size-4")} ${reported ? "تم الإبلاغ" : "إبلاغ"}</button>` : ""}
      ${opts.editable && mine ? `<div class="flex shrink-0 gap-1">
          <button type="button" data-edit="${review.id}" aria-label="تعديل تقييمك" class="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-leaf hover:bg-pista-light">${icon("pencil", "size-4")}<span class="max-sm:hidden">تعديل</span></button>
          <button type="button" data-delete="${review.id}" aria-label="حذف تقييمك" class="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-danger hover:bg-danger-soft">${icon("trash", "size-4")}<span class="max-sm:hidden">حذف</span></button>
        </div>` : ""}
    </header>
    <p class="mt-4 text-[15.5px] leading-[1.9] text-ink/90">${esc(review.text)}</p>
    ${review.images.length ? `<div class="mt-4 flex flex-wrap gap-2">
      ${review.images.map((src) => `<button type="button" data-zoom="${esc(src)}" class="overflow-hidden rounded-2xl" aria-label="عرض الصورة بحجم أكبر">
        <img src="${esc(src)}" alt="" class="size-24 object-cover transition-transform hover:scale-105" onerror="this.style.visibility='hidden'">
      </button>`).join("")}
    </div>` : ""}
  </article>`;
}

/**
 * نموذج التقييم (اسم + نجوم + نص + صور).
 * opts: { initial, submitLabel, onSubmit(d), onCancel }
 * عند التعديل (initial) لا يظهر حقل الاسم.
 */
function mountReviewForm(container, opts) {
  const editing = !!opts.initial;
  const init = opts.initial || { rating: 0, text: "", images: [] };
  const tid = uid("review-text"), nid = uid("review-name");
  container.innerHTML = `<form class="space-y-5" novalidate>
    ${editing ? "" : field({ label: "اسمك", name: "name", htmlFor: nid, hint: "يظهر بجانب تقييمك. لا حاجة لإنشاء حساب.",
      inner: `<input id="${nid}" autocomplete="name" maxlength="40" placeholder="مثال: أحمد العلي" class="field">` })}
    ${field({ label: "تقييمك", name: "rating", inner: '<div data-stars></div>' })}
    ${field({ label: "تجربتك", name: "text", htmlFor: tid, hint: " ",
      inner: `<textarea id="${tid}" rows="4" placeholder="مثال: الأكل كان طيب جدًا والخدمة ممتازة…" class="field resize-y"></textarea>` })}
    ${state.settings.allowReviewPhotos ? field({ label: "صور من زيارتك", optional: true, inner: "<div data-photos></div>" }) : ""}
    <div class="flex gap-2">
      <button type="submit" class="${btn("primary", "lg", "max-sm:flex-1")}">${esc(opts.submitLabel)}</button>
      ${opts.onCancel ? `<button type="button" data-cancel class="${btn("outline", "lg", "max-sm:flex-1")}">إلغاء</button>` : ""}
    </div>
  </form>`;
  const form = $("form", container);
  const nameInput = editing ? null : $("#" + nid, form);
  if (nameInput) nameInput.value = localStorage.getItem("foodly-name") || "";
  const ta = $("textarea", form);
  ta.value = init.text;
  const hint = $('[data-field="text"] [data-hint]', form);
  const updateHint = () => { hint.textContent = `${ta.value.trim().length} حرفًا. احكِ عن الأكل والخدمة والأجواء.`; };
  ta.addEventListener("input", updateHint);
  updateHint();

  const starInput = mountStarInput($("[data-stars]", form), {
    value: init.rating,
    onChange: () => showErrors(form, {}),
  });
  const photosBox = $("[data-photos]", form);
  const picker = photosBox
    ? mountPhotoPicker(photosBox, { value: init.images, max: state.settings.maxPhotosPerReview, compact: true, label: "أضف صورة" })
    : null;

  if (opts.onCancel) $("[data-cancel]", form).addEventListener("click", opts.onCancel);
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const errs = {};
    if (nameInput && nameInput.value.trim().length < 2) errs.name = "اكتب اسمك (حرفان على الأقل).";
    if (!starInput.value) errs.rating = "اختر عدد النجوم من 1 إلى 5.";
    if (ta.value.trim().length < 10) errs.text = "اكتب 10 أحرف على الأقل عن تجربتك.";
    showErrors(form, errs);
    if (Object.keys(errs).length) return;
    opts.onSubmit({
      ...(nameInput ? { authorName: nameInput.value.trim() } : {}),
      rating: starInput.value, text: ta.value.trim(), images: picker ? picker.value.slice() : [],
    });
  });
}

/** نافذة الإبلاغ عن تعليق */
function openReportDialog(review) {
  let reason = "";
  const m = openModal({
    title: "الإبلاغ عن تعليق", size: "sm",
    body: `<fieldset>
        <legend class="mb-3 text-[15px] text-ink/80">لماذا تبلّغ عن هذا التعليق؟</legend>
        <div class="space-y-2">
          ${reportReasons.map((r) => `<label data-reason-row class="flex cursor-pointer items-center gap-3 rounded-2xl border border-line px-4 py-3 transition-colors hover:border-pista">
            <input type="radio" name="reason" value="${r.id}" class="size-4 accent-[#526b46]"><span class="font-medium">${r.label}</span>
          </label>`).join("")}
        </div>
        <p class="mt-2 hidden text-sm text-danger" role="alert" data-reason-err></p>
      </fieldset>
      <div class="mt-4">${field({ label: "تفاصيل إضافية", htmlFor: "report-note", optional: true, inner: '<textarea id="report-note" rows="2" class="field"></textarea>' })}</div>`,
    footer: `<button type="button" class="${btn("outline")}" data-cancel>إلغاء</button>
             <button type="button" class="${btn("danger")}" data-send>أرسل البلاغ</button>`,
  });
  $$("input[name=reason]", m.el).forEach((i) => i.addEventListener("change", () => {
    reason = i.value;
    $("[data-reason-err]", m.el).classList.add("hidden");
    $$("[data-reason-row]", m.el).forEach((row) => {
      const on = $("input", row).checked;
      row.className = `flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 transition-colors ${on ? "border-leaf bg-pista-light/60" : "border-line hover:border-pista"}`;
    });
  }));
  $("[data-cancel]", m.el).onclick = m.close;
  $("[data-send]", m.el).onclick = () => {
    if (!reason) {
      const err = $("[data-reason-err]", m.el);
      err.textContent = "اختر سبب الإبلاغ.";
      err.classList.remove("hidden");
      return;
    }
    m.close();
    Store.reportReview(review.id, reason, $("#report-note", m.el).value.trim() || undefined);
    toast("تم إرسال البلاغ. سيبقى التعليق ظاهرًا حتى تراجعه الإدارة.");
  };
}

/** عارض الصور (Lightbox) */
function openLightbox(title, list, start = 0) {
  let i = start;
  const m = openModal({ title, size: "xl", body: "<div data-lb></div>" });
  function render() {
    $("[data-lb]", m.el).innerHTML = `<div class="relative">
      ${photo(list[i], `${title}، صورة ${i + 1}`, "max-h-[70vh] w-full rounded-2xl !object-contain bg-cream-2")}
      ${list.length > 1 ? `
        <button type="button" data-prev aria-label="الصورة السابقة" class="absolute right-3 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-forest shadow-lift">${icon("chevronRight", "size-6")}</button>
        <button type="button" data-next aria-label="الصورة التالية" class="absolute left-3 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-forest shadow-lift">${icon("chevronLeft", "size-6")}</button>
        <p class="mt-3 text-center text-sm text-muted">${i + 1} من ${list.length}</p>` : ""}
    </div>`;
    const prev = $("[data-prev]", m.el), next = $("[data-next]", m.el);
    if (prev) prev.onclick = () => { i = (i - 1 + list.length) % list.length; render(); };
    if (next) next.onclick = () => { i = (i + 1) % list.length; render(); };
  }
  render();

  // السحب بالإصبع للتنقل بين الصور على الهاتف
  let x0 = null;
  m.el.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  m.el.addEventListener("touchend", (e) => {
    if (x0 === null || list.length < 2) return;
    const dx = e.changedTouches[0].clientX - x0;
    x0 = null;
    if (Math.abs(dx) < 50) return;
    // في الواجهة العربية: السحب لليسار = الصورة التالية
    i = dx < 0 ? (i + 1) % list.length : (i - 1 + list.length) % list.length;
    render();
  });
}
