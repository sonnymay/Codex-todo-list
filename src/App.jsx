import { useEffect, useMemo, useState } from 'react'

const CLASSES = ['Swordsman', 'Archer', 'Acolyte', 'Thief', 'Merchant', 'Mage', 'Assassin', 'Paladin', 'Bard']
const GENDERS = ['Male', 'Female']
const STORAGE_KEY = 'quest-log-state'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const todayIso = () => new Date().toISOString().slice(0, 10)

const getLevelName = (level) => {
  if (level <= 5) return 'Novice'
  if (level <= 10) return 'Apprentice'
  if (level <= 20) return 'Scout'
  if (level <= 30) return 'Hunter'
  if (level <= 40) return 'Knight'
  if (level <= 50) return 'Champion'
  if (level <= 60) return 'Warlord'
  if (level <= 70) return 'Elite'
  if (level <= 80) return 'Veteran'
  if (level <= 90) return 'Legendary'
  if (level <= 99) return 'S-Rank'
  return 'Transcendent'
}

const initialState = {
  characterName: '',
  gender: 'Male',
  className: 'Swordsman',
  currentLevel: 1,
  currentXP: 0,
  todayDate: todayIso(),
  questsCompletedToday: 0,
  questsAbandonedToday: 0,
  activeTasks: ['', '', ''],
  completedTasks: []
}

function normalizeState(saved) {
  const state = { ...initialState, ...saved }
  if (state.todayDate !== todayIso()) {
    state.currentLevel = 1
    state.currentXP = 0
    state.todayDate = todayIso()
    state.questsCompletedToday = 0
    state.questsAbandonedToday = 0
    state.activeTasks = ['', '', '']
    state.completedTasks = []
  }
  return state
}

function buildPortraitUrl(gender, className, level) {
  if (!supabaseUrl) return null
  return `${supabaseUrl}/storage/v1/object/public/character-portraits/${gender.toLowerCase()}/${className.toLowerCase()}/${level}.png`
}

