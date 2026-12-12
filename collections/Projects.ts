import type { CollectionConfig } from "payload";
import { revalidatePath } from "next/cache";

const revalidate = () => {
  try {
    revalidatePath("/projects");
    revalidatePath("/");
  } catch {
    // fuera de un request de Next (migraciones, scripts) no hay caché que invalidar
  }
};

/** Proyectos. Se muestran en /projects; los destacados, también en el inicio. */
export const Projects: CollectionConfig = {
  slug: "projects",
  labels: { singular: "Proyecto", plural: "Proyectos" },
  admin: {
    useAsTitle: "name",
    defaultColumns: ["name", "status", "featured", "order"],
  },
  defaultSort: "order",
  hooks: { afterChange: [revalidate], afterDelete: [revalidate] },
  fields: [
    { name: "name", label: "Nombre", type: "text", required: true },
    { name: "slug", type: "text", required: true, unique: true },
    { name: "description", label: "Descripción", type: "textarea", required: true },
    {
      name: "tags",
      label: "Tecnologías",
      type: "array",
      fields: [{ name: "tag", type: "text", required: true }],
    },
    {
      name: "image",
      label: "Imagen",
      type: "upload",
      relationTo: "media",
      admin: { description: "Captura del proyecto (idealmente 16:9)." },
    },
    {
      name: "imagePath",
      label: "Imagen incluida en el sitio",
      type: "text",
      admin: {
        description: "Ruta de una imagen del repo (por ejemplo /images/projects/alice.webp). Se usa si no hay Imagen.",
      },
    },
    { name: "demoUrl", label: "Link a la demo", type: "text" },
    { name: "repoUrl", label: "Link al repositorio", type: "text" },
    { name: "socialUrl", label: "Link a redes", type: "text" },
    {
      name: "status",
      label: "Estado",
      type: "select",
      required: true,
      defaultValue: "published",
      options: [
        { label: "Publicado", value: "published" },
        { label: "En desarrollo", value: "wip" },
        { label: "Próximamente", value: "coming-soon" },
      ],
    },
    {
      name: "featured",
      label: "Destacado en el inicio",
      type: "checkbox",
      defaultValue: false,
    },
    {
      name: "order",
      label: "Orden",
      type: "number",
      defaultValue: 100,
      admin: { description: "Menor número, más arriba." },
    },
  ],
};
