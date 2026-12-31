const letter = $("#letter"),
  fields = letter.elements,
  stage = $(".stage"),
  statusLine = $("#status"),
  send = $("#send");
const wait = (ms) =>
  new Promise((resolve) => setTimeout(resolve, reduced.matches ? 0 : ms));
const requestText = "I’d like to request a copy of your résumé. ";
let resumeMode = false,
  busy = false,
  widget;
function resetLetter() {
  stage.classList.remove("busy", "posting");
  $(".receipt").hidden = true;
  letter.inert = false;
  send.disabled = false;
  $("#resume").disabled = false;
  busy = false;
  statusLine.textContent = "";
}
$("#again").onclick = () => {
  resetLetter();
  fields.name.focus();
};
$("#resume").onclick = () => {
  if (busy) return;
  resetLetter();
  if (!fields.message.value.startsWith(requestText))
    fields.message.value = requestText + fields.message.value;
  resumeMode = true;
  send.textContent = "Request résumé ↗";
  $("#contact").scrollIntoView({ block: "center" });
  fields.name.focus({ preventScroll: true });
};
letter.oninput = (e) => {
  e.target.removeAttribute("aria-invalid");
  $("output").textContent = fields.name.value;
  if (resumeMode && !fields.message.value.includes("résumé")) {
    resumeMode = false;
    send.textContent = "Send letter ↗";
  }
};
async function challenge() {
  try {
    const res = await fetch("/api/contact");
    if (!res.ok) return;
    const { sitekey } = await res.json();
    if (!sitekey) return;
    const script = document.createElement("script");
    script.src =
      "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.onload = () => {
      widget = turnstile.render("#challenge", { sitekey, size: "flexible" });
    };
    document.head.append(script);
  } catch {}
}
challenge();
letter.onsubmit = async (e) => {
  e.preventDefault();
  if (busy) return;
  for (const field of [fields.name, fields.email, fields.message]) {
    if (!field.value.trim() || !field.validity.valid) {
      field.setAttribute("aria-invalid", "true");
      statusLine.textContent = {
        name: "Please sign your name.",
        email: "Please enter a valid email address.",
        message: "Please write a message.",
      }[field.name];
      field.focus();
      return;
    }
  }
  const payload = Object.fromEntries(new FormData(letter));
  payload.resume = resumeMode;
  payload.token = widget !== undefined ? turnstile.getResponse(widget) : "";
  busy = true;
  letter.inert = send.disabled = $("#resume").disabled = true;
  statusLine.textContent = "Sending…";
  stage.style.setProperty(
    "--fit",
    Math.min(0.32, (innerWidth <= 720 ? 116 : 136) / stage.clientWidth),
  );
  stage.classList.add("busy");
  stage.scrollIntoView({ block: "center" });
  const result = fetch("/api/contact", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(15000),
  })
    .then(async (r) => r.ok && (await r.json()).accepted === true)
    .catch(() => false);
  await wait(2100);
  const ok = await result;
  if (widget !== undefined) turnstile.reset(widget);
  if (!ok) {
    resetLetter();
    statusLine.textContent = "Delivery unconfirmed. Retry or ";
    const fallback = document.createElement("a");
    fallback.textContent = "open your email app ↗";
    fallback.href =
      "mailto:RashalWeb@outlook.com?subject=" +
      encodeURIComponent(resumeMode ? "Résumé request" : "Portfolio letter") +
      "&body=" +
      encodeURIComponent(
        payload.message + "\n\n" + payload.name + "\n" + payload.email,
      );
    statusLine.append(fallback);
    send.focus({ preventScroll: true });
    return;
  }
  stage.classList.add("posting");
  await wait(1310);
  letter.reset();
  $("output").textContent = "";
  send.textContent = "Send letter ↗";
  resumeMode = false;
  statusLine.textContent = "";
  $(".receipt").hidden = false;
  $("#again").focus({ preventScroll: true });
  busy = false;
  $("#resume").disabled = false;
};
