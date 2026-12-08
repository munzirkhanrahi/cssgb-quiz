/* The Sync and backup page (#/sync): connect this laptop to your server, see what is kept,
   look at the server's saved copies, and download or load a backup file.
   A setup link looks like  #/sync?server=https://…&key=…  and is used once per laptop. */
(() => {
  "use strict";
  const { esc } = G;
  const plural = (n, word) => `${n.toLocaleString("en-US")} ${word}${n === 1 ? "" : "s"}`;
  let host = null;

  const hostName = (url) => { try { return new URL(url).host; } catch (e) { return url || ""; } };

  function statusHtml() {
    const { url, lastSync, status } = Store.sync.info();
    if (!Store.sync.enabled()) {
      return `<p class="status-line warn"><i aria-hidden="true"></i><span>No server is connected on this laptop. Your progress is only in this browser.</span></p>`;
    }
    const where = `<b>${esc(hostName(url))}</b>`;
    if (status.s === "error") return `<p class="status-line bad"><i aria-hidden="true"></i><span>${esc(status.msg || "Sync problem.")}</span></p>`;
    if (status.s === "offline") return `<p class="status-line warn"><i aria-hidden="true"></i><span>Offline. Everything is saved in this browser and will go to your server when you're back online.</span></p>`;
    if (status.s === "syncing" || status.s === "pending") return `<p class="status-line"><i aria-hidden="true"></i><span>Saving to ${where}…</span></p>`;
    return `<p class="status-line good"><i aria-hidden="true"></i><span>Connected to ${where}.${lastSync ? ` Last saved ${esc(Store.clock(lastSync))}.` : ""}</span></p>`;
  }

  function keptHtml() {
    const st = Store.state, hist = Store.history();
    const nBy = (b) => Object.keys(hist).filter((id) => Store.bankOf(id) === b).length;
    const L = st.learn;
    return `<p>${plural(st.attempts.length, "answer")} (${plural(nBy("claude"), "Claude question")} and ${plural(nBy("prep"), "Prep question")} tried), ${plural(Store.savedIds().length, "saved question")}, your settings, and any quiz you're in. Every answer is kept with its time and the choice you picked. From the study pages: ${plural(Object.values(L.rev).filter((r) => r.v === 1).length, "topic")} marked “I can explain this”, blind-check best scores for ${plural(Object.keys(L.best).length, "chapter")}, your blind-check answers in ${plural(Object.keys(L.check).length, "chapter")}, what you did in ${plural(Object.values(L.w).filter((r) => r.e.length).length, "tool")}, ${plural(L.drills.length, "Trainer problem")} with their results, and where you were reading.</p>`;
  }

  function render() {
    if (!host || !document.body.contains(host)) return;
    const on = Store.sync.enabled();
    host.innerHTML = `
      <h1>Sync and backup</h1>

      <section class="panel">
        <h3>What's being kept</h3>
        ${keptHtml()}
        <div id="sync-status">${statusHtml()}</div>
        ${on ? `<div class="actions"><button class="btn" data-sa="now">Sync now</button><button class="btn quiet" data-sa="off">Disconnect this laptop</button></div>` : ""}
      </section>

      ${on ? `<section class="panel">
        <h3>Saved copies on your server</h3>
        <p>Your server keeps one copy a day for the last two months, in case a bad change ever needs undoing. Download one and load it as a backup file below.</p>
        <div id="sync-hist"><button class="btn" data-sa="hist">Show saved copies</button></div>
      </section>` : `<section class="panel">
        <h3>Connect this laptop to your server</h3>
        <p>Your progress is saved on a server of your own, so every laptop sees the same answers, saved questions and study progress. You do this once per laptop.</p>
        <p><b>Easiest:</b> open your setup link on this laptop. It fills in everything below and connects.</p>
        <p class="muted-small">Or enter the details by hand:</p>
        <div class="form-grid">
          <label for="srv-url">Server address</label>
          <input id="srv-url" type="url" autocomplete="off" spellcheck="false" placeholder="https://…workers.dev">
          <label for="srv-key">Access key</label>
          <input id="srv-key" type="password" autocomplete="off" spellcheck="false">
          <span></span><button class="btn primary" data-sa="connect">Connect</button>
        </div>
        <span class="muted-small" id="sync-msg" role="status"></span>
      </section>`}

      <section class="panel">
        <h3>Backup file</h3>
        <p>Download everything as a file, or load a file back in. Loading merges with what's here; nothing is overwritten.</p>
        <div class="actions"><button class="btn" data-sa="backup">Download backup</button><button class="btn quiet" data-sa="restore">Load a backup file</button></div>
      </section>`;
  }

  function download(name, text) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  let fileInput = null;
  function chooseFile() {
    if (!fileInput) {
      fileInput = document.createElement("input");
      fileInput.type = "file";
      fileInput.accept = "application/json,.json";
      fileInput.hidden = true;
      document.body.appendChild(fileInput);
      fileInput.addEventListener("change", async () => {
        const file = fileInput.files && fileInput.files[0];
        fileInput.value = "";
        if (!file) return;
        try {
          const r = Store.importData(JSON.parse(await file.text()));
          G.toast(`Backup loaded. ${plural(r.added, "answer")} added${r.learnChanged ? ", and study-page progress updated" : ""}.`);
          render();
        } catch (e) {
          G.toast("That file isn't a CSSGB Prep backup. Choose the .json file made by Download backup.");
        }
      });
    }
    fileInput.click();
  }

  async function showHistory(btn) {
    const box = document.getElementById("sync-hist");
    btn.disabled = true;
    try {
      const list = await Store.sync.history();
      box.innerHTML = list.length
        ? `<ul class="saved-list copies">${list.map((c) => `<li><span>${esc(c.day)}</span><span class="muted-small">${Math.max(1, Math.round(c.bytes / 1024))} KB</span><button class="btn small quiet" data-sa="snap" data-day="${esc(c.day)}">Download</button></li>`).join("")}</ul>`
        : `<p class="muted-small">No saved copies yet. The first one is made the next time something is saved.</p>`;
    } catch (e) {
      box.innerHTML = `<p class="muted-small">Couldn't reach your server just now.</p><button class="btn" data-sa="hist">Try again</button>`;
    }
  }

  document.addEventListener("click", async (e) => {
    const t = e.target.closest("[data-sa]");
    if (!t || !host || !host.contains(t) || t.disabled) return;
    switch (t.dataset.sa) {
      case "now": t.disabled = true; await Store.sync.run(); render(); break;
      case "off":
        Store.sync.disconnect();
        render();
        G.toast("This laptop is disconnected. Your server's copy is untouched.");
        break;
      case "hist": showHistory(t); break;
      case "snap":
        try { download(`cssgb-prep-saved-copy-${t.dataset.day}.json`, JSON.stringify(await Store.sync.snapshot(t.dataset.day))); }
        catch (err) { G.toast("Couldn't download that copy."); }
        break;
      case "backup": download(`cssgb-prep-backup-${new Date().toISOString().slice(0, 10)}.json`, Store.exportJSON()); G.toast("Backup downloaded"); break;
      case "restore": chooseFile(); break;
      case "connect": {
        const msg = document.getElementById("sync-msg");
        const url = document.getElementById("srv-url").value, key = document.getElementById("srv-key").value;
        t.disabled = true;
        msg.textContent = "Connecting…";
        const r = await Store.sync.connect(url, key);
        if (r.ok) { render(); G.toast(connectedMessage(r)); }
        else { t.disabled = false; msg.textContent = r.msg; }
        break;
      }
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && host && host.contains(e.target) && e.target.id === "srv-key") {
      const b = host.querySelector('[data-sa="connect"]');
      if (b) b.click();
    }
  });

  const connectedMessage = (r) =>
    r.pending ? "Connected. Your progress will be saved to the server as soon as it can be reached."
    : r.merged || r.fromGist ? "Connected. Progress from your server was merged into this laptop, and everything here is saved to the server."
    : "Connected. Your progress is now saved to your server.";

  // Used the first time a setup link is opened on a laptop
  async function fromLink(params) {
    // take the key out of the address bar straight away
    history.replaceState(null, "", location.pathname + location.search + "#/sync");
    host.innerHTML = `<p class="loading" role="status">Connecting this laptop to your server…</p>`;
    const r = await Store.sync.connect(params.get("server"), params.get("key"));
    render();
    G.toast(r.ok ? connectedMessage(r) : r.msg);
    if (!r.ok) {
      const msg = document.getElementById("sync-msg");
      if (msg) msg.textContent = r.msg;
    }
  }

  window.SyncPage = {
    statusHtml,
    show(el, params) {
      host = el;
      if (params && params.get("server") && params.get("key")) fromLink(params);
      else render();
    },
  };
  Store.on(() => { if (host && document.body.contains(host) && /^#\/sync/.test(location.hash)) render(); });
})();
