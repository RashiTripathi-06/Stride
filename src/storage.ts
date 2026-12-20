import type { PlannedActivity, LoggedActivity, UserProfile, TodoItem, MITItem } from './types';
import { format, subDays } from 'date-fns';

const K = {
  planned: 'dp_planned', logged: 'dp_logged', profile: 'dp_profile',
  todos: 'dp_todos', mits: 'dp_mits', theme: 'dp_theme',
};

const load = <T,>(key: string, fallback: T): T => {
  try { const d = localStorage.getItem(key); return d ? JSON.parse(d) : fallback; } catch { return fallback; }
};
const save = (key: string, val: unknown) => localStorage.setItem(key, JSON.stringify(val));

export const loadPlanned  = (): PlannedActivity[] => load(K.planned, []);
export const savePlanned  = (v: PlannedActivity[]) => save(K.planned, v);
export const loadLogged   = (): LoggedActivity[] => load(K.logged, []);
export const saveLogged   = (v: LoggedActivity[]) => save(K.logged, v);
export const loadProfile  = (): UserProfile | null => load(K.profile, null);
export const saveProfile  = (v: UserProfile) => save(K.profile, v);
export const loadTodos    = (): TodoItem[] => load(K.todos, []);
export const saveTodos    = (v: TodoItem[]) => save(K.todos, v);
export const loadMITs     = (): MITItem[] => load(K.mits, []);
export const saveMITs     = (v: MITItem[]) => save(K.mits, v);

export const loadTheme = (): 'dark' | 'light' => {
  const s = localStorage.getItem(K.theme);
  if (s === 'dark' || s === 'light') return s;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};
export const saveTheme = (v: 'dark' | 'light') => localStorage.setItem(K.theme, v);

export const exportAll = (): string => JSON.stringify({
  planned: loadPlanned(), logged: loadLogged(), profile: loadProfile(),
  todos: loadTodos(), mits: loadMITs(), at: new Date().toISOString(),
}, null, 2);

export const importAll = (json: string): boolean => {
  try {
    const d = JSON.parse(json);
    if (d.planned) savePlanned(d.planned);
    if (d.logged) saveLogged(d.logged);
    if (d.profile) saveProfile(d.profile);
    if (d.todos) saveTodos(d.todos);
    if (d.mits) saveMITs(d.mits);
    return true;
  } catch { return false; }
};

export const clearAll = () => Object.values(K).forEach(k => localStorage.removeItem(k));

export function streak(logged: LoggedActivity[]): number {
  let s = 0;
  for (let i = 0; i < 365; i++) {
    const d = format(subDays(new Date(), i), 'yyyy-MM-dd');
    if (logged.some(l => l.date === d)) s++; else if (i > 0) break;
  }
  return s;
}
