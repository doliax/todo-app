import { ConflictError, NotFoundError } from "../errors/AppError.js";
import type { Tag } from "../models/tag.js";
import { tagRepository } from "../repositories/tagRepository.js";

export const tagService = {
  listTags(userId: number): Tag[] {
    return tagRepository.findAllByUser(userId);
  },

  createTag(userId: number, name: string, color?: string | null): Tag {
    if (tagRepository.findByName(userId, name)) {
      throw new ConflictError("Ya existe una etiqueta con ese nombre");
    }
    return tagRepository.create({ userId, name, color });
  },

  deleteTag(id: number, userId: number): void {
    const tag = tagRepository.findById(id);
    if (!tag || tag.userId !== userId) throw new NotFoundError("Etiqueta");
    tagRepository.remove(id);
  },
};
