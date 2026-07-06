import { beforeEach, describe, expect, it, vi } from "vitest";
import { ConflictError, NotFoundError } from "../../src/errors/AppError.js";
import { tagRepository } from "../../src/repositories/tagRepository.js";
import { tagService } from "../../src/services/tagService.js";

vi.mock("../../src/repositories/tagRepository.js", () => ({
  tagRepository: {
    findAllByUser: vi.fn(),
    findById: vi.fn(),
    findByName: vi.fn(),
    create: vi.fn(),
    remove: vi.fn(),
  },
}));

const mockedTag = { id: 1, userId: 1, name: "urgente", color: null };

describe("tagService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("lista las etiquetas del usuario", () => {
    vi.mocked(tagRepository.findAllByUser).mockReturnValue([mockedTag]);
    expect(tagService.listTags(1)).toEqual([mockedTag]);
  });

  it("crea una etiqueta nueva", () => {
    vi.mocked(tagRepository.findByName).mockReturnValue(undefined);
    vi.mocked(tagRepository.create).mockReturnValue(mockedTag);
    expect(tagService.createTag(1, "urgente")).toEqual(mockedTag);
  });

  it("lanza ConflictError si la etiqueta ya existe para el usuario", () => {
    vi.mocked(tagRepository.findByName).mockReturnValue(mockedTag);
    expect(() => tagService.createTag(1, "urgente")).toThrow(ConflictError);
  });

  it("lanza NotFoundError al eliminar una etiqueta de otro usuario", () => {
    vi.mocked(tagRepository.findById).mockReturnValue({ ...mockedTag, userId: 999 });
    expect(() => tagService.deleteTag(1, 1)).toThrow(NotFoundError);
  });

  it("elimina una etiqueta propia", () => {
    vi.mocked(tagRepository.findById).mockReturnValue(mockedTag);
    expect(() => tagService.deleteTag(1, 1)).not.toThrow();
    expect(tagRepository.remove).toHaveBeenCalledWith(1);
  });
});
