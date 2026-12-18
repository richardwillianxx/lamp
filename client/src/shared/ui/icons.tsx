import {
  IconBarbell, IconBed, IconBell, IconBible, IconBike, IconBook, IconBriefcase, IconBrush, IconBuildingChurch, IconCalendar,
  IconCamera, IconCar, IconCash, IconCode, IconCoffee, IconCross, IconDeviceGamepad2, IconDog, IconDroplet, IconFlame,
  IconGuitarPick, IconHeadphones, IconHeart, IconHome, IconLanguage, IconLeaf, IconMicrophone, IconMoon, IconMusic,
  IconPalette, IconPill, IconPlane, IconPlant, IconPray, IconRocket, IconRun, IconSchool, IconShoppingCart, IconSparkles,
  IconStar, IconStethoscope, IconSun, IconSwimming, IconTag, IconToolsKitchen2, IconUsers, IconWallet, IconYoga,
  type Icon,
} from "@tabler/icons-react";

/** Ícones que o usuário pode escolher para uma categoria (chave guardada no banco → componente). */
export const CATEGORY_ICONS: Record<string, Icon> = {
  cross: IconCross, bible: IconBible, pray: IconPray, church: IconBuildingChurch, book: IconBook, school: IconSchool,
  language: IconLanguage, briefcase: IconBriefcase, code: IconCode, wallet: IconWallet, cash: IconCash, meal: IconToolsKitchen2,
  coffee: IconCoffee, droplet: IconDroplet, music: IconMusic, guitar: IconGuitarPick, microphone: IconMicrophone,
  headphones: IconHeadphones, barbell: IconBarbell, run: IconRun, bike: IconBike, swim: IconSwimming, yoga: IconYoga,
  health: IconStethoscope, pill: IconPill, rocket: IconRocket, palette: IconPalette, brush: IconBrush, camera: IconCamera,
  moon: IconMoon, sun: IconSun, bed: IconBed, home: IconHome, users: IconUsers, heart: IconHeart, dog: IconDog,
  plant: IconPlant, leaf: IconLeaf, shopping: IconShoppingCart, car: IconCar, plane: IconPlane, game: IconDeviceGamepad2,
  calendar: IconCalendar, bell: IconBell, flame: IconFlame, sparkles: IconSparkles, star: IconStar, tag: IconTag,
};

export function CategoryIcon({ icon, size = 18, stroke = 1.9 }: { icon: string | undefined; size?: number; stroke?: number }) {
  const C = (icon && CATEGORY_ICONS[icon]) || IconTag;
  return <C size={size} stroke={stroke} />;
}

/** Paleta sugerida para categorias. */
export const CATEGORY_COLORS = [
  "#8B7CF6", "#4C8DF6", "#2BB3A3", "#5DBB63", "#E8A31A", "#F2694F", "#E36FC0", "#8A94A8",
  "#0EA5E9", "#14B8A6", "#84CC16", "#F59E0B", "#EF4444", "#A855F7", "#64748B", "#1A2342",
];
