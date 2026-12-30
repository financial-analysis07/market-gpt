/**
 * Crypto Scanner AI — Central Website Configuration
 * -------------------------------------------------
 * Edit this file before deploying to Vercel to insert your real wallet addresses,
 * update total raised toward the $15,000 USDT training goal, and list Top 10 donors.
 */
window.SITE_CONFIG = {
  project: {
    name: "Crypto Scanner AI",
    tagline: "Hardware-Adaptive Multi-Asset Quant, FinRL GPU Engine, Portfolio & Wealth AI",
    publicInfoRepoSlug: "financial-analysis07/market-gpt",
    publicInfoRepoUrl: "https://github.com/financial-analysis07/market-gpt",
    websiteUrl: "https://marketgpt.in", // Update domain anytime here
    visibility: "Private Repository (Invite-Only)",
    trialDays: 3, // Paid Telegram Bot free trial duration
    telegramBotUrl: "https://t.me/", // Add your public bot link, e.g. https://t.me/YourMarketGPTBot
    telegramChannelUrl: "https://t.me/+06RObVwX6rRiYjg1", // Public alerts channel invite link
    contactEmail: "",  // Leave blank to keep owner email private (forms relay securely via /api/contribute)
    web3formsAccessKey: "", // Easiest 1-line setup: get free Access Key at https://web3forms.com (keeps your email hidden)
    formspreeUrl: "",       // Or paste Formspree endpoint URL, e.g. https://formspree.io/f/xxxxxxxx
  },

  fundraising: {
    goalUsd: 15000,
    // Update raisedUsd as verified donations arrive (or set autoFromDonors: true to sum TOP_DONORS amounts)
    autoFromDonors: false,
    raisedUsd: 0,
    targetSummary: "Approx. $15,000 USDT required to train deep FinRL & 3-layer GPU MLP models, fine-tune FinBERT financial NLP, store multi-year Crypto/Stocks/Metals tick data, and run 128 GB+ multi-region HA clusters.",
    allocationBreakdown: [
      {
        title: "128 GB+ GPU Compute & FinBERT/FinRL Training",
        amountUsd: 6500,
        pct: 43,
        detail: "Multi-GPU compute clusters for training 96-tree GBDT + 3-layer PyTorch MLP models and FinBERT financial news NLP across multi-year regimes."
      },
      {
        title: "Multi-Asset Orderflow, Stocks & Metals Feeds",
        amountUsd: 3500,
        pct: 23,
        detail: "Deep L2 orderbook snapshots, funding-rate histories, Gold/Silver & equities tick datasets across Crypto, COMEX/Yahoo, Binance & Bybit."
      },
      {
        title: "High-Availability Multi-Region Nodes",
        amountUsd: 3000,
        pct: 20,
        detail: "128 GB+ primary workstations, Ubuntu/Linux failover VPS clusters, encrypted snapshot sync, and real-time cluster telemetry."
      },
      {
        title: "Security Audits & Risk Tooling",
        amountUsd: 2000,
        pct: 14,
        detail: "Independent exchange API permission & zero-withdrawal safety reviews, offline test harnesses, and contributor bounties."
      }
    ]
  },

  /**
   * Multi-Chain Donation Wallets
   * Replace each `YOUR_*_ADDRESS` string with your real public deposit address before deploying.
   */
  wallets: [
    {
      id: "usdt_trc20",
      symbol: "USDT / TRX",
      network: "Tron Network (TRC20)",
      badge: "Low Fee • Recommended",
      assets: ["USDT (TRC20)", "USDC (TRC20)", "TRX"],
      address: "YOUR_TRON_TRC20_ADDRESS_T...",
      warning: "Send ONLY TRX or TRC20 tokens (USDT/USDC) on the Tron network."
    },
    {
      id: "usdt_bep20",
      symbol: "BNB / USDT / USDC",
      network: "BNB Smart Chain (BEP20)",
      badge: "BSC Chain",
      assets: ["BNB", "USDT (BEP20)", "USDC (BEP20)"],
      address: "YOUR_BNB_BEP20_ADDRESS_0x...",
      warning: "Send ONLY BNB or BEP20 tokens on BNB Smart Chain (BSC)."
    },
    {
      id: "sol",
      symbol: "SOL / USDC / USDT",
      network: "Solana Network (SPL)",
      badge: "Fast Finality",
      assets: ["SOL", "USDC (SPL)", "USDT (SPL)"],
      address: "YOUR_SOLANA_ADDRESS...",
      warning: "Send ONLY SOL or SPL tokens on the Solana network."
    },
    {
      id: "btc",
      symbol: "BTC",
      network: "Bitcoin Mainnet",
      badge: "Layer 1 BTC",
      assets: ["BTC (Native SegWit / Taproot)"],
      address: "YOUR_BITCOIN_ADDRESS_bc1...",
      warning: "Send ONLY native Bitcoin (BTC) on the Bitcoin Mainnet."
    },
    {
      id: "eth_erc20",
      symbol: "ETH / USDT / USDC",
      network: "Ethereum Mainnet (ERC20)",
      badge: "Ethereum L1",
      assets: ["ETH", "USDT (ERC20)", "USDC (ERC20)"],
      address: "YOUR_ETHEREUM_ERC20_ADDRESS_0x...",
      warning: "Send ONLY ETH or ERC20 tokens on Ethereum Mainnet."
    }
  ],

  /**
   * Top 10 Donors Hall of Fame
   * Replace `Open Slot` entries with verified supporter names, amounts, chains, and social URLs.
   */
  topDonors: [
    { rank: 1, name: "Supporter Slot #1 (Available)", amountUsd: 0, chain: "USDT • TRC20 / BEP20", note: "Lead Training Sponsor Tier", socials: { x: "", github: "", telegram: "" } },
    { rank: 2, name: "Supporter Slot #2 (Available)", amountUsd: 0, chain: "BTC / SOL / USDT", note: "Core Compute Backer", socials: { x: "", github: "", telegram: "" } },
    { rank: 3, name: "Supporter Slot #3 (Available)", amountUsd: 0, chain: "USDT / USDC", note: "Infrastructure Patron", socials: { x: "", github: "", telegram: "" } },
    { rank: 4, name: "Supporter Slot #4 (Available)", amountUsd: 0, chain: "BNB Chain / SOL", note: "Early Quant Supporter", socials: { x: "", github: "", telegram: "" } },
    { rank: 5, name: "Supporter Slot #5 (Available)", amountUsd: 0, chain: "TRX / TRC20", note: "Early Quant Supporter", socials: { x: "", github: "", telegram: "" } },
    { rank: 6, name: "Supporter Slot #6 (Available)", amountUsd: 0, chain: "USDC / SOL", note: "Community Backer", socials: { x: "", github: "", telegram: "" } },
    { rank: 7, name: "Supporter Slot #7 (Available)", amountUsd: 0, chain: "BTC / ETH", note: "Community Backer", socials: { x: "", github: "", telegram: "" } },
    { rank: 8, name: "Supporter Slot #8 (Available)", amountUsd: 0, chain: "USDT (BEP20)", note: "Community Backer", socials: { x: "", github: "", telegram: "" } },
    { rank: 9, name: "Supporter Slot #9 (Available)", amountUsd: 0, chain: "SOL / TRX", note: "Community Backer", socials: { x: "", github: "", telegram: "" } },
    { rank: 10, name: "Supporter Slot #10 (Available)", amountUsd: 0, chain: "Any Supported Chain", note: "Community Backer", socials: { x: "", github: "", telegram: "" } }
  ]
};
