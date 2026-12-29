import {
  ArrowLeft, BookOpen, Cake, CalendarDays, Check, ChevronLeft, ChevronRight, Clock, CodeXml, Coffee, Download, Dumbbell, Ellipsis, EyeOff, Flag, Flame, Footprints, Globe, GraduationCap, Heart, Hourglass,
  ListChecks, Lock, Minus, MoonStar, Music, Pencil, Phone, Plane, Plus, Repeat, Send, ShoppingBasket, Sparkles, SquareCheckBig, Sun, Target, Trash2, Video, Wallet, X, Zap, type LucideIcon,
} from "lucide-react";

import type { Mark, Tone } from "@/lib/planner/types";

const ICONS = {
  "arrow-left": ArrowLeft, "book-open": BookOpen, cake: Cake, "calendar-days": CalendarDays, check: Check, "chevron-left": ChevronLeft, "chevron-right": ChevronRight, clock: Clock, "code-xml": CodeXml, coffee: Coffee,
  download: Download, dumbbell: Dumbbell, ellipsis: Ellipsis, "eye-off": EyeOff, flag: Flag, flame: Flame, footprints: Footprints, globe: Globe, "graduation-cap": GraduationCap, heart: Heart, hourglass: Hourglass,
  "list-checks": ListChecks, lock: Lock, minus: Minus, "moon-star": MoonStar, music: Music, pencil: Pencil, phone: Phone, plane: Plane, plus: Plus, repeat: Repeat, send: Send, "shopping-basket": ShoppingBasket,
  sparkles: Sparkles, "square-check-big": SquareCheckBig, sun: Sun, target: Target, "trash-2": Trash2, video: Video, wallet: Wallet, x: X, zap: Zap,
} satisfies Record<string, LucideIcon>;
export type IconName = keyof typeof ICONS;

export function Icon({ name, weight = 2, fill = "none" }: { name: IconName; weight?: number; fill?: string }) {
  const I = ICONS[name];
  return <I className="i" strokeWidth={weight} fill={fill} aria-hidden />;
}
export const MarkIcon = ({ mark }: { mark: Mark }) => (mark === "あ" ? <b lang="ja">あ</b> : <Icon name={mark} />);

/** The coloured square in front of everything. */
export function Tile({ x, size = "" }: { x: { tile: Tone; icon: Mark | IconName }; size?: "" | "xs" | "sm" | "lg" }) {
  return (
    <span className={`tile ${x.tile} ${size}`} aria-hidden>
      {x.icon === "あ" ? <b lang="ja">あ</b> : <Icon name={x.icon as IconName} />}
    </span>
  );
}
