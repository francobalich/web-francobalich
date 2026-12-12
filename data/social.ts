export interface Social {
  label: string;
  /** Usuario o texto corto que se muestra debajo del nombre en /links. */
  handle: string;
  href: string;
  icon: "github" | "linkedin" | "instagram" | "twitch" | "x" | "aws" | "youtube" | "tiktok" | "discord";
  /** true = aparece en el Hero, el Footer y la caja de autor. Todas aparecen en /links. */
  featured: boolean;
}

export const socials: Social[] = [
  {
    label: "LinkedIn",
    handle: "Franco Balich",
    href: "https://linkedin.com/in/francobalich",
    icon: "linkedin",
    featured: true,
  },
  {
    label: "Instagram",
    handle: "@francobalich",
    href: "https://instagram.com/francobalich",
    icon: "instagram",
    featured: true,
  },
  {
    label: "YouTube",
    handle: "Franco Balich",
    href: "https://www.youtube.com/c/FrancoBalich",
    icon: "youtube",
    featured: true,
  },
  {
    label: "TikTok",
    handle: "@francobalich",
    href: "https://www.tiktok.com/@francobalich",
    icon: "tiktok",
    featured: false,
  },
  {
    label: "X",
    handle: "@francobalich",
    href: "https://x.com/francobalich",
    icon: "x",
    featured: false,
  },
  {
    label: "Twitch",
    handle: "FrancoLabs",
    href: "https://twitch.tv/francolabs",
    icon: "twitch",
    featured: false,
  },
  {
    label: "Discord",
    handle: "Servidor de la comunidad",
    href: "https://discord.gg/gGDAATmqYd",
    icon: "discord",
    featured: false,
  },
  {
    label: "GitHub",
    handle: "FrancoBalich",
    href: "https://github.com/FrancoBalich",
    icon: "github",
    featured: true,
  },
  {
    label: "AWS Community Builder",
    handle: "@francobalich",
    href: "https://builder.aws.com/community/@francobalich?tab=badges",
    icon: "aws",
    featured: true,
  },
];
