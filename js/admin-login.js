/* صفحة دخول الإدارة */

const LOCK_KEY = "foodly-admin-lock";
const MAX_TRIES = 5;
const LOCK_SECONDS = 30;

function adminNext() {
  const n = safeNext(param("next"));
  return n && /^admin(-[a-z]+)?\.html/.test(n) && !n.startsWith("admin-login") ? n : "admin.html";
}

function lockInfo() {
  try { return JSON.parse(sessionStorage.getItem(LOCK_KEY)) || { tries: 0, until: 0 }; }
  catch { return { tries: 0, until: 0 }; }
}
function saveLock(v) { sessionStorage.setItem(LOCK_KEY, JSON.stringify(v)); }

function initPage() {
  // مسجّل مسبقًا؟ ادخل مباشرة
  if (Store.isAdmin) return location.replace(adminNext());

  $("#brand").innerHTML = logo({ light: true });
  $("#year").textContent = new Date().getFullYear();

  const form = $("#admin-form");
  const email = $("#email"), pw = $("#pw");
  const errBox = $("#form-error"), submit = $("#submit"), label = $("#submit-label");

  const showError = (msg) => {
    errBox.innerHTML = `${icon("alert", "mt-0.5 size-4 shrink-0")}<span>${esc(msg)}</span>`;
    errBox.classList.remove("hidden");
    errBox.classList.add("flex");
  };
  const hideError = () => { errBox.classList.add("hidden"); errBox.classList.remove("flex"); };

  // إيقاف مؤقت بعد محاولات فاشلة متكررة
  let timer = null;
  const tickLock = () => {
    const l = lockInfo();
    const left = Math.ceil((l.until - Date.now()) / 1000);
    if (left > 0) {
      submit.disabled = true;
      label.textContent = `حاول مجددًا بعد ${left} ثانية`;
      if (!timer) timer = setInterval(tickLock, 1000);
    } else {
      submit.disabled = false;
      label.textContent = "دخول إلى لوحة التحكم";
      if (timer) { clearInterval(timer); timer = null; hideError(); }
    }
  };
  tickLock();

  $("#toggle-pw").addEventListener("click", (e) => {
    const show = pw.type === "password";
    pw.type = show ? "text" : "password";
    e.currentTarget.setAttribute("aria-label", show ? "إخفاء كلمة المرور" : "إظهار كلمة المرور");
    e.currentTarget.innerHTML = icon(show ? "eyeOff" : "eye", "size-5");
  });

  const caps = (e) => { if (e.getModifierState) $("#caps").classList.toggle("hidden", !e.getModifierState("CapsLock")); };
  pw.addEventListener("keyup", caps);
  pw.addEventListener("keydown", caps);

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (submit.disabled) return;
    const errs = {};
    if (!isEmail(email.value)) errs.email = "اكتب بريدًا إلكترونيًا صحيحًا.";
    if (!pw.value) errs.pw = "اكتب كلمة المرور.";
    showErrors(form, errs);
    hideError();
    if (Object.keys(errs).length) return;

    submit.disabled = true;
    label.textContent = "جارٍ التحقق…";
    setTimeout(() => {
      const res = Store.adminLogin(email.value, pw.value, $("#remember").checked);
      if (res.ok) {
        sessionStorage.removeItem(LOCK_KEY);
        toastNext(`أهلًا ${res.user.fullName.split(" ")[0]}، مرحبًا بك في لوحة التحكم`);
        return go(adminNext());
      }
      const l = lockInfo();
      l.tries += 1;
      if (l.tries >= MAX_TRIES) {
        l.tries = 0;
        l.until = Date.now() + LOCK_SECONDS * 1000;
        saveLock(l);
        showError(`محاولات كثيرة غير صحيحة. أوقفنا الدخول مؤقتًا لمدة ${LOCK_SECONDS} ثانية.`);
      } else {
        saveLock(l);
        const left = MAX_TRIES - l.tries;
        showError(`${res.error} ${left <= 2 ? `تبقّت ${left === 1 ? "محاولة واحدة" : "محاولتان"} قبل الإيقاف المؤقت.` : ""}`);
      }
      pw.value = "";
      pw.focus();
      tickLock();
    }, 450);
  });

  $("#forgot").addEventListener("click", () => {
    const m = openModal({
      title: "استعادة كلمة المرور", size: "sm",
      body: `<p class="text-[15px] leading-relaxed text-ink/80">لأسباب أمنية، يُعاد تعيين كلمات مرور المسؤولين من قِبل مالك المنصة فقط. تواصل معه على
             <a href="mailto:hello@foodly.jo" dir="ltr" class="font-semibold text-leaf hover:underline">hello@foodly.jo</a>.</p>`,
      footer: `<button type="button" class="${btn()}" data-ok>حسنًا</button>`,
    });
    $("[data-ok]", m.el).onclick = m.close;
  });

  if (matchMedia("(min-width: 1024px)").matches) email.focus({ preventScroll: true });
}
