export type Appearance = 'dark' | 'light' | 'system'
export const APPEARANCE_KEY = 'jacked-appearance-v1'

export function readAppearance(): Appearance {
  try {
    const saved = localStorage.getItem(APPEARANCE_KEY)
    if (saved === 'dark' || saved === 'light' || saved === 'system') return saved
  } catch { /* local storage may be unavailable */ }
  return 'dark'
}
export function applyAppearance(value: Appearance) {
  const systemLight = window.matchMedia?.('(prefers-color-scheme: light)').matches ?? false
  const theme = value === 'system' ? (systemLight ? 'light' : 'dark') : value
  document.documentElement.dataset.theme = theme
  document.documentElement.style.colorScheme = theme
}
export function AppearancePicker({appearance, onChange}: {
  appearance: Appearance
  onChange: (value: Appearance) => void
}) {
  const options: {value: Appearance; text: string}[] = [
    {value:'dark',text:'Dark'}, {value:'light',text:'Light'}, {value:'system',text:'System'},
  ]
  return <div role="group" aria-label="Appearance" className="grid grid-cols-3 gap-2">
    {options.map(option=><button key={option.value} type="button"
      aria-pressed={appearance===option.value} onClick={()=>onChange(option.value)}
      className={'min-h-11 rounded-xl border px-2 py-2 text-sm font-bold transition-colors '+
        (appearance===option.value
          ?'border-brand bg-brand-dark text-white'
          :'border-line bg-surface text-ink hover:border-brand-light')}>
      {option.text}
    </button>)}
  </div>
}
