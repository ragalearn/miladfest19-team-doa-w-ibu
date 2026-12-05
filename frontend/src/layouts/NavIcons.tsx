import {
  Bookmark,
  BookOpen,
  Briefcase,
  Building2,
  CheckSquare,
  ClipboardList,
  Compass,
  FileClock,
  FolderTree,
  GitMerge,
  GraduationCap,
  History,
  Layers,
  LayoutDashboard,
  Link2,
  Map as MapIcon,
  MessageSquare,
  Sparkles,
  Upload,
  User,
  Users,
} from 'lucide-react'
import type { NavIconKey } from '@/config/navigation'

export function NavIcon({
  name,
  className = 'h-4 w-4 shrink-0',
}: {
  name: NavIconKey
  className?: string
}) {
  switch (name) {
    case 'layout-dashboard':
      return <LayoutDashboard className={className} aria-hidden="true" />
    case 'compass':
      return <Compass className={className} aria-hidden="true" />
    case 'sparkles':
      return <Sparkles className={className} aria-hidden="true" />
    case 'bookmark':
      return <Bookmark className={className} aria-hidden="true" />
    case 'history':
      return <History className={className} aria-hidden="true" />
    case 'user':
      return <User className={className} aria-hidden="true" />
    case 'message-square':
      return <MessageSquare className={className} aria-hidden="true" />
    case 'folder-tree':
      return <FolderTree className={className} aria-hidden="true" />
    case 'briefcase':
      return <Briefcase className={className} aria-hidden="true" />
    case 'layers':
      return <Layers className={className} aria-hidden="true" />
    case 'graduation-cap':
      return <GraduationCap className={className} aria-hidden="true" />
    case 'building-2':
      return <Building2 className={className} aria-hidden="true" />
    case 'git-merge':
      return <GitMerge className={className} aria-hidden="true" />
    case 'map':
      return <MapIcon className={className} aria-hidden="true" />
    case 'book-open':
      return <BookOpen className={className} aria-hidden="true" />
    case 'link-2':
      return <Link2 className={className} aria-hidden="true" />
    case 'check-square':
      return <CheckSquare className={className} aria-hidden="true" />
    case 'users':
      return <Users className={className} aria-hidden="true" />
    case 'clipboard-list':
      return <ClipboardList className={className} aria-hidden="true" />
    case 'upload':
      return <Upload className={className} aria-hidden="true" />
    case 'file-clock':
    default:
      return <FileClock className={className} aria-hidden="true" />
  }
}
