import { h } from "preact";
import { useState } from "preact/hooks";
import htm from "htm";
import { LoginForm } from "./LoginForm";
import { RegisterForm } from "./RegisterForm";

const html = htm.bind(h);

export function AuthScreen() {
  const [mode, setMode] = useState<"login" | "register">("login");

  return html`
    <main class="auth-screen">
      <div class="auth-card">
        <h1 id="main-heading">Tareas</h1>
        ${mode === "login"
          ? html`<${LoginForm} onSwitch=${() => setMode("register")} />`
          : html`<${RegisterForm} onSwitch=${() => setMode("login")} />`}
      </div>
    </main>
  `;
}
