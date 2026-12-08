import type { CSSProperties } from 'react';
import type { TeamMember } from '../data/initialData';
import { PropertyImage } from './PropertyImage';
import { portraitSettings } from '../teamPortraitSettings';

export function TeamPortrait({ member, className = '' }: { member: TeamMember; className?: string }) {
  const { zoom, offsetX, offsetY } = portraitSettings(member);
  const style = { '--portrait-scale': zoom, '--portrait-x': `${offsetX}%`, '--portrait-y': `${offsetY}%` } as CSSProperties;
  return <PropertyImage src={member.photoUrl} alt={member.name} className={`team-portrait-image w-full h-full object-cover object-top ${className}`} style={style} />;
}
