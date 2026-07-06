import { h } from "preact";
import { useState } from "preact/hooks";
import htm from "htm";
import { ApiError } from "../api";
import { register } from "../state/auth";
import { showToast } from "../toast";

const html = htm.bind(h);

interface Props {
  onSwitch: () => void;
}

export function RegisterForm({ onSwitch }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: Event) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await register(email, password, displayName);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "No se pudo crear la cuenta", "error");
    } finally {
      setSubmitting(false);
    }
  }

  return html`
    <form class="auth-form" aria-label="Crear cuenta" onSubmit=${handleSubmit}>
      <label for="register-name">Nombre</label>
      <input
        id="register-name"
        type="text"
        autocomplete="name"
        required
        maxlength="80"
        value=${displayName}
        onInput=${(e: InputEvent) => setDisplayName((e.target as HTMLInputElement).value)}
      />
      <label for="register-email">Email</label>
      <input
        id="register-email"
        type="email"
        autocomplete="email"
        required
        value=${email}
        onInput=${(e: InputEvent) => setEmail((e.target as HTMLInputElement).value)}
      />
      <label for="register-password">Contraseña</label>
      <input
        id="register-password"
        type="password"
        autocomplete="new-password"
        required
        minlength="8"
        value=${password}
        onInput=${(e: InputEvent) => setPassword((e.target as HTMLInputElement).value)}
      />
      <button type="submit" disabled=${submitting}>Crear cuenta</button>
      <button type="button" class="link-button" onClick=${onSwitch}>
        ¿Ya tienes cuenta? Inicia sesión
      </button>
    </form>
  `;
}
