import { h } from "preact";
import { useState } from "preact/hooks";
import htm from "htm";
import { ApiError, api } from "../api";
import { loadListings } from "../state/listings";
import { refreshZoneData, selectedZoneId, zones } from "../state/zones";
import { showToast } from "../toast";
import type { Operation } from "../types";

const html = htm.bind(h);

interface Props {
  onPublished: () => void;
}

export function ListingForm({ onPublished }: Props) {
  const [title, setTitle] = useState("");
  const [zoneId, setZoneId] = useState<number>(selectedZoneId.value ?? zones.value[0]?.id ?? 0);
  const [operation, setOperation] = useState<Operation>("venta");
  const [price, setPrice] = useState("");
  const [areaM2, setAreaM2] = useState("");
  const [rooms, setRooms] = useState("2");
  const [bathrooms, setBathrooms] = useState("1");
  const [floor, setFloor] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: Event) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.listings.create({
        zoneId,
        title: title.trim(),
        operation,
        price: Number(price),
        areaM2: Number(areaM2),
        rooms: Number(rooms),
        bathrooms: Number(bathrooms),
        floor: floor === "" ? null : Number(floor),
        description: description.trim() || null,
      });
      showToast("Anuncio publicado", "info");
      await loadListings();
      await refreshZoneData();
      onPublished();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "No se pudo publicar el anuncio", "error");
    } finally {
      setSubmitting(false);
    }
  }

  const bind = (setter: (v: string) => void) => (e: InputEvent) =>
    setter((e.target as HTMLInputElement).value);

  return html`
    <form id="listing-form" class="listing-form" aria-label="Publicar piso" onSubmit=${handleSubmit}>
      <div class="field field-wide">
        <label for="listing-title">Título</label>
        <input
          id="listing-title"
          required
          maxlength="120"
          placeholder="Piso luminoso junto al mercado…"
          value=${title}
          onInput=${bind(setTitle)}
        />
      </div>
      <div class="field">
        <label for="listing-zone">Zona</label>
        <select
          id="listing-zone"
          value=${String(zoneId)}
          onChange=${(e: Event) => setZoneId(Number((e.target as HTMLSelectElement).value))}
        >
          ${zones.value.map((z) => html`<option key=${z.id} value=${String(z.id)}>${z.name}</option>`)}
        </select>
      </div>
      <div class="field">
        <label for="listing-operation">Operación</label>
        <select
          id="listing-operation"
          value=${operation}
          onChange=${(e: Event) =>
            setOperation((e.target as HTMLSelectElement).value as Operation)}
        >
          <option value="venta">Venta</option>
          <option value="alquiler">Alquiler</option>
        </select>
      </div>
      <div class="field">
        <label for="listing-price">${operation === "alquiler" ? "Precio (€/mes)" : "Precio (€)"}</label>
        <input
          id="listing-price"
          type="number"
          required
          min="1"
          step="any"
          value=${price}
          onInput=${bind(setPrice)}
        />
      </div>
      <div class="field">
        <label for="listing-area">Superficie (m²)</label>
        <input
          id="listing-area"
          type="number"
          required
          min="10"
          max="1000"
          step="any"
          value=${areaM2}
          onInput=${bind(setAreaM2)}
        />
      </div>
      <div class="field">
        <label for="listing-rooms">Habitaciones</label>
        <input
          id="listing-rooms"
          type="number"
          required
          min="0"
          max="20"
          value=${rooms}
          onInput=${bind(setRooms)}
        />
      </div>
      <div class="field">
        <label for="listing-bathrooms">Baños</label>
        <input
          id="listing-bathrooms"
          type="number"
          required
          min="1"
          max="10"
          value=${bathrooms}
          onInput=${bind(setBathrooms)}
        />
      </div>
      <div class="field">
        <label for="listing-floor">Planta (opcional)</label>
        <input
          id="listing-floor"
          type="number"
          min="-2"
          max="60"
          placeholder="0 = bajo"
          value=${floor}
          onInput=${bind(setFloor)}
        />
      </div>
      <div class="field field-wide">
        <label for="listing-description">Descripción (opcional)</label>
        <input
          id="listing-description"
          maxlength="2000"
          placeholder="Reformado en 2024, balcón a la calle…"
          value=${description}
          onInput=${bind(setDescription)}
        />
      </div>
      <button type="submit" disabled=${submitting}>Publicar anuncio</button>
    </form>
  `;
}
