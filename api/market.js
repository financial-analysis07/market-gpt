/**
 * Vercel Serverless Function: /api/market (hosted on https://marketgpt.in/api/market)
 * Thin-client proxy forwarding read-only requests to the owner's private VPS quant cluster.
 * VPS URL and Bearer token stay exclusively in Vercel Environment Variables:
 *   MARKET_GPT_SERVER_URL - Private VPS quant engine HTTPS endpoint (e.g. https://vps-api.marketgpt.in)
 *   MARKET_GPT_API_KEY    - Client Bearer API key generated on the VPS (.env PUBLIC_API_KEY)
 */

const SYMBOL_RE = /^[A-Z0-9.\-]{1,16}(?:\/[A-Z0-9]{2,8})?$/;

module.exports = async function handler(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Accept");

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  if (req.method !== "GET") {
    return res.status(405).json({ ok: false, error: "Method not allowed. Use GET." });
  }

  const baseUrl = String(process.env.MARKET_GPT_SERVER_URL || "").trim().replace(/\/+$/, "");
  const apiKey = String(process.env.MARKET_GPT_API_KEY || "").trim();
  if (!baseUrl || !apiKey) {
    return res.status(200).json({
      ok: false,
      configured: false,
      message: "VPS engine relay not linked in Vercel yet. Set MARKET_GPT_SERVER_URL and MARKET_GPT_API_KEY on marketgpt.in.",
    });
  }

  const action = String((req.query && req.query.action) || "top").toLowerCase().trim();
  let upstreamPath = "/v1/top-setups";
  if (action === "breadth") {
    upstreamPath = "/v1/market-breadth";
  } else if (action === "health") {
    upstreamPath = "/v1/health";
  } else if (action === "cluster") {
    upstreamPath = "/v1/cluster";
  } else if (action === "analyze") {
    const sym = String((req.query && req.query.symbol) || "BTC/USDT").toUpperCase().trim();
    if (!SYMBOL_RE.test(sym)) {
      return res.status(400).json({ ok: false, error: "Invalid symbol format." });
    }
    upstreamPath = `/v1/analyze?symbol=${encodeURIComponent(sym)}`;
  }

  try {
    const upstream = await fetch(`${baseUrl}${upstreamPath}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: "application/json",
      },
    });
    const data = await upstream.json();
    return res.status(upstream.status).json(data);
  } catch (err) {
    return res.status(502).json({
      ok: false,
      error: "Private VPS engine unreachable right now.",
    });
  }
};
