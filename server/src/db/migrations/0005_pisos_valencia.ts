import type { Migration } from "../migrator.js";

// Precios de referencia orientativos por barrio (€/m² venta y €/m²/mes
// alquiler). Son datos sembrados para poder valorar anuncios contra la zona;
// no pretenden ser datos de mercado en tiempo real.
const ZONE_SEED: Array<{
  slug: string;
  name: string;
  district: string;
  description: string;
  saleRefPriceM2: number;
  rentRefPriceM2: number;
}> = [
  {
    slug: "el-carmen",
    name: "El Carmen",
    district: "Ciutat Vella",
    description:
      "Casco histórico con calles medievales, arte urbano y mucha vida nocturna. Fincas antiguas, pocas con ascensor.",
    saleRefPriceM2: 3450,
    rentRefPriceM2: 15.8,
  },
  {
    slug: "russafa",
    name: "Russafa",
    district: "L'Eixample",
    description:
      "El barrio de moda: cafeterías, galerías y mercado propio. Muy demandado, los precios llevan años subiendo.",
    saleRefPriceM2: 3350,
    rentRefPriceM2: 15.2,
  },
  {
    slug: "pla-del-remei",
    name: "Pla del Remei",
    district: "L'Eixample",
    description:
      "La milla de oro: fincas señoriales junto a la calle Colón y el Mercado de Colón. La zona más cara de la ciudad.",
    saleRefPriceM2: 4600,
    rentRefPriceM2: 17.5,
  },
  {
    slug: "extramurs",
    name: "Extramurs",
    district: "Extramurs",
    description:
      "Residencial consolidado junto al centro, con el jardín del Turia y el mercado de Abastos a mano.",
    saleRefPriceM2: 2900,
    rentRefPriceM2: 13.8,
  },
  {
    slug: "el-cabanyal",
    name: "El Cabanyal",
    district: "Poblats Marítims",
    description:
      "Antiguo barrio de pescadores con casas de azulejos a diez minutos de la playa. En plena revalorización.",
    saleRefPriceM2: 2450,
    rentRefPriceM2: 13.4,
  },
  {
    slug: "la-malvarrosa",
    name: "La Malvarrosa",
    district: "Poblats Marítims",
    description:
      "Primera línea de playa y paseo marítimo. Mucha demanda estacional; ojo con la diferencia invierno/verano.",
    saleRefPriceM2: 2100,
    rentRefPriceM2: 12.1,
  },
  {
    slug: "benimaclet",
    name: "Benimaclet",
    district: "Benimaclet",
    description:
      "Espíritu de pueblo dentro de la ciudad, muy estudiantil por la cercanía de las universidades.",
    saleRefPriceM2: 2350,
    rentRefPriceM2: 12.6,
  },
  {
    slug: "algiros",
    name: "Algirós",
    district: "Algirós",
    description:
      "Entre las universidades y la playa. Pisos de los 70-80 amplios, mercado marcado por el curso académico.",
    saleRefPriceM2: 2300,
    rentRefPriceM2: 12.3,
  },
  {
    slug: "campanar",
    name: "Campanar",
    district: "Campanar",
    description:
      "Zona en expansión junto al Turia y Nuevo Centro, con obra seminueva y buenas conexiones.",
    saleRefPriceM2: 2650,
    rentRefPriceM2: 12.9,
  },
  {
    slug: "patraix",
    name: "Patraix",
    district: "Patraix",
    description:
      "Barrio tranquilo y familiar con plaza de pueblo. Buena relación calidad-precio cerca del centro.",
    saleRefPriceM2: 1950,
    rentRefPriceM2: 11.2,
  },
  {
    slug: "jesus",
    name: "Jesús",
    district: "Jesús",
    description:
      "Residencial asequible al sur del centro, bien comunicado por metro. Predomina la vivienda de los 60-70.",
    saleRefPriceM2: 1800,
    rentRefPriceM2: 10.8,
  },
  {
    slug: "quatre-carreres",
    name: "Quatre Carreres",
    district: "Quatre Carreres",
    description:
      "Del entorno de la Ciudad de las Artes a barrios populares: precios muy distintos según la calle.",
    saleRefPriceM2: 2200,
    rentRefPriceM2: 11.9,
  },
  {
    slug: "la-saidia",
    name: "La Saïdia",
    district: "La Saïdia",
    description:
      "Al otro lado del Turia frente al centro histórico. Mezcla de finca antigua y edificios de los 80.",
    saleRefPriceM2: 1900,
    rentRefPriceM2: 11.4,
  },
  {
    slug: "camins-al-grau",
    name: "Camins al Grau",
    district: "Camins al Grau",
    description:
      "Eje entre el centro y el puerto (Ayora, Penya-roja). Mucho piso de los 90 con garaje y zonas nuevas.",
    saleRefPriceM2: 2400,
    rentRefPriceM2: 12.7,
  },
  {
    slug: "benicalap",
    name: "Benicalap",
    district: "Benicalap",
    description:
      "Barrio popular al noroeste con parque propio y obra nueva en el entorno de las torres de Beniferri.",
    saleRefPriceM2: 1850,
    rentRefPriceM2: 10.9,
  },
  {
    slug: "orriols",
    name: "Orriols",
    district: "Rascanya",
    description:
      "Una de las zonas más asequibles de la ciudad, en transformación y bien conectada por metro y tranvía.",
    saleRefPriceM2: 1600,
    rentRefPriceM2: 10.2,
  },
];

