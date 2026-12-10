/**
 * <native-ad-banner> — self-hosted native ad banner (web component)
 *
 * Install (copy/paste):
 *   <native-ad-banner src="https://karimuq.github.io/PC-ADS/ads.json" app-id="YOUR_APP_ID"></native-ad-banner>
 *   <script src="https://karimuq.github.io/PC-ADS/ads/native-ad-banner.js"></script>
 *
 * Attributes:
 *   src     (required)  URL to ads.json
 *   app-id  (optional)  This app's id (must match an ad.id) to prevent self-promotion
 *
 * Styling (override to match your app theme):
 *   --ad-bg         card background
 *   --ad-text       headline color
 *   --ad-subtext    description / badge color
 *   --ad-btn-bg     CTA button background
 *   --ad-btn-text   CTA button text color
 *   --ad-border     card border color
 *   --ad-radius     card corner radius
 *
 * Behavior:
 *   - Fetches the feed, picks a random active ad excluding app-id.
 *   - Renders nothing on failure, when disabled, offline, or when no ad matches.
 *   - Close (×) hides the banner and suppresses it for 5 hours (localStorage).
 *   - CTA opens in the user's default external browser (Electron/Tauri/window.open).
 */
class NativeAdBanner extends HTMLElement {
  static COOLDOWN_MS = 5 * 60 * 60 * 1000; // 5 hours
  static STORAGE_KEY = "native_ad_dismissed_until";

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
  }

  connectedCallback() {
    if (this.isDismissed()) {
      this.style.display = "none";
      return;
    }
    this._load();
  }

  isDismissed() {
    try {
      const until = Number(localStorage.getItem(NativeAdBanner.STORAGE_KEY) || 0);
      return Date.now() < until;
    } catch {
      return false;
    }
  }

  dismiss() {
    try {
      localStorage.setItem(
        NativeAdBanner.STORAGE_KEY,
        String(Date.now() + NativeAdBanner.COOLDOWN_MS)
      );
    } catch {
      // Ignore storage errors (private mode, disabled storage, etc.)
    }
    this.remove();
  }

  async _load() {
    const src = this.getAttribute("src") || this.getAttribute("feed-url");
    const appId = (this.getAttribute("app-id") || "").toLowerCase();
    if (!src) return;

    try {
      const sep = src.includes("?") ? "&" : "?";
      const res = await fetch(`${src}${sep}t=${Math.floor(Date.now() / 3600000)}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      if (!data || data.enabled !== true || !Array.isArray(data.ads)) return;

      const eligible = data.ads.filter((ad) => {
        if (!ad || ad.active !== true) return false;
        const id = String(ad.id || "").toLowerCase();
        return !appId || id !== appId;
      });
      if (eligible.length === 0) return;

      const ad = eligible[Math.floor(Math.random() * eligible.length)];
      this._render(ad);
    } catch {
      // Fail silently: offline, invalid JSON, CORS, etc.
    }
  }

  _openExternal(url) {
    if (!url) return;
    try {
      // Electron
      if (window.electronAPI && typeof window.electronAPI.openExternal === "function") {
        window.electronAPI.openExternal(url);
        return;
      }
      if (window.require) {
        const { shell } = window.require("electron");
        if (shell && typeof shell.openExternal === "function") {
          shell.openExternal(url);
          return;
        }
      }
    } catch {
      /* fall through */
    }
    try {
      // Tauri v2 opener plugin
      if (window.__TAURI__ && window.__TAURI__.opener && typeof window.__TAURI__.opener.openUrl === "function") {
        window.__TAURI__.opener.openUrl(url);
        return;
      }
      // Tauri v1 shell
      if (window.__TAURI__ && window.__TAURI__.shell && typeof window.__TAURI__.shell.open === "function") {
        window.__TAURI__.shell.open(url);
        return;
      }
      // Tauri v2 invoke fallback
      if (window.__TAURI_INTERNALS__ && typeof window.__TAURI_INTERNALS__.invoke === "function") {
        window.__TAURI_INTERNALS__.invoke("plugin:opener|open_url", { url }).catch(() => {
          window.open(url, "_blank", "noopener,noreferrer");
        });
        return;
      }
    } catch {
      /* fall through */
    }
    window.open(url, "_blank", "noopener,noreferrer");
  }

  _render(ad) {
    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
          width: 100%;
          box-sizing: border-box;
          font-family: inherit;
          --ad-bg: #1c1c1e;
          --ad-text: #ffffff;
          --ad-subtext: rgba(255, 255, 255, 0.72);
          --ad-btn-bg: #ffffff;
          --ad-btn-text: #111111;
          --ad-border: rgba(255, 255, 255, 0.1);
          --ad-radius: 12px;
        }
        .card {
          position: relative;
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 12px 16px;
          border-radius: var(--ad-radius);
          background: var(--ad-bg);
          border: 1px solid var(--ad-border);
          color: var(--ad-text);
          box-sizing: border-box;
          width: 100%;
          min-width: 0;
        }
        .icon {
          width: 44px;
          height: 44px;
          border-radius: 10px;
          object-fit: cover;
          flex-shrink: 0;
          background: rgba(127, 127, 127, 0.12);
        }
        .content {
          flex: 1;
          min-width: 0;
        }
        .title-row {
          display: flex;
          align-items: baseline;
          gap: 8px;
          margin-bottom: 3px;
        }
        .headline {
          font-size: 14px;
          font-weight: 600;
          line-height: 1.3;
          color: var(--ad-text);
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .badge {
          font-size: 11px;
          font-weight: 500;
          color: var(--ad-subtext);
          flex-shrink: 0;
        }
        .desc {
          font-size: 12.5px;
          line-height: 1.35;
          color: var(--ad-subtext);
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        .actions {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-shrink: 0;
        }
        .cta {
          padding: 9px 16px;
          border: none;
          border-radius: 8px;
          background: var(--ad-btn-bg);
          color: var(--ad-btn-text);
          font-size: 13px;
          font-weight: 600;
          font-family: inherit;
          cursor: pointer;
          white-space: nowrap;
          transition: opacity 0.15s ease;
        }
        .cta:hover { opacity: 0.88; }
        .cta:active { transform: translateY(1px); }
        .cta:focus-visible, .close:focus-visible {
          outline: 2px solid var(--ad-btn-bg);
          outline-offset: 2px;
        }
        .close {
          width: 28px;
          height: 28px;
          display: flex;
          align-items: center;
          justify-content: center;
          border: none;
          border-radius: 6px;
          background: transparent;
          color: var(--ad-subtext);
          font-size: 18px;
          line-height: 1;
          cursor: pointer;
          padding: 0;
          transition: background 0.15s ease, color 0.15s ease;
        }
        .close:hover {
          background: rgba(127, 127, 127, 0.18);
          color: var(--ad-text);
        }
        @media (max-width: 560px) {
          .card { flex-wrap: wrap; }
          .actions { width: 100%; justify-content: flex-end; }
        }
      </style>
      <div class="card" role="region" aria-label="Sponsored">
        ${ad.icon ? `<img class="icon" alt="" loading="lazy" />` : ""}
        <div class="content">
          <div class="title-row">
            <span class="headline"></span>
            <span class="badge">Ad</span>
          </div>
          <div class="desc"></div>
        </div>
        <div class="actions">
          <button class="cta" type="button"></button>
          <button class="close" type="button" aria-label="Close ad" title="Dismiss for 5 hours">&times;</button>
        </div>
      </div>
    `;

    const icon = this.shadowRoot.querySelector(".icon");
    if (icon) {
      icon.src = ad.icon;
      icon.addEventListener("error", () => { icon.style.display = "none"; }, { once: true });
    }
    this.shadowRoot.querySelector(".headline").textContent = ad.headline || "";
    this.shadowRoot.querySelector(".desc").textContent = ad.description || "";

    const cta = this.shadowRoot.querySelector(".cta");
    cta.textContent = ad.cta || "Learn More";
    cta.addEventListener("click", () => this._openExternal(ad.url));

    this.shadowRoot.querySelector(".close").addEventListener("click", () => this.dismiss());
  }
}

if (!customElements.get("native-ad-banner")) {
  customElements.define("native-ad-banner", NativeAdBanner);
}

