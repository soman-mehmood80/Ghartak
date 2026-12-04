export default function Logo({ className = 'h-10 w-10', showWordmark = true, light = false }) {
  return (
    <div className="inline-flex items-center gap-2.5">
      <svg className={className} viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="gt-pin" x1="16" y1="10" x2="48" y2="56" gradientUnits="userSpaceOnUse">
            <stop stopColor="#0E6B3B" />
            <stop offset="1" stopColor="#08381F" />
          </linearGradient>
        </defs>
        <path d="M32 6C22.335 6 14.5 13.67 14.5 23.125c0 12.65 15.27 30.153 15.92 30.89a2.1 2.1 0 0 0 3.16 0c.65-.737 15.92-18.24 15.92-30.89C49.5 13.67 41.665 6 32 6Z" fill="url(#gt-pin)" />
        <path d="M32 15.5 20 25v12.5h24V25L32 15.5Z" fill="#F6F8F4" />
        <path d="M28 37.5V31h8v6.5" stroke="#F2B705" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="32" cy="24.5" r="2.2" fill="#F2B705" />
      </svg>
      {showWordmark && (
        <div className="leading-none">
          <div className={`font-display text-xl font-extrabold tracking-tight ${light ? 'text-white' : 'text-sabz-dark'}`}>
            Ghar <span className={light ? 'text-haldi' : 'text-sabz'}>Tak</span>
          </div>
          <div className={`font-urdu text-[13px] mt-0.5 ${light ? 'text-white/80' : 'text-muted'}`} lang="ur" dir="rtl">گھر تک</div>
        </div>
      )}
    </div>
  );
}
