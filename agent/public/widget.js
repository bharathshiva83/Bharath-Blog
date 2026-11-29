// Bharath's chat widget: a friendly robot bubble. Add to any page with:
//   <script src="https://YOUR-API/widget.js" defer></script>
// Everything lives in a Shadow DOM so the blog's CSS and this widget's CSS never clash.
(() => {
  if (window.__bharathChat) return;
  window.__bharathChat = true;

  const API = new URL(document.currentScript.src).origin; // the API is wherever this script was served from
  const KEY = "bharath-chat";
  const WELCOME = "Hi! 👋 I'm Bharath's assistant. Ask me about his work, projects, blog posts, or how to reach him.";
  const SUGGESTIONS = ["Who is Bharath?", "What has he built?", "How can I contact him?"];

  const ROBOT = `<svg viewBox="0 0 64 64" aria-hidden="true">
    <line x1="32" y1="9" x2="32" y2="17" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
    <circle class="bulb" cx="32" cy="7" r="4"/>
    <rect x="11" y="17" width="42" height="34" rx="13" fill="currentColor"/>
    <g class="eyes"><circle cx="24" cy="32" r="4.5"/><circle cx="40" cy="32" r="4.5"/></g>
    <circle class="cheek" cx="17" cy="40" r="3"/><circle class="cheek" cx="47" cy="40" r="3"/>
    <path class="mouth" d="M26 41 q6 5 12 0" fill="none" stroke-width="3" stroke-linecap="round"/>
  </svg>`;

  const CSS = `
    :host { all: initial; font-family: Inter, system-ui, -apple-system, sans-serif; font-size: 14px;
      --bg:#fff; --surface:#f4f4f5; --text:#111; --muted:#6b7280; --border:#e5e7eb; --accent:#111; --accent-text:#fff; }
    :host(.dark) { --bg:#121212; --surface:#1f1f1f; --text:#ededed; --muted:#9ca3af; --border:#2a2a2a;
      --accent:#ededed; --accent-text:#111; }
    * { box-sizing: border-box; }
    button { font: inherit; }
    :focus-visible { outline: 2px solid #5eead4; outline-offset: 2px; }

    .launcher { position: fixed; right: 20px; bottom: 20px; z-index: 2147483000; width: 62px; height: 62px;
      padding: 9px; border-radius: 50%; border: 1px solid rgba(255,255,255,.18); background: #111; color: #fff;
      cursor: pointer; box-shadow: 0 8px 24px rgba(0,0,0,.25); transition: transform .2s; }
    .launcher:hover { transform: translateY(-3px) rotate(-8deg); }
    .launcher.wave { animation: wave 1s ease-in-out 2; }
    svg { display: block; width: 100%; height: 100%; }
    .eyes circle { fill: #111; }
    .mouth { stroke: #111; }
    .cheek { fill: #ff9eb5; opacity: .85; }
    .bulb { fill: #5eead4; animation: pulse 2s ease-in-out infinite; }
    .eyes { transform-box: fill-box; transform-origin: center; animation: blink 4s infinite; }

    .hello { position: fixed; right: 20px; bottom: 94px; z-index: 2147483000; max-width: 240px;
      padding: 10px 30px 10px 14px; border-radius: 16px 16px 4px 16px; background: var(--bg); color: var(--text);
      border: 1px solid var(--border); box-shadow: 0 8px 24px rgba(0,0,0,.15); line-height: 1.4; cursor: pointer;
      animation: pop .3s ease-out; }
    .hello .x { position: absolute; top: 4px; right: 4px; width: 22px; height: 22px; border: 0; border-radius: 50%;
      background: none; color: var(--muted); cursor: pointer; }

    .panel { position: fixed; right: 20px; bottom: 94px; z-index: 2147483000; width: 370px;
      height: min(560px, calc(100vh - 120px)); display: flex; flex-direction: column; overflow: hidden;
      background: var(--bg); color: var(--text); border: 1px solid var(--border); border-radius: 20px;
      box-shadow: 0 20px 50px rgba(0,0,0,.2); transform-origin: bottom right; animation: pop .2s ease-out; }
    [hidden] { display: none !important; }

    header { display: flex; align-items: center; gap: 10px; padding: 14px 16px; border-bottom: 1px solid var(--border); }
    .avatar { flex: none; width: 38px; height: 38px; padding: 5px; border-radius: 50%; background: #111; color: #fff; }
    .title strong { display: block; font-size: 15px; }
    .title span { font-size: 12px; color: var(--muted); }
    .dot { display: inline-block; width: 7px; height: 7px; margin-right: 5px; border-radius: 50%; background: #22c55e; }
    .close { margin-left: auto; width: 32px; height: 32px; border: 0; border-radius: 8px; background: none;
      color: var(--muted); font-size: 22px; cursor: pointer; }
    .close:hover { background: var(--surface); }

    .log { flex: 1; overflow-y: auto; padding: 16px; display: flex; flex-direction: column; gap: 10px; }
    .msg { max-width: 85%; padding: 10px 14px; border-radius: 18px; line-height: 1.5; white-space: pre-wrap;
      overflow-wrap: anywhere; animation: pop .2s ease-out; }
    .bot { align-self: flex-start; background: var(--surface); border-bottom-left-radius: 4px; }
    .user { align-self: flex-end; background: var(--accent); color: var(--accent-text); border-bottom-right-radius: 4px; }
    .sources { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
    .sources a { max-width: 100%; padding: 3px 10px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
      font-size: 12px; color: var(--text); text-decoration: none; background: var(--bg);
      border: 1px solid var(--border); border-radius: 999px; }
    .sources a:hover { border-color: var(--muted); }
    .chips { display: flex; flex-wrap: wrap; gap: 6px; }
    .chips button { padding: 6px 12px; border: 1px solid var(--border); border-radius: 999px; background: var(--bg);
      color: var(--text); cursor: pointer; font-size: 13px; }
    .chips button:hover { background: var(--surface); }
    .typing span { display: inline-block; width: 7px; height: 7px; margin: 0 2px; border-radius: 50%;
      background: var(--muted); animation: bounce 1s infinite; }
    .typing span:nth-child(2) { animation-delay: .15s; }
    .typing span:nth-child(3) { animation-delay: .3s; }

    form { display: flex; gap: 8px; padding: 12px; border-top: 1px solid var(--border); }
    input { flex: 1; min-width: 0; padding: 10px 14px; border: 1px solid var(--border); border-radius: 999px;
      background: var(--surface); color: var(--text); font: inherit; outline: none; }
    input:focus { border-color: var(--muted); }
    .send { flex: none; width: 40px; height: 40px; border: 0; border-radius: 50%; background: var(--accent);
      color: var(--accent-text); cursor: pointer; font-size: 16px; }
    .send:disabled { opacity: .4; cursor: default; }

    @keyframes pop { from { opacity: 0; transform: scale(.92) translateY(8px); } }
    @keyframes wave { 25% { transform: rotate(-14deg); } 75% { transform: rotate(14deg); } }
    @keyframes blink { 0%, 92%, 100% { transform: scaleY(1); } 96% { transform: scaleY(.1); } }
    @keyframes pulse { 50% { opacity: .35; } }
    @keyframes bounce { 0%, 60%, 100% { transform: translateY(0); } 30% { transform: translateY(-5px); } }
    @media (max-width: 480px) {
      .panel { left: 8px; right: 8px; width: auto; bottom: 90px; height: calc(100vh - 110px); }
    }
    @media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } }
  `;

  const host = document.createElement("div");
  document.body.append(host);
  const root = host.attachShadow({ mode: "open" });
  // static markup only; every piece of chat text is added with textContent below
  root.innerHTML = `<style>${CSS}</style>
    <div class="hello" hidden>Hi there! 👋 Ask me anything about Bharath.
      <button class="x" type="button" aria-label="Dismiss">×</button></div>
    <section class="panel" role="dialog" aria-label="Chat with Bharath's assistant" hidden>
      <header>
        <div class="avatar">${ROBOT}</div>
        <div class="title"><strong>Bharath's assistant</strong><span><i class="dot"></i>Online, replies in seconds</span></div>
        <button class="close" type="button" aria-label="Close chat">×</button>
      </header>
      <div class="log" aria-live="polite"></div>
      <form>
        <input aria-label="Your message" placeholder="Ask about Bharath..." maxlength="500" autocomplete="off">
        <button class="send" aria-label="Send">➤</button>
      </form>
    </section>
    <button class="launcher" type="button" aria-label="Chat with Bharath's assistant" aria-expanded="false">${ROBOT}</button>`;

  const $ = (sel) => root.querySelector(sel);
  const [panel, launcher, hello, log, form, input, send] =
    [".panel", ".launcher", ".hello", ".log", "form", "input", ".send"].map($);

  // the conversation survives page navigation within the tab, and is gone when the tab closes
  let turns;
  try { turns = JSON.parse(sessionStorage.getItem(KEY)) || []; } catch { turns = []; }
  const save = () => sessionStorage.setItem(KEY, JSON.stringify(turns.slice(-30)));
  const clean = (text) => text.replace(/\s*\[[\d,\s]+\]/g, "").replace(/\*\*/g, ""); // the source chips replace [1]

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text; // textContent, never innerHTML: replies are untrusted text
    return node;
  }

  function addBubble(turn) {
    const div = el("div", `msg ${turn.role === "user" ? "user" : "bot"}`, turn.role === "user" ? turn.text : clean(turn.text));
    if (turn.sources?.length) {
      const box = el("div", "sources");
      for (const s of turn.sources) {
        const a = el("a", "", `📄 ${s.title}`);
        Object.assign(a, { href: s.url, title: s.title, target: "_blank", rel: "noopener" });
        box.append(a);
      }
      div.append(box);
    }
    log.append(div);
  }

  function render() {
    log.replaceChildren();
    turns.forEach(addBubble);
    if (turns.length === 1) { // only the welcome so far: offer starter questions
      const chips = el("div", "chips");
      for (const q of SUGGESTIONS) {
        const b = el("button", "", q);
        b.type = "button";
        b.onclick = () => ask(q);
        chips.append(b);
      }
      log.append(chips);
    }
    log.scrollTop = log.scrollHeight;
  }

  let busy = false;
  async function ask(question) {
    question = question.trim();
    if (!question || busy) return;
    busy = send.disabled = true;
    // the welcome counts as history, so the bot knows it already said hi and won't repeat it
    const history = turns.filter((t) => !t.error).slice(-10).map((t) => ({ role: t.role, text: t.text.slice(0, 2000) }));
    turns.push({ role: "user", text: question });
    save();
    render();
    const typing = el("div", "msg bot typing");
    typing.setAttribute("aria-label", "Assistant is typing");
    typing.append(el("span"), el("span"), el("span"));
    log.append(typing);
    log.scrollTop = log.scrollHeight;
    try {
      const res = await fetch(`${API}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, history }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const data = await res.json();
      turns.push({ role: "assistant", text: data.reply, sources: data.sources });
    } catch {
      turns.push({ role: "assistant", text: "Oops, I couldn't reach my brain just now. Please try again in a moment.", error: true });
    }
    save();
    render();
    busy = send.disabled = false;
    input.focus();
  }

  function setOpen(open) {
    panel.hidden = !open;
    hello.hidden = true;
    launcher.setAttribute("aria-expanded", String(open));
    if (open) {
      if (!turns.length) { turns.push({ role: "assistant", text: WELCOME }); save(); }
      render();
      input.focus();
    } else {
      launcher.focus();
    }
  }

  launcher.onclick = () => setOpen(panel.hidden);
  $(".close").onclick = () => setOpen(false);
  root.addEventListener("keydown", (e) => { if (e.key === "Escape" && !panel.hidden) setOpen(false); });
  form.onsubmit = (e) => { e.preventDefault(); const q = input.value; input.value = ""; ask(q); };
  hello.onclick = (e) => { if (e.target.closest(".x")) hello.hidden = true; else setOpen(true); };

  // wave hello once per visit, a moment after the page loads
  if (!sessionStorage.getItem(`${KEY}-hello`)) {
    setTimeout(() => {
      if (!panel.hidden) return;
      hello.hidden = false;
      launcher.classList.add("wave");
      sessionStorage.setItem(`${KEY}-hello`, "1");
    }, 1500);
  }

  // follow the blog's light/dark toggle (it puts a "dark" class on <html>)
  const syncTheme = () => host.classList.toggle("dark", document.documentElement.classList.contains("dark"));
  syncTheme();
  new MutationObserver(syncTheme).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
})();
