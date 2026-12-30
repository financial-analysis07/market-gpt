/**
 * Vercel Serverless Function: /api/contribute
 * Handles both Private Repo GitHub Contributor Applications and Donor TXID Leaderboard Claims.
 * Zero external npm dependencies (uses Node 20+ built-in fetch).
 *
 * Optional Vercel Environment Variables for instant notifications:
 *   CONTRIB_TELEGRAM_BOT_TOKEN  - Telegram bot token to DM owner
 *   CONTRIB_TELEGRAM_CHAT_ID    - Owner Telegram numeric chat ID
 *   CONTRIB_WEBHOOK_URL         - Optional Discord/Slack/custom JSON webhook URL
 */

const GITHUB_USER_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function escHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function cleanStr(val, maxLen = 500) {
  return String(val || "").replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, maxLen);
}

async function sendTelegramNotice(htmlText) {
  const token = (process.env.CONTRIB_TELEGRAM_BOT_TOKEN || "").trim();
  const chatId = (process.env.CONTRIB_TELEGRAM_CHAT_ID || "").trim();
  if (!token || !chatId) return false;

    const resp = await fetch(`https://api.telegram.org/bot${encodeURIComponent(token)}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text: String(htmlText || "").slice(0, 4090),
      parse_mode: "HTML",
      disable_web_page_preview: true,
    }),
  });
  return resp.ok;
}

async function sendWebhookNotice(payload) {
  const url = (process.env.CONTRIB_WEBHOOK_URL || "").trim();
  if (!url) return false;

  const resp = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      content: payload.plainSummary,
      embeds: [{ title: payload.title, description: payload.plainSummary }],
      data: payload.data,
    }),
  });
  return resp.ok;
}

module.exports = async function handler(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Method not allowed. Use POST." });
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ ok: false, error: "Invalid JSON payload." });
    }
  }
  if (!body || typeof body !== "object") {
    return res.status(400).json({ ok: false, error: "Empty request body." });
  }

  // Honeypot anti-spam field
  if (cleanStr(body.website_hp, 40)) {
    return res.status(200).json({ ok: true, delivered: "filtered", message: "Received." });
  }

  const kind = cleanStr(body.kind || "contributor", 32).toLowerCase();
  const submittedAt = new Date().toISOString();

  let htmlMsg = "";
  let plainSummary = "";
  let structured = {};

  if (kind === "donor_claim") {
    const donorName = cleanStr(body.name, 80);
    const chain = cleanStr(body.chain, 40);
    const amountUsd = Number(body.amountUsd || 0);
    const txid = cleanStr(body.txid, 140);
    const socialUrl = cleanStr(body.socialUrl, 160);
    const note = cleanStr(body.note, 200);

    if (!donorName || !chain || !txid || !Number.isFinite(amountUsd) || amountUsd <= 0) {
      return res.status(400).json({
        ok: false,
        error: "Please enter your display name, network/chain, positive USD value, and transaction hash (TXID).",
      });
    }

    structured = { kind, donorName, chain, amountUsd, txid, socialUrl, note, submittedAt };
    plainSummary = [
      `Crypto Scanner AI — Donation Verification Claim`,
      `Donor: ${donorName}`,
      `Amount: ~$${amountUsd.toLocaleString("en-US")} (${chain})`,
      `TXID: ${txid}`,
      socialUrl ? `Social: ${socialUrl}` : "",
      note ? `Note: ${note}` : "",
      `Submitted: ${submittedAt}`,
    ].filter(Boolean).join("\n");

    htmlMsg = [
      `<b>💰 NEW DONOR LEADERBOARD CLAIM</b>`,
      `• <b>Name:</b> ${escHtml(donorName)}`,
      `• <b>Amount:</b> ~$${escHtml(amountUsd.toLocaleString("en-US"))} (<code>${escHtml(chain)}</code>)`,
      `• <b>TXID:</b> <code>${escHtml(txid)}</code>`,
      socialUrl ? `• <b>Social:</b> ${escHtml(socialUrl)}` : "",
      note ? `• <b>Note:</b> <i>${escHtml(note)}</i>` : "",
      `⏰ <code>${escHtml(submittedAt)}</code>`,
    ].filter(Boolean).join("\n");
  } else if (kind === "contact") {
    const name = cleanStr(body.name, 80);
    const email = cleanStr(body.email, 120);
    const telegramHandle = cleanStr(body.telegram, 60);
    const topic = cleanStr(body.topic, 80);
    const message = cleanStr(body.message, 1000);

    if (!name || !EMAIL_RE.test(email) || !topic || !message) {
      return res.status(400).json({
        ok: false,
        error: "Please enter your Name, valid Email, Topic, and Message.",
      });
    }

    structured = { kind, name, email, telegramHandle, topic, message, submittedAt };
    plainSummary = [
      `Market-GPT Website — Contact / Approval Request`,
      `Name: ${name}`,
      `Email: ${email}`,
      telegramHandle ? `Telegram: ${telegramHandle}` : "",
      `Topic: ${topic}`,
      `Message: ${message}`,
      `Submitted: ${submittedAt}`,
    ].filter(Boolean).join("\n");

    htmlMsg = [
      `<b>📩 NEW WEBSITE CONTACT / APPROVAL REQUEST</b>`,
      `• <b>Name:</b> ${escHtml(name)}`,
      `• <b>Email:</b> <code>${escHtml(email)}</code>`,
      telegramHandle ? `• <b>Telegram:</b> ${escHtml(telegramHandle)}` : "",
      `• <b>Topic:</b> <b>${escHtml(topic)}</b>`,
      `• <b>Message:</b> <i>${escHtml(message)}</i>`,
      `⏰ <code>${escHtml(submittedAt)}</code>`,
    ].filter(Boolean).join("\n");
  } else {
    const name = cleanStr(body.name, 80);
    const githubRaw = cleanStr(body.githubUsername, 60).replace(/^@/, "");
    const email = cleanStr(body.email, 120);
    const track = cleanStr(body.track, 80);
    const experience = cleanStr(body.experience, 300);
    const pitch = cleanStr(body.pitch, 750);
    const agreed = Boolean(body.agreed);

    if (!name || !GITHUB_USER_RE.test(githubRaw) || !EMAIL_RE.test(email) || !track || !pitch || !agreed) {
      return res.status(400).json({
        ok: false,
        error: "Please complete Name, valid GitHub Username, valid Email, Track, Contribution Pitch, and NDA Agreement.",
      });
    }

    structured = { kind: "contributor", name, githubUsername: githubRaw, email, track, experience, pitch, submittedAt };
    plainSummary = [
      `Crypto Scanner AI — Private GitHub Contributor Request`,
      `Name: ${name}`,
      `GitHub: https://github.com/${githubRaw}`,
      `Email: ${email}`,
      `Focus Track: ${track}`,
      experience ? `Background: ${experience}` : "",
      `Proposal: ${pitch}`,
      `Submitted: ${submittedAt}`,
    ].filter(Boolean).join("\n");

    htmlMsg = [
      `<b>🤝 PRIVATE REPO CONTRIBUTOR APPLICATION</b>`,
      `• <b>Name:</b> ${escHtml(name)}`,
      `• <b>GitHub ID:</b> <a href="https://github.com/${encodeURIComponent(githubRaw)}">@${escHtml(githubRaw)}</a>`,
      `• <b>Email:</b> <code>${escHtml(email)}</code>`,
      `• <b>Track:</b> <b>${escHtml(track)}</b>`,
      experience ? `• <b>Background:</b> ${escHtml(experience)}` : "",
      `• <b>Proposal:</b> <i>${escHtml(pitch)}</i>`,
      `⏰ <code>${escHtml(submittedAt)}</code>`,
    ].filter(Boolean).join("\n");
  }

  let deliveredVia = "direct_summary";
  let tgOk = false;
  try {
    tgOk = await sendTelegramNotice(htmlMsg);
  } catch (err) {
    console.error("Telegram relay warning:", err && err.message ? err.message : err);
  }
  if (tgOk) {
    deliveredVia = "telegram";
  } else {
    try {
      const titleMap = {
        donor_claim: "Donor Verification Claim",
        contact: "Website Contact / Free Access Approval Request",
      };
      const whOk = await sendWebhookNotice({
        title: titleMap[kind] || "Contributor Access Request",
        plainSummary,
        data: structured,
      });
      if (whOk) deliveredVia = "webhook";
    } catch (err) {
      console.error("Webhook relay warning:", err && err.message ? err.message : err);
    }
  }

  return res.status(200).json({
    ok: true,
    delivered: deliveredVia,
    summaryText: plainSummary,
    submittedAt,
  });
};
