# Self-hosted native ad feed

Host this folder's contents on GitHub Pages (or any static host). The feed is served at:
`https://karimuq.github.io/PC-ADS/ads.json`

## Add the banner to an app (copy/paste)

```html
<native-ad-banner
  src="https://karimuq.github.io/PC-ADS/ads.json"
  app-id="YOUR_APP_ID">
</native-ad-banner>
<script src="https://karimuq.github.io/PC-ADS/ads/native-ad-banner.js"></script>
```

Set `app-id` to the app's own id from `ads.json` so it never advertises itself.

## Schema (`ads.json`)

- `enabled` (boolean): global kill switch. When `false`, banners render nothing.
- `ads[]`: list of ad entries.
  - `id` (string): stable identifier (also used for self-exclusion via `app-id`).
  - `active` (boolean): per-ad toggle.
  - `icon` (string): absolute URL to an icon/image (optional; empty = no icon).
  - `headline` (string): short title.
  - `description` (string): supporting copy.
  - `cta` (string): button label.
  - `url` (string): destination URL opened in the user's external browser.

## Component behavior

- Attributes: `src` (feed URL), `app-id` (this app's id to exclude).
- Picks a random active ad excluding `app-id`.
- Close (`×`) hides the banner and suppresses it for **5 hours** (`localStorage` key `native_ad_dismissed_until`, 18,000,000 ms).
- Renders nothing when offline/invalid/disabled/no match (silent fail).
- CTA opens externally (Electron `shell.openExternal`, Tauri opener/shell, else `window.open`).

## Theming

Override CSS variables to match the host app:

```css
native-ad-banner {
  --ad-bg: ...;
  --ad-text: ...;
  --ad-subtext: ...;
  --ad-btn-bg: ...;
  --ad-btn-text: ...;
  --ad-border: ...;
}
```

## Files

- `native-ad-banner.js` — web component (Web/Electron/Tauri).
- `native-ad-banner.html` — local demo/preview.
- `NativeAdBanner.xaml` / `NativeAdBanner.xaml.cs` — WinUI/WPF native port (same behavior).
- `ads.json` — the feed (also copied to repo root for the live URL).

