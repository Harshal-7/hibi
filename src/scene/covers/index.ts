import type { Look } from "@/lib/look";

import type { Box, Cover, Size } from "../camera";
import type { Scene } from "../scenes";
import { around } from "./around";
import { route } from "./route";
import { top } from "./top";

export type PageName = "Today" | "Calendar" | "To-dos" | "Habits" | "Goals" | "More" | "Settings" | "Work" | "Sleep" | "Walk" | "Last time" | "Money" | "Board" | "Year" | "Postcards" | "Lock";
/** What a layout knows about the page when it frames the picture. All in px. */
export type Room = {
  page: PageName; scene: Scene; small: boolean; box: Size;
  /** The window. The picture can be higher or lower than that. */
  height: number;
  /** The status bar of a phone. */
  sat: number;
  /** Where the words at the top end. */
  words: number;
  /** How high the cards on its lower edge are. */
  cards: number;
  /** The words and buttons on the picture, each as left, top, right, bottom. */
  taken: number[][];
  /** The drawing with all the sky and land that goes on around it. */
  land: Box;
};
/** How much of the picture the page covers on each side, and the smallest and largest size of the drawing. With `far`, all of the land may show. */
export type Frame = Cover & { min: number; max?: number; far?: boolean };

export const COVERS: Record<Look["layout"], (room: Room) => Frame> = { around, top, route };