function App() {
  const [state, setState] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (!saved) return initialState
    try {
      return normalizeState(JSON.parse(saved))
    } catch {
      return initialState
    }
  })
  const [taskInputs, setTaskInputs] = useState(['', '', ''])
  const [portraitLoading, setPortraitLoading] = useState(true)
  const [portraitError, setPortraitError] = useState(false)
  const [showLevelUp, setShowLevelUp] = useState(false)
  const [showXpFloat, setShowXpFloat] = useState(false)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }, [state])

  useEffect(() => {
    const syncDailyReset = () => {
      if (state.todayDate === todayIso()) return
      setState((prev) => normalizeState(prev))
    }

    syncDailyReset()
    const timer = setInterval(syncDailyReset, 60 * 1000)
    return () => clearInterval(timer)
  }, [state.todayDate])

  const hasProfile = Boolean(state.characterName)
  const hasActiveTasks = state.activeTasks.some((task) => task.trim())
  const level = Math.max(1, Math.min(100, state.currentLevel))
  const xpNeeded = level * 100

  const portraitUrl = useMemo(
    () => buildPortraitUrl(state.gender, state.className, level),
    [state.gender, state.className, level]
  )

  useEffect(() => {
    setPortraitLoading(true)
    setPortraitError(false)
  }, [portraitUrl])

  useEffect(() => {
    if (showLevelUp) {
      const timer = setTimeout(() => setShowLevelUp(false), 1200)
      return () => clearTimeout(timer)
    }
  }, [showLevelUp])

  useEffect(() => {
    if (showXpFloat) {
      const timer = setTimeout(() => setShowXpFloat(false), 1000)
      return () => clearTimeout(timer)
    }
  }, [showXpFloat])

  const updateTaskInput = (idx, value) => {
    const next = [...taskInputs]
    next[idx] = value
    setTaskInputs(next)
  }

  const saveProfile = (event) => {
    event.preventDefault()
    if (!state.characterName.trim()) return
    setState((prev) => ({ ...prev, characterName: prev.characterName.trim() }))
  }

  const startQuests = () => {
    if (taskInputs.some((task) => !task.trim())) return
    setState((prev) => ({ ...prev, activeTasks: taskInputs.map((task) => task.trim()) }))
  }

  const completeQuest = (index) => {
    const updated = [...state.activeTasks]
    const completed = updated[index]
    updated[index] = ''
    setState((prev) => {
      const next = {
        ...prev,
        activeTasks: updated,
        completedTasks: [...prev.completedTasks, completed]
      }

      if (updated.every((task) => !task.trim())) {
        const grantedXp = prev.currentXP + 100
        let newLevel = prev.currentLevel
        let newXp = grantedXp

        while (newLevel < 100 && newXp >= newLevel * 100) {
          newXp -= newLevel * 100
          newLevel += 1
        }

        next.currentXP = newLevel >= 100 ? 0 : newXp
        next.currentLevel = newLevel
        next.questsCompletedToday = prev.questsCompletedToday + 3
        next.activeTasks = ['', '', '']

        if (newLevel > prev.currentLevel) {
          setShowLevelUp(true)
        }
        setShowXpFloat(true)
      }

      return next
    })
  }

  const abandonQuests = () => {
    setState((prev) => ({
      ...prev,
      activeTasks: ['', '', ''],
      questsAbandonedToday: prev.questsAbandonedToday + (prev.activeTasks.some((task) => task.trim()) ? 3 : 0)
    }))
  }

  const onboarding = (
    <form onSubmit={saveProfile} className="space-y-4 rounded-xl border border-amber-300/20 bg-black/50 p-5 shadow-lg">
      <h1 className="font-fantasy text-3xl text-amber-300">Quest Log</h1>
      <p className="text-sm text-slate-300">Forge your hero before accepting today&apos;s quests.</p>
      <input
        className="w-full rounded border border-violet-300/40 bg-slate-950 px-3 py-2"
        value={state.characterName}
        onChange={(e) => setState((prev) => ({ ...prev, characterName: e.target.value }))}
        placeholder="Character name"
        maxLength={24}
        required
      />
      <div>
        <p className="mb-1 text-xs uppercase tracking-wider text-amber-200">Gender</p>
        <div className="grid grid-cols-2 gap-2">
          {GENDERS.map((gender) => (
            <button
              key={gender}
              type="button"
              onClick={() => setState((prev) => ({ ...prev, gender }))}
              className={`rounded border px-3 py-2 ${state.gender === gender ? 'border-amber-300 bg-amber-300/10' : 'border-slate-700'}`}
            >
              {gender}
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-1 text-xs uppercase tracking-wider text-amber-200">Class</p>
        <select
          className="w-full rounded border border-violet-300/40 bg-slate-950 px-3 py-2"
          value={state.className}
          onChange={(e) => setState((prev) => ({ ...prev, className: e.target.value }))}
        >
          {CLASSES.map((className) => (
            <option key={className} value={className}>
              {className}
            </option>
          ))}
        </select>
      </div>
      <button className="w-full rounded bg-amber-400 py-2 font-semibold text-black">Begin Journey</button>
    </form>
  )

  return (
    <main className={`mx-auto min-h-screen w-full max-w-[480px] p-4 ${showLevelUp ? 'flash-level-up' : ''}`}>
      {!hasProfile ? (
        onboarding
      ) : (
        <section className="space-y-4">
          <header className="rounded-xl border border-violet-500/30 bg-slate-950/70 p-4">
            <h1 className="font-fantasy text-2xl text-amber-300">{state.characterName}&apos;s Quest Log</h1>
            <div className="mt-2 grid grid-cols-3 gap-2 text-xs">
              <div className="rounded bg-slate-900 p-2">Lvl {level}</div>
              <div className="rounded bg-slate-900 p-2">{getLevelName(level)}</div>
              <div className="rounded bg-slate-900 p-2">{state.className}</div>
            </div>
            <div className="mt-3">
              <div className="mb-1 flex justify-between text-xs text-slate-300">
                <span>XP</span>
                <span>{state.currentXP}/{xpNeeded}</span>
              </div>
              <div className="h-3 rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-blue-500 to-violet-500"
                  style={{ width: `${Math.min(100, (state.currentXP / xpNeeded) * 100)}%` }}
                />
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <p>Completed today: <span className="text-emerald-300">{state.questsCompletedToday}</span></p>
              <p>Abandoned today: <span className="text-rose-300">{state.questsAbandonedToday}</span></p>
            </div>
          </header>

          <section className="relative overflow-hidden rounded-xl border border-amber-200/20 bg-black/60 p-3">
            {showXpFloat && <span className="float-xp absolute right-4 top-4 text-emerald-300">+100 XP</span>}
            {showLevelUp && <span className="absolute inset-x-0 top-3 text-center font-fantasy text-xl text-amber-300">LEVEL UP!</span>}
            <div className="aspect-square w-full overflow-hidden rounded-lg border border-slate-700 bg-slate-900">
              {portraitLoading && <div className="h-full w-full animate-pulse bg-slate-800" />}
              {!portraitError && portraitUrl ? (
                <img
                  src={portraitUrl}
                  alt={`${state.gender} ${state.className}`}
                  className={`h-full w-full object-cover ${portraitLoading ? 'hidden' : 'block'}`}
                  onLoad={() => setPortraitLoading(false)}
                  onError={() => {
                    setPortraitLoading(false)
                    setPortraitError(true)
                  }}
                />
              ) : null}
              {(portraitError || !portraitUrl) && !portraitLoading && (
                <div className="flex h-full flex-col items-center justify-center gap-2 text-slate-200">
                  <div className="text-5xl">⚔️</div>
                  <p>{state.className} • Lv {level}</p>
                </div>
              )}
            </div>
          </section>

          {!hasActiveTasks && (
            <section className="space-y-2 rounded-xl border border-amber-300/20 bg-black/50 p-4">
              <h2 className="font-fantasy text-lg text-amber-300">Set 3 Active Quests</h2>
              {taskInputs.map((task, idx) => (
                <input
                  key={idx}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-3 py-2"
                  placeholder={`Quest ${idx + 1}`}
                  value={task}
                  onChange={(e) => updateTaskInput(idx, e.target.value)}
                />
              ))}
              <button onClick={startQuests} className="w-full rounded bg-violet-600 py-2 font-semibold">Start Quests</button>
            </section>
          )}

          {hasActiveTasks && (
            <section className="space-y-2 rounded-xl border border-violet-300/20 bg-black/50 p-4">
              <h2 className="font-fantasy text-lg text-amber-300">Active Quests</h2>
              {state.activeTasks.map((task, idx) =>
                task.trim() ? (
                  <div key={idx} className="flex items-center justify-between rounded border border-amber-100/20 bg-amber-50/5 p-2">
                    <span className="text-sm">{task}</span>
                    <button onClick={() => completeQuest(idx)} className="rounded bg-emerald-600 px-2 py-1 text-xs">Complete</button>
                  </div>
                ) : null
              )}
              <button onClick={abandonQuests} className="w-full rounded border border-rose-400/60 py-2 text-rose-300">Abandon Quest Set</button>
            </section>
          )}
        </section>
      )}
    </main>
  )
}

export default App
