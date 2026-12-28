// Tags and the cookie choice, carried over from the old finkai.co: Google Ads, GA4 (Consent Mode v2) and LinkedIn.
// Nothing here runs outside finkai.co, so previews and tests are never counted.
if (/(^|\.)finkai\.co$/.test(location.hostname)) {
  const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
  const load = (src) => { const s = document.createElement("script"); s.async = true; s.src = src; document.head.append(s); };
  const all = (v) => ({ ad_storage: v, ad_user_data: v, ad_personalization: v, analytics_storage: v });
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { dataLayer.push(arguments); };
  let linkedIn = false;
  const accepted = () => {
    gtag("consent", "update", all("granted"));
    if (linkedIn) return;
    linkedIn = true; // LinkedIn has no consent mode, so it loads only after Accept.
    window._linkedin_partner_id = "9293812";
    window._linkedin_data_partner_ids = ["9293812"];
    window.lintrk = window.lintrk || function (a, b) { window.lintrk.q.push([a, b]); };
    window.lintrk.q = window.lintrk.q || [];
    load("https://snap.licdn.com/li.lms-analytics/insight.min.js");
  };
  gtag("consent", "default", { ...all("denied"), wait_for_update: 500 });
  const choice = store.get("fk_cookie");
  if (choice === "accepted") accepted();
  gtag("js", new Date());
  gtag("config", "AW-16517553915");
  gtag("config", "G-4M411B9D1H");
  load("https://www.googletagmanager.com/gtag/js?id=AW-16517553915");
  if (!choice) {
    const bar = document.createElement("section");
    bar.className = "cookies"; bar.setAttribute("aria-label", "Cookie choice");
    bar.innerHTML = '<p>May we use cookies to see how visitors use this site and which adverts bring them here? We set them only if you accept. <a href="legal.html#cookies">Cookie policy</a></p><p class="row"><button class="btn line" value="declined">Decline</button><button class="btn line" value="accepted">Accept</button></p>';
    bar.addEventListener("click", (e) => {
      const v = e.target.value; if (!v) return;
      store.set("fk_cookie", v); bar.remove();
      if (v === "accepted") accepted();
      gtag("event", v === "accepted" ? "cookie_accepted" : "cookie_declined", { event_category: "consent" });
    });
    document.body.append(bar);
  }
}
