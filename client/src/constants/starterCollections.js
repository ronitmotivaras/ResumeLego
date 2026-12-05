import {
  Wrench,
  FolderGit2,
  Briefcase,
  GraduationCap,
  AlignLeft,
  Award,
  Trophy,
  IdCard,
  Folder,
  FilePlus,
} from 'lucide-react';

export const STARTER_META = {
  header: {
    name: 'Header',
    defaultHeading: '',
    icon: IdCard,
    bg: 'bg-sky-50',
    text: 'text-sky-600',
  },
  skills: {
    name: 'Skills',
    defaultHeading: 'Technical skills',
    icon: Wrench,
    bg: 'bg-teal-50',
    text: 'text-teal-600',
  },
  projects: {
    name: 'Projects',
    defaultHeading: 'Projects',
    icon: FolderGit2,
    bg: 'bg-orange-50',
    text: 'text-orange-600',
  },
  experience: {
    name: 'Experience',
    defaultHeading: 'Experience',
    icon: Briefcase,
    bg: 'bg-pink-50',
    text: 'text-pink-600',
  },
  education: {
    name: 'Education',
    defaultHeading: 'Education',
    icon: GraduationCap,
    bg: 'bg-blue-50',
    text: 'text-blue-600',
  },
  summary: {
    name: 'Summary',
    defaultHeading: 'Summary',
    icon: AlignLeft,
    bg: 'bg-purple-50',
    text: 'text-purple-600',
  },
  certifications: {
    name: 'Certifications',
    defaultHeading: 'Certifications',
    icon: Award,
    bg: 'bg-purple-50',
    text: 'text-purple-600',
  },
  achievements: {
    name: 'Achievements',
    defaultHeading: 'Achievements',
    icon: Trophy,
    bg: 'bg-teal-50',
    text: 'text-teal-600',
  },
  collection: {
    name: 'Collection',
    defaultHeading: 'Collection',
    icon: Folder,
    bg: 'bg-slate-100',
    text: 'text-slate-600',
  },
  custom: {
    name: 'Custom section',
    defaultHeading: 'Custom section',
    icon: FilePlus,
    bg: 'bg-slate-100',
    text: 'text-slate-600',
  },
};

export function formatCount(n, singular = 'item', plural = `${singular}s`) {
  if (!n || n <= 0) return 'Nothing added yet';
  return n === 1 ? `1 ${singular}` : `${n} ${plural}`;
}
