import type { SteamScreenshot } from "@/lib/steam/types";

// The profile owner's own Witcher 3 screenshots, scraped once from
// steamcommunity.com/profiles/<id>/screenshots/?appid=292030 (full-res
// UGC renditions only) and frozen as optimized local WebP assets in
// public/steam/favourites/. They change rarely, so they are deliberately
// not re-scraped at runtime — refresh by re-running the scrape, replacing
// the files + this list.
export const FAVOURITE_SCREENSHOTS: SteamScreenshot[] = [
  {
    url: "/steam/favourites/3118758802.webp",
    link: "https://steamcommunity.com/sharedfiles/filedetails/?id=3118758802",
    caption: "never a dull day in witcher 3",
  },
  {
    url: "/steam/favourites/3022111990.webp",
    link: "https://steamcommunity.com/sharedfiles/filedetails/?id=3022111990",
    caption: "geralt drip",
  },
  {
    url: "/steam/favourites/3022094572.webp",
    link: "https://steamcommunity.com/sharedfiles/filedetails/?id=3022094572",
    caption: "sunset",
  },
  {
    url: "/steam/favourites/2948058143.webp",
    link: "https://steamcommunity.com/sharedfiles/filedetails/?id=2948058143",
  },
];
