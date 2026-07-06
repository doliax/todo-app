import { NotFoundError } from "../errors/AppError.js";
import type { Project } from "../models/project.js";
import { projectRepository } from "../repositories/projectRepository.js";

function getOwnedProject(id: number, userId: number): Project {
  const project = projectRepository.findById(id);
  if (!project || project.userId !== userId) throw new NotFoundError("Proyecto");
  return project;
}

export const projectService = {
  listProjects(userId: number): Project[] {
    return projectRepository.findAllByUser(userId);
  },

  createProject(userId: number, name: string, color?: string | null): Project {
    return projectRepository.create({ userId, name, color });
  },

  getProject(id: number, userId: number): Project {
    return getOwnedProject(id, userId);
  },

  updateProject(
    id: number,
    userId: number,
    updates: { name?: string; color?: string | null },
  ): Project {
    getOwnedProject(id, userId);
    return projectRepository.update(id, updates)!;
  },

  deleteProject(id: number, userId: number): void {
    getOwnedProject(id, userId);
    projectRepository.remove(id);
  },
};
