import { h } from "preact";
import htm from "htm";
import type { Priority } from "../types";

const html = htm.bind(h);

const LABELS: Record<Priority, string> = {
  low: "Baja",
  medium: "Media",
  high: "Alta",
  urgent: "Urgente",
};

interface Props {
  priority: Priority;
}

export function PriorityBadge({ priority }: Props) {
  return html`<span class="priority-badge priority-${priority}">${LABELS[priority]}</span>`;
}