export const migration0005: Migration = {
  version: 5,
  name: "pisos_valencia",
  up(db) {
    // Cambio de dominio: la app pasa de gestor de tareas a buscador de pisos.
    // Corte limpio confirmado (sin datos reales de tareas en producción), así
    // que el dominio antiguo se elimina en lugar de convivir con el nuevo.
    // users y sessions se conservan: la autenticación no cambia.
    db.exec(`
      DROP TABLE IF EXISTS subtasks;
      DROP TABLE IF EXISTS task_tags;
      DROP TABLE IF EXISTS tags;
      DROP TABLE IF EXISTS tasks;
      DROP TABLE IF EXISTS projects;
    `);

    db.exec(`
      CREATE TABLE IF NOT EXISTS zones (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        slug TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        district TEXT NOT NULL,
        description TEXT NOT NULL,
        sale_ref_price_m2 REAL NOT NULL CHECK(sale_ref_price_m2 > 0),
        rent_ref_price_m2 REAL NOT NULL CHECK(rent_ref_price_m2 > 0),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS listings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        zone_id INTEGER NOT NULL REFERENCES zones(id) ON DELETE RESTRICT,
        title TEXT NOT NULL,
        description TEXT,
        operation TEXT NOT NULL CHECK(operation IN ('venta','alquiler')),
        price REAL NOT NULL CHECK(price > 0),
        area_m2 REAL NOT NULL CHECK(area_m2 > 0),
        rooms INTEGER NOT NULL CHECK(rooms >= 0),
        bathrooms INTEGER NOT NULL CHECK(bathrooms >= 1),
        floor INTEGER,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_listings_zone_id ON listings(zone_id);
      CREATE INDEX IF NOT EXISTS idx_listings_user_id ON listings(user_id);
      CREATE INDEX IF NOT EXISTS idx_listings_zone_operation ON listings(zone_id, operation);

      CREATE TABLE IF NOT EXISTS zone_reviews (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        zone_id INTEGER NOT NULL REFERENCES zones(id) ON DELETE CASCADE,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
        comment TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE(zone_id, user_id)
      );
      CREATE INDEX IF NOT EXISTS idx_zone_reviews_zone_id ON zone_reviews(zone_id);
      CREATE INDEX IF NOT EXISTS idx_zone_reviews_user_id ON zone_reviews(user_id);
    `);

    const now = new Date().toISOString();
    const insert = db.prepare(
      `INSERT INTO zones (slug, name, district, description, sale_ref_price_m2, rent_ref_price_m2, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    for (const zone of ZONE_SEED) {
      insert.run(
        zone.slug,
        zone.name,
        zone.district,
        zone.description,
        zone.saleRefPriceM2,
        zone.rentRefPriceM2,
        now,
        now,
      );
    }
  },
};
