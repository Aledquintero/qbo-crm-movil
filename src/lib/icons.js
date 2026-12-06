import {
  Home,
  FolderKanban,
  Kanban,
  Users,
  Settings,
  Plus,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  Search,
  Phone,
  MessageCircle,
  Copy,
  Calendar,
  Clock,
  Check,
  CheckCircle2,
  Circle,
  Trash2,
  Edit3,
  Upload,
  Download,
  FileText,
  Image,
  Box,
  Layers,
  Bell,
  BellOff,
  Archive,
  LogOut,
  Sun,
  Moon,
  Shield,
  UserPlus,
  Printer,
  X,
  AlertCircle,
  SlidersHorizontal,
  ArrowRight,
  MoreHorizontal,
  Smartphone,
} from 'lucide';

const ICON_MAP = {
  home: Home,
  projects: FolderKanban,
  kanban: Kanban,
  contacts: Users,
  settings: Settings,
  plus: Plus,
  chevronLeft: ChevronLeft,
  chevronRight: ChevronRight,
  chevronUp: ChevronUp,
  chevronDown: ChevronDown,
  search: Search,
  phone: Phone,
  whatsapp: MessageCircle,
  copy: Copy,
  calendar: Calendar,
  clock: Clock,
  check: Check,
  checkCircle: CheckCircle2,
  circle: Circle,
  trash: Trash2,
  edit: Edit3,
  upload: Upload,
  download: Download,
  file: FileText,
  image: Image,
  box: Box,
  layers: Layers,
  bell: Bell,
  bellOff: BellOff,
  archive: Archive,
  logout: LogOut,
  sun: Sun,
  moon: Moon,
  shield: Shield,
  userPlus: UserPlus,
  printer: Printer,
  close: X,
  alert: AlertCircle,
  filter: SlidersHorizontal,
  arrowRight: ArrowRight,
  more: MoreHorizontal,
  smartphone: Smartphone,
};

function renderIconNode(node) {
  if (!node) return '';
  if (typeof node === 'string') return node;
  const [tag, attrs = {}, children = []] = node;
  const attrStr = Object.entries(attrs)
    .map(([k, v]) => `${k}="${String(v).replace(/"/g, '&quot;')}"`)
    .join(' ');
  const inner = Array.isArray(children) ? children.map(renderIconNode).join('') : '';
  return `<${tag}${attrStr ? ' ' + attrStr : ''}>${inner}</${tag}>`;
}

export function icon(name, size = '') {
  const def = ICON_MAP[name] || Circle;
  // Lucide v0.475 exports icon nodes as [tag, attrs, children] or SVG element descriptor
  let svg = '';
  if (Array.isArray(def)) {
    const childrenHtml = def
      .map(([tag, attrs]) => {
        const attrStr = Object.entries(attrs || {})
          .map(([k, v]) => `${k}="${String(v).replace(/"/g, '&quot;')}"`)
          .join(' ');
        return `<${tag} ${attrStr}></${tag}>`;
      })
      .join('');
    svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${childrenHtml}</svg>`;
  } else {
    svg = renderIconNode(def);
  }
  const cls = size ? `ic ${size}` : 'ic';
  return `<span class="${cls}" aria-hidden="true">${svg}</span>`;
}
