/* =====================================================================
   Foodly – السكربت المشترك لكل الصفحات
   - Store: الحالة المشتركة محفوظة في localStorage (بديل قاعدة البيانات)
   - دوال مساعدة للتنسيق والتحقق
   - مكونات واجهة: أزرار، نجوم، صور، نوافذ منبثقة، إشعارات، رفع صور
   - الشريط العلوي والتذييل
   يُحمَّل بعد data.js و icons.js وقبل سكربت الصفحة.
   ===================================================================== */

/* ---------------------------------------------------------------------
   1) الحالة (Store)
   --------------------------------------------------------------------- */

const STORE_KEY = "foodly-demo-v3";
const ADMIN_KEY = "foodly-admin";        // جلسة المسؤول
const ADMIN_PASSWORD = "Foodly@2026";    // كلمة مرور العرض التجريبي (في الموقع الحقيقي يتحقق منها الخادم)

/** معرّف لهذا الجهاز/المتصفح: به نعرف تقييمات الزائر ومفضلته وبلاغاته بدون حساب */
const DEVICE_ID = (() => {
  let id = localStorage.getItem("foodly-device");
  if (!id) { id = "d-" + Math.random().toString(36).slice(2, 10); localStorage.setItem("foodly-device", id); }
  return id;
})();
const clone = (x) => JSON.parse(JSON.stringify(x));

function initialState() {
  return clone({
    restaurants: seedRestaurants,
    reviews: seedReviews,
    requests: seedRequests,
    reports: seedReports,
    users: seedUsers,
    settings: seedSettings,
  });
}

function loadState() {
  const base = initialState();
  try {
    const saved = localStorage.getItem(STORE_KEY);
    if (saved) return Object.assign(base, JSON.parse(saved));
  } catch (e) {}
  return base;
}

let state = loadState();

function saveState() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch (e) {
    // امتلأت مساحة التخزين بسبب الصور المرفوعة: نكمل الجلسة في الذاكرة فقط.
  }
}

/** احفظ ثم أعد رسم الشريط العلوي والصفحة الحالية */
function commit() {
  saveState();
  refresh();
}

const uid = (p) => `${p}-${Math.random().toString(36).slice(2, 8)}`;

function computeStats(r, reviews) {
  const dist = r.baseDist.slice();
  for (const x of reviews) if (x.restaurantId === r.id) dist[x.rating - 1]++;
  const count = dist.reduce((a, b) => a + b, 0);
  const sum = dist.reduce((a, n, i) => a + n * (i + 1), 0);
  return { avg: count ? sum / count : 0, count, dist };
}

const Store = {
  /** المسؤول المسجّل دخوله (الزوار لا يحتاجون حسابًا) */
  get currentUser() {
    const id = sessionStorage.getItem(ADMIN_KEY) || localStorage.getItem(ADMIN_KEY);
    return state.users.find((u) => u.id === id && u.role === "admin") || null;
  },
  get isAdmin() {
    const u = this.currentUser;
    return !!u && u.role === "admin";
  },
  get publicRestaurants() {
    return state.restaurants.filter((r) => r.status === "approved");
  },
  stats(restaurantId) {
    const r = state.restaurants.find((x) => x.id === restaurantId);
    if (!r) return { avg: 0, count: 0, dist: [0, 0, 0, 0, 0] };
    return computeStats(r, state.reviews);
  },

  adminLogin(email, password, remember) {
    const u = state.users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase());
    if (!u || u.role !== "admin" || password !== ADMIN_PASSWORD)
      return { ok: false, error: "البريد الإلكتروني أو كلمة المرور غير صحيحة." };
    sessionStorage.removeItem(ADMIN_KEY);
    localStorage.removeItem(ADMIN_KEY);
    (remember ? localStorage : sessionStorage).setItem(ADMIN_KEY, u.id);
    return { ok: true, user: u };
  },
  logout() {
    sessionStorage.removeItem(ADMIN_KEY);
    localStorage.removeItem(ADMIN_KEY);
  },
  /** أي زائر يقيّم باسمه فقط. deviceId يسمح له بتعديل تقييمه أو حذفه من نفس المتصفح */
  addReview({ restaurantId, authorName, rating, text, images }) {
    state.reviews.unshift({ id: uid("rv"), restaurantId, userId: null, authorName, deviceId: DEVICE_ID, rating, text, images, createdAt: today() });
    localStorage.setItem("foodly-name", authorName);
    commit();
  },
  isMine(review) {
    return review.deviceId === DEVICE_ID;
  },
  updateReview(id, d) {
    state.reviews = state.reviews.map((r) => (r.id === id ? { ...r, ...d, editedAt: today() } : r));
    commit();
  },
  deleteReview(id) {
    state.reviews = state.reviews.filter((r) => r.id !== id);
    commit();
  },
  reportReview(reviewId, reason, note) {
    const x = state.reviews.find((r) => r.id === reviewId);
    if (!x) return;
    state.reports.unshift({
      id: uid("rep"), reviewId, reason, note, reporterId: DEVICE_ID, reportedAt: today(), status: "pending",
      snapshot: { restaurantId: x.restaurantId, userId: x.userId, deviceId: x.deviceId, authorName: x.authorName, text: x.text, rating: x.rating, images: x.images },
    });
    commit();
  },
  submitRequest(d) {
    const id = `req-${1042 + state.requests.filter((r) => !r.id.startsWith("req-10")).length + Math.floor(Math.random() * 900)}`;
    state.requests.unshift({ ...d, id, submittedAt: today(), status: "pending" });
    saveState();
    return id;
  },
  approveRequest(id) {
    const req = state.requests.find((r) => r.id === id);
    if (!req) return;
    const restId = req.restaurantId || `r-${req.id}`;
    const existing = state.restaurants.find((r) => r.id === restId);
    if (existing) existing.status = "approved";
    else
      state.restaurants.push({
        id: restId, name: req.restaurantName, governorate: req.governorate, area: req.address.split("،")[0] || "",
        address: req.address, mapsUrl: req.mapsUrl, cuisine: req.cuisine,
        cover: req.photos[0] || "", gallery: req.photos, baseDist: [0, 0, 0, 0, 0], menu: dishesToMenu(req.dishes),
        createdAt: today(), status: "approved", hours: "يحددها صاحب المطعم",
        blurb: "مطعم انضم حديثًا إلى Foodly. كن أول من يشارك تجربته.",
      });
    Object.assign(req, { status: "approved", decidedAt: today(), rejectionReason: undefined, restaurantId: restId });
    commit();
  },
  rejectRequest(id, reason) {
    const req = state.requests.find((r) => r.id === id);
    if (!req) return;
    Object.assign(req, { status: "rejected", decidedAt: today(), rejectionReason: reason });
    if (req.restaurantId) {
      const r = state.restaurants.find((x) => x.id === req.restaurantId);
      if (r) r.status = "hidden";
    }
    commit();
  },
  resolveReport(id, decision) {
    const rep = state.reports.find((r) => r.id === id);
    if (!rep) return;
    for (const r of state.reports)
      if (r.reviewId === rep.reviewId && r.status === "pending") Object.assign(r, { status: decision, decidedAt: today() });
    if (decision === "removed") state.reviews = state.reviews.filter((r) => r.id !== rep.reviewId);
    commit();
  },
  setRestaurantStatus(id, status) {
    const r = state.restaurants.find((x) => x.id === id);
    if (r) r.status = status;
    commit();
  },
  updateSettings(d) {
    state.settings = { ...state.settings, ...d };
    commit();
  },
  resetDemo() {
    state = initialState();
    commit();
  },
};

