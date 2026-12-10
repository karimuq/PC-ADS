# PC Ads

Self-hosted native ad banner for my apps. Host on GitHub Pages, then drop into any app with one snippet.

## Live URLs

- Feed: `https://karimuq.github.io/PC-ADS/ads.json`
- Script: `https://karimuq.github.io/PC-ADS/ads/native-ad-banner.js`
- Demo: `https://karimuq.github.io/PC-ADS/ads/native-ad-banner.html`

## Setup (once)

1. Push this repo to GitHub (`karimuq/PC-ADS`).
2. Enable GitHub Pages: **Settings → Pages → Deploy from a branch → `main` / `(root)`**.
3. Confirm the feed loads: `https://karimuq.github.io/PC-ADS/ads.json`.

## Add to any app (copy/paste)

```html
<native-ad-banner
  src="https://karimuq.github.io/PC-ADS/ads.json"
  app-id="YOUR_APP_ID">
</native-ad-banner>
<script src="https://karimuq.github.io/PC-ADS/ads/native-ad-banner.js"></script>
```

Set `app-id` to the current app's `id` from [`ads.json`](./ads.json) so it never advertises itself.

### `app-id` values

`tist-sobriety-tracker`, `speedometer`, `currency-converter`, `bmi-calculator`, `tap-to-add`, `generun`, `file-converter`, `the-lock-in-detector`, `media-downloader`, `scroll-player`, `paperlight`, `video-audio-converter`, `stock-tracker`, `life-events-meme-generator`

If the app is not in the feed, use any unique id (it will still show ads, just no self-exclusion match).

### Theme (match the host app)

```css
native-ad-banner {
  --ad-bg: var(--card-bg);
  --ad-text: var(--text-primary);
  --ad-subtext: var(--text-secondary);
  --ad-btn-bg: var(--accent);
  --ad-btn-text: var(--on-accent);
  --ad-border: var(--border);
}
```

## AI install prompt (copy/paste)

> Install the native ad banner in this app.
> Use this component: https://karimuq.github.io/PC-ADS/ads/native-ad-banner.js
> Feed: https://karimuq.github.io/PC-ADS/ads.json
> Set `app-id` to this app's matching id from the feed (so it never advertises itself). Match the banner CSS variables (`--ad-bg`, `--ad-text`, `--ad-subtext`, `--ad-btn-bg`, `--ad-btn-text`, `--ad-border`) to this app's existing light/dark theme. Place it in a non-intrusive UI location. Keep the built-in close button, 5-hour dismiss cooldown, silent-fail offline behavior, and external-browser link behavior.

## Native Windows (WinUI / WPF)

Copy [`ads/NativeAdBanner.xaml`](./ads/NativeAdBanner.xaml) and [`ads/NativeAdBanner.xaml.cs`](./ads/NativeAdBanner.xaml.cs) into the project, adjust the namespace, then:

```xml
<controls:NativeAdBanner
    Src="https://karimuq.github.io/PC-ADS/ads.json"
    AppId="YOUR_APP_ID" />
```

Map the `AdBanner*Brush` resources to the app's theme resources.

## Behavior

- Fetches `ads.json` and shows one random active ad.
- **Self-exclusion:** excludes the ad whose `id` matches `app-id`.
- **Close (×):** hides immediately and suppresses for **5 hours** (`localStorage` key `native_ad_dismissed_until`, 18,000,000 ms). Native port uses local app settings with the same key/cooldown.
- **Silent fail:** renders nothing when offline, feed invalid, disabled, or no eligible ad.
- **External links:** opens in the default browser (Electron `shell.openExternal`, Tauri opener/shell, native `Launcher.LaunchUriAsync`, else `window.open`).

## Managing ads

Edit [`ads.json`](./ads.json):

- `enabled`: global kill switch.
- Per ad: `id`, `active`, `icon`, `headline`, `description`, `cta`, `url`.
- Set `icon` to a hosted image URL when you want icons.

The demo page is [`ads/native-ad-banner.html`](./ads/native-ad-banner.html) (includes a theme toggle and dismiss-cooldown reset for testing).
