import { h } from "preact";
import { useState } from "preact/hooks";
import htm from "htm";
import { ApiError } from "../api";
import { login } from "../state/auth";
import { showToast } from "../toast";

const html = htm.bind(h);

interface Props {
  onSwitch: () => void;
}

export function LoginForm({ onSwitch }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: Event) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await login(email, password);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "No se pudo iniciar sesión", "error");
    } finally {
      setSubmitting(false);
    }
  }

  return html`
    <form class="auth-form" aria-label="Iniciar sesión" onSubmit=${handleSubmit}>
      <label for="login-email">Email</label>
      <input
        id="login-email"
        type="email"
        autocomplete="email"
        required
        value=${email}
        onInput=${(e: InputEvent) => setEmail((e.target as HTMLInputElement).value)}
      />
      <label for="login-password">Contraseña</label>
      <input
        id="login-password"
        type="password"
        autocomplete="current-password"
        required
        value=${password}
        onInput=${(e: InputEvent) => setPassword((e.target as HTMLInputElement).value)}
      />
      <button type="submit" disabled=${submitting}>Iniciar sesión</button>
      <button type="button" class="link-button" onClick=${onSwitch}>
        ¿No tienes cuenta? Regístrate
      </button>
    </form>
  `;
}
