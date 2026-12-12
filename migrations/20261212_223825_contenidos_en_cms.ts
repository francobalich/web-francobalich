import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'
import { talks } from '../data/talks'
import { projects } from '../data/projects'

/**
 * Charlas y proyectos pasan a editarse desde el admin, y los artículos suman un tipo.
 * Todo es aditivo: tablas nuevas (con RLS, como el resto de Payload) y una columna opcional.
 * Se cargan las charlas y proyectos que estaban en el código, y el tipo de los artículos existentes.
 */
async function seed({ db, payload, req }: MigrateUpArgs) {
  for (const t of talks) {
    await payload.create({
      collection: 'talks',
      req,
      data: {
        title: t.title,
        event: t.event,
        role: t.role,
        date: `${t.date}T12:00:00.000Z`,
        location: t.location,
        eventUrl: t.eventUrl,
        slidesUrl: t.slidesUrl,
        videoUrl: t.videoUrl,
      },
    })
  }
  for (const [i, p] of projects.entries()) {
    await payload.create({
      collection: 'projects',
      req,
      data: {
        name: p.name,
        slug: p.slug,
        description: p.description,
        tags: p.tags.map((tag) => ({ tag })),
        imagePath: p.imageUrl,
        demoUrl: p.demoUrl,
        repoUrl: p.repoUrl,
        socialUrl: p.socialUrl,
        status: p.status,
        featured: p.featured,
        order: (i + 1) * 10,
      },
    })
  }
  const types: Record<string, string> = {
    'configurar-esp32-arduino-ide': 'tutorial',
    'configurar-wemos-d1-r1-arduino-ide': 'tutorial',
    'instalar-arduino-ide-primer-programa': 'tutorial',
    'simuladores-arduino-tinkercad-wokwi': 'tutorial',
    'agentes-ia-no-reemplazan-programadores': 'opinion',
  }
  for (const [slug, type] of Object.entries(types)) {
    // SQL directo: actualizar con la API de Payload dispararía los hooks (audio, fechas).
    await db.execute(
      sql`UPDATE "posts" SET "article_type" = ${type} WHERE "slug" = ${slug} AND "article_type" IS NULL`,
    )
  }
}

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_posts_article_type" AS ENUM('tutorial', 'news', 'opinion', 'event', 'announcement');
  CREATE TYPE "public"."enum_talks_role" AS ENUM('speaker', 'instructor', 'panelist', 'organizer');
  CREATE TYPE "public"."enum_projects_status" AS ENUM('published', 'wip', 'coming-soon');
  CREATE TABLE "talks" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"event" varchar NOT NULL,
  	"role" "enum_talks_role" DEFAULT 'speaker' NOT NULL,
  	"date" timestamp(3) with time zone NOT NULL,
  	"location" varchar NOT NULL,
  	"event_url" varchar,
  	"slides_url" varchar,
  	"video_url" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "projects_tags" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"tag" varchar NOT NULL
  );
  
  CREATE TABLE "projects" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"description" varchar NOT NULL,
  	"image_id" integer,
  	"image_path" varchar,
  	"demo_url" varchar,
  	"repo_url" varchar,
  	"social_url" varchar,
  	"status" "enum_projects_status" DEFAULT 'published' NOT NULL,
  	"featured" boolean DEFAULT false,
  	"order" numeric DEFAULT 100,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "posts" ADD COLUMN "article_type" "enum_posts_article_type";
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "talks_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "projects_id" integer;
  ALTER TABLE "projects_tags" ADD CONSTRAINT "projects_tags_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "projects" ADD CONSTRAINT "projects_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "talks_updated_at_idx" ON "talks" USING btree ("updated_at");
  CREATE INDEX "talks_created_at_idx" ON "talks" USING btree ("created_at");
  CREATE INDEX "projects_tags_order_idx" ON "projects_tags" USING btree ("_order");
  CREATE INDEX "projects_tags_parent_id_idx" ON "projects_tags" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "projects_slug_idx" ON "projects" USING btree ("slug");
  CREATE INDEX "projects_image_idx" ON "projects" USING btree ("image_id");
  CREATE INDEX "projects_updated_at_idx" ON "projects" USING btree ("updated_at");
  CREATE INDEX "projects_created_at_idx" ON "projects" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_talks_fk" FOREIGN KEY ("talks_id") REFERENCES "public"."talks"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_projects_fk" FOREIGN KEY ("projects_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_talks_id_idx" ON "payload_locked_documents_rels" USING btree ("talks_id");
  CREATE INDEX "payload_locked_documents_rels_projects_id_idx" ON "payload_locked_documents_rels" USING btree ("projects_id");
  ALTER TABLE "talks" ENABLE ROW LEVEL SECURITY;
  ALTER TABLE "projects_tags" ENABLE ROW LEVEL SECURITY;
  ALTER TABLE "projects" ENABLE ROW LEVEL SECURITY;`)

  await seed({ db, payload, req })
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "talks" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "projects_tags" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "projects" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "talks" CASCADE;
  DROP TABLE "projects_tags" CASCADE;
  DROP TABLE "projects" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_talks_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_projects_fk";
  
  DROP INDEX "payload_locked_documents_rels_talks_id_idx";
  DROP INDEX "payload_locked_documents_rels_projects_id_idx";
  ALTER TABLE "posts" DROP COLUMN "article_type";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "talks_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "projects_id";
  DROP TYPE "public"."enum_posts_article_type";
  DROP TYPE "public"."enum_talks_role";
  DROP TYPE "public"."enum_projects_status";`)
}
