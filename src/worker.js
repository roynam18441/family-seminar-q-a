// Cloudflare Worker entry point.
// - /api/questions is handled here against the D1 binding `DB`.
// - Everything else is served from the static assets in the repo root
//   (index.html, ask/, questions/, admin/, assets/).
function json(data, status) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

async function ensureTable(env) {
  await env.DB.prepare(
    "CREATE TABLE IF NOT EXISTS questions (" +
      "id TEXT PRIMARY KEY, " +
      "text TEXT NOT NULL, " +
      "category TEXT DEFAULT '', " +
      "created_at INTEGER NOT NULL)"
  ).run();
}

function makeId() {
  return (
    Date.now().toString(36) +
    "-" +
    Math.random().toString(36).slice(2, 10) +
    Math.random().toString(36).slice(2, 6)
  );
}

async function handleApi(request, env) {
  if (!env.DB) {
    return json({ error: "D1 binding DB is not configured. See README.md deployment steps." }, 500);
  }
  try {
    await ensureTable(env);
    if (request.method === "GET") {
      const { results } = await env.DB.prepare(
        "SELECT id, text, category, created_at FROM questions ORDER BY created_at DESC"
      ).all();
      return json(results || []);
    }
    if (request.method === "POST") {
      let body;
      try { body = await request.json(); } catch (e) { return json({ error: "Invalid JSON body" }, 400); }
      const text = String((body && body.text) || "").trim().slice(0, 500);
      const category = String((body && body.category) || "").trim().slice(0, 40);
      if (!text) return json({ error: "text is required" }, 400);
      const q = { id: makeId(), text, category, created_at: Date.now() };
      await env.DB.prepare("INSERT INTO questions (id, text, category, created_at) VALUES (?, ?, ?, ?)")
        .bind(q.id, q.text, q.category, q.created_at).run();
      return json(q, 201);
    }
    if (request.method === "DELETE") {
      const url = new URL(request.url);
      if (url.searchParams.get("all") === "1") {
        await env.DB.prepare("DELETE FROM questions").run();
        return json({ ok: true, cleared: true });
      }
      const id = url.searchParams.get("id");
      if (!id) return json({ error: "id query parameter is required" }, 400);
      await env.DB.prepare("DELETE FROM questions WHERE id = ?").bind(id).run();
      return json({ ok: true, deleted: id });
    }
    return json({ error: "Method not allowed" }, 405);
  } catch (err) {
    return json({ error: String((err && err.message) || err) }, 500);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/questions") {
      return handleApi(request, env);
    }
    return env.ASSETS.fetch(request);
  },
};
