/**
 * Vercel Serverless Function: /api/market (hosted on https://marketgpt.in/api/market)
 * Authenticated thin-client relay only. Anonymous web visitors are blocked because live coin
 * analysis, signals & futures features run exclusively in the Paid Telegram Bot (3-Day Free Trial).
 *
 * Environment Variables:
 *   MARKET_GPT_SERVER_URL - Private VPS quant engine HTTPS endpoint
 *   MARKET_GPT_API_KEY    - Approved partner/client API key(s), comma-separated
 */

const crypto = require("crypto");
const SYMBOL_RE = /^[A-Z0-9.\-]{1,16}(?:\/[A-Z0-9]{2,8})?$/;

function _safeKeyMatch(candidate, allowedCsv) {
  const candBuf = Buffer.from(String(candidate || "").trim(), "utf8");
  if (!candBuf.length) return false;
  const keys = String(allowedCsv || "").split(",").map((s) => s.trim()).filter(Boolean);
  for (const k of keys) {
    const kBuf = Buffer.from(k, "utf8");
    if (kBuf.length === candBuf.length && crypto.timingSafeEqual(kBuf, candBuf)) {
      return true;
    }
  }
  return false;
}

module.exports = async function handler(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Accept, X-API-Key, Authorization");

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  if (req.method !== "GET") {
    return res.status(405).json({ ok: false, error: "Method not allowed. Use GET." });
  }

  const baseUrl = String(process.env.MARKET_GPT_SERVER_URL || "").trim().replace(/\/+$/, "");
  const expectedKeys = String(process.env.MARKET_GPT_API_KEY || "").trim();
  const headerKey = String((req.headers && (req.headers["x-api-key"] || req.headers["X-API-Key"])) || "").trim();
  const authHeader = String((req.headers && req.headers.authorization) || "").trim();
  const bearerKey = authHeader.toLowerCase().startsWith("bearer ") ? authHeader.slice(7).trim() : "";
  const callerKey = headerKey || bearerKey;

  if (!expectedKeys || !baseUrl || !_safeKeyMatch(callerKey, expectedKeys)) {
    return res.status(403).json({
      ok: false,
      error: "Website execution is disabled. Coin analysis & futures are exclusive to the Paid Telegram Bot (3-Day Free Trial available) or owner-approved access.",
    });
  }

  const apiKey = callerKey;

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
