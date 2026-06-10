export function PABanner() {
  return (
    <div className="bg-gradient-to-r from-green-600 via-white to-accent/50 h-1 shadow-md mb-6"></div>
  )
}

export function PAMottoBar() {
  return (
    <div className="px-6 py-3 bg-card/50 border-l-4 border-accent rounded-r-lg mb-6 flex items-center gap-3">
      <span className="text-xl">🇵🇰</span>
      <div>
        <p className="text-xs font-semibold text-accent uppercase tracking-wider">Pakistan Army</p>
        <p className="text-sm text-foreground italic">"Iman, Taqwa, Jihad fi Sabilillah" - Faith, Piety, Struggle in the Way of Allah</p>
      </div>
    </div>
  )
}
