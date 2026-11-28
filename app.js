(() => {
  const $ = id => document.getElementById(id);
  const RATE = { B1: 0.85, B2: 1.0, C1: 1.15 };

  let state = null; // current call
  let timerId = null;
  let recog = null;
  let recording = false;

  // ---------- setup ----------
  SCENARIOS.forEach(s => {
    const o = document.createElement("option");
    o.value = s.id; o.textContent = s.title;
    $("scenario").appendChild(o);
  });
  const PROVIDERS = {
    gemini: { label: "Gemini API key", model: "gemini-2.5-flash",
      help: "Get a free key at aistudio.google.com/apikey. It is saved only in this browser and sent only to Google." },
    anthropic: { label: "Anthropic API key", model: "claude-haiku-5-5",
      help: "Create a key at console.anthropic.com (paid, per use). It is saved only in this browser and sent only to Anthropic." }
  };
  const lsGet = (k, d) => localStorage.getItem(k) || d;
  function loadProvider() {
    const p = $("provider").value, P = PROVIDERS[p];
    $("keyLabel").textContent = P.label;
    $("apiKey").value = lsGet("ccs_key_" + p, "");
    $("model").value = lsGet("ccs_model_" + p, P.model);
    $("keyHelp").textContent = P.help + " Never put the key in the code or on GitHub.";
  }
  $("provider").value = lsGet("ccs_provider", "gemini");
  $("provider").addEventListener("change", loadProvider);
  loadProvider();
  $("agentName").value = localStorage.getItem("ccs_agent") || $("agentName").value;
  $("mode").addEventListener("change", () =>
    $("aiBox").classList.toggle("hidden", $("mode").value !== "ai"));

  $("startBtn").onclick = startCall;
  $("sendBtn").onclick = () => sendAgent($("msgInput").value);
  $("msgInput").addEventListener("keydown", e => { if (e.key === "Enter") sendAgent($("msgInput").value); });
  $("endBtn").onclick = endCall;
  $("againBtn").onclick = () => { show("setup"); };
  $("holdBtn").onclick = () => sendAgent("May I place you on a brief hold while I check that for you?");
  $("repeatBtn").onclick = () => { if (state && state.lastCustomer) speak(state.lastCustomer); };

  function show(id) {
    ["setup", "call", "results"].forEach(s => $(s).classList.toggle("hidden", s !== id));
  }

  // ---------- helpers ----------
  function addMsg(who, text) {
    const d = document.createElement("div");
    d.className = "msg " + who;
    d.textContent = text;
    $("chat").appendChild(d);
    $("chat").scrollTop = $("chat").scrollHeight;
  }
  function setStatus(t) { $("status").textContent = t || ""; }

  function speak(text) {
    if (!$("voiceOn").checked || !("speechSynthesis" in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US";
    u.rate = RATE[state ? state.level : "B2"];
    const v = speechSynthesis.getVoices().find(v => /en[-_]US/i.test(v.lang));
    if (v) u.voice = v;
    speechSynthesis.speak(u);
  }

  function customerSays(text) {
    state.lastCustomer = text;
    state.transcript.push({ role: "customer", text });
    addMsg("customer", text);
    speak(text);
  }

  // ---------- microphone ----------
  // Modes: "wa" (WhatsApp style: hold, or tap to lock + tap to send),
  //        "click" (click to start, click to stop), "hold" (hold to talk)
  let micWanted = false, micLocked = false, micDownAt = 0;
  $("micMode").value = localStorage.getItem("ccs_micmode") || "wa";
  $("micMode").addEventListener("change", () => {
    localStorage.setItem("ccs_micmode", $("micMode").value);
    if (recording) stopMic();
  });

  function startMic() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { setStatus("Voice input is not supported in this browser. Use Chrome or Edge, or type."); return; }
    if (recording || micWanted) return;
    micWanted = true;
    speechSynthesis.cancel();
    $("msgInput").value = "";
    recog = new SR();
    recog.lang = "en-US";
    recog.continuous = true;      // do not cut on pauses
    recog.interimResults = true;
    recog.onstart = () => {
      if (!micWanted) { recog.stop(); return; } // released before it started
      recording = true;
      $("micBtn").classList.add("recording");
      setStatus(micLocked ? "Recording... tap 🎤 again to send" : "Listening...");
    };
    recog.onresult = e => {
      let t = "";
      for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript + " ";
      $("msgInput").value = t.trim();
    };
    recog.onerror = e => { if (e.error !== "no-speech" && e.error !== "aborted") setStatus("Mic error: " + e.error); };
    recog.onend = () => {
      recording = false; micWanted = false; micLocked = false;
      $("micBtn").classList.remove("recording");
      const t = $("msgInput").value.trim();
      if (!/error/i.test($("status").textContent)) setStatus("");
      if (t) sendAgent(t);
    };
    try { recog.start(); } catch (err) { micWanted = false; setStatus("Mic error: " + err.message); }
  }

  function stopMic() {
    micWanted = false;
    micLocked = false;
    if (recog) { try { recog.stop(); } catch (_) {} }
  }

  const mb = $("micBtn");
  mb.addEventListener("contextmenu", e => e.preventDefault());
  mb.addEventListener("pointerdown", e => {
    e.preventDefault();
    try { mb.setPointerCapture(e.pointerId); } catch (_) {}
    const mode = $("micMode").value;
    if (mode === "click") { micWanted ? stopMic() : startMic(); return; }
    if (mode === "wa" && micWanted && micLocked) { stopMic(); mb.dataset.skipUp = "1"; return; } // tap to send
    micDownAt = Date.now();
    startMic();
  });
  mb.addEventListener("pointerup", () => {
    const mode = $("micMode").value;
    if (mode === "click") return;
    if (mb.dataset.skipUp) { delete mb.dataset.skipUp; return; }
    if (mode === "hold") { stopMic(); return; }
    // WhatsApp style: quick tap locks the recording, long press sends on release
    if (Date.now() - micDownAt < 350) {
      micLocked = true;
      setStatus("Recording... tap 🎤 again to send");
    } else {
      stopMic();
    }
  });
  mb.addEventListener("pointercancel", () => { if ($("micMode").value !== "click" && !micLocked) stopMic(); });

  // ---------- call flow ----------
  async function startCall() {
    const sc = SCENARIOS.find(s => s.id === $("scenario").value);
    const agent = $("agentName").value.trim() || "Agent";
    localStorage.setItem("ccs_agent", agent);
    const mode = $("mode").value;
    if (mode === "ai") {
      if (!$("apiKey").value.trim()) { alert("Paste your API key or use Scripted mode."); return; }
      const p = $("provider").value;
      localStorage.setItem("ccs_provider", p);
      localStorage.setItem("ccs_key_" + p, $("apiKey").value.trim());
      localStorage.setItem("ccs_model_" + p, $("model").value.trim());
    }
    state = { sc, agent, mode, level: $("level").value, step: 0, transcript: [], messages: [], lastCustomer: "", seconds: 0, over: false };
    $("chat").innerHTML = "";
    $("callTitle").textContent = sc.title;
    $("callMeta").textContent = `${sc.company} · Level ${state.level} · ${mode === "ai" ? "AI customer" : "Scripted"}`;
    show("call");
    startTimer();
    addMsg("system", `📞 Incoming call for ${sc.company}. Answer the call like a real agent!`);
    $("msgInput").focus();
    // Customer waits for the agent greeting in both modes.
  }

  function startTimer() {
    clearInterval(timerId);
    $("timer").textContent = "00:00";
    timerId = setInterval(() => {
      state.seconds++;
      const m = String(Math.floor(state.seconds / 60)).padStart(2, "0");
      const s = String(state.seconds % 60).padStart(2, "0");
      $("timer").textContent = `${m}:${s}`;
    }, 1000);
  }

  async function sendAgent(text) {
    text = (text || "").trim();
    if (!text || !state || state.over) return;
    $("msgInput").value = "";
    state.transcript.push({ role: "agent", text });
    addMsg("agent", text);

    if (state.mode === "script") {
      setTimeout(() => {
        const steps = state.sc.steps;
        if (state.step < steps.length) {
          customerSays(steps[state.step++].replace("{agent}", state.agent));
          if (state.step >= steps.length) {
            addMsg("system", "The customer has no more questions. Close the call or press End call.");
          }
        }
      }, 700);
      return;
    }

    // AI mode
    state.messages.push({ role: "user", content: text });
    setStatus("Customer is thinking...");
    try {
      const reply = await askAI(buildCustomerSystem(), state.messages, 300);
      state.messages.push({ role: "assistant", content: reply });
      const ended = reply.includes("[END_CALL]");
      const clean = reply.replace("[END_CALL]", "").trim();
      if (clean) customerSays(clean);
      setStatus("");
      if (ended) { addMsg("system", "The customer hung up."); setTimeout(endCall, 1500); }
    } catch (e) {
      setStatus("Error: " + e.message);
    }
  }

  function buildCustomerSystem() {
    const sc = state.sc;
    const lvl = {
      B1: "Speak slowly with short, simple sentences and common words. No idioms or slang. Be patient.",
      B2: "Speak naturally at normal pace. Occasionally use a common phrasal verb or idiom.",
      C1: "Speak fast and naturally with idioms and phrasal verbs, interrupt a little, and be somewhat impatient or emotional."
    }[state.level];
    return `You are role-playing a CUSTOMER calling the customer service of "${sc.company}". The human is a call center agent in training who is learning English. Stay in character at all times.
Customer: ${sc.customerName}.
Situation: ${sc.brief}
Style: ${lvl}
Rules:
- Reply ONLY with what the customer says out loud (1-3 sentences). No stage directions, no narration, no emojis.
- Wait for the agent: do not solve the problem for them. Only give personal details (name, account number, email) when the agent asks for them.
- If the agent's English is unclear, ask them naturally to repeat or clarify, like a real customer.
- React realistically to empathy (calm down) or to rudeness/mistakes (get more annoyed).
- When the issue is resolved and the agent has closed the call, say goodbye and add the token [END_CALL] at the end.`;
  }

  async function askAI(system, messages, maxTokens) {
    const p = localStorage.getItem("ccs_provider") || "gemini";
    const key = localStorage.getItem("ccs_key_" + p);
    const model = localStorage.getItem("ccs_model_" + p) || PROVIDERS[p].model;
    let res;
    if (p === "gemini") {
      res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: messages.map(m => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
          // extra room because Gemini "thinking" tokens count toward the limit
          generationConfig: { maxOutputTokens: maxTokens + 1500 }
        })
      });
    } else {
      res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": key,
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true"
        },
        body: JSON.stringify({ model, max_tokens: maxTokens, system, messages })
      });
    }
    if (!res.ok) {
      const t = await res.text();
      throw new Error(res.status + " " + t.slice(0, 200));
    }
    const data = await res.json();
    if (p === "gemini") {
      const parts = data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts;
      if (!parts) throw new Error("Empty response from Gemini (blocked or no text).");
      return parts.map(x => x.text || "").join("").trim();
    }
    return data.content.map(c => c.text || "").join("").trim();
  }

  // ---------- end + feedback ----------
  async function endCall() {
    if (!state || state.over) return;
    state.over = true;
    clearInterval(timerId);
    speechSynthesis.cancel();
    if (recording && recog) recog.stop();
    show("results");
    const fb = $("feedback");
    const agentLines = state.transcript.filter(t => t.role === "agent");
    if (!agentLines.length) { fb.innerHTML = "<p>You didn't say anything. Try again!</p>"; return; }

    fb.innerHTML = renderChecklist() + (state.mode === "ai" ? "<p>Generating detailed AI feedback...</p>" : "");
    if (state.mode === "ai") {
      try { fb.innerHTML = await aiFeedback() + renderChecklist(); }
      catch (e) { fb.innerHTML = renderChecklist() + `<p class="miss">AI feedback failed: ${esc(e.message)}</p>`; }
    }
  }

  function esc(s) { const d = document.createElement("div"); d.textContent = s; return d.innerHTML; }

  function renderChecklist() {
    const said = state.transcript.filter(t => t.role === "agent").map(t => t.text).join(" \n ");
    let hits = 0;
    const items = CHECKLIST.map(c => {
      const ok = c.re.test(said);
      if (ok) hits++;
      const tip = c.tip.replace("{company}", state.sc.company).replace("{agent}", state.agent);
      return `<li class="${ok ? "ok" : "miss"}">${ok ? "✅" : "⚠️"} ${c.label}${ok ? "" : ` — try: <em>"${esc(tip)}"</em>`}</li>`;
    }).join("");
    const mins = Math.floor(state.seconds / 60), secs = state.seconds % 60;
    return `<div class="fb"><h3>Call checklist (${hits}/${CHECKLIST.length})</h3><ul>${items}</ul>
      <p><small>Duration ${mins}m ${secs}s · ${state.transcript.filter(t => t.role === "agent").length} agent turns</small></p></div>`;
  }

  async function aiFeedback() {
    const convo = state.transcript.map(t => `${t.role === "agent" ? "AGENT" : "CUSTOMER"}: ${t.text}`).join("\n");
    const system = `You are an English coach for Spanish-speaking call center trainees (target level ${state.level}). Evaluate ONLY the AGENT lines. Reply with JSON only, no markdown fences, in this shape:
{"score":0-100,"level":"A2|B1|B2|C1","summary":"2 sentences in simple English","strengths":["..."],"corrections":[{"said":"...","better":"...","why":"short reason"}],"phrases":["useful call center phrase"]}
Give at most 5 corrections (most important first) and 5 phrases. Note: the text may come from speech recognition, so ignore punctuation and capitalization.`;
    const raw = await askAI(system, [{ role: "user", content: `Scenario: ${state.sc.title}\n\n${convo}` }], 1200);
    const j = JSON.parse(raw.replace(/^```json|```$/g, "").trim());
    const li = a => (a || []).map(x => `<li>${esc(x)}</li>`).join("");
    const corr = (j.corrections || []).map(c =>
      `<div class="corr"><span class="bad">${esc(c.said)}</span><br><span class="good">${esc(c.better)}</span><br><small>${esc(c.why)}</small></div>`).join("");
    return `<div class="fb"><div class="score">${j.score}/100 <small>· estimated ${esc(j.level || "")}</small></div>
      <p>${esc(j.summary || "")}</p>
      <h3>Strengths</h3><ul>${li(j.strengths)}</ul>
      <h3>Corrections</h3>${corr || "<p>No major errors. Nice!</p>"}
      <h3>Phrases to learn</h3><ul>${li(j.phrases)}</ul></div>`;
  }

  if ("speechSynthesis" in window) speechSynthesis.getVoices();
})();
