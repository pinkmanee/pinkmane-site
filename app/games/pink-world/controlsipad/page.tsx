// pinkmane.site/games/pink-world/controlsipad : PINKMANE's REMOTE.
//
// Open this on your iPad while the world runs on your PC. It shows only your control panel (the one behind U):
// log in with your owner code, and every tap is carried out by your real world tab. Nothing of it shows on stream.
// It's the same world code; the world notices "controlsipad" in the address and turns into the remote.

import type { Metadata } from "next";
import PinkWorld from "../PinkWorld";

export const metadata: Metadata = {
  title: "PINKMANE · REMOTE",
  robots: { index: false, follow: false },
};

export default function ControlsPage() {
  return <PinkWorld remote />; // (remote = no door screen: the remote asks for your owner code itself)
}
