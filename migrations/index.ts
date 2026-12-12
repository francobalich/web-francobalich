import * as migration_20261212_223728_baseline from './20261212_223728_baseline';
import * as migration_20261212_223825_contenidos_en_cms from './20261212_223825_contenidos_en_cms';
import * as migration_20261212_233112_imagen_charlas from './20261212_233112_imagen_charlas';

export const migrations = [
  {
    up: migration_20261212_223728_baseline.up,
    down: migration_20261212_223728_baseline.down,
    name: '20261212_223728_baseline',
  },
  {
    up: migration_20261212_223825_contenidos_en_cms.up,
    down: migration_20261212_223825_contenidos_en_cms.down,
    name: '20261212_223825_contenidos_en_cms',
  },
  {
    up: migration_20261212_233112_imagen_charlas.up,
    down: migration_20261212_233112_imagen_charlas.down,
    name: '20261212_233112_imagen_charlas'
  },
];
