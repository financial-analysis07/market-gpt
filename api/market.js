/**
 * Vercel Serverless Function: /api/market (hosted on https://marketgpt.in/api/market)
 * 1 Fixed Cluster-Only Public Endpoint (zero source code, zero VPS IP, zero coin analysis):
 *   - GET  ?action=cluster | health
 *   - POST ?action=cluster_join | cluster_heartbeat
 * Coin analysis, signals & futures run exclusively inside the Paid Telegram Bot
 * (3-Day Free Trial + limited-time Promo Codes via /redeem CODE) — NEVER over this public API.
 *
 * Environment Variables:
 *   MARKET_GPT_SERVER_URL - Private always-on Main Device HTTPS endpoint (VPS now, 128GB+ later)
 *   MARKET_GPT_API_KEY    - Private cluster gateway key kept strictly inside Vercel Env Vars
 */

const PUBLIC_CLUSTER_GET_ACTIONS = new Set(["cluster", "health"]);
const PUBLIC_CLUSTER_POST_ACTIONS = new Set(["cluster_join", "cluster_heartbeat"]);

module.exports = async function handler(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Accept");

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  const baseUrl = String(process.env.MARKET_GPT_SERVER_URL || "").trim().replace(/\/+$/, "");
  const serverKeys = String(process.env.MARKET_GPT_API_KEY || "").trim();
  const primaryServerKey = serverKeys.split(",").map((s) => s.trim()).filter(Boolean)[0] || "";
  const action = String((req.query && req.query.action) || "cluster").toLowerCase().trim();

  if (req.method === "POST") {
    if (!PUBLIC_CLUSTER_POST_ACTIONS.has(action)) {
      return res.status(403).json({
        ok: false,
        error: "Cluster-only endpoint. Use POST ?action=cluster_join or ?action=cluster_heartbeat.",
      });
    }
    if (!baseUrl || !primaryServerKey) {
      return res.status(200).json({
        ok: false,
        configured: false,
        message: "Main VPS Cluster API not linked in Vercel yet. Set MARKET_GPT_SERVER_URL and MARKET_GPT_API_KEY in Vercel.",
      });
    }
    let body = req.body;
    if (typeof body === "string") {
      try {
        body = JSON.parse(body);
      } catch {
        return res.status(400).json({ ok: false, error: "Invalid JSON body." });
      }
    }
    if (!body || typeof body !== "object") {
      return res.status(400).json({ ok: false, error: "Empty cluster registration payload." });
    }
    const postPath = action === "cluster_join" ? "/v1/cluster/join" : "/v1/cluster/heartbeat";
    try {
      const upstream = await fetch(`${baseUrl}${postPath}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${primaryServerKey}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(body).slice(0, 8192),
      });
      const data = await upstream.json();
      return res.status(upstream.status).json(data);
    } catch {
      return res.status(502).json({ ok: false, error: "Main cluster server unreachable right now." });
    }
  }

  if (req.method !== "GET") {
    return res.status(405).json({ ok: false, error: "Method not allowed. Use GET or POST." });
  }

  if (!PUBLIC_CLUSTER_GET_ACTIONS.has(action)) {
    return res.status(403).json({
      ok: false,
      error: "Cluster-only API. Coin analysis, signals & futures run exclusively in the Paid Telegram Bot (3-Day Free Trial & Promo Codes available).",
    });
  }

  if (!baseUrl || !primaryServerKey) {
    return res.status(200).json({
      ok: false,
      configured: false,
      message: "Main VPS Cluster API not linked in Vercel yet. Set MARKET_GPT_SERVER_URL and MARKET_GPT_API_KEY in Vercel.",
    });
  }

  const upstreamPath = action === "health" ? "/v1/health" : "/v1/cluster";

  try {
    const upstream = await fetch(`${baseUrl}${upstreamPath}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${primaryServerKey}`,
        Accept: "application/json",
      },
    });
    const data = await upstream.json();
    return res.status(upstream.status).json(data);
  } catch {
    return res.status(502).json({
      ok: false,
      error: "Main cluster server unreachable right now.",
    });
  }
};
