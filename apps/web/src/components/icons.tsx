import {
  Home,
  Package,
  Box,
  Folder,
  ArrowLeftRight,
  Warehouse,
  MapPin,
  Truck,
  Cpu,
  List,
  Wrench,
  Car,
  Users,
  HardHat,
  ClipboardList,
  BarChart3,
  BookOpen,
  Settings,
  Sliders,
  Bell,
  Lock,
  Shield,
  Activity,
  ChevronDown,
  ChevronRight,
  Menu,
  X,
  LogOut,
  User,
  Bell as BellIcon,
  Moon,
  Sun,
  HelpCircle,
  Plus,
  Pencil,
  Ban,
  Check,
  Loader2,
} from "lucide-react";

export const icons = {
  home: Home,
  package: Package,
  box: Box,
  folder: Folder,
  "arrows-left-right": ArrowLeftRight,
  warehouse: Warehouse,
  "map-pin": MapPin,
  truck: Truck,
  cpu: Cpu,
  list: List,
  wrench: Wrench,
  car: Car,
  users: Users,
  "hard-hat": HardHat,
  "clipboard-list": ClipboardList,
  "bar-chart": BarChart3,
  "book-open": BookOpen,
  settings: Settings,
  sliders: Sliders,
  bell: BellIcon,
  lock: Lock,
  shield: Shield,
  activity: Activity,
  "chevron-down": ChevronDown,
  "chevron-right": ChevronRight,
  menu: Menu,
  x: X,
  "log-out": LogOut,
  user: User,
  moon: Moon,
  sun: Sun,
  help: HelpCircle,
  plus: Plus,
  pencil: Pencil,
  ban: Ban,
  check: Check,
  loader: Loader2,
};

export type IconName = keyof typeof icons;

interface IconProps {
  name: IconName;
  className?: string;
  size?: number;
}

export function Icon({ name, className = "", size = 20 }: IconProps) {
  const IconComponent = icons[name] || icons.home;
  return <IconComponent className={className} size={size} />;
}
