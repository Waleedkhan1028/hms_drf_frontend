import {
  Calendar,
  ClipboardList,
  FlaskConical,
  LayoutDashboard,
  MessageSquare,
  Pill,
  ShieldCheck,
  Stethoscope,
  Users,
} from 'lucide-react';
import type { NavItem } from '../routes/navItems';

export function NavIcon({
  name,
  size = 19,
}: {
  name: NavItem['iconName'];
  size?: number;
}) {
  switch (name) {
    case 'dashboard':
      return <LayoutDashboard size={size} />;
    case 'appointments':
      return <Calendar size={size} />;
    case 'patients':
      return <Users size={size} />;
    case 'doctors':
      return <Stethoscope size={size} />;
    case 'prescriptions':
      return <ClipboardList size={size} />;
    case 'pharmacy':
      return <Pill size={size} />;
    case 'lab':
      return <FlaskConical size={size} />;
    case 'chat':
      return <MessageSquare size={size} />;
    case 'staff':
      return <ShieldCheck size={size} />;
  }
}
