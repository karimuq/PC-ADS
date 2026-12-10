// NativeAdBanner.xaml.cs
// WinUI 3 / .NET native port (adapt namespace/usings for WPF).
// Mirrors the web component: fetch ads.json, pick a random active ad excluding
// the current app-id (self-promotion guard), show a close (×) button that hides
// the banner and suppresses it for 5 hours via local settings, fail silently when
// offline/disabled/invalid/no match, and open CTA clicks in the default browser.

using System;
using System.Collections.Generic;
using System.Linq;
using System.Net.Http;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Threading.Tasks;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media.Imaging;
using Windows.Storage;
using Windows.System;

namespace YourApp.Controls
{
    public sealed partial class NativeAdBanner : UserControl
    {
        private static readonly HttpClient Http = new HttpClient();
        private const string DismissedUntilKey = "native_ad_dismissed_until";
        private static readonly TimeSpan Cooldown = TimeSpan.FromHours(5);
        private AdEntry? _ad;

        public static readonly DependencyProperty SrcProperty =
            DependencyProperty.Register(nameof(Src), typeof(string), typeof(NativeAdBanner),
                new PropertyMetadata(string.Empty, OnConfigChanged));

        public static readonly DependencyProperty AppIdProperty =
            DependencyProperty.Register(nameof(AppId), typeof(string), typeof(NativeAdBanner),
                new PropertyMetadata(string.Empty, OnConfigChanged));

        /// <summary>URL to the hosted ads.json feed.</summary>
        public string Src
        {
            get => (string)GetValue(SrcProperty);
            set => SetValue(SrcProperty, value);
        }

        /// <summary>This app's ad id; matching ads are excluded (no self-promotion).</summary>
        public string AppId
        {
            get => (string)GetValue(AppIdProperty);
            set => SetValue(AppIdProperty, value);
        }

        public NativeAdBanner()
        {
            InitializeComponent();
            Visibility = Visibility.Collapsed;
            Loaded += async (_, _) => await LoadAsync();
        }

        private static async void OnConfigChanged(DependencyObject d, DependencyPropertyChangedEventArgs e)
        {
            if (d is NativeAdBanner b && b.IsLoaded) await b.LoadAsync();
        }

        private static bool IsDismissed()
        {
            try
            {
                var settings = ApplicationData.Current.LocalSettings;
                if (settings.Values.TryGetValue(DismissedUntilKey, out var value))
                {
                    var untilUnixMs = Convert.ToInt64(value);
                    var until = DateTimeOffset.FromUnixTimeMilliseconds(untilUnixMs);
                    return DateTimeOffset.UtcNow < until;
                }
            }
            catch
            {
                // Ignore storage errors.
            }
            return false;
        }

        private static void StoreDismissal()
        {
            try
            {
                var until = DateTimeOffset.UtcNow.Add(Cooldown).ToUnixTimeMilliseconds();
                ApplicationData.Current.LocalSettings.Values[DismissedUntilKey] = until;
            }
            catch
            {
                // Ignore storage errors.
            }
        }

        private async Task LoadAsync()
        {
            _ad = null;

            if (IsDismissed() || string.IsNullOrWhiteSpace(Src))
            {
                Visibility = Visibility.Collapsed;
                return;
            }

            try
            {
                var separator = Src.Contains('?') ? "&" : "?";
                var bust = DateTimeOffset.UtcNow.ToUnixTimeSeconds() / 3600;
                var url = $"{Src}{separator}t={bust}";

                using var request = new HttpRequestMessage(HttpMethod.Get, url);
                request.Headers.CacheControl = new System.Net.Http.Headers.CacheControlHeaderValue
                {
                    NoCache = true,
                    NoStore = true
                };

                using var response = await Http.SendAsync(request);
                if (!response.IsSuccessStatusCode)
                {
                    Visibility = Visibility.Collapsed;
                    return;
                }

                var json = await response.Content.ReadAsStringAsync();
                var feed = JsonSerializer.Deserialize<AdFeed>(json, new JsonSerializerOptions
                {
                    PropertyNameCaseInsensitive = true
                });

                if (feed?.Enabled != true || feed.Ads == null)
                {
                    Visibility = Visibility.Collapsed;
                    return;
                }

                var appId = (AppId ?? string.Empty).Trim().ToLowerInvariant();
                var matches = feed.Ads.Where(a =>
                    a != null &&
                    a.Active &&
                    !string.IsNullOrWhiteSpace(a.Id) &&
                    (string.IsNullOrEmpty(appId) || !string.Equals(a.Id.Trim(), appId, StringComparison.OrdinalIgnoreCase))
                ).ToList();

                if (matches.Count == 0)
                {
                    Visibility = Visibility.Collapsed;
                    return;
                }

                _ad = matches[Random.Shared.Next(matches.Count)];
                BindAd(_ad);
                Visibility = Visibility.Visible;
            }
            catch
            {
                // Silent fail: offline, invalid JSON, etc.
                Visibility = Visibility.Collapsed;
            }
        }

        private void BindAd(AdEntry ad)
        {
            HeadlineText.Text = ad.Headline ?? string.Empty;
            DescriptionText.Text = ad.Description ?? string.Empty;
            DescriptionText.Visibility = string.IsNullOrWhiteSpace(ad.Description)
                ? Visibility.Collapsed : Visibility.Visible;
            CtaButton.Content = string.IsNullOrWhiteSpace(ad.Cta) ? "Learn More" : ad.Cta;

            if (!string.IsNullOrWhiteSpace(ad.Icon))
            {
                try
                {
                    IconImage.Source = new BitmapImage(new Uri(ad.Icon));
                    IconContainer.Visibility = Visibility.Visible;
                }
                catch
                {
                    IconContainer.Visibility = Visibility.Collapsed;
                }
            }
            else
            {
                IconContainer.Visibility = Visibility.Collapsed;
            }
        }

        private async void CtaButton_Click(object sender, RoutedEventArgs e)
        {
            if (_ad == null || string.IsNullOrWhiteSpace(_ad.Url)) return;
            try
            {
                // Opens in the user's default external browser.
                await Launcher.LaunchUriAsync(new Uri(_ad.Url));
            }
            catch
            {
                // Silent fail.
            }
        }

        private void CloseButton_Click(object sender, RoutedEventArgs e)
        {
            StoreDismissal();
            Visibility = Visibility.Collapsed;
        }

        private sealed class AdFeed
        {
            [JsonPropertyName("enabled")] public bool Enabled { get; set; }
            [JsonPropertyName("ads")] public List<AdEntry>? Ads { get; set; }
        }

        private sealed class AdEntry
        {
            [JsonPropertyName("id")] public string? Id { get; set; }
            [JsonPropertyName("active")] public bool Active { get; set; }
            [JsonPropertyName("icon")] public string? Icon { get; set; }
            [JsonPropertyName("headline")] public string? Headline { get; set; }
            [JsonPropertyName("description")] public string? Description { get; set; }
            [JsonPropertyName("cta")] public string? Cta { get; set; }
            [JsonPropertyName("url")] public string? Url { get; set; }
        }
    }
}
