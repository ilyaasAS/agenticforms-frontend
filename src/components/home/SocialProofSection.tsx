import {
  siAirbnb,
  siApple,
  siGoogle,
  siMeta,
  siNetflix,
  siYoutube,
} from 'simple-icons'

export function SocialProofSection() {
  const brands = [
    { name: 'Google', icon: siGoogle },
    { name: 'Meta', icon: siMeta },
    { name: 'Apple', icon: siApple },
    { name: 'YouTube', icon: siYoutube },
    { name: 'Airbnb', icon: siAirbnb },
    { name: 'Netflix', icon: siNetflix },
  ]

  return (
    <section className="bg-black px-6 py-12 text-white md:px-8">
      <div className="mx-auto w-full max-w-6xl text-center space-y-8">
        <p className="text-xl font-medium tracking-wide text-white/90">
          Plusieurs marques nous font confiance
        </p>

        <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-5 md:gap-x-14 md:gap-y-6">
          {brands.map((brand) => (
            <button
              key={brand.name}
              type="button"
              className="group inline-flex items-center gap-2 text-white/65 transition hover:text-white focus-visible:outline-none"
              aria-label={`Voir ${brand.name}`}
            >
              <svg
                viewBox="0 0 24 24"
                aria-label={`Logo ${brand.name}`}
                role="img"
                className="h-6 w-6 transition-transform duration-200 group-hover:scale-110"
              >
                <path fill="currentColor" d={brand.icon.path} />
              </svg>
              <span className="text-sm font-medium tracking-wide">{brand.name}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}