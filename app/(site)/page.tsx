export const revalidate = 3600;

import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import ProjectsPreview from "./components/ProjectsPreview";
import TalksPreview from "./components/TalksPreview";
import BlogPreview from "./components/BlogPreview";
import Footer from "./components/Footer";
import { socials } from "@/data/social";

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Franco Balich",
  url: "https://francobalich.com",
  jobTitle: "Full Stack Developer & Software Engineer",
  description:
    "Director del Laboratorio Creativo 3D, Doctorando en Informática, Full Stack Developer y Software Engineer.",
  sameAs: socials.map((s) => s.href),
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Navbar />
      <main>
        <Hero />
        <BlogPreview />
        <TalksPreview />
        <ProjectsPreview />
      </main>
      <Footer />
    </>
  );
}
