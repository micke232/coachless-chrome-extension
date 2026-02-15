(function () {
  const MESSAGE_TYPE = "COACHLESS_EXPORT_CAPTURE";

  const TARGETS = [
    "https://api.coachless.gg/api/User/UpdateSavedBuild/",
    "https://api.coachless.gg/api/User/CreateSavedBuild"
  ];

  function isTargetUrl(url) {
    if (!url) return false;
    return TARGETS.some((t) => String(url).startsWith(t));
  }

  function toLeagueItemSet(build, title) {
    const championId = Array.isArray(build?.championIds) ? build.championIds[0] : null;

    const asItem = (id) => (id == null ? null : { id: String(id), count: 1 });
    const block = (type, ids) => ({ type, items: ids.map(asItem).filter(Boolean) });

    return {
      title: String(title || (championId != null ? `champion-${championId}` : "Build")),
      type: "custom",
      map: "SR",
      mode: "any",
      priority: false,
      sortrank: 0,
      associatedMaps: [11],
      associatedChampions: championId != null ? [championId] : [],
      blocks: [
        block("Start", [build.starterItemId]),
        block("Early buys", [build.firstPurchaseId]),
        block("Boots", [build.bootsId]),
        block("Core", [build.firstLegendaryId, build.secondLegendaryId, build.thirdLegendaryId]),
        block("Later items", [build.fourthLegendaryId, build.fifthLegendaryId, build.sixthLegendaryId])
      ].filter((b) => b.items.length > 0)
    };
  }

  function safeFileName(name) {
    return String(name || "Build.json").replace(/[<>:"/\\|?*\x00-\x1F]/g, "_");
  }

  async function requestDownload(filename, jsonText) {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage(
        {
          type: "DOWNLOAD_JSON",
          filename: safeFileName(filename),
          text: jsonText
        },
        (resp) => {
          resolve(resp);
        }
      );
    });
  }

  function createPanel() {
    const root = document.createElement("div");
    root.id = "coachless-exporter-panel";
    root.style.cssText = [
      "position:fixed",
      "top:12px",
      "right:12px",
      "width:420px",
      "z-index:2147483647",
      "background:#fff",
      "color:#111",
      "border:1px solid #ccc",
      "border-radius:8px",
      "box-shadow:0 8px 24px rgba(0,0,0,0.2)",
      "font:12px system-ui, Arial",
      "padding:10px"
    ].join(";");

    root.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <div style="font-weight:600;">Coachless Exporter</div>
        <div>
          <button id="ce_min" style="margin-right:6px;">Minimize</button>
          <button id="ce_close">Close</button>
        </div>
      </div>

      <div id="ce_body">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">
          <div>
            <div style="margin-bottom:4px;">File name</div>
            <input id="ce_file" style="width:100%;box-sizing:border-box;padding:6px;" placeholder="Example Xerath.json" />
          </div>
        </div>

        <div style="margin-bottom:6px;color:#444;" id="ce_meta">Waiting for Save or Update</div>

        <textarea id="ce_payload" style="width:100%;height:220px;box-sizing:border-box;padding:8px;font-family:ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, Liberation Mono, Courier New, monospace;"></textarea>

        <div style="display:flex;gap:8px;margin-top:8px;">
          <button id="ce_download" style="flex:1;padding:8px;">Download League JSON</button>
          <button id="ce_clear" style="padding:8px;">Clear</button>
        </div>

        <div id="ce_err" style="margin-top:8px;color:#b00020;white-space:pre-wrap;"></div>
      </div>
    `;

    document.documentElement.appendChild(root);

    const body = root.querySelector("#ce_body");
    const btnMin = root.querySelector("#ce_min");
    const btnClose = root.querySelector("#ce_close");

    btnMin.addEventListener("click", () => {
      const hidden = body.style.display === "none";
      body.style.display = hidden ? "block" : "none";
      btnMin.textContent = hidden ? "Minimize" : "Expand";
    });

    btnClose.addEventListener("click", () => root.remove());

    return root;
  }

  const panel = createPanel();
  const elFile = panel.querySelector("#ce_file");
  const elMeta = panel.querySelector("#ce_meta");
  const elPayload = panel.querySelector("#ce_payload");
  const elErr = panel.querySelector("#ce_err");
  const btnDownload = panel.querySelector("#ce_download");
  const btnClear = panel.querySelector("#ce_clear");

  let lastLeagueJsonText = null;

  function setCaptured(url, coachlessPayload) {
    elErr.textContent = "";

    const champId = Array.isArray(coachlessPayload?.championIds)
      ? coachlessPayload.championIds[0]
      : null;

    const autoName = champId != null ? `champion-${champId}.json` : "Build.json";
    elFile.value = autoName;

    const league = toLeagueItemSet(coachlessPayload, `champion-${champId}`);
    lastLeagueJsonText = JSON.stringify(league, null, 2);

    elMeta.textContent = `Captured from ${url}`;
    elPayload.value = lastLeagueJsonText;
  }


  btnClear.addEventListener("click", () => {
    lastLeagueJsonText = null;
    elFile.value = "";
    elPayload.value = "{}";
    elMeta.textContent = "Waiting for Save or Update";
    elErr.textContent = "";
  });

  btnDownload.addEventListener("click", async () => {
    elErr.textContent = "";

    const editedJson = elPayload.value.trim();
    if (!editedJson) {
      elErr.textContent = "JSON is empty.";
      return;
    }

    // validate JSON before download
    try {
      JSON.parse(editedJson);
    } catch (e) {
      elErr.textContent = "Invalid JSON. Fix before download.";
      return;
    }

    const file =
      (elFile.value || "").trim() || "Build.json";

    const resp = await requestDownload(file, editedJson);

    if (!resp || !resp.ok) {
      elErr.textContent = resp?.error || "Download failed.";
    }
  });

  window.addEventListener("message", (event) => {
    if (event.source !== window) return;
    const data = event.data;
    if (!data || data.type !== MESSAGE_TYPE) return;

    if (data.url && isTargetUrl(data.url) && data.method === "POST" && data.payload && typeof data.payload === "object") {
      setCaptured(data.url, data.payload);
    }
  });

  function injectHookFile() {
    const s = document.createElement("script");
    s.src = chrome.runtime.getURL("hook.js");
    s.async = false;
    (document.head || document.documentElement).appendChild(s);
  }

  injectHookFile();
})();
