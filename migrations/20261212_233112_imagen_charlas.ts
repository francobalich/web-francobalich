import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/** Las charlas suman una imagen opcional (si no hay, se usa la miniatura del video). Solo agrega una columna. */

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "talks" ADD COLUMN "image_id" integer;
  ALTER TABLE "talks" ADD CONSTRAINT "talks_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "talks_image_idx" ON "talks" USING btree ("image_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "talks" DROP CONSTRAINT "talks_image_id_media_id_fk";
  
  DROP INDEX "talks_image_idx";
  ALTER TABLE "talks" DROP COLUMN "image_id";`)
}
