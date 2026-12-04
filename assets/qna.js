/* Family Seminar Q&A — shared data layer.
   Uses the Cloudflare Pages Functions API (/api/questions, backed by D1)
   when it is reachable. If the API is not available (plain GitHub Pages,
   a local file preview, etc.) it falls back to localStorage so the pages
   are still testable on a single device. */
(function () {
  var LS_KEY = "fsqa_questions";
  var mode = null; // "api" | "local"
  var probing = null;

  function lsRead() {
    try {
      var raw = localStorage.getItem(LS_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }
  function lsWrite(arr) {
    try { localStorage.setItem(LS_KEY, JSON.stringify(arr)); } catch (e) {}
  }
  function makeId() {
    return Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
  }

  function probe() {
    if (mode) return Promise.resolve(mode);
    if (probing) return probing;
    probing = fetch("/api/questions", { headers: { "Accept": "application/json" } })
      .then(function (r) {
        if (!r.ok) throw new Error("api " + r.status);
        return r.json();
      })
      .then(function (data) {
        if (!Array.isArray(data)) throw new Error("api shape");
        mode = "api";
        return mode;
      })
      .catch(function () {
        mode = "local";
        return mode;
      });
    return probing;
  }

  function list() {
    return probe().then(function (m) {
      if (m === "api") {
        return fetch("/api/questions", { headers: { "Accept": "application/json" } })
          .then(function (r) { if (!r.ok) throw new Error("api " + r.status); return r.json(); })
          .catch(function () { mode = "local"; return lsRead(); });
      }
      return lsRead();
    }).then(function (rows) {
      return rows.slice().sort(function (a, b) { return (b.created_at || 0) - (a.created_at || 0); });
    });
  }

  function add(text, category) {
    var q = { id: makeId(), text: text, category: category || "", created_at: Date.now() };
    return probe().then(function (m) {
      if (m === "api") {
        return fetch("/api/questions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: q.text, category: q.category })
        }).then(function (r) {
          if (!r.ok) throw new Error("api " + r.status);
          return r.json();
        }).catch(function () {
          mode = "local";
          var arr = lsRead(); arr.unshift(q); lsWrite(arr); return q;
        });
      }
      var arr = lsRead(); arr.unshift(q); lsWrite(arr); return q;
    });
  }

  function remove(id) {
    return probe().then(function (m) {
      if (m === "api") {
        return fetch("/api/questions?id=" + encodeURIComponent(id), { method: "DELETE" })
          .then(function (r) { if (!r.ok) throw new Error("api " + r.status); return true; })
          .catch(function () {
            mode = "local";
            lsWrite(lsRead().filter(function (q) { return q.id !== id; }));
            return true;
          });
      }
      lsWrite(lsRead().filter(function (q) { return q.id !== id; }));
      return true;
    });
  }

  function clearAll() {
    return probe().then(function (m) {
      if (m === "api") {
        return fetch("/api/questions?all=1", { method: "DELETE" })
          .then(function (r) { if (!r.ok) throw new Error("api " + r.status); return true; })
          .catch(function () { mode = "local"; lsWrite([]); return true; });
      }
      lsWrite([]);
      return true;
    });
  }

  window.QnaStore = { list: list, add: add, remove: remove, clearAll: clearAll };
})();
