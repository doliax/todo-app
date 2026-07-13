import { z } from "zod";

const operationEnum = z.enum(["venta", "alquiler"]);

// Límites de cordura: rechazan errores de tecleo obvios (un alquiler de
// 50 millones, un piso de 3 m²) sin restringir anuncios legítimos.
const listingFields = {
  zoneId: z.number().int().positive(),
  title: z.string().trim().min(1, "El título es obligatorio").max(120),
  description: z.string().trim().max(2000).nullable(),
  operation: operationEnum,
  price: z.number().positive().max(10_000_000),
  areaM2: z.number().positive().min(10).max(1000),
  rooms: z.number().int().min(0).max(20),
  bathrooms: z.number().int().min(1).max(10),
  floor: z.number().int().min(-2).max(60).nullable(),
};

export const createListingSchema = z.object({
  body: z.object({
    zoneId: listingFields.zoneId,
    title: listingFields.title,
    description: listingFields.description.optional(),
    operation: listingFields.operation,
    price: listingFields.price,
    areaM2: listingFields.areaM2,
    rooms: listingFields.rooms,
    bathrooms: listingFields.bathrooms,
    floor: listingFields.floor.optional(),
  }),
});

export const updateListingSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z
    .object({
      zoneId: listingFields.zoneId.optional(),
      title: listingFields.title.optional(),
      description: listingFields.description.optional(),
      operation: listingFields.operation.optional(),
      price: listingFields.price.optional(),
      areaM2: listingFields.areaM2.optional(),
      rooms: listingFields.rooms.optional(),
      bathrooms: listingFields.bathrooms.optional(),
      floor: listingFields.floor.optional(),
    })
    .refine((data) => Object.values(data).some((value) => value !== undefined), {
      message: "Debe indicar al menos un campo para actualizar",
    }),
});

export const listingIdSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
});

export const searchListingsSchema = z.object({
  query: z.object({
    zoneId: z.coerce.number().int().positive().optional(),
    operation: operationEnum.optional(),
    minPrice: z.coerce.number().positive().optional(),
    maxPrice: z.coerce.number().positive().optional(),
    minRooms: z.coerce.number().int().min(0).optional(),
    q: z.string().trim().max(120).optional(),
    // No usar z.coerce.boolean(): convierte "false" en true por ser string no vacío.
    mine: z
      .enum(["true", "false"])
      .transform((value) => value === "true")
      .optional(),
    sort: z.enum(["createdAt", "price", "pricePerM2", "areaM2"]).optional(),
    order: z.enum(["asc", "desc"]).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
    offset: z.coerce.number().int().min(0).optional(),
  }),
});