/* ---------------------------------------------------------------------
   2) دوال مساعدة
   --------------------------------------------------------------------- */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

/** حماية النصوص قبل إدخالها في HTML */
function esc(v) {
  return String(v == null ? "" : v)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

const today = () => new Date().toISOString().slice(0, 10);
const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
function formatDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}
const govLabel = (id) => (governorates.find((g) => g.id === id) || {}).label || id;
const cuisineLabel = (id) => (cuisines.find((c) => c.id === id) || {}).label || id;
/** اسم كاتب التقييم: من الحسابات القديمة في البيانات التجريبية أو الاسم الذي كتبه الزائر */
const authorOf = (x) => {
  const u = state.users.find((u) => u.id === x.userId);
  return u ? u.fullName : x.authorName || "زائر";
};
const reasonLabel = (id) => (reportReasons.find((r) => r.id === id) || {}).label || id;
const price = (n) => `${n.toFixed(n % 1 === 0 ? 0 : 2)} د.أ`;
const fmt = (n) => n.toLocaleString("en-US");
const reviewsWord = (n) =>
  n === 1 ? "تقييم واحد" : n === 2 ? "تقييمان" : n >= 3 && n <= 10 ? `${n} تقييمات` : `${fmt(n)} تقييمًا`;
const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
const isMapsUrl = (v) =>
  /^https?:\/\/(www\.)?(google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps)/i.test(v.trim());
const initials = (name) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join(" ");
const restaurantUrl = (id) => `restaurant.html?id=${encodeURIComponent(id)}`;
const reviewsUrl = (id) => `reviews.html?id=${encodeURIComponent(id)}`;
const param = (k) => new URLSearchParams(location.search).get(k);
const go = (url) => { location.href = url; };
const scrollToId = (id) => { const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); };

/** اسم الصفحة الحالية مع الاستعلام، لاستخدامه في ?next= بعد تسجيل الدخول */
function currentPage() {
  return (location.pathname.split("/").pop() || "index.html") + location.search;
}
/** رابط ?next= آمن: صفحة من صفحات الموقع فقط */
function safeNext(v) {
  return v && /^[a-z-]+\.html(\?[^#]*)?$/i.test(v) ? v : null;
}

/** خيارات قائمة المحافظات */
function govOptions(first = "كل المحافظات") {
  return `<option value="">${first}</option>` + governorates.map((g) => `<option value="${g.id}">${g.label}</option>`).join("");
}

/** قراءة صورة وتصغيرها حتى تتسع في localStorage */
function fileToDataUrl(file, max = 900) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => {
      const src = reader.result;
      if (!file.type.startsWith("image/")) return resolve(src);
      const im = new Image();
      im.onload = () => {
        const scale = Math.min(1, max / Math.max(im.width, im.height));
        const c = document.createElement("canvas");
        c.width = Math.round(im.width * scale);
        c.height = Math.round(im.height * scale);
        c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
        resolve(c.toDataURL("image/jpeg", 0.78));
      };
      im.onerror = () => resolve(src);
      im.src = src;
    };
    reader.readAsDataURL(file);
  });
}

/* ---------------------------------------------------------------------
   3) مكونات الواجهة (دوال ترجع نص HTML)
   --------------------------------------------------------------------- */

/** أيقونة SVG من icons.js */
function icon(name, cls = "size-5", extra = "") {
  // السمات في extra (مثل fill أو stroke-width) تأخذ مكان القيم الافتراضية
  const fill = /\bfill=/.test(extra) ? "" : 'fill="none"';
  const sw = /stroke-width=/.test(extra) ? "" : 'stroke-width="2"';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" ${fill} stroke="currentColor" ${sw} stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="${cls}" ${extra}>${ICONS[name]}</svg>`;
}

const BTN_VARIANTS = {
  primary: "bg-leaf text-white hover:bg-forest shadow-[0_1px_0_rgb(255_255_255/0.15)_inset]",
  secondary: "bg-pista-light text-forest hover:bg-pista-soft",
  outline: "border border-line bg-white text-forest hover:border-pista hover:bg-cream-2",
  ghost: "text-leaf hover:bg-pista-light",
  danger: "bg-danger text-white hover:bg-[#9c3631]",
};
const BTN_SIZES = { sm: "h-10 px-3.5 text-sm sm:h-9", md: "h-11 px-5 text-[15px]", lg: "h-13 px-7 text-base" };

