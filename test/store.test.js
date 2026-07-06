const test = require("node:test");
const assert = require("node:assert/strict");
const store = require("../store");

test.beforeEach(() => store.reset());

test("crea una tarea con valores por defecto", () => {
  const task = store.create("Comprar pan");
  assert.equal(task.title, "Comprar pan");
  assert.equal(task.completed, false);
  assert.ok(task.id);
});

test("lista todas las tareas creadas", () => {
  store.create("Uno");
  store.create("Dos");
  assert.equal(store.list().length, 2);
});

test("actualiza una tarea existente", () => {
  const task = store.create("Lavar el coche");
  const updated = store.update(task.id, { completed: true });
  assert.equal(updated.completed, true);
});

test("actualizar una tarea inexistente devuelve null", () => {
  assert.equal(store.update(999, { completed: true }), null);
});

test("elimina una tarea existente", () => {
  const task = store.create("Tarea temporal");
  assert.equal(store.remove(task.id), true);
  assert.equal(store.list().length, 0);
});

test("eliminar una tarea inexistente devuelve false", () => {
  assert.equal(store.remove(999), false);
});
