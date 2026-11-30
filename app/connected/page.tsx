// pinkmane.site/connected : where the Discord / SoundCloud login tab lands when it's done.
// It tells the PINKMANE WORLD tab (still open behind it) to load your account again, then closes itself.

import type { Metadata } from "next";
import Connected from "./Connected";

export const metadata: Metadata = { title: "PINKMANE · LOGGED IN", robots: { index: false } };

export default function ConnectedPage() {
  return <Connected />;
}