/** أصناف CSS للأزرار */
function btn(variant = "primary", size = "md", extra = "") {
  // إذا طُلب "hidden" (مخفي على الهاتف) لا نضيف inline-flex حتى لا يتعارضا
  const display = /(^|\s)hidden(\s|$)/.test(extra) ? "" : "inline-flex";
  return `${display} items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition-colors duration-150 disabled:opacity-50 disabled:pointer-events-none ${BTN_VARIANTS[variant]} ${BTN_SIZES[size]} ${extra}`;
}

/** صورة مع بديل فستقي إذا تعذّر تحميلها */
function photoFallback(alt, cls) {
  return `<div role="img" aria-label="${esc(alt)}" class="flex items-center justify-center bg-[radial-gradient(circle_at_30%_20%,#e5ecd9,#c7d6b5)] text-leaf/60 ${cls}">${icon("utensils", "size-8", 'stroke-width="1.5"')}</div>`;
}
/** للصور من Unsplash: نسخ بأحجام مختلفة حتى يحمّل الهاتف صورة صغيرة */
function unsplashSrcset(src) {
  if (!src.includes("images.unsplash.com") || !/[?&]w=\d+/.test(src)) return "";
  return [240, 480, 720, 1080, 1440].map((w) => `${src.replace(/([?&]w=)\d+/, `$1${w}`)} ${w}w`).join(", ");
}
function photo(src, alt, cls = "", sizes = "(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw", eager = false) {
  if (!src) return photoFallback(alt, cls);
  const set = unsplashSrcset(src);
  return `<img src="${esc(src)}" ${set ? `srcset="${set}" sizes="${sizes}"` : ""} alt="${esc(alt)}" loading="${eager ? "eager" : "lazy"}" decoding="async" data-cls="${esc(cls)}" onerror="photoFailed(this)" class="object-cover ${cls}">`;
}
function photoFailed(el) {
  el.outerHTML = photoFallback(el.alt, el.dataset.cls || "");
}

const STAR_PATH = ICONS.star;
function starSvg(size, cls, fill) {
  return `<svg viewBox="0 0 24 24" style="width:${size}px;height:${size}px" class="${cls}" fill="${fill}" stroke-width="0" aria-hidden="true">${STAR_PATH}</svg>`;
}
/** نجوم للعرض فقط (تدعم الكسور) */
function stars(value, size = 16, cls = "") {
  let out = "";
  for (let i = 1; i <= 5; i++) {
    const f = Math.max(0, Math.min(1, value - (i - 1)));
    out += `<span class="relative inline-block" style="width:${size}px;height:${size}px">
      <span class="absolute inset-0 text-line">${starSvg(size, "", "currentColor")}</span>
      <span class="absolute inset-y-0 right-0 overflow-hidden text-star" style="width:${f * 100}%">${starSvg(size, "", "currentColor")}</span>
    </span>`;
  }
  return `<span class="inline-flex items-center gap-0.5 ${cls}" role="img" aria-label="${value.toFixed(1)} من 5 نجوم">${out}</span>`;
}

const AVATAR_TONES = ["bg-pista-light text-forest", "bg-[#efe6cf] text-[#6b5a2a]", "bg-pista-soft text-forest", "bg-[#e3ebe8] text-[#35554c]"];
function avatar(name, src, size = 40) {
  if (src) return `<img src="${esc(src)}" alt="${esc(name)}" style="width:${size}px;height:${size}px" class="shrink-0 rounded-full object-cover">`;
  const tone = AVATAR_TONES[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_TONES.length];
  return `<span aria-hidden="true" style="width:${size}px;height:${size}px;font-size:${size * 0.36}px" class="inline-flex shrink-0 items-center justify-center rounded-full font-display font-bold ${tone}">${esc(initials(name))}</span>`;
}

const STATUS_STYLES = {
  pending: "bg-amber-soft text-[#8a6412]",
  approved: "bg-pista-light text-forest",
  rejected: "bg-danger-soft text-danger",
  removed: "bg-danger-soft text-danger",
  kept: "bg-pista-light text-forest",
  active: "bg-pista-light text-forest",
  suspended: "bg-danger-soft text-danger",
  hidden: "bg-cream-2 text-muted",
};
const STATUS_LABELS = {
  pending: "قيد المراجعة", approved: "تمت الموافقة", rejected: "مرفوض", removed: "تم الحذف",
  kept: "تم الإبقاء", active: "نشط", suspended: "موقوف", hidden: "مخفي",
};
function statusBadge(status, label) {
  return `<span class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLES[status]}"><span class="size-1.5 rounded-full bg-current opacity-70"></span>${esc(label || STATUS_LABELS[status])}</span>`;
}

function emptyState({ iconName, title, body, action = "" }) {
  return `<div class="flex flex-col items-center rounded-3xl border border-dashed border-pista-soft bg-white/60 px-6 py-14 text-center">
    <div class="mb-4 flex size-14 items-center justify-center rounded-full bg-pista-light text-leaf">${icon(iconName, "size-6")}</div>
    <h3 class="text-lg font-bold">${esc(title)}</h3>
    <p class="mt-1 max-w-sm text-muted">${esc(body)}</p>
    ${action ? `<div class="mt-5">${action}</div>` : ""}
  </div>`;
}

/**
 * حقل نموذج: عنوان + المحتوى + مكان لرسالة الخطأ أو التلميح.
 * name: يُستخدم مع showErrors() لإظهار الخطأ تحت الحقل الصحيح.
 */
