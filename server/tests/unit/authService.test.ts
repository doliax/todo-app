import { hashSync } from "bcryptjs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ConflictError, UnauthorizedError } from "../../src/errors/AppError.js";
import { sessionRepository } from "../../src/repositories/sessionRepository.js";
import { userRepository } from "../../src/repositories/userRepository.js";
import { authService } from "../../src/services/authService.js";

vi.mock("../../src/repositories/userRepository.js", () => ({
  userRepository: { findByEmail: vi.fn(), findById: vi.fn(), create: vi.fn() },
}));

vi.mock("../../src/repositories/sessionRepository.js", () => ({
  sessionRepository: { create: vi.fn(), findById: vi.fn(), deleteById: vi.fn(), deleteExpired: vi.fn() },
}));

const mockedUser = {
  id: 1,
  email: "ana@example.com",
  displayName: "Ana",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("authService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("registra un usuario nuevo y crea una sesión", async () => {
    vi.mocked(userRepository.findByEmail).mockReturnValue(undefined);
    vi.mocked(userRepository.create).mockReturnValue(mockedUser);

    const result = await authService.register("ana@example.com", "supersecreta", "Ana");

    expect(userRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ email: "ana@example.com", displayName: "Ana" }),
    );
    expect(sessionRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ userId: mockedUser.id }),
    );
    expect(result.user).toEqual(mockedUser);
    expect(result.token).toHaveLength(64);
  });

  it("lanza ConflictError si el email ya existe", async () => {
    vi.mocked(userRepository.findByEmail).mockReturnValue({ ...mockedUser, passwordHash: "hash" });

    await expect(authService.register("ana@example.com", "supersecreta", "Ana")).rejects.toThrow(
      ConflictError,
    );
  });

  it("lanza UnauthorizedError con credenciales inválidas", async () => {
    vi.mocked(userRepository.findByEmail).mockReturnValue(undefined);

    await expect(authService.login("ana@example.com", "loquesea")).rejects.toThrow(UnauthorizedError);
  });

  it("inicia sesión con credenciales válidas", async () => {
    vi.mocked(userRepository.findByEmail).mockReturnValue({
      ...mockedUser,
      passwordHash: hashSync("supersecreta", 10),
    });

    const result = await authService.login("ana@example.com", "supersecreta");
    expect(result.user).toEqual(mockedUser);
  });

  it("elimina la sesión al cerrar sesión", () => {
    authService.logout("un-token-cualquiera");
    expect(sessionRepository.deleteById).toHaveBeenCalledOnce();
  });
});
