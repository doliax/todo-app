let tasks = [];
let nextId = 1;

function list() {
  return tasks;
}

function get(id) {
  return tasks.find((t) => t.id === id);
}

function create(title) {
  const task = {
    id: nextId++,
    title,
    completed: false,
    createdAt: new Date().toISOString(),
  };
  tasks.push(task);
  return task;
}

function update(id, updates) {
  const task = get(id);
  if (!task) return null;
  Object.assign(task, updates);
  return task;
}

function remove(id) {
  const index = tasks.findIndex((t) => t.id === id);
  if (index === -1) return false;
  tasks.splice(index, 1);
  return true;
}

function reset() {
  tasks = [];
  nextId = 1;
}

module.exports = { list, get, create, update, remove, reset };
