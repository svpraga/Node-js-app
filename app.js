const http = require("http");

const PORT = 3000;

// In-memory data store
const todos = [
  { id: 1, task: "Learn Node.js", done: false, priority: false },
  { id: 2, task: "Build an API", done: false, priority: false },
];
let nextId = 3;

// Helper: parse request body
function getBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        reject(new Error("Invalid JSON"));
      }
    });
  });
}

// Helper: send JSON response
function send(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(data, null, 2));
}

// Router
const server = http.createServer(async (req, res) => {
  const { method, url } = req;

  try {
    // GET /              → welcome message
    if (method === "GET" && url === "/") {
      return send(res, 200, { message: "Welcome to the Todo API 🎉" });
    }

    // GET /todos         → list all todos
    if (method === "GET" && url === "/todos") {
      return send(res, 200, todos);
    }

    // GET /todos/priority → list only priority todos
    if (method === "GET" && url === "/todos/priority") {
      const priorityTodos = todos.filter((t) => t.priority);
      return send(res, 200, priorityTodos);
    }

    // POST /todos        → create a todo
    if (method === "POST" && url === "/todos") {
      const body = await getBody(req);
      if (!body.task) return send(res, 400, { error: "task is required" });
      const todo = {
        id: nextId++,
        task: body.task,
        done: false,
        priority: body.priority === true,
      };
      todos.push(todo);
      return send(res, 201, todo);
    }

    // PATCH /todos/:id   → update done and/or priority
    const patchMatch = url.match(/^\/todos\/(\d+)$/);
    if (method === "PATCH" && patchMatch) {
      const id = Number(patchMatch[1]);
      const todo = todos.find((t) => t.id === id);
      if (!todo) return send(res, 404, { error: "Todo not found" });
      const body = await getBody(req);
      if (typeof body.done === "boolean") todo.done = body.done;
      if (typeof body.priority === "boolean") todo.priority = body.priority;
      return send(res, 200, todo);
    }

    // DELETE /todos/:id  → remove a todo
    const deleteMatch = url.match(/^\/todos\/(\d+)$/);
    if (method === "DELETE" && deleteMatch) {
      const id = Number(deleteMatch[1]);
      const idx = todos.findIndex((t) => t.id === id);
      if (idx === -1) return send(res, 404, { error: "Todo not found" });
      const [removed] = todos.splice(idx, 1);
      return send(res, 200, { message: "Deleted", todo: removed });
    }

    // 404 fallback
    send(res, 404, { error: "Route not found" });
  } catch (err) {
    send(res, 500, { error: err.message });
  }
});

server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
  console.log("\nAvailable routes:");
  console.log("  GET    /                → Welcome message");
  console.log("  GET    /todos           → List all todos");
  console.log("  GET    /todos/priority  → List priority todos only");
  console.log("  POST   /todos           → Create todo { task, priority? }");
  console.log("  PATCH  /todos/:id       → Update { done?, priority? }");
  console.log("  DELETE /todos/:id       → Delete a todo");
});