function field({ label, name = "", htmlFor = "", hint = "", optional = false, inner }) {
  return `<div class="space-y-1.5" data-field="${name}">
    <label ${htmlFor ? `for="${htmlFor}"` : ""} class="flex items-baseline justify-between text-sm font-semibold text-forest">
      <span>${esc(label)}</span>${optional ? '<span class="text-xs font-normal text-muted">اختياري</span>' : ""}
    </label>
    ${inner}
    <p class="hidden text-sm text-danger" role="alert" data-error></p>
    ${hint ? `<p class="text-xs text-muted" data-hint>${esc(hint)}</p>` : ""}
  </div>`;
}
/** يُظهر الأخطاء تحت الحقول ويضبط aria-invalid. errors = { name: "رسالة" } */
function showErrors(root, errors) {
  $$("[data-field]", root).forEach((f) => {
    const name = f.dataset.field;
    if (!name) return;
    const msg = errors[name];
    const errEl = $("[data-error]", f);
    const hintEl = $("[data-hint]", f);
    errEl.textContent = msg || "";
    errEl.classList.toggle("hidden", !msg);
    if (hintEl) hintEl.classList.toggle("hidden", !!msg);
    $$("input,textarea,select,[data-invalid-target]", f).forEach((i) => i.setAttribute("aria-invalid", msg ? "true" : "false"));
  });
  const first = $('[aria-invalid="true"]', root);
  if (first) first.focus();
}

/* ---------- الإشعارات (Toast) ---------- */

function toast(message, tone = "success") {
  let box = $("#toasts");
  if (!box) {
    box = document.createElement("div");
    box.id = "toasts";
    box.setAttribute("aria-live", "polite");
    box.className = "pointer-events-none fixed inset-x-0 bottom-5 z-[60] flex flex-col items-center gap-2 px-4";
    document.body.appendChild(box);
  }
  const ic = { success: "checkCircle", info: "info", error: "alert" }[tone];
  const color = { success: "text-pista", info: "text-pista-soft", error: "text-[#f2a39d]" }[tone];
  const el = document.createElement("div");
  el.className = "anim-toast pointer-events-auto flex max-w-md items-center gap-3 rounded-2xl bg-forest px-4 py-3 text-[15px] text-white shadow-lift";
  el.innerHTML = `${icon(ic, `size-5 shrink-0 ${color}`)}<span>${esc(message)}</span>`;
  box.appendChild(el);
  while (box.children.length > 3) box.firstChild.remove();
  setTimeout(() => el.remove(), 3600);
}

/** يُخزَّن الإشعار ليظهر في الصفحة التالية بعد الانتقال */
function toastNext(message, tone = "success") {
  sessionStorage.setItem("foodly-toast", JSON.stringify({ message, tone }));
}
function flushToast() {
  const t = sessionStorage.getItem("foodly-toast");
  if (!t) return;
  sessionStorage.removeItem("foodly-toast");
  const { message, tone } = JSON.parse(t);
  toast(message, tone);
}

/* ---------- النوافذ المنبثقة (Modal) ---------- */

/**
 * يفتح نافذة منبثقة ويرجع { el, body, close }.
 * body و footer نص HTML، ويربط المستدعي الأحداث بعد الفتح.
 */
function openModal({ title, body, footer = "", size = "md", onClose }) {
  const prev = document.activeElement;
  const w = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-3xl", xl: "max-w-5xl" }[size];
  const wrap = document.createElement("div");
  wrap.className = "anim-fade fixed inset-0 z-50 flex items-end justify-center bg-forest/35 p-0 backdrop-blur-[2px] sm:items-center sm:p-6";
  const titleId = uid("t");
  wrap.innerHTML = `<div role="dialog" aria-modal="true" aria-labelledby="${titleId}"
      class="modal-panel anim-sheet relative flex max-h-[92dvh] w-full ${w} flex-col overflow-hidden rounded-t-[28px] bg-white shadow-lift sm:max-h-[90vh] sm:rounded-3xl">
      <div class="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-line sm:hidden" aria-hidden="true"></div>
      <div class="flex items-center justify-between gap-4 border-b border-line px-6 py-4">
        <h2 id="${titleId}" class="text-xl font-bold" data-modal-title>${esc(title)}</h2>
        <button data-close type="button" aria-label="إغلاق" class="rounded-full p-2 text-muted hover:bg-cream-2 hover:text-ink">${icon("x", "size-5")}</button>
      </div>
      <div class="overflow-y-auto px-6 py-5" data-modal-body>${body}</div>
      <div class="flex flex-wrap items-center justify-end gap-2 border-t border-line bg-cream px-6 py-4 modal-footer" style="${footer ? "" : "display:none"}" data-modal-footer>${footer}</div>
    </div>`;
  document.body.appendChild(wrap);
  document.body.style.overflow = "hidden";

  let closed = false;
  const onKey = (e) => e.key === "Escape" && close();
  function close() {
    if (closed) return;
    closed = true;
    document.removeEventListener("keydown", onKey);
    wrap.remove();
    if (!$("[aria-modal]")) document.body.style.overflow = "";
    if (prev && prev.focus) prev.focus();
    if (onClose) onClose();
  }
  document.addEventListener("keydown", onKey);
  wrap.addEventListener("mousedown", (e) => e.target === wrap && close());
  $("[data-close]", wrap).addEventListener("click", close);
  setTimeout(() => {
    const f = $("[data-modal-body] input,[data-modal-body] textarea,[data-modal-body] select,[data-modal-body] button,[data-modal-footer] button", wrap);
    if (f) f.focus();
  }, 30);
  return {
    el: wrap,
    body: $("[data-modal-body]", wrap),
    footer: $("[data-modal-footer]", wrap),
    close,
    setFooter(html) {
      const f = $("[data-modal-footer]", wrap);
      f.innerHTML = html;
      f.style.display = html ? "" : "none";
    },
  };
}

function confirmDialog({ title, body, confirmLabel, danger = true, onConfirm }) {
  const m = openModal({
    title, size: "sm",
    body: `<div class="text-[15px] text-ink/85">${body}</div>`,
    footer: `<button type="button" class="${btn("outline")}" data-cancel>تراجع</button>
             <button type="button" class="${btn(danger ? "danger" : "primary")}" data-ok>${esc(confirmLabel)}</button>`,
  });
  $("[data-cancel]", m.el).onclick = m.close;
  $("[data-ok]", m.el).onclick = () => { m.close(); onConfirm(); };
  return m;
}

/* ---------- بطاقات المطاعم ---------- */

/** أطباق طلب المطعم [{cat,name,desc,price,img}] ← منيو مقسّم حسب القسم */
function dishesToMenu(dishes = []) {
  const menu = {};
  for (const { cat, ...d } of dishes) (menu[cat] = menu[cat] || []).push(d);
  return menu;
}

