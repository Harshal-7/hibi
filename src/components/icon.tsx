import {
  ArrowLeft, Banknote, BedDouble, Bike, BookOpen, Briefcase, Bus, Cake, CalendarDays, Car, Check, ChevronDown, ChevronLeft, ChevronRight, Clapperboard, CodeXml, Coffee, Download, Droplets, Dumbbell, EyeOff, Flag, Flame, Footprints, Fuel,
  Gift, Glasses, Globe, GraduationCap, GripVertical, HardDrive, Heart, Hourglass, House, Image as ImageIcon, ImagePlus, Inbox, KeyRound, ListChecks, Lock, Map as MapIcon, Minus, MoonStar, Move, Music, Palette, PawPrint, Pencil, Phone, PiggyBank, Pill, Plane, Plus, Repeat, RotateCcw, RotateCw, Scissors,
  Send, Shirt, ShoppingBasket, Smile, Sparkles, Sprout, SquareCheckBig, Star, Sun, Target, TrainFront, Trash2, Type, Utensils, Video, Wallet, WashingMachine, Wifi, Wrench, X, Zap, ZoomIn, ZoomOut, type LucideIcon,
} from "lucide-react";

import type { Mark, Tone } from "@/lib/planner/types";

const ICONS = {
  "arrow-left": ArrowLeft, banknote: Banknote, bed: BedDouble, bike: Bike, "book-open": BookOpen, briefcase: Briefcase, bus: Bus, cake: Cake, "calendar-days": CalendarDays, car: Car, check: Check, "chevron-down": ChevronDown, "chevron-left": ChevronLeft,
  "chevron-right": ChevronRight, clapperboard: Clapperboard, "code-xml": CodeXml, coffee: Coffee, download: Download, droplets: Droplets, dumbbell: Dumbbell, "eye-off": EyeOff, flag: Flag, flame: Flame,
  footprints: Footprints, fuel: Fuel, gift: Gift, glasses: Glasses, globe: Globe, "graduation-cap": GraduationCap, "grip-vertical": GripVertical, "hard-drive": HardDrive, heart: Heart, hourglass: Hourglass, house: House, image: ImageIcon, "image-plus": ImagePlus, inbox: Inbox,
  "key-round": KeyRound, "list-checks": ListChecks, lock: Lock, map: MapIcon, minus: Minus, "moon-star": MoonStar, move: Move, music: Music, palette: Palette, "paw-print": PawPrint, pencil: Pencil, phone: Phone, "piggy-bank": PiggyBank, pill: Pill,
  plane: Plane, plus: Plus, repeat: Repeat, "rotate-ccw": RotateCcw, "rotate-cw": RotateCw, scissors: Scissors, send: Send, shirt: Shirt, "shopping-basket": ShoppingBasket, smile: Smile, sparkles: Sparkles, sprout: Sprout, "square-check-big": SquareCheckBig, star: Star, sun: Sun,
  target: Target, "train-front": TrainFront, "trash-2": Trash2, type: Type, utensils: Utensils, video: Video, wallet: Wallet, "washing-machine": WashingMachine, wifi: Wifi, wrench: Wrench, x: X, zap: Zap, "zoom-in": ZoomIn, "zoom-out": ZoomOut,
} satisfies Record<string, LucideIcon>;
export type IconName = keyof typeof ICONS;

export function Icon({ name, weight = 2, fill = "none" }: { name: IconName; weight?: number; fill?: string }) {
  const I = ICONS[name];
  return <I className="i" strokeWidth={weight} fill={fill} aria-hidden />;
}
export const MarkIcon = ({ mark }: { mark: Mark }) => (mark === "あ" ? <b lang="ja">あ</b> : <Icon name={mark} />);

/** The coloured square in front of everything. */
export function Tile({ x, size = "", hollow }: { x: { tile: Tone; icon: Mark | IconName }; size?: "" | "xs" | "sm" | "lg"; /** It belongs to someone else, and is only read here. */ hollow?: boolean }) {
  return (
    <span className={`tile ${x.tile} ${size}${hollow ? " hollow" : ""}`} aria-hidden>
      {x.icon === "あ" ? <b lang="ja">あ</b> : <Icon name={x.icon as IconName} />}
    </span>
  );
}
