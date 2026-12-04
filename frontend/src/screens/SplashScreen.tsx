import logoImg from '../assets/logo.png';

export function SplashScreen() {
  return (
    <div className="fixed inset-0 z-50 min-h-screen bg-[#04273A] flex flex-col items-center justify-center overflow-hidden transition-all duration-700 ease-out">
      {/* 3D Background Image with Atmospheric Vignette */}
      <img
        src="/images/hero-login-3d.jpg"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover object-center opacity-45 scale-105 pointer-events-none select-none"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#04273A]/75 via-[#04273A]/55 to-[#021521]/95 pointer-events-none" />

      {/* Subtle Ambient Glow */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 bg-cyan-400/15 rounded-full blur-3xl animate-pulse-glow pointer-events-none" />

      {/* Center Brand Content */}
      <div className="relative z-10 flex flex-col items-center animate-in fade-in zoom-in-95 duration-700 px-6 text-center">
        <div className="w-28 h-28 sm:w-32 sm:h-32 mb-6 rounded-[32px] overflow-hidden shadow-2xl shadow-cyan-500/20 bg-white/10 backdrop-blur-xl border border-white/20 p-3 flex items-center justify-center">
          <img
            src={logoImg}
            alt="AgendaMed Logo"
            className="w-full h-full object-contain drop-shadow-md"
          />
        </div>

        <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight drop-shadow-sm">
          AgendaMed
        </h1>
        <p className="text-[#CBE6EB] text-sm sm:text-base mt-2 font-medium tracking-wide">
          Cuidando de quem você ama
        </p>

        {/* Minimalist Loading Dots */}
        <div className="mt-10 flex items-center gap-2" aria-hidden="true">
          <div className="w-2 h-2 rounded-full bg-[#CBE6EB] animate-bounce [animation-delay:-0.3s]" />
          <div className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce [animation-delay:-0.15s]" />
          <div className="w-2 h-2 rounded-full bg-white animate-bounce" />
        </div>
      </div>
    </div>
  );
}
