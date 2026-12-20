import { useState, useEffect, useMemo, useRef } from 'react';
import { format, subDays } from 'date-fns';
import type { TimeBlock, PlannedActivity, LoggedActivity, MITItem, TodoItem } from './types';
import { MODES, getMode, TIME_BLOCKS, getCurrentBlock, getBlockInfo } from './types';
import * as S from './storage';

const fmtMin = (m: number) => { if (!m) return '0m'; if (m < 60) return `${m}m`; const h = Math.floor(m/60), r = m%60; return r ? `${h}h ${r}m` : `${h}h`; };

export default function App() {
  const [theme, setTheme] = useState<'dark'|'light'>(() => S.loadTheme());
  const dk = theme === 'dark';
  const [profile, setProfile] = useState(() => S.loadProfile());
  const [planned, setPlanned] = useState(() => S.loadPlanned());
  const [logged, setLogged] = useState(() => S.loadLogged());
  const [todos, setTodos] = useState(() => S.loadTodos());
  const [mits, setMITs] = useState(() => S.loadMITs());
  const [tab, setTab] = useState<'today'|'compare'|'history'|'settings'>('today');
  const [modal, setModal] = useState<{type:'plan'|'log'; block:TimeBlock}|null>(null);
  const [selDate, setSelDate] = useState(format(new Date(),'yyyy-MM-dd'));
  const [tSec, setTSec] = useState(25*60);
  const [tOn, setTOn] = useState(false);
  const [tLabel, setTLabel] = useState('Focus session');

  const today = format(new Date(),'yyyy-MM-dd');

  useEffect(() => { S.savePlanned(planned); }, [planned]);
  useEffect(() => { S.saveLogged(logged); }, [logged]);
  useEffect(() => { if (profile) S.saveProfile(profile); }, [profile]);
  useEffect(() => { S.saveTodos(todos); }, [todos]);
  useEffect(() => { S.saveMITs(mits); }, [mits]);
  useEffect(() => { S.saveTheme(theme); }, [theme]);

  useEffect(() => { if (!tOn || tSec <= 0) return; const i = setInterval(() => setTSec(s => s-1), 1000); return () => clearInterval(i); }, [tOn, tSec]);
  useEffect(() => {
    if (tSec === 0 && tOn) {
      setTOn(false);
      try { new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdH2Onp+fm5eSj42OkJOVlZKOiYWDhIiLjY2Lh4J9eXZ2eX6DipGXnKCjoKGgn52bmpqbnJybmpiVkY2JhoOBf39/gIOHi4+Tk5OSkI2KiIaFhYWGh4mLjY+QkZGQj42LiYiHh4eHiImKi4yNjY2MjIuKiYmIiIiIiImJiouMjIyMi4uKiomJiIiIiImJiYqKi4uLi4qKiomJiYmJiYmJiYqKioqKioqKiomJiYmJiYmJiYmKioqKioqKiomJiYmJiYk=').play(); } catch {}
      if ('Notification' in window && Notification.permission === 'granted') new Notification('Timer done', { body: tLabel });
    }
  }, [tSec, tOn, tLabel]);
  useEffect(() => { if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission(); }, []);

  const stk = useMemo(() => S.streak(logged), [logged]);
  const tPlanned = useMemo(() => planned.filter(p => p.date === today), [planned, today]);
  const tLogged  = useMemo(() => logged.filter(l => l.date === today), [logged, today]);
  const tMITs    = useMemo(() => mits.filter(m => m.date === today), [mits, today]);
  const tTodos   = useMemo(() => todos.filter(t => t.date === today), [todos, today]);
  const stats    = useMemo(() => ({
    deep: tLogged.filter(l => l.modeId === 'deep-work').reduce((s,l) => s+l.duration, 0),
    total: tLogged.reduce((s,l) => s+l.duration, 0),
    waste: tLogged.filter(l => l.modeId === 'wasted').reduce((s,l) => s+l.duration, 0),
  }), [tLogged]);

  const bg   = dk ? '#0D1017' : '#F7F8FA';
  const card = dk ? '#161B26' : '#FFFFFF';
  const card2= dk ? '#1E2433' : '#F3F4F6';
  const bdr  = dk ? '#232B3D' : '#E5E7EB';
  const sub  = dk ? '#6B7280' : '#9CA3AF';
  const muted= dk ? '#9CA3AF' : '#6B7280';
  const inp  = dk ? '#1E2433' : '#F3F4F6';
  const inpBdr = dk ? '#232B3D' : '#E5E7EB';

  if (!profile) return (
    <div className="min-h-screen flex items-center justify-center p-6" style={{ background: bg, color: dk ? '#F3F4F6' : '#111827' }}>
      <SetupCard dk={dk} card={card} bdr={bdr} sub={sub} inp={inp} inpBdr={inpBdr} onDone={(n: string) => setProfile({ name: n })} />
    </div>
  );

  const navItems = [
    { id: 'today' as const, label: 'Today', path: 'M4 6h16M4 10h16M4 14h10M4 18h6' },
    { id: 'compare' as const, label: 'Compare', path: 'M3 3v18h18M9 17V9m4 8V5m4 12v-4' },
    { id: 'history' as const, label: 'History', path: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z' },
    { id: 'settings' as const, label: 'Settings', path: 'M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4' },
  ];

  return (
    <div className="min-h-screen" style={{ background: bg, color: dk ? '#E5E7EB' : '#1F2937' }}>
      {/* ─── HEADER ───────────────────────────────────────── */}
      <header className="sticky top-0 z-30 border-b" style={{ background: card, borderColor: bdr }}>
        <div className="max-w-4xl mx-auto px-6 h-[52px] flex items-center justify-between">
          <span className="text-[13px] font-semibold tracking-[.04em]" style={{ color: dk ? '#E5E7EB' : '#374151' }}>DAILY PLANNER</span>
          <div className="flex items-center gap-3">
            {stk > 0 && <span className="text-[11px] font-medium px-2 py-0.5 rounded-md" style={{ background: dk ? '#2D1B06' : '#FFF7ED', color: '#D97706' }}>{stk} day streak</span>}
            <button onClick={() => setTheme(t => t==='dark'?'light':'dark')} className="w-7 h-7 rounded-md flex items-center justify-center transition-colors" style={{ color: muted }}
              onMouseEnter={e => (e.currentTarget.style.background = dk ? '#1E2433' : '#F3F4F6')} onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
              {dk ? <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><circle cx="12" cy="12" r="5" strokeWidth={2}/><path strokeWidth={2} d="M12 1v2m0 18v2M4.22 4.22l1.42 1.42m12.72 12.72l1.42 1.42M1 12h2m18 0h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>
                   : <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"/></svg>}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-6 pb-24">
        {/* Greeting */}
        <div className="mb-6">
          <p className="text-[11px] font-medium tracking-wide uppercase" style={{ color: sub }}>{format(new Date(), 'EEEE, MMMM d, yyyy')}</p>
          <h1 className="text-xl font-semibold mt-0.5" style={{ color: dk ? '#F9FAFB' : '#111827' }}>
            {new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 17 ? 'Good afternoon' : 'Good evening'}, {profile.name.split(' ')[0]}
          </h1>
        </div>

        {tab === 'today' && <>
          {/* ─── ROW 1: Priorities + Tasks ─────────── */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div className="rounded-xl border overflow-hidden" style={{ background: card, borderColor: bdr }}>
              <div className="px-4 py-2.5 flex items-center justify-between border-b" style={{ borderColor: bdr, background: dk ? '#1A1510' : '#FFFBF5' }}>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full" style={{ background: '#D97706' }} />
                  <span className="text-[12px] font-semibold" style={{ color: '#D97706' }}>Priorities</span>
                </div>
                <span className="text-[11px]" style={{ color: sub }}>{tMITs.filter(m=>m.done).length}/{tMITs.length}</span>
              </div>
              <div className="p-4">
                <MITSection dk={dk} items={tMITs} card2={card2} sub={sub} inp={inp} inpBdr={inpBdr}
                  onAdd={(t: string) => setMITs(m => [...m, {id:`m${Date.now()}`,text:t,done:false,date:today}])}
                  onToggle={(id: string) => setMITs(m => m.map(x => x.id===id ? {...x,done:!x.done} : x))}
                  onRemove={(id: string) => setMITs(m => m.filter(x => x.id!==id))} />
              </div>
            </div>

            <div className="rounded-xl border overflow-hidden" style={{ background: card, borderColor: bdr }}>
              <div className="px-4 py-2.5 flex items-center justify-between border-b" style={{ borderColor: bdr, background: dk ? '#0F1A14' : '#F0FDF4' }}>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full" style={{ background: '#16A34A' }} />
                  <span className="text-[12px] font-semibold" style={{ color: '#16A34A' }}>Tasks</span>
                </div>
                <span className="text-[11px]" style={{ color: sub }}>{tTodos.filter(t=>t.done).length}/{tTodos.length}</span>
              </div>
              <div className="p-4">
                <TodoSection dk={dk} items={tTodos} card2={card2} sub={sub} inp={inp} inpBdr={inpBdr}
                  onAdd={(t: string) => setTodos(v => [...v, {id:`t${Date.now()}`,text:t,done:false,date:today}])}
                  onToggle={(id: string) => setTodos(v => v.map(x => x.id===id ? {...x,done:!x.done} : x))}
                  onRemove={(id: string) => setTodos(v => v.filter(x => x.id!==id))} />
              </div>
            </div>
          </div>

          {/* ─── ROW 2: Timer + Stats ─────────────── */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-4">
            <div className="md:col-span-3 rounded-xl border overflow-hidden" style={{ background: card, borderColor: bdr }}>
              <div className="px-4 py-2.5 flex items-center gap-2 border-b" style={{ borderColor: bdr, background: dk ? '#140F1A' : '#F5F3FF' }}>
                <span className="w-2 h-2 rounded-full" style={{ background: '#7C3AED' }} />
                <span className="text-[12px] font-semibold" style={{ color: '#7C3AED' }}>Focus Timer</span>
              </div>
              <div className="p-4">
                <TimerSection dk={dk} card2={card2} sub={sub} muted={muted} inp={inp} inpBdr={inpBdr} sec={tSec} on={tOn} label={tLabel} setSec={setTSec} setOn={setTOn} setLabel={setTLabel} />
              </div>
            </div>

            <div className="md:col-span-2 rounded-xl border overflow-hidden" style={{ background: card, borderColor: bdr }}>
              <div className="px-4 py-2.5 border-b" style={{ borderColor: bdr }}>
                <span className="text-[12px] font-semibold" style={{ color: dk ? '#D1D5DB' : '#374151' }}>Today's Summary</span>
              </div>
              <div className="p-4 grid grid-cols-1 gap-3">
                <div className="flex items-center justify-between p-2.5 rounded-lg" style={{ background: dk ? '#1A1B3A' : '#EEF2FF' }}>
                  <span className="text-[11px]" style={{ color: '#6366F1' }}>Deep work</span>
                  <span className="text-[14px] font-semibold" style={{ color: '#6366F1' }}>{fmtMin(stats.deep)}</span>
                </div>
                <div className="flex items-center justify-between p-2.5 rounded-lg" style={{ background: card2 }}>
                  <span className="text-[11px]" style={{ color: muted }}>Total tracked</span>
                  <span className="text-[14px] font-semibold">{fmtMin(stats.total)}</span>
                </div>
                <div className="flex items-center justify-between p-2.5 rounded-lg" style={{ background: dk ? '#2A1215' : '#FEF2F2' }}>
                  <span className="text-[11px]" style={{ color: '#DC2626' }}>Wasted</span>
                  <span className="text-[14px] font-semibold" style={{ color: '#DC2626' }}>{fmtMin(stats.waste)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* ─── ROW 3: Schedule ──────────────────── */}
          <div className="rounded-xl border overflow-hidden" style={{ background: card, borderColor: bdr }}>
            <div className="px-4 py-2.5 flex items-center justify-between border-b" style={{ borderColor: bdr }}>
              <span className="text-[12px] font-semibold" style={{ color: dk ? '#D1D5DB' : '#374151' }}>Schedule</span>
              <span className="text-[11px]" style={{ color: sub }}>{fmtMin(stats.total)} logged</span>
            </div>
            <div className="p-4">
              <BlocksSection dk={dk} bdr={bdr} sub={sub} muted={muted} card2={card2} planned={tPlanned} logged={tLogged} currentBlock={getCurrentBlock()}
                onPlan={(b: TimeBlock) => setModal({type:'plan',block:b})}
                onLog={(b: TimeBlock) => setModal({type:'log',block:b})}
                removePlanned={(id: string) => setPlanned(p => p.filter(x => x.id!==id))}
                removeLogged={(id: string) => setLogged(l => l.filter(x => x.id!==id))} />
            </div>
          </div>
        </>}

        {tab === 'compare' && <ComparePage dk={dk} card={card} card2={card2} bdr={bdr} sub={sub} muted={muted} planned={planned} logged={logged} selDate={selDate} setSelDate={setSelDate} />}
        {tab === 'history' && <HistoryPage dk={dk} card={card} card2={card2} bdr={bdr} sub={sub} muted={muted} logged={logged} stk={stk} />}
        {tab === 'settings' && <SettingsPage dk={dk} card={card} bdr={bdr} sub={sub} muted={muted} inp={inp} inpBdr={inpBdr}
          profile={profile} setProfile={setProfile}
          onExport={() => { const b = new Blob([S.exportAll()],{type:'application/json'}); const a = document.createElement('a'); a.href=URL.createObjectURL(b); a.download=`planner-${today}.json`; a.click(); }}
          onImport={(j: string) => { if(S.importAll(j)){setPlanned(S.loadPlanned());setLogged(S.loadLogged());setTodos(S.loadTodos());setMITs(S.loadMITs());setProfile(S.loadProfile());alert('Imported.');}}}
          onClear={() => { if(confirm('Delete all data?')){S.clearAll();window.location.reload();}}} />}
      </main>

      {/* ─── BOTTOM NAV ──────────────────────────────── */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 border-t" style={{ background: card, borderColor: bdr }}>
        <div className="max-w-4xl mx-auto flex">
          {navItems.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} className="flex-1 flex flex-col items-center py-2.5 transition-colors"
              style={{ color: tab === t.id ? '#6366F1' : muted }}>
              <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d={t.path}/></svg>
              <span className="text-[10px] font-medium mt-0.5">{t.label}</span>
            </button>
          ))}
        </div>
      </nav>

      {modal && <EntryModal dk={dk} card={card} bdr={bdr} sub={sub} muted={muted} inp={inp} inpBdr={inpBdr} card2={card2}
        type={modal.type} block={modal.block} onClose={() => setModal(null)}
        onSavePlan={(modeId: string, title: string) => { setPlanned(p => [...p,{id:`p${Date.now()}`,date:today,block:modal.block,modeId,title}]); setModal(null); }}
        onSaveLog={(modeId: string, title: string, dur: number) => { setLogged(l => [...l,{id:`l${Date.now()}`,date:today,block:modal.block,modeId,title,duration:dur}]); setModal(null); }} />}
    </div>
  );
}

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   SETUP
   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */

function SetupCard({ dk, card, bdr, sub, inp, inpBdr, onDone }: any) {
  const [name, setName] = useState('');
  return (
    <div className="rounded-xl border p-8 max-w-sm w-full shadow-lg" style={{ background: card, borderColor: bdr }}>
      <p className="text-[13px] font-semibold tracking-[.04em] mb-1" style={{ color: dk ? '#E5E7EB' : '#374151' }}>DAILY PLANNER</p>
      <p className="text-[13px] mb-6" style={{ color: sub }}>Enter your name to get started.</p>
      <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="Your name"
        className="w-full px-3 py-2.5 rounded-lg border text-sm outline-none focus:ring-2 focus:ring-indigo-500 mb-4"
        style={{ background: inp, borderColor: inpBdr }} autoFocus />
      <button onClick={() => name.trim() && onDone(name.trim())} disabled={!name.trim()}
        className="w-full py-2.5 bg-indigo-600 text-white text-[13px] font-medium rounded-lg disabled:opacity-40 hover:bg-indigo-700 transition-colors">
        Get started
      </button>
    </div>
  );
}

/* ━━━ MITs ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */

function MITSection({ dk, items, card2, sub, inp, inpBdr, onAdd, onToggle, onRemove }: any) {
  const [text, setText] = useState('');
  return (
    <div>
      <div className="space-y-1.5 mb-3">
        {items.map((m: MITItem) => (
          <div key={m.id} className="flex items-center gap-3 px-3 py-2.5 rounded-lg group" style={{ background: card2 }}>
            <button onClick={() => onToggle(m.id)}
              className="w-[18px] h-[18px] rounded flex items-center justify-center flex-shrink-0 border-[1.5px] transition-colors"
              style={{ background: m.done ? '#D97706' : 'transparent', borderColor: m.done ? '#D97706' : dk ? '#4B5563' : '#D1D5DB' }}>
              {m.done && <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7"/></svg>}
            </button>
            <span className={`flex-1 text-[13px] ${m.done ? 'line-through opacity-40' : ''}`}>{m.text}</span>
            <button onClick={() => onRemove(m.id)} className="opacity-0 group-hover:opacity-60 transition-opacity" style={{ color: sub }}>
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/></svg>
            </button>
          </div>
        ))}
        {items.length === 0 && <p className="text-[11px]" style={{ color: sub }}>Your top 3 for today</p>}
      </div>
      {items.length < 3 && (
        <form onSubmit={e => { e.preventDefault(); if(text.trim()){onAdd(text.trim());setText('');}}} className="flex gap-2">
          <input type="text" value={text} onChange={e => setText(e.target.value)} placeholder="Add priority..."
            className="flex-1 px-3 py-2 rounded-lg border text-[12px] outline-none focus:ring-1 focus:ring-amber-500"
            style={{ background: inp, borderColor: inpBdr }} />
          <button type="submit" className="px-3 py-2 text-white text-[12px] font-medium rounded-lg transition-colors" style={{ background: '#D97706' }}>Add</button>
        </form>
      )}
    </div>
  );
}

/* ━━━ TODOS ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */

function TodoSection({ dk, items, card2, sub, inp, inpBdr, onAdd, onToggle, onRemove }: any) {
  const [text, setText] = useState('');
  return (
    <div>
      <div className="space-y-1 mb-3">
        {items.map((t: TodoItem) => (
          <div key={t.id} className="flex items-center gap-2.5 px-3 py-2 rounded-lg group" style={{ background: card2 }}>
            <button onClick={() => onToggle(t.id)}
              className="w-4 h-4 rounded-sm border-[1.5px] flex items-center justify-center flex-shrink-0 transition-colors"
              style={{ background: t.done ? '#16A34A' : 'transparent', borderColor: t.done ? '#16A34A' : dk ? '#4B5563' : '#D1D5DB' }}>
              {t.done && <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7"/></svg>}
            </button>
            <span className={`flex-1 text-[12px] ${t.done ? 'line-through opacity-40' : ''}`}>{t.text}</span>
            <button onClick={() => onRemove(t.id)} className="opacity-0 group-hover:opacity-60 transition-opacity" style={{ color: sub }}>
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/></svg>
            </button>
          </div>
        ))}
        {items.length === 0 && <p className="text-[11px]" style={{ color: sub }}>No tasks yet</p>}
      </div>
      <form onSubmit={e => { e.preventDefault(); if(text.trim()){onAdd(text.trim());setText('');}}} className="flex gap-2">
        <input type="text" value={text} onChange={e => setText(e.target.value)} placeholder="Add task..."
          className="flex-1 px-3 py-2 rounded-lg border text-[12px] outline-none focus:ring-1 focus:ring-emerald-500"
          style={{ background: inp, borderColor: inpBdr }} />
        <button type="submit" className="px-3 py-2 text-white text-[12px] font-medium rounded-lg transition-colors" style={{ background: '#16A34A' }}>Add</button>
      </form>
    </div>
  );
}

/* ━━━ TIMER ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */

function TimerSection({ dk, card2, sub, muted, inp, inpBdr, sec, on, label, setSec, setOn, setLabel }: any) {
  const m = Math.floor(sec/60), s = sec%60;
  return (
    <div className="flex items-center gap-6">
      <div className="flex-1">
        <p className="text-[38px] font-mono font-semibold tracking-tight leading-none" style={{ color: on ? '#7C3AED' : undefined }}>
          {String(m).padStart(2,'0')}<span style={{ color: on ? '#7C3AED' : muted }}>:</span>{String(s).padStart(2,'0')}
        </p>
        <input type="text" value={label} onChange={e => setLabel(e.target.value)} placeholder="What are you focusing on?"
          className="mt-2 w-full px-2.5 py-1.5 rounded-md text-[11px] border outline-none" style={{ background: inp, borderColor: inpBdr }} />
        <div className="flex gap-1.5 mt-2">
          {[15,25,45,60].map(v => (
            <button key={v} onClick={() => {setOn(false);setSec(v*60);}}
              className="flex-1 py-1.5 rounded-md text-[11px] font-medium transition-colors"
              style={{ background: sec===v*60 && !on ? '#7C3AED' : card2, color: sec===v*60 && !on ? 'white' : muted }}>
              {v}m
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-2 items-center">
        <button onClick={() => setOn((v: boolean) => !v)}
          className="w-14 h-14 rounded-full flex items-center justify-center text-white shadow-md transition-colors"
          style={{ background: on ? '#DC2626' : '#7C3AED' }}>
          {on ? <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>
               : <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>}
        </button>
        <button onClick={() => {setOn(false);setSec(25*60);}} className="text-[10px] px-2 py-1 rounded-md transition-colors" style={{ color: muted }}>Reset</button>
      </div>
    </div>
  );
}

/* ━━━ BLOCKS ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */

function BlocksSection({ dk, bdr, sub, muted, card2, planned, logged, currentBlock, onPlan, onLog, removePlanned, removeLogged }: any) {
  return (
    <div className="space-y-2.5">
      {TIME_BLOCKS.map(block => {
        const bp = planned.filter((p: PlannedActivity) => p.block === block.id);
        const bl = logged.filter((l: LoggedActivity) => l.block === block.id);
        const cur = block.id === currentBlock;
        return (
          <div key={block.id} className="rounded-lg border overflow-hidden" style={{ borderColor: cur ? block.accent + '60' : bdr }}>
            <div className="px-3 py-2 flex items-center justify-between" style={{ background: dk ? block.accentBgDk : block.accentBg }}>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full" style={{ background: block.accent }} />
                <span className="text-[12px] font-semibold" style={{ color: block.accent }}>{block.label}</span>
                <span className="text-[10px]" style={{ color: sub }}>{block.hours}</span>
                {cur && <span className="text-[9px] font-medium px-1.5 py-0.5 rounded" style={{ background: block.accent + '20', color: block.accent }}>NOW</span>}
              </div>
              <div className="flex gap-1.5">
                <button onClick={() => onPlan(block.id)} className="text-[10px] font-medium px-2 py-1 rounded-md transition-colors" style={{ color: muted, background: dk ? '#161B26' : 'white' }}>Plan</button>
                <button onClick={() => onLog(block.id)} className="text-[10px] font-medium px-2 py-1 rounded-md text-white transition-colors" style={{ background: block.accent }}>Log</button>
              </div>
            </div>
            {(bp.length > 0 || bl.length > 0) && (
              <div className="px-3 py-2.5 grid grid-cols-2 gap-4 border-t" style={{ borderColor: bdr }}>
                <div>
                  <p className="text-[9px] font-semibold uppercase tracking-wider mb-1" style={{ color: sub }}>Planned</p>
                  {bp.length === 0 ? <p className="text-[11px]" style={{ color: sub }}>—</p> : bp.map((p: PlannedActivity) => (
                    <div key={p.id} className="flex items-center gap-1.5 py-0.5 group">
                      <span className="w-[5px] h-[5px] rounded-full flex-shrink-0" style={{ background: getMode(p.modeId).color }} />
                      <span className="text-[11px] flex-1 truncate">{p.title}</span>
                      <button onClick={() => removePlanned(p.id)} className="opacity-0 group-hover:opacity-60" style={{ color: sub }}>
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/></svg>
                      </button>
                    </div>
                  ))}
                </div>
                <div>
                  <p className="text-[9px] font-semibold uppercase tracking-wider mb-1" style={{ color: sub }}>Actual</p>
                  {bl.length === 0 ? <p className="text-[11px]" style={{ color: sub }}>—</p> : bl.map((l: LoggedActivity) => (
                    <div key={l.id} className="flex items-center gap-1.5 py-0.5 group">
                      <span className="w-[5px] h-[5px] rounded-full flex-shrink-0" style={{ background: getMode(l.modeId).color }} />
                      <span className="text-[11px] flex-1 truncate">{l.title}</span>
                      <span className="text-[10px]" style={{ color: sub }}>{l.duration}m</span>
                      <button onClick={() => removeLogged(l.id)} className="opacity-0 group-hover:opacity-60" style={{ color: sub }}>
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/></svg>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ━━━ ENTRY MODAL ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */

function EntryModal({ dk, card, bdr, sub, muted, inp, inpBdr, card2, type, block, onClose, onSavePlan, onSaveLog }: any) {
  const [sel, setSel] = useState('');
  const [title, setTitle] = useState('');
  const [dur, setDur] = useState(30);
  const info = getBlockInfo(block);
  const isLog = type === 'log';

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative rounded-t-xl sm:rounded-xl w-full sm:max-w-md border-t sm:border max-h-[85vh] overflow-y-auto shadow-xl"
        style={{ background: card, borderColor: bdr }}>
        <div className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-[14px] font-semibold">{isLog ? 'Log what happened' : 'Plan ahead'}</h3>
              <p className="text-[11px]" style={{ color: sub }}>{info.label} · {info.hours}</p>
            </div>
            <button onClick={onClose} className="w-7 h-7 rounded-md flex items-center justify-center" style={{ color: muted }}>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/></svg>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5 mb-4">
            {MODES.filter(m => isLog || m.id !== 'wasted').map(mode => (
              <button key={mode.id} onClick={() => { setSel(mode.id); if(!title) setTitle(mode.label); }}
                className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-[12px] font-medium transition-all border"
                style={{ background: dk ? mode.bgDark : mode.bg, borderColor: sel===mode.id ? mode.color : 'transparent', color: mode.color }}>
                <span className="w-[6px] h-[6px] rounded-full" style={{ background: mode.color }} />
                {mode.label}
              </button>
            ))}
          </div>

          {sel && <>
            <input type="text" value={title} onChange={e => setTitle(e.target.value)} placeholder="What specifically?"
              className="w-full px-3 py-2.5 rounded-lg border text-[12px] outline-none mb-3 focus:ring-1 focus:ring-indigo-500"
              style={{ background: inp, borderColor: inpBdr }} />
            {isLog && (
              <div className="mb-4">
                <p className="text-[11px] font-medium mb-2" style={{ color: muted }}>How long?</p>
                <div className="flex gap-1.5 mb-2">
                  {[15,30,45,60,90,120].map(v => (
                    <button key={v} onClick={() => setDur(v)}
                      className="flex-1 py-1.5 rounded-lg text-[11px] font-medium transition-colors"
                      style={{ background: dur===v ? getMode(sel).color : card2, color: dur===v ? 'white' : muted }}>
                      {v>=60?`${v/60}h`:`${v}m`}
                    </button>
                  ))}
                </div>
                <input type="range" min="5" max="180" step="5" value={dur} onChange={e => setDur(Number(e.target.value))} className="w-full" />
                <p className="text-center text-[13px] font-semibold mt-1">{fmtMin(dur)}</p>
              </div>
            )}
            <button onClick={() => isLog ? onSaveLog(sel,title,dur) : onSavePlan(sel,title)}
              className="w-full py-2.5 text-white text-[13px] font-medium rounded-lg transition-colors"
              style={{ background: isLog ? info.accent : '#6366F1' }}>
              {isLog ? 'Log activity' : 'Add to plan'}
            </button>
          </>}
        </div>
      </div>
    </div>
  );
}

/* ━━━ COMPARE PAGE ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */

function ComparePage({ dk, card, card2, bdr, sub, muted, planned, logged, selDate, setSelDate }: any) {
  const dp = planned.filter((p: PlannedActivity) => p.date===selDate);
  const dl = logged.filter((l: LoggedActivity) => l.date===selDate);
  const byMode: Record<string,number> = {};
  dl.forEach((l: LoggedActivity) => { byMode[l.modeId]=(byMode[l.modeId]||0)+l.duration; });
  const total = dl.reduce((s: number, l: LoggedActivity) => s+l.duration, 0);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border p-4" style={{ background: card, borderColor: bdr }}>
        <div className="flex items-center justify-between">
          <button onClick={() => setSelDate(format(subDays(new Date(selDate),1),'yyyy-MM-dd'))}
            className="w-8 h-8 rounded-md flex items-center justify-center" style={{ color: muted }}>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7"/></svg>
          </button>
          <div className="text-center">
            <p className="text-[13px] font-semibold">{format(new Date(selDate),'EEEE')}</p>
            <p className="text-[11px]" style={{ color: sub }}>{format(new Date(selDate),'MMMM d, yyyy')}</p>
          </div>
          <button onClick={() => { const n=format(new Date(new Date(selDate).getTime()+86400000),'yyyy-MM-dd'); if(n<=format(new Date(),'yyyy-MM-dd'))setSelDate(n); }}
            className="w-8 h-8 rounded-md flex items-center justify-center" style={{ color: muted }}>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7"/></svg>
          </button>
        </div>
      </div>
      {TIME_BLOCKS.map(block => {
        const bp=dp.filter((p: PlannedActivity)=>p.block===block.id);
        const bl=dl.filter((l: LoggedActivity)=>l.block===block.id);
        if(!bp.length&&!bl.length) return null;
        return (
          <div key={block.id} className="rounded-xl border p-4" style={{ background: card, borderColor: bdr }}>
            <div className="flex items-center gap-2 mb-3">
              <span className="w-2 h-2 rounded-full" style={{ background: block.accent }} />
              <span className="text-[13px] font-semibold" style={{ color: block.accent }}>{block.label}</span>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div><p className="text-[9px] font-semibold uppercase mb-1" style={{color:sub}}>Planned</p>{bp.length?bp.map((p: PlannedActivity)=>(
                <div key={p.id} className="flex items-center gap-1.5 py-0.5"><span className="w-[5px] h-[5px] rounded-full" style={{background:getMode(p.modeId).color}}/><span className="text-[11px]">{p.title}</span></div>
              )):<p className="text-[11px]" style={{color:sub}}>—</p>}</div>
              <div><p className="text-[9px] font-semibold uppercase mb-1" style={{color:sub}}>Actual</p>{bl.length?bl.map((l: LoggedActivity)=>(
                <div key={l.id} className="flex items-center gap-1.5 py-0.5"><span className="w-[5px] h-[5px] rounded-full" style={{background:getMode(l.modeId).color}}/><span className="text-[11px] flex-1">{l.title}</span><span className="text-[10px]" style={{color:sub}}>{l.duration}m</span></div>
              )):<p className="text-[11px]" style={{color:sub}}>—</p>}</div>
            </div>
          </div>
        );
      })}
      <div className="rounded-xl border p-4" style={{background:card,borderColor:bdr}}>
        <p className="text-[13px] font-semibold mb-3">Time Breakdown</p>
        {total===0?<p className="text-[12px]" style={{color:sub}}>No data</p>:(
          <div className="space-y-2.5">{Object.entries(byMode).sort(([,a],[,b])=>(b as number)-(a as number)).map(([id,min])=>{
            const mode=getMode(id);
            return <div key={id}><div className="flex items-center justify-between mb-0.5"><div className="flex items-center gap-1.5"><span className="w-[5px] h-[5px] rounded-full" style={{background:mode.color}}/><span className="text-[11px]">{mode.label}</span></div><span className="text-[11px] font-medium" style={{color:muted}}>{fmtMin(min as number)}</span></div>
              <div className="h-1.5 rounded-full" style={{background:card2}}><div className="h-full rounded-full transition-all" style={{width:`${((min as number)/total)*100}%`,background:mode.color}}/></div></div>;
          })}<p className="text-[11px] text-right pt-2" style={{color:sub}}>Total: {fmtMin(total)}</p></div>
        )}
      </div>
    </div>
  );
}

/* ━━━ HISTORY PAGE ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */

function HistoryPage({ dk, card, card2, bdr, sub, logged, stk }: any) {
  const days = useMemo(() => {
    const r = [];
    for (let i=27;i>=0;i--) {
      const d=format(subDays(new Date(),i),'yyyy-MM-dd');
      const dl=logged.filter((l: LoggedActivity)=>l.date===d);
      const t=dl.reduce((s: number,l: LoggedActivity)=>s+l.duration,0);
      const dw=dl.filter((l: LoggedActivity)=>l.modeId==='deep-work').reduce((s: number,l: LoggedActivity)=>s+l.duration,0);
      r.push({date:d,total:t,deep:dw,has:t>0});
    }
    return r;
  },[logged]);
  const wk=days.slice(-7);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border p-6 text-center" style={{background:card,borderColor:bdr}}>
        <p className="text-[40px] font-semibold leading-none">{stk}</p>
        <p className="text-[12px] mt-1" style={{color:sub}}>day streak</p>
      </div>
      <div className="rounded-xl border p-4" style={{background:card,borderColor:bdr}}>
        <p className="text-[13px] font-semibold mb-3">Last 28 Days</p>
        <div className="grid grid-cols-7 gap-1.5">{days.map((d,i)=>(
          <div key={i} className="aspect-square rounded-md flex items-center justify-center text-[9px] font-medium"
            style={{ background: d.has ? d.deep>=60 ? '#4F46E5' : '#059669' : card2, color: d.has ? 'white' : sub }} title={`${d.date}: ${fmtMin(d.total)}`}>
            {format(new Date(d.date),'d')}
          </div>
        ))}</div>
        <div className="flex justify-center gap-5 mt-3">
          <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm" style={{background:'#059669'}}/><span className="text-[10px]" style={{color:sub}}>Active</span></div>
          <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm" style={{background:'#4F46E5'}}/><span className="text-[10px]" style={{color:sub}}>1h+ deep work</span></div>
        </div>
      </div>
      <div className="rounded-xl border p-4" style={{background:card,borderColor:bdr}}>
        <p className="text-[13px] font-semibold mb-3">This Week</p>
        <div className="grid grid-cols-3 gap-3">
          <div className="p-3 rounded-lg text-center" style={{background:card2}}><p className="text-lg font-semibold">{fmtMin(wk.reduce((s,d)=>s+d.total,0))}</p><p className="text-[10px]" style={{color:sub}}>Total</p></div>
          <div className="p-3 rounded-lg text-center" style={{background: dk ? '#1A1B3A' : '#EEF2FF'}}><p className="text-lg font-semibold" style={{color:'#6366F1'}}>{fmtMin(wk.reduce((s,d)=>s+d.deep,0))}</p><p className="text-[10px]" style={{color:sub}}>Deep Work</p></div>
          <div className="p-3 rounded-lg text-center" style={{background: dk ? '#0D2818' : '#ECFDF5'}}><p className="text-lg font-semibold" style={{color:'#059669'}}>{wk.filter(d=>d.has).length}/7</p><p className="text-[10px]" style={{color:sub}}>Active</p></div>
        </div>
      </div>
    </div>
  );
}

/* ━━━ SETTINGS PAGE ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */

function SettingsPage({ dk, card, bdr, sub, muted, inp, inpBdr, profile, setProfile, onExport, onImport, onClear }: any) {
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <div className="space-y-4">
      <div className="rounded-xl border p-4" style={{background:card,borderColor:bdr}}>
        <p className="text-[13px] font-semibold mb-3">Profile</p>
        <label className="text-[11px] block mb-1" style={{color:sub}}>Name</label>
        <input type="text" value={profile.name} onChange={e => setProfile({...profile,name:e.target.value})}
          className="w-full px-3 py-2 rounded-lg border text-sm outline-none" style={{background:inp,borderColor:inpBdr}} />
      </div>
      <div className="rounded-xl border p-4" style={{background:card,borderColor:bdr}}>
        <p className="text-[13px] font-semibold mb-3">Data</p>
        <div className="space-y-1">
          <button onClick={onExport} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[12px] transition-colors hover:opacity-80">
            <svg className="w-4 h-4" style={{color:'#6366F1'}} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
            Export data
          </button>
          <input type="file" ref={fileRef} accept=".json" className="hidden" onChange={e => { const f=e.target.files?.[0]; if(f){const r=new FileReader();r.onload=ev=>onImport(ev.target?.result as string);r.readAsText(f);}}} />
          <button onClick={() => fileRef.current?.click()} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[12px] transition-colors hover:opacity-80">
            <svg className="w-4 h-4" style={{color:'#059669'}} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"/></svg>
            Import data
          </button>
          <button onClick={onClear} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[12px] text-red-500 transition-colors hover:opacity-80">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
            Clear all data
          </button>
        </div>
      </div>
      <p className="text-center text-[11px] py-4" style={{color:sub}}>All data stored locally in your browser. Free &amp; private.</p>
    </div>
  );
}
