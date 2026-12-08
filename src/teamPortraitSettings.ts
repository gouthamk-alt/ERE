import type { TeamMember } from './data/initialData';

export function portraitSettings(member: TeamMember) {
  return {
    zoom: member.photoZoom ?? 1,
    offsetX: member.photoOffsetX ?? 0,
    offsetY: member.photoOffsetY ?? 0,
  };
}
