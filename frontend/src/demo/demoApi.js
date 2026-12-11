// Modo demonstração: responde às chamadas da API com dados fictícios,
// sem backend, sem banco de dados e sem credenciais reais.
// Ativado com VITE_DEMO_MODE=true no build.

export const isDemoMode = import.meta.env.VITE_DEMO_MODE === "true";

const SESSION_KEY = "controle_recargas_demo_session";

const demoUser = {
  user_name: "Usuário Demonstração",
  registration: "demo",
  user_perfil: "admin",
  reuse_operators: false,
  ambient: "demo",
};

let operators = [
  { id: 1, name: "Ana Beatriz Souza", registration: "1001" },
  { id: 2, name: "Carlos Eduardo Lima", registration: "1002" },
  { id: 3, name: "Fernanda Oliveira", registration: "1003" },
  { id: 4, name: "Gabriel Santos", registration: "1004" },
  { id: 5, name: "Juliana Costa", registration: "1005" },
  { id: 6, name: "Lucas Almeida", registration: "1006" },
  { id: 7, name: "Mariana Ferreira", registration: "1007" },
  { id: 8, name: "Pedro Henrique Rocha", registration: "1008" },
  { id: 9, name: "Rafaela Martins", registration: "1009" },
  { id: 10, name: "Thiago Carvalho", registration: "1010" },
];

let users = [
  { id: 1, name: "Usuário Demonstração", registration: "demo", perfil: "admin" },
  { id: 2, name: "Maria Clara Ribeiro", registration: "2001", perfil: "colab" },
  { id: 3, name: "João Victor Pereira", registration: "2002", perfil: "colab" },
];

let meta = 55000;
let nextOperatorId = 11;
let nextUserId = 4;

// Gerador simples e determinístico, para a demo ser estável a cada acesso.
function createRandom(seed) {
  let value = seed;
  return () => {
    value = (value * 9301 + 49297) % 233280;
    return value / 233280;
  };
}

// Vendas fictícias do mês atual, do dia 1 até hoje.
function generateSales() {
  const random = createRandom(42);
  const sales = [];
  const today = new Date();
  const values = [10, 15, 20, 25, 30, 40, 50];

  for (let day = 1; day <= today.getDate(); day++) {
    operators.forEach((operator) => {
      const salesCount = 4 + Math.floor(random() * 7);
      for (let index = 0; index < salesCount; index++) {
        const roll = random();
        const estado =
          roll < 0.92 ? "Efetuada PDV " : roll < 0.97 ? "Cancelada" : "Pendente";
        const date = new Date(today.getFullYear(), today.getMonth(), day, 12);
        sales.push({
          operador: operator.registration,
          estado,
          valor: values[Math.floor(random() * values.length)],
          data: date.toISOString(),
        });
      }
    });
  }

  return sales;
}

let sales = generateSales();

function response(data, status = 200) {
  return Promise.resolve({ data, status });
}

function demoError(message) {
  const error = new Error(message);
  error.response = { status: 400, data: { error: message } };
  return Promise.reject(error);
}

function isLoggedIn() {
  return sessionStorage.getItem(SESSION_KEY) === "true";
}

const routes = {
  "post /api/auth/login.php": (data) => {
    if (data && data.username === "demo" && data.password === "demo") {
      sessionStorage.setItem(SESSION_KEY, "true");
      return response({
        message: "Login realizado com sucesso.",
        ...demoUser,
      });
    }
    return response({ message: "Matrícula ou senha incorretos. Na demonstração, use demo e demo." });
  },
  "get /api/auth/logout.php": () => {
    sessionStorage.removeItem(SESSION_KEY);
    return response({ message: "Logout realizado." });
  },
  "get /api/auth/check_is_auth.php": () =>
    response({ is_auth: isLoggedIn() }),
  "get /api/auth/session_data.php": () =>
    response({
      session: isLoggedIn()
        ? {
            user_name: demoUser.user_name,
            user_registration: demoUser.registration,
            user_perfil: demoUser.user_perfil,
            usingSacOperadores: false,
            ambient: demoUser.ambient,
          }
        : null,
    }),
  "get /api/reports/report.php": () => response(sales),
  "get /api/meta/meta.php": () => response(meta),
  "put /api/meta/meta.php": (data) => {
    const newMeta = Number(data && data.meta);
    if (!newMeta || newMeta <= 0) {
      return demoError("Informe uma meta válida.");
    }
    meta = newMeta;
    return response({ message: "Meta atualizada na demonstração." });
  },
  "post /api/data/processCSV.php": () =>
    response({
      message: "Demonstração: importação simulada, os dados fictícios foram mantidos.",
      status: "success",
    }),
  "get /api/data/last_upload.php": () =>
    response({ last_updated: new Date().toISOString() }),
  "get /api/data/download_demo_csv.php": () => {
    const header = "operador,estado,valor,data\n";
    const lines = sales
      .slice(0, 50)
      .map((sale) => `${sale.operador},${sale.estado.trim()},${sale.valor},${sale.data}`)
      .join("\n");
    return response(header + lines);
  },
  "get /api/operators/operators.php": () => response([...operators]),
  "post /api/operators/operators.php": (data) => {
    const operator = {
      id: nextOperatorId++,
      name: data.name,
      registration: String(data.registration),
    };
    operators = [...operators, operator];
    return response({
      status: { success: true, message: "Operador cadastrado na demonstração.", operator },
    });
  },
  "put /api/operators/operators.php": (data) => {
    const operator = {
      id: data.id,
      name: data.name,
      registration: String(data.registration),
    };
    operators = operators.map((item) => (item.id === data.id ? operator : item));
    return response({
      status: { success: true, message: "Operador atualizado na demonstração.", operator },
    });
  },
  "get /api/users/users.php": () => response([...users]),
  "post /api/users/users.php": (data) => {
    const user = {
      id: nextUserId++,
      name: data.name,
      registration: String(data.registration),
      perfil: data.perfil,
    };
    users = [...users, user];
    return response({
      status: { success: true, message: "Usuário cadastrado na demonstração.", user },
    });
  },
  "put /api/users/users.php": (data) => {
    const current = users.find((user) => user.id === data.id) || {};
    const user = {
      ...current,
      id: data.id,
      name: data.name || current.name,
      registration: String(data.registration || current.registration),
      perfil: data.perfil || current.perfil,
    };
    users = users.map((item) => (item.id === data.id ? user : item));
    return response({
      status: { success: true, message: "Usuário atualizado na demonstração.", user },
    });
  },
  "get /api/install/check_install.php": () => response({ installed: true }),
};

export function demoApi(method, route, data) {
  const deleteOperator = route.match(/^\/api\/operators\/operators\.php\/(\d+)$/);
  if (method === "delete" && deleteOperator) {
    const id = Number(deleteOperator[1]);
    operators = operators.filter((operator) => operator.id !== id);
    return response({ success: true, message: "Operador excluído na demonstração." });
  }

  const deleteUser = route.match(/^\/api\/users\/users\.php\/(\d+)$/);
  if (method === "delete" && deleteUser) {
    const id = Number(deleteUser[1]);
    users = users.filter((user) => user.id !== id);
    return response({ success: true, message: "Usuário excluído na demonstração." });
  }

  const handler = routes[`${method} ${route.split("?")[0]}`];
  if (!handler) {
    return demoError("Recurso não disponível na demonstração.");
  }
  return handler(data);
}
