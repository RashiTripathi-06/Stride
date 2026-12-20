export type TimeBlock = 'morning' | 'afternoon' | 'evening' | 'night';

export const TIME_BLOCKS: { id: TimeBlock; label: string; hours: string; accent: string; accentBg: string; accentBgDk: string }[] = [
  { id: 'morning',   label: 'Morning',   hours: '5 AM – 12 PM', accent: '#E67700', accentBg: '#FFF8F0', accentBgDk: '#2D1B06' },
  { id: 'afternoon', label: 'Afternoon', hours: '12 – 5 PM',    accent: '#2B8A3E', accentBg: '#F0FFF4', accentBgDk: '#0B2417' },
  { id: 'evening',   label: 'Evening',   hours: '5 – 9 PM',     accent: '#5C7CFA', accentBg: '#F0F3FF', accentBgDk: '#131933' },
  { id: 'night',     label: 'Night',     hours: '9 PM +',       accent: '#7048E8', accentBg: '#F3F0FF', accentBgDk: '#1A1035' },
];

export function getCurrentBlock(): TimeBlock {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return 'morning';
  if (h >= 12 && h < 17) return 'afternoon';
  if (h >= 17 && h < 21) return 'evening';
  return 'night';
}

export function getBlockInfo(block: TimeBlock) {
  return TIME_BLOCKS.find(b => b.id === block)!;
}

export interface ActivityMode {
  id: string;
  label: string;
  color: string;
  bg: string;
  bgDark: string;
}

export const MODES: ActivityMode[] = [
  { id: 'deep-work', label: 'Deep Work',   color: '#5C6BC0', bg: '#E8EAF6', bgDark: '#1A237E' },
  { id: 'tasks',     label: 'Tasks',       color: '#0097A7', bg: '#E0F7FA', bgDark: '#004D5A' },
  { id: 'meeting',   label: 'Meeting',     color: '#F9A825', bg: '#FFFDE7', bgDark: '#4A3600' },
  { id: 'learning',  label: 'Learning',    color: '#7B1FA2', bg: '#F3E5F5', bgDark: '#3A0E4D' },
  { id: 'exercise',  label: 'Exercise',    color: '#2E7D32', bg: '#E8F5E9', bgDark: '#133517' },
  { id: 'break',     label: 'Break',       color: '#00838F', bg: '#E0F2F1', bgDark: '#003D42' },
  { id: 'comms',     label: 'Comms',       color: '#78909C', bg: '#ECEFF1', bgDark: '#263238' },
  { id: 'creative',  label: 'Creative',    color: '#C2185B', bg: '#FCE4EC', bgDark: '#4A0E24' },
  { id: 'personal',  label: 'Personal',    color: '#E64A19', bg: '#FBE9E7', bgDark: '#4E1A09' },
  { id: 'wasted',    label: 'Wasted',      color: '#C62828', bg: '#FFEBEE', bgDark: '#4A0F0F' },
];

export const getMode = (id: string): ActivityMode =>
  MODES.find(m => m.id === id) || MODES[0];

export interface PlannedActivity { id: string; date: string; block: TimeBlock; modeId: string; title: string; }
export interface LoggedActivity  { id: string; date: string; block: TimeBlock; modeId: string; title: string; duration: number; }
export interface TodoItem        { id: string; text: string; done: boolean; date: string; }
export interface MITItem         { id: string; text: string; done: boolean; date: string; }
export interface UserProfile     { name: string; }