function ratingLine(avg, count, size = 15) {
  if (!count) return `<span class="text-sm font-semibold text-leaf">جديد على Foodly</span>`;
  return `<span class="inline-flex flex-wrap items-center gap-x-2">${stars(avg, size)}<span class="font-bold text-ink">${avg.toFixed(1)}</span><span class="whitespace-nowrap text-sm text-muted">(${reviewsWord(count)})</span></span>`;
}

/**
 * بطاقة مطعم. على الهاتف صف مدمج (صورة مقوّسة صغيرة بجانب التفاصيل) ليسهل تصفح القائمة بالإبهام،
 * ومن مقاس sm فما فوق بطاقة بصورة كبيرة.
 */
function restaurantCard(r) {
  const s = Store.stats(r.id);
  return `<a href="${restaurantUrl(r.id)}"
    class="group relative flex gap-3.5 overflow-hidden rounded-3xl border border-line bg-white p-2.5 shadow-soft transition-shadow duration-200 hover:shadow-lift active:bg-cream-2/60 sm:flex-col sm:gap-0 sm:p-0 sm:active:bg-white">
    <div class="relative w-[108px] shrink-0 overflow-hidden rounded-[999px_999px_16px_16px] sm:aspect-[4/3] sm:w-auto sm:rounded-none">
      ${photo(r.cover, r.name, "absolute inset-0 size-full transition-transform duration-500 group-hover:scale-[1.04] sm:static", "(max-width: 639px) 120px, (max-width: 1023px) 50vw, 33vw")}
      <span class="absolute bottom-3 right-3 hidden rounded-full bg-white/92 px-3 py-1 text-xs font-semibold text-forest backdrop-blur sm:inline">${esc(cuisineLabel(r.cuisine))}</span>
    </div>
    <div class="flex min-h-[132px] min-w-0 flex-1 flex-col gap-1.5 py-1.5 pe-9 sm:min-h-0 sm:gap-2 sm:p-5">
      <span class="w-fit rounded-full bg-pista-light px-2.5 py-0.5 text-xs font-semibold text-forest sm:hidden">${esc(cuisineLabel(r.cuisine))}</span>
      <h3 class="text-lg font-bold leading-snug group-hover:text-leaf sm:text-xl">${esc(r.name)}</h3>
      <span class="flex items-center gap-1.5 whitespace-nowrap text-sm sm:hidden">
        ${s.count ? `<span class="text-star">${starSvg(16, "", "currentColor")}</span><b class="text-[15px] text-ink">${s.avg.toFixed(1)}</b><span class="text-muted">· ${reviewsWord(s.count)}</span>`
                  : '<span class="font-semibold text-leaf">جديد على Foodly</span>'}
      </span>
      <span class="hidden sm:block">${ratingLine(s.avg, s.count)}</span>
      <p class="mt-auto flex items-center gap-1.5 pt-1 text-sm text-muted">${icon("mapPin", "size-4 shrink-0 text-pista")} <span class="truncate">${esc(govLabel(r.governorate))}، ${esc(r.area)}</span></p>
    </div>
  </a>`;
}

/* ---------- مكونات تفاعلية (تُركَّب داخل عنصر) ---------- */

const STAR_WORDS = ["", "سيئة", "مقبولة", "جيدة", "جيدة جدًا", "ممتازة"];

/** نجوم لاختيار التقييم. ترجع { get value, set(n) } */
function mountStarInput(container, { value = 0, size = 32, onChange }) {
  let current = value, hover = 0;
  container.innerHTML = `<div class="flex flex-wrap items-center gap-x-3 gap-y-1">
    <div role="radiogroup" aria-label="اختر عدد النجوم" class="-ms-1 flex items-center gap-0.5 sm:gap-1" data-invalid-target>
      ${[1, 2, 3, 4, 5].map((i) => `<button type="button" role="radio" data-star="${i}" aria-label="${i} من 5" class="rounded-md p-1 transition-transform hover:scale-110 active:scale-95">
        <svg viewBox="0 0 24 24" style="width:${size}px;height:${size}px" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${STAR_PATH}</svg>
      </button>`).join("")}
    </div>
    <span class="min-w-20 text-sm font-medium text-muted" data-star-word></span>
  </div>`;
  const group = $("[role=radiogroup]", container);
  function paint() {
    const shown = hover || current;
    $$("[data-star]", container).forEach((b) => {
      const i = +b.dataset.star;
      const svg = $("svg", b);
      svg.setAttribute("class", i <= shown ? "text-star" : "text-pista-soft");
      svg.setAttribute("fill", i <= shown ? "currentColor" : "transparent");
      b.setAttribute("aria-checked", current === i);
    });
    $("[data-star-word]", container).textContent = shown ? `تجربة ${STAR_WORDS[shown]}` : "اضغط لتقييم";
  }
  function set(n) { current = n; paint(); if (onChange) onChange(n); }
  $$("[data-star]", container).forEach((b) => {
    const i = +b.dataset.star;
    b.addEventListener("mouseenter", () => { hover = i; paint(); });
    b.addEventListener("click", () => set(i));
    b.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") set(Math.min(5, (current || 0) + 1));
      if (e.key === "ArrowRight") set(Math.max(1, (current || 2) - 1));
    });
  });
  group.addEventListener("mouseleave", () => { hover = 0; paint(); });
  paint();
  return { get value() { return current; }, set };
}

