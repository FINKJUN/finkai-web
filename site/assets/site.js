// The call-back form. HubSpot gets the enquiry first, then Netlify keeps a second copy and mails the team.
{
  const LIVE = /(^|\.)finkai\.co$/.test(location.hostname);
  const id = new URLSearchParams(location.search).get("gclid");
  try { if (id) localStorage.setItem("fk_gclid", id); } catch {}
  // Tags and answer stand together in HubSpot's own Message field, so they are the first thing to read on the record.
  const note = (d) => [`Tags: ${d.getAll("tags").join(" | ") || "none chosen"}`, `Has to decide, and by when: ${d.get("message").trim() || "not answered"}`, `Sent from: finkai.co, ${d.get("page")}`].join("\n");
  const toHubSpot = async (key, d) => {
    const [first, ...rest] = d.get("name").trim().split(/\s+/);
    const fields = Object.entries({ firstname: first, lastname: rest.join(" "), email: d.get("email"), phone: d.get("phone"), company: d.get("company"), message: note(d) }).filter(([, v]) => v);
    const r = await fetch(`https://api.hsforms.com/submissions/v3/integration/submit/${key}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(8000),
      body: JSON.stringify({ fields: fields.map(([name, value]) => ({ objectTypeId: "0-1", name, value })), context: { pageUri: location.origin + location.pathname, pageName: document.title } }),
    });
    if (!r.ok) throw Error(r.status);
  };
  const toNetlify = async (d) => {
    const b = new URLSearchParams([...d].filter(([k]) => k !== "tags"));
    b.set("tags", d.getAll("tags").join(" | "));
    const r = await fetch("/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, signal: AbortSignal.timeout(10000), body: b });
    if (!r.ok) throw Error(r.status);
  };
  const ok = (p) => p.then(() => true, () => false);
  for (const form of document.forms) {
    if (form.getAttribute("name") !== "demo-request") continue; // form.name is the "name" field
    try { form.elements.gclid.value = id || localStorage.getItem("fk_gclid") || ""; } catch {}
    const status = form.querySelector("[data-status]"), button = form.querySelector("button");
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!LIVE) { status.textContent = "This is a preview, so nothing was sent. On finkai.co this reaches the team, and we call back."; return; }
      if (button.disabled) return;
      button.disabled = true; status.className = "small"; status.textContent = "Sending…";
      const d = new FormData(form), key = form.dataset.hubspot, robot = d.get("bot-field");
      const hub = !robot && key ? await ok(toHubSpot(key, d)) : false;
      d.set("hubspot", key ? (hub ? "received" : "NOT received, please add by hand") : "not connected");
      const copy = await ok(toNetlify(d));
      if (hub || copy) { window.gtag?.("event", "demo_form_submitted", { event_category: "demo_booking", event_label: hub ? "hubspot" : "netlify" }); location.assign(form.getAttribute("action")); return; }
      button.disabled = false; status.className = "small bad";
      status.innerHTML = 'This did not reach us. Your words are still here, so please try again. Or write to <a href="mailto:arjun@finahq.com">arjun@finahq.com</a>.';
    });
  }
}
