import { h, render } from "preact";
import htm from "htm";
import "./style.css";
import { AuthScreen } from "./components/AuthScreen";
import { Dashboard } from "./components/Dashboard";
import { authReady, currentUser, loadCurrentUser } from "./state/auth";

const html = htm.bind(h);

function App() {
  if (!authReady.value) return null;
  return currentUser.value ? html`<${Dashboard} />` : html`<${AuthScreen} />`;
}

const root = document.getElementById("app");
if (!root) throw new Error("Falta el elemento #app en index.html");
render(html`<${App} />`, root);

void loadCurrentUser();
