import type { CollectionConfig } from "payload";
import { revalidatePath } from "next/cache";

const revalidate = () => {
  try {
    revalidatePath("/talks");
    revalidatePath("/");
  } catch {
    // fuera de un request de Next (migraciones, scripts) no hay caché que invalidar
  }
};

/** Charlas, talleres y paneles. Se muestran en /talks y en el inicio. */
export const Talks: CollectionConfig = {
  slug: "talks",
  labels: { singular: "Charla", plural: "Charlas" },
  admin: {
    useAsTitle: "title",
    defaultColumns: ["title", "event", "date", "role"],
    description: "Las que tienen fecha futura aparecen como \"Próximas\".",
  },
  defaultSort: "-date",
  hooks: { afterChange: [revalidate], afterDelete: [revalidate] },
  fields: [
    { name: "title", label: "Título", type: "text", required: true },
    { name: "event", label: "Evento", type: "text", required: true },
    {
      name: "role",
      label: "Rol",
      type: "select",
      required: true,
      defaultValue: "speaker",
      options: [
        { label: "Speaker", value: "speaker" },
        { label: "Instructor", value: "instructor" },
        { label: "Panelista", value: "panelist" },
        { label: "Organizador", value: "organizer" },
      ],
    },
    {
      name: "date",
      label: "Fecha",
      type: "date",
      required: true,
      admin: { date: { pickerAppearance: "dayOnly", displayFormat: "dd/MM/yyyy" } },
    },
    { name: "location", label: "Lugar", type: "text", required: true },
    { name: "eventUrl", label: "Link del evento o publicación", type: "text" },
    { name: "slidesUrl", label: "Link a las slides", type: "text" },
    { name: "videoUrl", label: "Link al video", type: "text" },
    {
      name: "image",
      label: "Imagen",
      type: "upload",
      relationTo: "media",
      admin: {
        description: "Opcional. Si no hay, se usa la miniatura del video de YouTube o una portada generada.",
      },
    },
  ],
};
