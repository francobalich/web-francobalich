import type { CollectionConfig } from "payload";
import { lexicalEditor } from "@payloadcms/richtext-lexical";
import { revalidatePath } from "next/cache";
import { generateArticleAudio } from "../lib/audio";
import { ARTICLE_TYPES } from "../lib/articleTypes";

export const Posts: CollectionConfig = {
  slug: "posts",
  admin: {
    useAsTitle: "title",
    defaultColumns: ["title", "status", "publishedAt"],
  },
  hooks: {
    beforeChange: [
      // Al publicar por primera vez sin fecha, se pone la fecha de ese momento
      // (así el orden de los listados y la fecha visible no dependen de acordarse de cargarla).
      ({ data, originalDoc }) => {
        if (data.status === "published" && !data.publishedAt && !originalDoc?.publishedAt) {
          data.publishedAt = new Date().toISOString();
        }
        return data;
      },
    ],
    afterChange: [
      ({ doc, req }) => {
        revalidatePath("/articles");
        revalidatePath(`/articles/${doc.slug}`);
        revalidatePath("/");

        // El audio se genera en segundo plano para no demorar el guardado en el admin.
        void generateArticleAudio(req.payload, doc).then(() => {
          try {
            revalidatePath(`/articles/${doc.slug}`);
          } catch {
            // fuera de un request de Next (por ejemplo, un script) no hay caché que invalidar
          }
        });
      },
    ],
  },
  fields: [
    {
      name: "title",
      type: "text",
      required: true,
    },
    {
      name: "slug",
      type: "text",
      unique: true,
      required: true,
      admin: {
        description: "URL del post. Se genera automáticamente desde el título.",
      },
    },
    {
      name: "excerpt",
      type: "textarea",
      required: true,
      admin: {
        description: "Resumen corto que aparece en el listado y en redes.",
      },
    },
    {
      name: "coverImage",
      type: "upload",
      relationTo: "media",
    },
    {
      name: "tags",
      type: "array",
      fields: [
        {
          name: "tag",
          type: "text",
          required: true,
        },
      ],
    },
    {
      name: "content",
      type: "richText",
      editor: lexicalEditor({}),
      required: true,
    },
    {
      name: "articleType",
      label: "Tipo de artículo",
      type: "select",
      options: ARTICLE_TYPES.map(({ value, label }) => ({ value, label })),
      admin: { description: "Se usa para filtrar en /articles y como etiqueta del artículo." },
    },
    {
      name: "status",
      type: "select",
      options: [
        { label: "Borrador", value: "draft" },
        { label: "Publicado", value: "published" },
      ],
      defaultValue: "draft",
      required: true,
    },
    {
      name: "publishedAt",
      type: "date",
      admin: {
        date: {
          pickerAppearance: "dayAndTime",
        },
      },
    },
  ],
};
