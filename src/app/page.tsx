import { preload } from "react-dom";
import Journey from "@/components/game/Journey";
import { PLAYER_IMAGE } from "@/game/sprite";

export default function Home() {
  preload(PLAYER_IMAGE, { as: "image" });
  return <Journey />;
}
