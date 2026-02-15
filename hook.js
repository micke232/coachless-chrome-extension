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

  function postCapture(url, method, payload) {
    try {
      window.postMessage({ type: MESSAGE_TYPE, url, method, payload }, "*");
    } catch { }
  }

  function tryParseJsonText(text) {
    if (!text) return null;
    try {
      return JSON.parse(text);
    } catch {
      return null;
    }
  }

  function tryParseBody(body) {
    if (body == null) return null;

    if (typeof body === "string") return tryParseJsonText(body);

    if (body instanceof URLSearchParams) {
      const obj = {};
      for (const [k, v] of body.entries()) obj[k] = v;
      return obj;
    }

    if (body instanceof FormData) {
      const obj = {};
      for (const [k, v] of body.entries()) obj[k] = v;
      return obj;
    }

    if (typeof body === "object") {
      try {
        return JSON.parse(JSON.stringify(body));
      } catch {
        return null;
      }
    }

    return null;
  }

  async function captureFromFetch(input, init) {
    try {
      const req = input instanceof Request ? input : null;
      const url = req ? req.url : typeof input === "string" ? input : input && input.url;
      const method = String((init && init.method) || (req && req.method) || "GET").toUpperCase();

      if (method !== "POST" || !isTargetUrl(url)) return;

      if (req) {
        const text = await req.clone().text();
        const parsed = tryParseJsonText(text);
        if (parsed) postCapture(url, method, parsed);
        return;
      }

      const parsed = tryParseBody(init && init.body);
      if (parsed) postCapture(url, method, parsed);
    } catch { }
  }

  const originalFetch = window.fetch;
  window.fetch = function (input, init) {
    captureFromFetch(input, init);
    return originalFetch.apply(this, arguments);
  };

  const OriginalXHR = window.XMLHttpRequest;
  window.XMLHttpRequest = function () {
    const xhr = new OriginalXHR();
    let _url = "";
    let _method = "GET";

    const open = xhr.open;
    xhr.open = function (method, url) {
      _method = String(method || "GET").toUpperCase();
      _url = String(url || "");
      return open.apply(this, arguments);
    };

    const send = xhr.send;
    xhr.send = function (body) {
      try {
        if (_method === "POST" && isTargetUrl(_url)) {
          const parsed = tryParseBody(body);
          if (parsed) postCapture(_url, _method, parsed);
        }
      } catch { }
      return send.apply(this, arguments);
    };

    return xhr;
  };
})();
