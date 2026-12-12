import SocialLinks from "./ui/SocialLinks";
import Link from "next/link";
import Image from "next/image";
import FadeIn from "./ui/FadeIn";
import HeroNetwork from "./ui/HeroNetwork";
import RotatingWord from "./ui/RotatingWord";
import CountUp from "./ui/CountUp";
import HeroPortrait from "./easter-eggs/HeroPortrait";
import SevenTaps from "./easter-eggs/SevenTaps";
import Konami from "./easter-eggs/Konami";

const stats = [
  { label: "Director de", value: "Lab Creativo 3D" },
  { label: "Investigación", value: "Robótica e IA" },
  { label: "Especialización", value: "IA · IoT · Web" },
  { label: "Comunidad", value: "+120k seguidores" },
];

export default function Hero() {
  return (
    <section id="hero" className="relative isolate flex items-center pt-16 overflow-hidden">
      <HeroNetwork />
      <Konami />
      <div className="max-w-6xl mx-auto px-6 w-full pt-10 pb-12 md:pt-16 md:pb-16">

        {/* Descriptor */}
        <FadeIn instant delay={0} className="flex items-center gap-4 mb-8 md:mb-10">
          <span className="h-px w-10 bg-blue-500 flex-shrink-0" />
          <span className="text-sm md:text-base text-blue-400 font-medium tracking-widest uppercase">
            <span className="devmode-off">
              <RotatingWord words={["Software Engineer", "Investigador", "Docente", "Creador de contenido"]} />
            </span>
            <span className="devmode-on" aria-hidden>Modo desarrollador</span>
          </span>
        </FadeIn>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_440px] gap-10 lg:gap-20 items-stretch">

          {/* Texto */}
          <div className="flex flex-col gap-8 justify-center">

            <FadeIn instant delay={100}>
              <h1 className="font-bold leading-none tracking-tight">
                {/* Easter egg: 7 toques en el nombre activan el modo desarrollador */}
                <SevenTaps className="block">
                  <span className="block text-5xl sm:text-6xl md:text-7xl lg:text-8xl text-zinc-100">
                    Franco
                  </span>
                  <span className="block text-5xl sm:text-6xl md:text-7xl lg:text-8xl bg-clip-text text-transparent bg-gradient-to-r from-blue-500 to-cyan-400 pb-2">
                    Balich.
                  </span>
                </SevenTaps>
              </h1>
            </FadeIn>

            <FadeIn instant delay={220} className="flex flex-col gap-3 max-w-xl">
              <p className="text-zinc-300 text-xl md:text-2xl font-light leading-snug">
                Te ayudo a aprender sobre tecnología
              </p>
              <p className="text-zinc-500 text-lg leading-relaxed">
                Más de 7 años construyendo software en desarrollo, investigación
                y educación. Creo proyectos propios y comparto lo que aprendo
                en artículos, charlas y redes sociales.
              </p>
            </FadeIn>

            <FadeIn instant delay={340} className="flex flex-wrap gap-4">
              <Link
                href="/articles"
                className="px-7 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-base font-medium transition-colors duration-200"
              >
                Leer artículos
              </Link>
              <Link
                href="/bio"
                className="px-7 py-3.5 rounded-xl glass glass-hover text-zinc-300 hover:text-zinc-100 text-base font-medium transition-all duration-200"
              >
                Más información
              </Link>
            </FadeIn>

            <FadeIn instant delay={440}>
              <SocialLinks />
            </FadeIn>

          </div>

          {/* Foto */}
          <FadeIn instant delay={300} className="flex items-stretch justify-center lg:justify-end">
            <HeroPortrait>
                <Image
                  src="/images/profile/franco-balich-retrato.jpg"
                  alt="Franco Balich"
                  fill
                  className="object-cover object-top"
                  preload
                  sizes="(max-width: 640px) 256px, (max-width: 1024px) 320px, 384px"
                />
                <div className="absolute bottom-0 left-0 right-0 h-1/3 bg-gradient-to-t from-zinc-950/60 to-transparent" />
            </HeroPortrait>
          </FadeIn>

        </div>

        {/* Stats */}
        <FadeIn instant delay={500} className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-12 pt-8 border-t border-white/[0.06]">
          {stats.map((stat) => (
            <div key={stat.label} className="flex flex-col gap-1.5">
              <span className="text-xs text-zinc-600 uppercase tracking-widest">
                {stat.label}
              </span>
              <span className="text-zinc-200 font-medium text-base md:text-lg">
                {/^[+~]?\d/.test(stat.value) ? <CountUp value={stat.value} /> : stat.value}
              </span>
            </div>
          ))}
        </FadeIn>

      </div>
    </section>
  );
}
