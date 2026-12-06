import {
  Bank,
  Briefcase,
  Buildings,
  CloudArrowUp,
  Code,
  Compass,
  DeviceMobile,
  GearSix,
  GraduationCap,
  Lifebuoy,
  MagicWand,
  Robot,
  ShoppingBag,
  Sparkle,
  SquaresFour,
  type IconProps,
} from "@phosphor-icons/react";
import type { ComponentType } from "react";

const ICONS: Record<string, ComponentType<IconProps>> = {
  code: Code,
  device: DeviceMobile,
  layers: SquaresFour,
  buildings: Buildings,
  robot: Robot,
  cloud: CloudArrowUp,
  compass: Compass,
  gear: GearSix,
  graduation: GraduationCap,
  lifebuoy: Lifebuoy,
  storefront: ShoppingBag,
  sparkle: Sparkle,
  briefcase: Briefcase,
  bank: Bank,
  magic: MagicWand,
};

export function ServiceIcon({ name, className, weight = "duotone" }: { name: string; className?: string; weight?: IconProps["weight"] }) {
  const Icon = ICONS[name] ?? Code;
  return <Icon weight={weight} className={className} aria-hidden="true" />;
}