/** رفع صور مع معاينة وحذف. ترجع { get value, set(list) } */
function mountPhotoPicker(container, { value = [], max = 6, label = "أضف صورًا", compact = false, onChange }) {
  let list = value.slice(), busy = false;
  const size = compact ? "size-20" : "size-28";
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "image/jpeg,image/png,image/webp";
  input.multiple = true;
  input.hidden = true;

  function render() {
    container.innerHTML = `<div class="flex flex-wrap gap-3">
      ${list.map((src, i) => `<div class="group relative ${size} overflow-hidden rounded-2xl border border-line bg-cream-2">
        <img src="${esc(src)}" alt="صورة ${i + 1}" class="size-full object-cover">
        <button type="button" data-del="${i}" aria-label="احذف الصورة ${i + 1}" class="absolute left-1.5 top-1.5 flex size-7 items-center justify-center rounded-full bg-white/95 text-danger shadow-soft hover:bg-white">${icon("x", "size-4")}</button>
        ${i === 0 && !compact ? '<span class="absolute bottom-1.5 right-1.5 rounded-full bg-forest/85 px-2 py-0.5 text-[11px] font-semibold text-white">الغلاف</span>' : ""}
      </div>`).join("")}
      ${list.length < max ? `<button type="button" data-add ${busy ? "disabled" : ""} data-invalid-target class="flex ${size} flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-pista-soft bg-white text-leaf transition-colors hover:border-pista hover:bg-pista-light/50">
        ${icon("imagePlus", "size-6")}<span class="text-xs font-semibold">${busy ? "جارٍ التحميل…" : esc(label)}</span>
      </button>` : ""}
    </div>`;
    container.appendChild(input);
    $$("[data-del]", container).forEach((b) => b.addEventListener("click", () => {
      list.splice(+b.dataset.del, 1); render(); if (onChange) onChange(list);
    }));
    const add = $("[data-add]", container);
    if (add) add.addEventListener("click", () => input.click());
  }

  input.addEventListener("change", async () => {
    const files = Array.from(input.files || []);
    if (!files.length) return;
    const imgs = files.filter((f) => /^image\/(jpeg|png|webp)$/.test(f.type));
    if (imgs.length < files.length) toast("بعض الملفات ليست صورًا (JPG أو PNG أو WEBP) ولم تُضف.", "error");
    const room = max - list.length;
    if (imgs.length > room) toast(`الحد الأقصى ${max} صور.`, "info");
    busy = true; render();
    const urls = await Promise.all(imgs.slice(0, room).map((f) => fileToDataUrl(f)));
    busy = false;
    list = list.concat(urls);
    input.value = "";
    render();
    if (onChange) onChange(list);
  });

  render();
  return { get value() { return list; }, set(v) { list = v.slice(); render(); } };
}

/* ---------- الشعار والعلم ---------- */

function chefHat(cls = "") {
  return `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true" class="${cls}">
    <path d="M9.5 20.5c-3.2-.4-5.5-3-5.5-6.1A6.1 6.1 0 0 1 11 8.4a6.4 6.4 0 0 1 10 0 6.1 6.1 0 0 1 7 6c0 3.1-2.3 5.7-5.5 6.1V26a1.5 1.5 0 0 1-1.5 1.5H11A1.5 1.5 0 0 1 9.5 26v-5.5Z" fill="currentColor" fill-opacity=".14" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M9.5 23h13M13 20v3M19 20v3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
  </svg>`;
}

/** علم الأردن صغيرًا ودقيقًا: أسود/أبيض/أخضر مع المثلث الأحمر والنجمة السباعية */
function flagMark(cls = "") {
  return `<svg viewBox="0 0 28 14" aria-label="علم الأردن" role="img" class="${cls}">
    <rect width="28" height="14" rx="2" fill="#fff"/>
    <path d="M0 2a2 2 0 0 1 2-2h24a2 2 0 0 1 2 2v2.67H0Z" fill="#000"/>
    <path d="M0 9.33h28V12a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2Z" fill="#007a3d"/>
    <path d="M0 2a2 2 0 0 1 1-1.73L14 7 1 13.73A2 2 0 0 1 0 12Z" fill="#ce1126"/>
    <path d="m4.6 5.6.5 1-.9.6 1 .2-.1 1.1.7-.8.8.8-.1-1.1 1-.2-.9-.6.5-1-1 .4-.4-1-.3 1Z" fill="#fff"/>
    <rect x=".25" y=".25" width="27.5" height="13.5" rx="1.75" fill="none" stroke="#000" stroke-opacity=".12" stroke-width=".5"/>
  </svg>`;
}

function logo({ href = "index.html", light = false, compact = false } = {}) {
  return `<a href="${href}" dir="ltr" aria-label="Foodly – الصفحة الرئيسية" class="group inline-flex items-center gap-2">
    <span class="flex size-9 items-center justify-center rounded-full ${light ? "bg-white/10 text-pista-light" : "bg-pista-light text-leaf"}">${chefHat("size-6")}</span>
    ${compact ? "" : `<span class="flex flex-col leading-none"><span class="font-display text-[26px] font-bold tracking-tight ${light ? "text-white" : "text-forest"}">Foodly</span></span>`}
    ${flagMark("mt-0.5 h-[10px] w-5 self-start")}
  </a>`;
}

// ترسم عناصر data-logo و data-flag الموجودة في HTML
function paintStatic() {
  $$("[data-logo]").forEach((el) => { el.outerHTML = logo({ compact: el.dataset.logo === "compact" }); });
  $$("[data-flag]").forEach((el) => { el.outerHTML = flagMark(el.dataset.flag); });
  // صور مكتوبة في HTML: نعرض البديل إذا فشل تحميلها (حتى لو فشل قبل تحميل السكربت)
  $$("img[data-photo]").forEach((im) => {
    if (im.complete && im.naturalWidth === 0) photoFailed(im);
    else im.addEventListener("error", () => photoFailed(im));
  });
  $$("[data-icon]").forEach((el) => { el.outerHTML = icon(el.dataset.icon, el.getAttribute("class") || "size-5"); });
}

/* ---------------------------------------------------------------------
   4) الشريط العلوي والتذييل
   --------------------------------------------------------------------- */

const NAV_LINKS = [
  { href: "index.html", label: "الرئيسية", page: "home", icon: "house" },
  { href: "restaurants.html", label: "استكشف المطاعم", page: "restaurants", icon: "compass" },
  { href: "reviews.html", label: "التقييمات", page: "reviews", icon: "message" },
  { href: "about.html", label: "من نحن", page: "about", icon: "info" },
];

