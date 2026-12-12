import Image from "next/image";
import Link from "next/link";
import GlassCard from "../../components/ui/GlassCard";
import SocialLinks from "../../components/ui/SocialLinks";

/** Caja de autor al final del artículo. */
export default function AuthorCard() {
  return (
    <GlassCard hover={false} className="p-6 sm:p-8 flex flex-col sm:flex-row gap-6 sm:items-center">
      <Image
        src="/images/profile/franco-balich-avatar.jpg"
        alt="Franco Balich"
        width={80}
        height={80}
        className="w-20 h-20 rounded-full object-cover border border-white/10 shrink-0"
      />
      <div className="flex-1 min-w-0">
        <p className="text-blue-400 text-xs font-medium tracking-wider uppercase mb-1">
          Escrito por
        </p>
        <Link
          href="/bio"
          className="text-lg font-semibold text-zinc-100 hover:text-blue-300 transition-colors duration-200"
        >
          Franco Balich
        </Link>
        <p className="text-sm text-zinc-400 leading-relaxed mt-1 mb-4">
          Full Stack Developer y Software Engineer. Escribo sobre desarrollo de software, IA, cloud
          y tecnología para quienes están empezando a programar.
        </p>
        <SocialLinks size="sm" />
      </div>
    </GlassCard>
  );
}
