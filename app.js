(() => {
  const cfg = window.SITE_CONFIG || {};
  const project = cfg.project || {};
  const fundraising = cfg.fundraising || {};
  const wallets = Array.isArray(cfg.wallets) ? cfg.wallets : [];
  const topDonors = Array.isArray(cfg.topDonors) ? cfg.topDonors : [];

  const el = (id) => document.getElementById(id);

  function showToast(msg) {
    const toast = el("toast");
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toast.classList.remove("show"), 2600);
  }

  async function copyText(text, okMsg, errMsg = "Clipboard permission denied — copy text manually.") {
    if (!text) return false;
    try {
      await navigator.clipboard.writeText(text);
      showToast(okMsg || "Copied to clipboard!");
      return true;
    } catch {
      showToast(errMsg);
      return false;
    }
  }

  function safeUrl(raw) {
    const s = String(raw || "").trim();
    if (!s) return "";
    if (s.startsWith("https://") || s.startsWith("http://")) return s;
    return "";
  }

  const prefersReducedMotion = Boolean(
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  // Scroll Progress Bar
  const scrollProg = el("scrollProgress");
  if (scrollProg) {
    const updateScrollBar = () => {
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      scrollProg.style.transform = `scaleX(${ratio.toFixed(4)})`;
    };
    window.addEventListener("scroll", updateScrollBar, { passive: true });
    updateScrollBar();
  }

  // Mobile Nav Drawer (animated + close on outside tap / Escape)
  const navToggle = el("navToggle");
  const navLinks = el("navLinks");
  if (navToggle && navLinks) {
    const setNavOpen = (open) => {
      navLinks.classList.toggle("open", open);
      navToggle.classList.toggle("is-open", open);
      navToggle.setAttribute("aria-expanded", String(open));
    };
    navToggle.addEventListener("click", (ev) => {
      ev.stopPropagation();
      setNavOpen(!navLinks.classList.contains("open"));
    });
    navLinks.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", () => setNavOpen(false));
    });
    document.addEventListener("click", (ev) => {
      if (navLinks.classList.contains("open") && !navLinks.contains(ev.target) && !navToggle.contains(ev.target)) {
        setNavOpen(false);
      }
    });
    document.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape" && navLinks.classList.contains("open")) {
        setNavOpen(false);
      }
    });
  }

  // Project Badges (Market-GPT)
  if (project.publicInfoRepoSlug) {
    const heroRepo = el("heroRepoLabel");
    if (heroRepo) heroRepo.textContent = project.publicInfoRepoSlug;
  }
  const pubUrl = safeUrl(project.publicInfoRepoUrl);
  if (pubUrl) {
    ["heroPublicInfoBtn", "publicInfoRepoLink", "footerPublicInfoLink"].forEach((id) => {
      const a = el(id);
      if (a) a.href = pubUrl;
    });
  }
  if (project.publicInfoRepoSlug && el("publicInfoRepoSlug")) {
    el("publicInfoRepoSlug").textContent = project.publicInfoRepoSlug;
  }

  // Dynamic Website Domain, Telegram Bot & Channel Links from SITE_CONFIG
  const siteUrl = safeUrl(project.websiteUrl) || window.location.origin;
  const hostDomain = siteUrl.replace(/^https?:\/\//i, "").replace(/\/.*$/, "") || "marketgpt.in";
  if (el("contactWebsiteDomain")) el("contactWebsiteDomain").textContent = hostDomain;
  if (el("footerDomainLabel")) el("footerDomainLabel").textContent = hostDomain;

  const botUrl = safeUrl(project.telegramBotUrl);
  const botReady = botUrl && botUrl !== "https://t.me/";
  ["heroTelegramBotBtn", "inlineTelegramBotLink", "contactTelegramBotBtn", "footerTelegramBotLink"].forEach((id) => {
    const a = el(id);
    if (!a) return;
    if (botReady) {
      a.href = botUrl;
    } else {
      a.addEventListener("click", (ev) => {
        ev.preventDefault();
        showToast("Telegram Bot link is being updated — use the Contact form below!");
      });
    }
  });
  const chanUrl = safeUrl(project.telegramChannelUrl);
  const chanReady = chanUrl && chanUrl !== "https://t.me/";
  ["heroTelegramChannelBtn", "inlineTelegramChannelLink", "contactTelegramChannelBtn"].forEach((id) => {
    const a = el(id);
    if (a && chanReady) a.href = chanUrl;
  });

  // Fundraising Goal & Allocation Breakdown
  const goalUsd = Number(fundraising.goalUsd || 15000);
  const donorsTotal = topDonors.reduce((acc, d) => acc + Math.max(0, Number(d.amountUsd || 0)), 0);
  const raisedUsd = fundraising.autoFromDonors ? donorsTotal : Math.max(0, Number(fundraising.raisedUsd || 0));
  const pct = goalUsd > 0 ? Math.min(100, (raisedUsd / goalUsd) * 100) : 0;

  if (el("raisedDisplay")) el("raisedDisplay").textContent = `$${raisedUsd.toLocaleString("en-US")}`;
  if (el("goalDisplay")) el("goalDisplay").textContent = `$${goalUsd.toLocaleString("en-US")}`;
  if (el("goalPctBadge")) el("goalPctBadge").textContent = `${pct.toFixed(1)}%`;
  if (el("goalProgressFill")) {
    el("goalProgressFill").style.width = prefersReducedMotion ? `${pct.toFixed(1)}%` : "0%";
  }
  if (el("goalProgressBar")) el("goalProgressBar").setAttribute("aria-valuenow", String(Math.round(pct)));
  if (el("goalSummaryText") && fundraising.targetSummary) {
    el("goalSummaryText").textContent = fundraising.targetSummary;
  }

  let goalAnimated = prefersReducedMotion;
  const runGoalAnimation = () => {
    if (goalAnimated) return;
    goalAnimated = true;
    const fill = el("goalProgressFill");
    if (fill) {
      requestAnimationFrame(() => {
        fill.style.width = `${pct.toFixed(1)}%`;
      });
    }
    const raisedEl = el("raisedDisplay");
    if (raisedEl && raisedUsd > 0) {
      const startTs = performance.now();
      const dur = 750;
      const tick = (nowTs) => {
        const t = Math.min(1, (nowTs - startTs) / dur);
        const eased = 1 - Math.pow(1 - t, 3);
        raisedEl.textContent = `$${Math.round(raisedUsd * eased).toLocaleString("en-US")}`;
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  };

  const allocList = el("allocationList");
  if (allocList && Array.isArray(fundraising.allocationBreakdown)) {
    allocList.innerHTML = "";
    fundraising.allocationBreakdown.forEach((item) => {
      const card = document.createElement("div");
      card.className = "alloc-item";
      const top = document.createElement("div");
      top.className = "alloc-top";
      const titleSpan = document.createElement("span");
      titleSpan.textContent = item.title || "";
      const amtSpan = document.createElement("span");
      amtSpan.className = "alloc-amt mono";
      amtSpan.textContent = `$${Number(item.amountUsd || 0).toLocaleString("en-US")} (${Number(item.pct || 0)}%)`;
      top.append(titleSpan, amtSpan);
      const desc = document.createElement("p");
      desc.textContent = item.detail || "";
      card.append(top, desc);
      allocList.appendChild(card);
    });
  }

  // Multi-Chain Donation Wallets
  const chainTabs = el("chainTabs");
  let activeWallet = wallets[0] || null;

  function renderQr(address, isPlaceholder) {
    const canvas = el("walletQrCanvas");
    const frame = el("qrFrame");
    const caption = el("qrCaption");
    if (!canvas || typeof window.qrcode !== "function") return;
    if (frame) frame.classList.toggle("is-placeholder", Boolean(isPlaceholder));
    if (caption) caption.textContent = isPlaceholder ? "Demo Placeholder" : "Scan to Donate";

    const text = String(address || "").trim();
    const ctx = canvas.getContext("2d");
    if (!ctx || !text) return;

    const dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 2));
    const displaySize = 140;
    canvas.width = displaySize * dpr;
    canvas.height = displaySize * dpr;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    try {
      const qr = window.qrcode(0, "M");
      qr.addData(text);
      qr.make();
      const count = qr.getModuleCount();
      const quiet = 4;
      const total = count + quiet * 2;
      const cell = canvas.width / total;
      ctx.fillStyle = "#070b14";
      for (let r = 0; r < count; r++) {
        for (let c = 0; c < count; c++) {
          if (qr.isDark(r, c)) {
            const x = Math.floor((c + quiet) * cell);
            const y = Math.floor((r + quiet) * cell);
            const w = Math.ceil((c + quiet + 1) * cell) - x;
            const h = Math.ceil((r + quiet + 1) * cell) - y;
            ctx.fillRect(x, y, w, h);
          }
        }
      }
    } catch {
      ctx.fillStyle = "#0f172a";
      ctx.font = `${12 * dpr}px sans-serif`;
      ctx.fillText("QR Error", 24 * dpr, 74 * dpr);
    }
  }

  function renderWallet(wallet, animateSwap = false) {
    if (!wallet) return;
    activeWallet = wallet;
    const detailsBox = el("walletDetails");
    if (animateSwap && detailsBox && !prefersReducedMotion) {
      detailsBox.classList.remove("wallet-swap");
      void detailsBox.offsetWidth;
      detailsBox.classList.add("wallet-swap");
    }
    if (el("walletNetworkTitle")) el("walletNetworkTitle").textContent = wallet.network || "";
    if (el("walletBadge")) el("walletBadge").textContent = wallet.badge || "Crypto";
    if (el("walletAddress")) el("walletAddress").textContent = wallet.address || "Not configured";
    if (el("walletWarning")) el("walletWarning").textContent = `⚠️ ${wallet.warning || "Verify network before transfer."}`;
    if (el("claimChainInput") && !el("claimChainInput").value) {
      el("claimChainInput").value = `${wallet.symbol} (${wallet.network})`;
    }

    const isPlaceholder = !wallet.address || String(wallet.address).startsWith("YOUR_");
    const warnEl = el("placeholderWarn");
    if (warnEl) warnEl.classList.toggle("hidden", !isPlaceholder);
    renderQr(wallet.address, isPlaceholder);

    const assetsEl = el("walletAssets");
    if (assetsEl) {
      assetsEl.innerHTML = "";
      (wallet.assets || []).forEach((asset) => {
        const chip = document.createElement("span");
        chip.className = "asset-chip mono";
        chip.textContent = asset;
        assetsEl.appendChild(chip);
      });
    }

    if (chainTabs) {
      chainTabs.querySelectorAll(".chain-tab").forEach((btn) => {
        const selected = btn.dataset.walletId === wallet.id;
        btn.classList.toggle("active", selected);
        btn.setAttribute("aria-selected", String(selected));
      });
    }
  }

  if (chainTabs && wallets.length > 0) {
    chainTabs.innerHTML = "";
    wallets.forEach((w) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chain-tab";
      btn.role = "tab";
      btn.dataset.walletId = w.id;
      btn.textContent = w.symbol;
      btn.addEventListener("click", () => {
        if (el("claimChainInput")) el("claimChainInput").value = `${w.symbol} (${w.network})`;
        renderWallet(w, true);
      });
      chainTabs.appendChild(btn);
    });
    renderWallet(wallets[0], false);
  }

  if (el("copyAddrBtn")) {
    el("copyAddrBtn").addEventListener("click", () => {
      if (!activeWallet || !activeWallet.address) return;
      copyText(
        activeWallet.address,
        `Copied ${activeWallet.network} address`,
        "Copy blocked by browser — select the address text manually."
      );
    });
  }

  // Donor Claim Toggle
  const claimForm = el("donorClaimForm");
  if (el("openClaimBtn") && claimForm) {
    el("openClaimBtn").addEventListener("click", () => {
      claimForm.classList.remove("hidden");
      if (activeWallet && el("claimChainInput")) {
        el("claimChainInput").value = `${activeWallet.symbol} (${activeWallet.network})`;
      }
    });
  }
  if (el("closeClaimBtn") && claimForm) {
    el("closeClaimBtn").addEventListener("click", () => claimForm.classList.add("hidden"));
  }

  // Top 10 Donors Table
  const donorsBody = el("topDonorsBody");
  if (donorsBody) {
    donorsBody.innerHTML = "";
    const sorted = [...topDonors]
      .sort((a, b) => Number(a.rank || 99) - Number(b.rank || 99))
      .slice(0, 10);

    sorted.forEach((d, idx) => {
      const rank = Number(d.rank || idx + 1);
      const tr = document.createElement("tr");

      const tdRank = document.createElement("td");
      tdRank.dataset.label = "Rank";
      const rSpan = document.createElement("span");
      rSpan.className = `rank-pill ${rank <= 3 ? `rank-${rank}` : ""}`;
      rSpan.textContent = rank === 1 ? "👑 #1" : rank === 2 ? "🥈 #2" : rank === 3 ? "🥉 #3" : `#${rank}`;
      tdRank.appendChild(rSpan);

      const tdName = document.createElement("td");
      tdName.dataset.label = "Donor";
      const nameStack = document.createElement("div");
      nameStack.className = "donor-name-stack";
      const strongName = document.createElement("strong");
      strongName.textContent = d.name || `Supporter #${rank}`;
      nameStack.appendChild(strongName);
      if (d.note) {
        const noteSpan = document.createElement("span");
        noteSpan.className = "donor-note";
        noteSpan.textContent = d.note;
        nameStack.appendChild(noteSpan);
      }
      tdName.appendChild(nameStack);

      const tdAmt = document.createElement("td");
      tdAmt.dataset.label = "Contribution";
      tdAmt.className = "mono";
      const amt = Number(d.amountUsd || 0);
      tdAmt.textContent = amt > 0 ? `$${amt.toLocaleString("en-US")} USDT` : "Open Spot";

      const tdChain = document.createElement("td");
      tdChain.dataset.label = "Network / Tier";
      tdChain.textContent = d.chain || "Any Chain";

      const tdSocials = document.createElement("td");
      tdSocials.dataset.label = "Social Links";
      const sWrap = document.createElement("div");
      sWrap.className = "social-pills";
      const soc = d.socials || {};
      const entries = [
        ["X / Twitter", safeUrl(soc.x)],
        ["GitHub", safeUrl(soc.github)],
        ["Telegram", safeUrl(soc.telegram)],
        ["Website", safeUrl(soc.website)],
      ].filter(([, u]) => Boolean(u));

      if (entries.length === 0) {
        const emptyS = document.createElement("span");
        emptyS.className = "muted small";
        emptyS.textContent = amt > 0 ? "Anonymous Supporter" : "Claim with donation";
        sWrap.appendChild(emptyS);
      } else {
        entries.forEach(([label, url]) => {
          const a = document.createElement("a");
          a.className = "social-link";
          a.href = url;
          a.target = "_blank";
          a.rel = "noopener noreferrer";
          a.textContent = `${label} ↗`;
          sWrap.appendChild(a);
        });
      }
      tdSocials.appendChild(sWrap);

      tr.append(tdRank, tdName, tdAmt, tdChain, tdSocials);
      donorsBody.appendChild(tr);
    });
  }

  // GitHub Username Live Preview
  const ghInput = el("githubInput");
  const ghPreview = el("githubPreview");
  if (ghInput && ghPreview) {
    ghInput.addEventListener("input", () => {
      const clean = ghInput.value.trim().replace(/^@/, "");
      ghPreview.textContent = clean ? `github.com/${clean}` : "github.com/...";
    });
  }

  async function parseJsonSafe(resp) {
    const ct = (resp.headers.get("content-type") || "").toLowerCase();
    if (ct.includes("application/json")) {
      return await resp.json();
    }
    const txt = await resp.text();
    throw new Error(resp.ok ? "Unexpected server response." : `Server returned HTTP ${resp.status}${txt ? "" : " error"}`);
  }

  function buildPlainSummary(payload) {
    if (payload.kind === "donor_claim") {
      return [
        "Donation Verification Claim",
        `Donor: ${payload.name}`,
        `Amount: ~$${Number(payload.amountUsd).toLocaleString("en-US")} (${payload.chain})`,
        `TXID: ${payload.txid}`,
        payload.socialUrl ? `Social: ${payload.socialUrl}` : "",
        payload.note ? `Note: ${payload.note}` : "",
      ].filter(Boolean).join("\n");
    }
    if (payload.kind === "contact") {
      return [
        `Website Contact (${hostDomain})`,
        `Name: ${payload.name}`,
        `Email: ${payload.email}`,
        payload.telegram ? `Telegram: ${payload.telegram}` : "",
        `Topic: ${payload.topic}`,
        `Message: ${payload.message}`,
      ].filter(Boolean).join("\n");
    }
    return [
      "Market-GPT Contributor Request",
      `Name: ${payload.name}`,
      `GitHub: https://github.com/${payload.githubUsername}`,
      `Email: ${payload.email}`,
      `Track: ${payload.track}`,
      payload.experience ? `Experience: ${payload.experience}` : "",
      `Proposal: ${payload.pitch}`,
    ].filter(Boolean).join("\n");
  }

  function validateDirectPayload(p) {
    if (p.website_hp) return null;
    if (p.kind === "donor_claim") {
      if (!p.name || !p.chain || !p.txid || !Number.isFinite(p.amountUsd) || p.amountUsd <= 0) {
        return "Please enter your display name, network/chain, positive USD value, and transaction hash (TXID).";
      }
      return null;
    }
    if (p.kind === "contact") {
      if (!p.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email) || !p.topic || !p.message) {
        return "Please enter your Name, valid Email, Topic, and Message.";
      }
      return null;
    }
    const ghOk = /^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/.test(p.githubUsername || "");
    if (!p.name || !ghOk || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email) || !p.track || !p.pitch || !p.agreed) {
      return "Please complete Name, valid GitHub Username, valid Email, Track, Contribution Pitch, and NDA Agreement.";
    }
    return null;
  }

  async function submitFormPayload(payload) {
    const rawWeb3Key = String(project.web3formsAccessKey || "").trim();
    const web3Key = rawWeb3Key && !/^(PASTE_|YOUR_)/i.test(rawWeb3Key) ? rawWeb3Key : "";
    const rawFormspree = safeUrl(project.formspreeUrl);
    const formspreeUrl = rawFormspree && !/YOUR_/i.test(rawFormspree) ? rawFormspree : "";
    if (web3Key || formspreeUrl) {
      const errMsg = validateDirectPayload(payload);
      if (errMsg) throw new Error(errMsg);
      if (payload.website_hp) return { ok: true, delivered: "filtered", summaryText: "" };
      const summaryText = buildPlainSummary(payload);
      if (web3Key) {
        const resp = await fetch("https://api.web3forms.com/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            access_key: web3Key,
            subject: `${hostDomain} ${payload.kind.toUpperCase()}: ${payload.name}`,
            from_name: payload.name,
            replyto: payload.email || undefined,
            message: summaryText,
          }),
        });
        const data = await parseJsonSafe(resp);
        if (!resp.ok || data.success === false) {
          throw new Error(data.message || "Web3Forms delivery failed.");
        }
        return { ok: true, delivered: "web3forms", summaryText };
      }
      const resp = await fetch(formspreeUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(Object.assign({}, payload, { _subject: `${hostDomain} ${payload.kind}: ${payload.name}` })),
      });
      const data = await parseJsonSafe(resp);
      if (!resp.ok || data.ok === false) {
        throw new Error((data.errors && data.errors[0] && data.errors[0].message) || data.error || "Formspree delivery failed.");
      }
      return { ok: true, delivered: "formspree", summaryText };
    }

    const resp = await fetch("/api/contribute", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await parseJsonSafe(resp);
    if (!resp.ok || !data.ok) {
      throw new Error(data.error || "Submission validation failed.");
    }
    return data;
  }

  function isDirectDelivery(data) {
    return ["telegram", "webhook", "web3forms", "formspree"].includes(String((data && data.delivered) || ""));
  }

  // Contributor Application Submit
  const contribForm = el("contribForm");
  let lastSummaryText = "";
  if (contribForm) {
    contribForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const statusEl = el("contribStatus");
      const btn = el("contribSubmitBtn");
      const panel = el("contribResultPanel");
      const panelMsg = el("contribResultMsg");

      const fd = new FormData(contribForm);
      const payload = {
        kind: "contributor",
        name: String(fd.get("name") || "").trim(),
        githubUsername: String(fd.get("githubUsername") || "").trim().replace(/^@/, ""),
        email: String(fd.get("email") || "").trim(),
        track: String(fd.get("track") || "").trim(),
        experience: String(fd.get("experience") || "").trim(),
        pitch: String(fd.get("pitch") || "").trim(),
        agreed: Boolean(fd.get("agreed")),
        website_hp: String(fd.get("website_hp") || "").trim(),
      };

      statusEl.className = "form-status";
      statusEl.textContent = "Submitting application...";
      btn.disabled = true;

      try {
        const data = await submitFormPayload(payload);

        lastSummaryText = data.summaryText || "";
        statusEl.className = "form-status ok";
        statusEl.textContent = isDirectDelivery(data) ? "Application sent!" : "Application ready!";
        panel.classList.remove("hidden");

        if (isDirectDelivery(data)) {
          panelMsg.textContent = `Thanks ${payload.name}! Your request for @${payload.githubUsername} was delivered directly to the Market-GPT team for review.`;
        } else {
          panelMsg.textContent = `Application validated for @${payload.githubUsername}! Copy the formatted application below or configure Web3Forms / Telegram relay.`;
        }

        const mailBtn = el("mailtoAppBtn");
        if (mailBtn && project.contactEmail && !project.contactEmail.endsWith("@example.com")) {
          const subj = encodeURIComponent(`Market-GPT Contributor Request: @${payload.githubUsername}`);
          const body = encodeURIComponent(lastSummaryText);
          mailBtn.href = `mailto:${project.contactEmail}?subject=${subj}&body=${body}`;
          mailBtn.classList.remove("hidden");
        } else if (mailBtn) {
          mailBtn.classList.add("hidden");
        }

        contribForm.reset();
        if (ghPreview) ghPreview.textContent = "github.com/...";
      } catch (err) {
        statusEl.className = "form-status err";
        statusEl.textContent = err.message || "Submission failed.";
      } finally {
        btn.disabled = false;
      }
    });
  }

  if (el("copyAppBtn")) {
    el("copyAppBtn").addEventListener("click", () => {
      if (lastSummaryText) copyText(lastSummaryText, "Formatted application copied to clipboard");
    });
  }

  // Donor TXID Claim Submit
  if (claimForm) {
    claimForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const statusEl = el("claimStatus");
      const btn = el("claimSubmitBtn");
      const fd = new FormData(claimForm);
      const payload = {
        kind: "donor_claim",
        name: String(fd.get("name") || "").trim(),
        chain: String(fd.get("chain") || "").trim(),
        amountUsd: Number(fd.get("amountUsd") || 0),
        txid: String(fd.get("txid") || "").trim(),
        socialUrl: String(fd.get("socialUrl") || "").trim(),
        note: String(fd.get("note") || "").trim(),
        website_hp: String(fd.get("website_hp") || "").trim(),
      };

      statusEl.className = "form-status";
      statusEl.textContent = "Submitting TXID...";
      btn.disabled = true;

      try {
        const data = await submitFormPayload(payload);
        statusEl.className = "form-status ok";
        statusEl.textContent = isDirectDelivery(data)
          ? "TXID sent for verification & Top 10 listing!"
          : "TXID validated! Copy/send this hash to the project maintainer or configure Web3Forms / Telegram relay.";
        claimForm.reset();
        if (activeWallet && el("claimChainInput")) {
          el("claimChainInput").value = `${activeWallet.symbol} (${activeWallet.network})`;
        }
      } catch (err) {
        statusEl.className = "form-status err";
        statusEl.textContent = err.message || "Submission failed.";
      } finally {
        btn.disabled = false;
      }
    });
  }

  // Public Main VPS Cluster Endpoint Check (cluster telemetry only — no coin analysis on website)
  const btnCheckCluster = el("btnCheckCluster");
  const clusterOutput = el("clusterOutput");
  document.querySelectorAll(".cli-code-box, .cluster-domain-code").forEach((node) => {
    node.textContent = node.textContent.replace(/marketgpt\.in/g, hostDomain);
  });

  function clearNode(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function appendStat(parent, label, value) {
    const row = document.createElement("div");
    row.className = "live-stat-item";
    const lbl = document.createElement("span");
    lbl.className = "muted small";
    lbl.textContent = label;
    const val = document.createElement("strong");
    val.className = "mono";
    val.textContent = value;
    row.append(lbl, val);
    parent.appendChild(row);
  }

  if (btnCheckCluster && clusterOutput) {
    btnCheckCluster.addEventListener("click", async () => {
      clearNode(clusterOutput);
      const loading = document.createElement("p");
      loading.className = "muted small";
      loading.style.margin = "0";
      loading.textContent = "Querying always-on Main VPS cluster...";
      clusterOutput.appendChild(loading);
      btnCheckCluster.disabled = true;
      try {
        const resp = await fetch("/api/market?action=cluster", { headers: { Accept: "application/json" } });
        const data = await parseJsonSafe(resp);
        clearNode(clusterOutput);
        if (data && data.configured === false) {
          const msg = document.createElement("p");
          msg.className = "muted small";
          msg.style.margin = "0";
          msg.textContent = data.message || "Main VPS Cluster gateway is not linked in Vercel yet.";
          clusterOutput.appendChild(msg);
          return;
        }
        if (!resp.ok || !data || !data.ok || !data.cluster) {
          throw new Error((data && data.error) || `Cluster check failed (${resp.status})`);
        }
        const c = data.cluster;
        const card = document.createElement("div");
        card.className = "live-setup-card";
        const grid = document.createElement("div");
        grid.className = "live-stat-grid";
        appendStat(grid, "Main Device Tier", String(c.tier_label || c.tier || "VPS Quant Node"));
        appendStat(grid, "Main RAM / Scans", `${c.main_ram_gb ? `${c.main_ram_gb} GB` : "VPS"} | ${c.scan_count ?? 0} scans`);
        appendStat(grid, "Cluster Helpers Online", `${c.workers_online ?? 0} node(s) (${c.total_worker_ram_gb ?? 0} GB RAM / ${c.total_worker_vram_gb ?? 0} GB VRAM)`);
        appendStat(grid, "Shard & Venues", `Shard ${(c.shard_index ?? 0) + 1}/${c.shard_total ?? 1} • ${Array.isArray(c.venues) ? c.venues.join(", ") : "binance, bybit, okx"}`);
        card.appendChild(grid);
        clusterOutput.appendChild(card);
      } catch (err) {
        clearNode(clusterOutput);
        const errP = document.createElement("p");
        errP.className = "form-status err";
        errP.style.margin = "0";
        errP.textContent = err.message || "Unable to reach cluster endpoint.";
        clusterOutput.appendChild(errP);
      } finally {
        btnCheckCluster.disabled = false;
      }
    });
  }

  // General Contact / Support / Contributor Approval Form (Live bot & futures run strictly in Telegram Bot)
  const contactForm = el("contactForm");
  let lastContactSummary = "";
  const copyContactBtn = el("copyContactBtn");
  if (copyContactBtn) {
    copyContactBtn.addEventListener("click", () => {
      if (lastContactSummary) copyText(lastContactSummary, "Message summary copied!");
    });
  }
  if (contactForm) {
    contactForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const statusEl = el("contactStatus");
      const resultPanel = el("contactResultPanel");
      const resultMsg = el("contactResultMsg");
      const mailtoBtn = el("mailtoContactBtn");
      const btn = el("contactSubmitBtn");

      const fd = new FormData(contactForm);
      const payload = {
        kind: "contact",
        name: String(fd.get("name") || "").trim(),
        email: String(fd.get("email") || "").trim(),
        telegram: String(fd.get("telegram") || "").trim(),
        topic: String(fd.get("topic") || "").trim(),
        message: String(fd.get("message") || "").trim(),
        website_hp: String(fd.get("website_hp") || "").trim(),
      };

      statusEl.className = "form-status";
      statusEl.textContent = "Sending message...";
      if (resultPanel) resultPanel.classList.add("hidden");
      btn.disabled = true;

      try {
        const data = await submitFormPayload(payload);
        lastContactSummary = data.summaryText || "";
        const deliveredDirect = isDirectDelivery(data);
        statusEl.className = "form-status ok";
        statusEl.textContent = deliveredDirect ? "Message delivered!" : "Message prepared!";
        if (resultMsg) {
          resultMsg.textContent = deliveredDirect
            ? `Thanks ${payload.name}! Your request (${payload.topic}) was delivered to support.`
            : `Message validated! Copy the summary below or reach out via our official Telegram Bot.`;
        }
        if (mailtoBtn) {
          const toEmail = project.contactEmail && !project.contactEmail.endsWith("@example.com") ? project.contactEmail : "";
          if (toEmail) {
            const subj = encodeURIComponent(`${hostDomain} Inquiry: ${payload.topic}`);
            const body = encodeURIComponent(lastContactSummary);
            mailtoBtn.href = `mailto:${encodeURIComponent(toEmail)}?subject=${subj}&body=${body}`;
            mailtoBtn.classList.remove("hidden");
          } else {
            mailtoBtn.classList.add("hidden");
          }
        }
        if (resultPanel) resultPanel.classList.remove("hidden");
        contactForm.reset();
      } catch (err) {
        statusEl.className = "form-status err";
        statusEl.textContent = err.message || "Submission failed.";
      } finally {
        btn.disabled = false;
      }
    });
  }

  // Scroll Reveal Animations (staggered, non-blocking, safe fallback)
  const revealNodes = document.querySelectorAll(
    ".section-head, .feature-card, .live-console-card, .thin-client-card, .cluster-card, .guide-card, .goal-panel, .wallet-panel, .donors-card, .contribute-info, .contrib-form"
  );
  if (!prefersReducedMotion && "IntersectionObserver" in window && revealNodes.length > 0) {
    revealNodes.forEach((node, idx) => {
      node.classList.add("reveal-item");
      if (node.classList.contains("feature-card")) {
        node.style.transitionDelay = `${(idx % 3) * 70}ms`;
      }
    });
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            if (entry.target.classList.contains("goal-panel")) {
              runGoalAnimation();
            }
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
    );
    revealNodes.forEach((node) => io.observe(node));
  } else {
    runGoalAnimation();
  }
})();
