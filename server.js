const express = require("express");
const path = require("path");
const store = require("./store");

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/tasks", (req, res) => {
  res.json(store.list());
});

app.post("/api/tasks", (req, res) => {
  const { title } = req.body;
  if (!title || !title.trim()) {
    return res.status(400).json({ error: "El título es obligatorio" });
  }
  res.status(201).json(store.create(title.trim()));
});

app.patch("/api/tasks/:id", (req, res) => {
  const id = Number(req.params.id);
  const task = store.update(id, req.body);
  if (!task) return res.status(404).json({ error: "Tarea no encontrada" });
  res.json(task);
});

app.delete("/api/tasks/:id", (req, res) => {
  const id = Number(req.params.id);
  const ok = store.remove(id);
  if (!ok) return res.status(404).json({ error: "Tarea no encontrada" });
  res.status(204).end();
});

const PORT = process.env.PORT || 3000;
if (require.main === module) {
  app.listen(PORT, () => console.log(`Servidor en http://localhost:${PORT}`));
}

module.exports = app;
