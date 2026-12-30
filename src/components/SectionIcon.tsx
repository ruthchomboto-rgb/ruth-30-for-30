import {
  Wallet,
  Heart,
  Briefcase,
  Plane,
  Sun,
  Sparkles,
  GraduationCap,
  Home,
  Sprout,
  Cake,
  BookOpen,
  Star,
  Music,
  Camera,
  Palette,
  Compass,
} from 'lucide-react';

interface SectionIconProps {
  name: string;
  className?: string;
}

export function SectionIcon({ name, className = 'w-4 h-4' }: SectionIconProps) {
  switch (name) {
    case 'wallet':
      return <Wallet className={className} />;
    case 'heart':
      return <Heart className={className} />;
    case 'briefcase':
      return <Briefcase className={className} />;
    case 'plane':
      return <Plane className={className} />;
    case 'sun':
      return <Sun className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'graduation-cap':
      return <GraduationCap className={className} />;
    case 'home':
      return <Home className={className} />;
    case 'sprout':
      return <Sprout className={className} />;
    case 'cake':
      return <Cake className={className} />;
    case 'book-open':
      return <BookOpen className={className} />;
    case 'star':
      return <Star className={className} />;
    case 'music':
      return <Music className={className} />;
    case 'camera':
      return <Camera className={className} />;
    case 'palette':
      return <Palette className={className} />;
    case 'compass':
    default:
      return <Compass className={className} />;
  }
}