function logoutAndGoHome() {
  Store.logout();
  toastNext("تم تسجيل الخروج من لوحة التحكم");
  go("admin-login.html");
}

function renderNavbar() {
  const header = $("#site-header");
  if (!header) return;
  const page = document.body.dataset.page;
  const admin = Store.isAdmin;
  const isActive = (l) => l.page === page;
  const chev = icon("chevronLeft", "size-4 text-muted");

  header.innerHTML = `
    <nav class="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6 lg:h-[72px] lg:px-8" aria-label="التنقل الرئيسي">
      ${logo()}
      <ul class="hidden items-center gap-1 lg:flex">
        ${NAV_LINKS.map((l) => `<li><a href="${l.href}" ${isActive(l) ? 'aria-current="page"' : ""}
          class="relative rounded-full px-4 py-2 text-[15px] font-medium transition-colors ${isActive(l) ? "bg-pista-light text-forest" : "text-ink/75 hover:text-forest"}">${l.label}</a></li>`).join("")}
      </ul>
      <div class="ms-auto flex items-center gap-2">
        <a href="add-restaurant.html" class="${btn("primary", "md", "max-lg:hidden")}">${icon("plus", "size-4")} أضف مطعمك</a>
        ${admin ? `<a href="admin.html" class="${btn("outline", "md", "max-lg:hidden")}">${icon("dashboard", "size-4")} لوحة التحكم</a>` : ""}
        <button type="button" id="mobile-menu-btn" aria-expanded="false" aria-controls="mobile-menu" aria-label="القائمة"
          class="-me-2 flex size-11 items-center justify-center rounded-full text-forest hover:bg-pista-light lg:hidden">${icon("menu", "size-6")}</button>
      </div>
    </nav>`;

  // القائمة الجانبية للهاتف: صفحة كاملة تحت الشريط العلوي
  let sheet = $("#mobile-menu");
  if (!sheet) {
    sheet = document.createElement("div");
    sheet.id = "mobile-menu";
    sheet.className = "anim-fade fixed inset-x-0 bottom-0 top-16 z-40 hidden overflow-y-auto bg-cream lg:hidden";
    header.after(sheet);
  }
  sheet.innerHTML = `<div class="px-4 pb-28 pt-4">
    <ul class="overflow-hidden rounded-3xl border border-line bg-white">
      ${NAV_LINKS.map((l) => `<li class="border-b border-line last:border-0">
        <a href="${l.href}" ${isActive(l) ? 'aria-current="page"' : ""} class="flex min-h-14 items-center gap-3.5 px-4 text-base active:bg-cream-2 ${isActive(l) ? "font-semibold text-forest" : "text-ink"}">
          <span class="flex size-9 items-center justify-center rounded-full ${isActive(l) ? "bg-leaf text-white" : "bg-pista-light text-leaf"}">${icon(l.icon, "size-[18px]")}</span>
          <span class="flex-1">${l.label}</span>${chev}
        </a></li>`).join("")}
      ${admin ? `<li><a href="admin.html" class="flex min-h-14 items-center gap-3.5 px-4 text-base text-ink active:bg-cream-2">
          <span class="flex size-9 items-center justify-center rounded-full bg-forest text-white">${icon("dashboard", "size-[18px]")}</span>
          <span class="flex-1">لوحة التحكم</span>${chev}</a></li>` : ""}
    </ul>
    <a href="add-restaurant.html" class="mt-4 flex items-center gap-3.5 rounded-3xl bg-forest p-4 text-white active:bg-leaf">
      <span class="flex size-10 items-center justify-center rounded-full bg-white/15">${icon("plus", "size-5")}</span>
      <span class="flex-1 leading-tight">
        <span class="block font-display text-lg font-bold">أضف مطعمك</span>
        <span class="block text-sm text-white/75">أربع خطوات، ونراجع طلبك خلال يوم عمل.</span>
      </span>
      ${icon("chevronLeft", "size-5 text-white/70")}
    </a>
    ${admin ? `<button type="button" data-logout class="${btn("ghost", "md", "mt-4 w-full !text-danger hover:!bg-danger-soft")}">${icon("logOut", "size-4")} خروج من الإدارة</button>` : ""}
  </div>`;

  // زر القائمة (هاتف)
  const mBtn = $("#mobile-menu-btn");
  const setOpen = (open) => {
    sheet.classList.toggle("hidden", !open);
    mBtn.setAttribute("aria-expanded", open);
    mBtn.setAttribute("aria-label", open ? "إغلاق القائمة" : "القائمة");
    mBtn.innerHTML = icon(open ? "x" : "menu", "size-6");
    document.body.style.overflow = open ? "hidden" : "";
  };
  mBtn.addEventListener("click", () => setOpen(sheet.classList.contains("hidden")));
  sheet.onkeydown = null;
  document.onkeydown = (e) => { if (e.key === "Escape" && !sheet.classList.contains("hidden")) setOpen(false); };
  $$("[data-logout]", header).concat($$("[data-logout]", sheet)).forEach((b) => b.addEventListener("click", logoutAndGoHome));
  renderBottomNav();
}

