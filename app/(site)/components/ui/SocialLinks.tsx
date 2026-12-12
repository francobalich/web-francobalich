import { socials } from "@/data/social";
import { socialIcons } from "./socialIcons";

interface SocialLinksProps {
  className?: string;
  size?: "sm" | "md";
}

export default function SocialLinks({ className = "", size = "md" }: SocialLinksProps) {
  // Solo las redes principales; la lista completa está en /links.
  const list = socials.filter((s) => s.featured);
  const sizeClass = size === "sm" ? "w-8 h-8 text-sm" : "w-10 h-10";

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {list.map((social) => (
        <a
          key={social.label}
          href={social.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={social.label}
          className={`${sizeClass} flex items-center justify-center rounded-xl glass glass-hover text-zinc-400 hover:text-zinc-100 transition-colors duration-200`}
        >
          {socialIcons[social.icon]}
        </a>
      ))}
    </div>
  );
}
