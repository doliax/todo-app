import { NotFoundError } from "../errors/AppError.js";
import type { Zone, ZoneDetail, ZoneSummary } from "../models/zone.js";
import { zoneRepository } from "../repositories/zoneRepository.js";

export const zoneService = {
  listZones(): ZoneSummary[] {
    return zoneRepository.findAll();
  },

  getZone(id: number): ZoneDetail {
    const zone = zoneRepository.findSummaryById(id);
    if (!zone) throw new NotFoundError("Zona");
    return { ...zone, market: zoneRepository.marketStatsByZone(id) };
  },

  /** Comprobación compartida por listings y reviews antes de referenciar una zona. */
  requireZone(id: number): Zone {
    const zone = zoneRepository.findById(id);
    if (!zone) throw new NotFoundError("Zona");
    return zone;
  },
};
