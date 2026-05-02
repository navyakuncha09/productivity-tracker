const Hero = () => {
  return (
  <section className="min-h-screen bg-linear-to-br from-indigo-500 via-fuchsia-500 to-pink-400 flex items-center justify-center px-4 py-20 overflow-hidden">
      <div className="absolute inset-0 bg-black/10" />
      <div className="relative z-10 text-center max-w-5xl mx-auto">
        {/* Background elements */}
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-white/10 rounded-full blur-3xl animate-pulse mix-blend-overlay"></div>
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-white/10 rounded-full blur-3xl animate-pulse delay-500 mix-blend-overlay"></div>
        
        <div className="mb-16">
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-white mb-3 leading-tight">
            Productivity Tracker
            <span className="block text-3xl md:text-4xl font-black">with Focus Analysis</span>
          </h1>
          <p className="text-lg md:text-xl text-white/95 max-w-2xl mx-auto leading-relaxed font-medium">
            Smart tracking, attention-aware insights, and study-first tools to help you build focus and reach your goals.
          </p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-6 justify-center items-center max-w-2xl mx-auto">
          <a 
            href="/register" 
            className="group bg-white text-neutral-900 px-12 py-7 rounded-3xl font-semibold text-lg shadow-2xl hover:shadow-3xl hover:-translate-y-1 transition-all duration-300 flex items-center space-x-3"
          >
            <span>🚀 Get Started Free</span>
            <svg className="w-6 h-6 group-hover:translate-x-2 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </a>
          <a 
            href="/login" 
            className="group border-2 border-white/50 bg-white/10 backdrop-blur-xl text-white px-12 py-7 rounded-3xl font-semibold text-lg hover:bg-white/20 hover:border-white/80 transition-all duration-300"
          >
            Sign In
          </a>
        </div>
      </div>
    </section>
  );
};

export default Hero;

