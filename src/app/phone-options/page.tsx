import type { Metadata } from "next";
import { preload } from "react-dom";
import PhoneOptions from "@/components/game/PhoneOptions";
import { PLAYER_IMAGE } from "@/game/sprite";

// Temporary: the three phone layouts that were compared. Not linked from the site.
export const metadata: Metadata = { title: "Phone layout options", robots: { index: false } };

export default function Page() {
  preload(PLAYER_IMAGE, { as: "image" });
  return <PhoneOptions />;
}
