import { signal } from "@preact/signals";
import { api } from "../api";
import type { User } from "../types";

export const currentUser = signal<User | null>(null);
export const authReady = signal(false);

export async function loadCurrentUser(): Promise<void> {
  try {
    currentUser.value = await api.auth.me();
  } catch {
    currentUser.value = null;
  } finally {
    authReady.value = true;
  }
}

export async function login(email: string, password: string): Promise<void> {
  currentUser.value = await api.auth.login(email, password);
}

export async function register(
  email: string,
  password: string,
  displayName: string,
): Promise<void> {
  currentUser.value = await api.auth.register(email, password, displayName);
}

export async function logout(): Promise<void> {
  await api.auth.logout();
  currentUser.value = null;
}