/** شريط تنقل سفلي للهاتف: يختفي على الشاشات الكبيرة وعند فتح لوحة المفاتيح */
function renderBottomNav() {
  let nav = $("#bottom-nav");
  if (!nav) {
    nav = document.createElement("nav");
    nav.id = "bottom-nav";
    nav.setAttribute("aria-label", "التنقل السريع");
    nav.className = "bottom-nav fixed inset-x-0 bottom-0 z-[45] border-t border-line/80 bg-cream/92 backdrop-blur-md transition-transform duration-200 lg:hidden";
    document.body.appendChild(nav);
    document.body.classList.add("has-bottom-nav");
  }
  const page = document.body.dataset.page;
  const items = [
    { href: "index.html", label: "الرئيسية", ic: "house", on: page === "home" },
    { href: "restaurants.html", label: "استكشف", ic: "compass", on: page === "restaurants" || page === "restaurant" },
    null,
    { href: "reviews.html", label: "التقييمات", ic: "message", on: page === "reviews" },
    { href: "about.html", label: "من نحن", ic: "info", on: page === "about" },
  ];
  nav.innerHTML = `<ul class="mx-auto grid h-16 max-w-md grid-cols-5 items-stretch px-1">
    ${items.map((it) => !it
      ? `<li class="flex items-start justify-center">
          <a href="add-restaurant.html" aria-label="أضف مطعمك" ${page === "add" ? 'aria-current="page"' : ""} class="-mt-5 flex flex-col items-center gap-0.5 text-[11px] font-semibold text-forest">
            <span class="flex h-[52px] w-12 items-center justify-center rounded-t-full rounded-b-2xl bg-leaf text-white shadow-lift ring-4 ring-cream transition-transform active:scale-95">${icon("plus", "size-6", 'stroke-width="2.4"')}</span>
            أضف مطعم
          </a></li>`
      : `<li><a href="${it.href}" ${it.on ? 'aria-current="page"' : ""}
          class="flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${it.on ? "text-forest" : "text-muted"}">
          <span class="flex h-7 w-12 items-center justify-center rounded-full transition-colors ${it.on ? "bg-pista-light" : ""}">${icon(it.ic, "size-[21px]", `stroke-width="${it.on ? 2.3 : 1.9}" ${it.on && it.fill ? 'fill="currentColor"' : ""}`)}</span>
          ${it.label}</a></li>`).join("")}
  </ul>`;
}

// إخفاء الشريط السفلي أثناء الكتابة حتى لا يغطي لوحة المفاتيح
const isTextField = (el) => el instanceof HTMLElement && (el.tagName === "TEXTAREA" || el.tagName === "SELECT" ||
  (el.tagName === "INPUT" && !["checkbox", "radio", "button", "submit", "file", "range"].includes(el.type)));
document.addEventListener("focusin", (e) => { if (isTextField(e.target)) document.body.classList.add("typing"); });
document.addEventListener("focusout", () => document.body.classList.remove("typing"));

function renderFooter() {
  const footer = $("#site-footer");
  if (!footer) return;
  const s = state.settings;
  const social = "flex size-10 items-center justify-center rounded-full bg-white text-leaf shadow-soft hover:text-forest";
  footer.innerHTML = `
    <div class="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr] lg:px-8">
      <div class="space-y-4">
        ${logo()}
        <p class="max-w-xs text-[15px] text-muted">${esc(s.about)}</p>
        <div class="flex gap-2">
          <a href="https://instagram.com/${esc(s.instagram)}" target="_blank" rel="noreferrer" aria-label="إنستغرام" class="${social}">${icon("instagram", "size-[18px]")}</a>
          <a href="https://facebook.com/${esc(s.facebook)}" target="_blank" rel="noreferrer" aria-label="فيسبوك" class="${social}">${icon("facebook", "size-[18px]")}</a>
          <a href="mailto:${esc(s.email)}" aria-label="البريد الإلكتروني" class="${social}">${icon("mail", "size-[18px]")}</a>
        </div>
      </div>
      <div>
        <h3 class="mb-3 text-lg font-bold">تصفّح</h3>
        <ul class="space-y-2 text-[15px] text-ink/80">
          <li><a href="index.html" class="hover:text-leaf">الرئيسية</a></li>
          <li><a href="restaurants.html" class="hover:text-leaf">استكشف المطاعم</a></li>
          <li><a href="reviews.html" class="hover:text-leaf">التقييمات</a></li>
          <li><a href="about.html" class="hover:text-leaf">من نحن</a></li>
          <li><a href="add-restaurant.html" class="font-semibold text-leaf hover:text-forest">أضف مطعمك</a></li>
        </ul>
      </div>
      <div>
        <h3 class="mb-3 text-lg font-bold">المحافظات</h3>
        <ul class="grid grid-cols-2 gap-x-4 gap-y-2 text-[15px] text-ink/80">
          ${governorates.slice(0, 8).map((g) => `<li><a href="restaurants.html?gov=${g.id}" class="hover:text-leaf">${g.label}</a></li>`).join("")}
        </ul>
      </div>
      <div>
        <h3 class="mb-3 text-lg font-bold">تواصل معنا</h3>
        <ul class="space-y-2.5 text-[15px] text-ink/80">
          <li class="flex items-start gap-2">${icon("mapPin", "mt-1 size-4 shrink-0 text-leaf")}${esc(s.address)}</li>
          <li class="flex items-center gap-2">${icon("phone", "size-4 shrink-0 text-leaf")}<span dir="ltr">${esc(s.phone)}</span></li>
          <li class="flex items-center gap-2">${icon("mail", "size-4 shrink-0 text-leaf")}<a href="mailto:${esc(s.email)}" class="hover:text-leaf">${esc(s.email)}</a></li>
        </ul>
      </div>
    </div>
    <div class="border-t border-line">
      <div class="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-sm text-muted sm:flex-row sm:px-6 lg:px-8">
        <p>© ${new Date().getFullYear()} Foodly. جميع الحقوق محفوظة.</p>
        <p class="flex items-center gap-4">صُنع في عمّان للأردن كلّه. <a href="admin-login.html" class="inline-flex items-center gap-1 text-muted/80 hover:text-leaf">${icon("lock", "size-3.5")} دخول الإدارة</a></p>
      </div>
    </div>`;
}

/* ---------------------------------------------------------------------
   5) التشغيل
   كل صفحة تعرّف دالة renderPage() (وأحيانًا initPage()) في سكربتها.
   --------------------------------------------------------------------- */

function refresh() {
  renderNavbar();
  renderFooter();
  if (typeof renderPage === "function") renderPage();
}


// إذا تغيّرت البيانات في تبويب آخر، نحدّث هذه الصفحة أيضًا
window.addEventListener("storage", (e) => {
  if (e.key !== STORE_KEY) return;
  state = loadState();
  refresh();
});

document.addEventListener("DOMContentLoaded", () => {
  paintStatic();
  if (typeof initPage === "function") initPage();
  refresh();
  flushToast();
});
