export interface Social {
  label: string;
  href: string;
  icon: "github" | "linkedin" | "instagram" | "twitch" | "x" | "aws";
}

export const socials: Social[] = [
  {
    label: "LinkedIn",
    href: "https://linkedin.com/in/francobalich",
    icon: "linkedin",
  },
  {
    label: "Instagram",
    href: "https://instagram.com/francobalich",
    icon: "instagram",
  },
  {
    label: "X",
    href: "https://x.com/francobalich",
    icon: "x",
  },
  {
    label: "Twitch",
    href: "https://twitch.tv/francolabs",
    icon: "twitch",
  },
  {
    label: "GitHub",
    href: "https://github.com/FrancoBalich",
    icon: "github",
  },
  {
    label: "AWS Community Builder",
    href: "https://builder.aws.com/community/@francobalich?tab=badges",
    icon: "aws",
  },
];
