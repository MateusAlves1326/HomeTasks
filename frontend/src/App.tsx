import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import {
  completeTask,
  createMember,
  createTask,
  getFamily,
  listTasks,
  login,
  register
} from "./api";
import type { AuthUser, FamilyMember, Task } from "./types";

type AuthMode = "login" | "register";

type AuthForm = {
  name: string;
  email: string;
  password: string;
};

type MemberForm = {
  name: string;
  email: string;
  password: string;
  role: "parent" | "child";
};

type TaskForm = {
  title: string;
  description: string;
  responsible_id: string;
  due_at: string;
};

function toApiDateTime(value: string): string {
  if (!value) {
    return value;
  }

  return value.length === 16 ? `${value}:00` : value;
}

function App() {
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [authForm, setAuthForm] = useState<AuthForm>({ name: "", email: "", password: "" });
  const [memberForm, setMemberForm] = useState<MemberForm>({
    name: "",
    email: "",
    password: "",
    role: "child"
  });
  const [taskForm, setTaskForm] = useState<TaskForm>({
    title: "",
    description: "",
    responsible_id: "",
    due_at: ""
  });

  const [token, setToken] = useState<string | null>(localStorage.getItem("hometasks_token"));
  const [user, setUser] = useState<AuthUser | null>(() => {
    const raw = localStorage.getItem("hometasks_user");
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  });
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [message, setMessage] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);

  const isParent = user?.role === "parent";

  const ownTasksSummary = useMemo(() => {
    const pending = tasks.filter((task) => task.status === "pending").length;
    const completed = tasks.filter((task) => task.status === "completed").length;
    return { pending, completed };
  }, [tasks]);

  useEffect(() => {
    if (!token) {
      return;
    }

    void loadDashboard(token);
  }, [token]);

  async function loadDashboard(activeToken: string): Promise<void> {
    try {
      setLoading(true);
      const [family, tasksResponse] = await Promise.all([getFamily(activeToken), listTasks(activeToken)]);
      setMembers(family.members);
      setTasks(tasksResponse);
    } catch (error) {
      handleError(error);
    } finally {
      setLoading(false);
    }
  }

  function saveSession(nextToken: string, nextUser: AuthUser): void {
    localStorage.setItem("hometasks_token", nextToken);
    localStorage.setItem("hometasks_user", JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
  }

  function logout(): void {
    localStorage.removeItem("hometasks_token");
    localStorage.removeItem("hometasks_user");
    setToken(null);
    setUser(null);
    setTasks([]);
    setMembers([]);
    setMessage("Sessao encerrada.");
  }

  function handleError(error: unknown): void {
    const text = error instanceof Error ? error.message : "Erro inesperado.";
    setMessage(text);
  }

  async function submitAuth(event: FormEvent): Promise<void> {
    event.preventDefault();

    try {
      setLoading(true);
      setMessage("");

      const response =
        authMode === "register"
          ? await register(authForm.name, authForm.email, authForm.password)
          : await login(authForm.email, authForm.password);

      saveSession(response.token, response.user);
      setMessage("Login realizado com sucesso.");
      setAuthForm({ name: "", email: "", password: "" });
    } catch (error) {
      handleError(error);
    } finally {
      setLoading(false);
    }
  }

  async function submitMember(event: FormEvent): Promise<void> {
    event.preventDefault();
    if (!token) {
      return;
    }

    try {
      setLoading(true);
      await createMember(token, memberForm);
      setMemberForm({ name: "", email: "", password: "", role: "child" });
      await loadDashboard(token);
      setMessage("Membro criado com sucesso.");
    } catch (error) {
      handleError(error);
    } finally {
      setLoading(false);
    }
  }

  async function submitTask(event: FormEvent): Promise<void> {
    event.preventDefault();
    if (!token || !taskForm.responsible_id) {
      return;
    }

    try {
      setLoading(true);
      await createTask(token, {
        title: taskForm.title,
        description: taskForm.description,
        responsible_id: Number(taskForm.responsible_id),
        due_at: toApiDateTime(taskForm.due_at)
      });

      setTaskForm({ title: "", description: "", responsible_id: "", due_at: "" });
      await loadDashboard(token);
      setMessage("Tarefa criada.");
    } catch (error) {
      handleError(error);
    } finally {
      setLoading(false);
    }
  }

  async function markTaskAsCompleted(taskId: number): Promise<void> {
    if (!token) {
      return;
    }

    try {
      setLoading(true);
      await completeTask(token, taskId);
      await loadDashboard(token);
      setMessage("Tarefa concluida.");
    } catch (error) {
      handleError(error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto min-h-screen w-full max-w-6xl px-4 py-8">
      <header className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h1 className="m-0 text-4xl font-extrabold tracking-tight text-brand-night md:text-5xl">HomeTasks</h1>
          <p className="mt-2 text-sm text-brand-muted md:text-base">
            Rotina da familia com responsabilidade compartilhada.
          </p>
        </div>
        {user ? (
          <button
            className="rounded-xl bg-brand-night px-4 py-2 font-semibold text-white"
            onClick={logout}
            type="button"
          >
            Sair
          </button>
        ) : null}
      </header>

      {message ? (
        <div className="mb-4 rounded-2xl border border-brand-gold-line bg-brand-gold px-4 py-3 text-brand-gold-text">
          {message}
        </div>
      ) : null}

      {!token || !user ? (
        <section className="mx-auto max-w-xl rounded-[20px] border border-brand-line bg-brand-panel p-4 shadow-[0_8px_26px_rgba(44,30,9,0.08)] backdrop-blur">
          <div className="mb-4 grid grid-cols-2 rounded-full bg-brand-chip p-1">
            <button
              className={`rounded-full px-3 py-2 font-semibold ${authMode === "login" ? "bg-brand-night text-white" : "text-brand-night"}`}
              onClick={() => setAuthMode("login")}
              type="button"
            >
              Entrar
            </button>
            <button
              className={`rounded-full px-3 py-2 font-semibold ${authMode === "register" ? "bg-brand-night text-white" : "text-brand-night"}`}
              onClick={() => setAuthMode("register")}
              type="button"
            >
              Criar conta
            </button>
          </div>

          <form className="grid gap-3" onSubmit={(event) => void submitAuth(event)}>
            {authMode === "register" ? (
              <label className="grid gap-1 text-sm font-semibold text-brand-night">
                Nome
                <input
                  className="rounded-xl border border-brand-line bg-white/90 px-3 py-2"
                  required
                  value={authForm.name}
                  onChange={(event) => setAuthForm({ ...authForm, name: event.target.value })}
                />
              </label>
            ) : null}

            <label className="grid gap-1 text-sm font-semibold text-brand-night">
              Email
              <input
                className="rounded-xl border border-brand-line bg-white/90 px-3 py-2"
                required
                type="email"
                value={authForm.email}
                onChange={(event) => setAuthForm({ ...authForm, email: event.target.value })}
              />
            </label>

            <label className="grid gap-1 text-sm font-semibold text-brand-night">
              Senha
              <input
                className="rounded-xl border border-brand-line bg-white/90 px-3 py-2"
                required
                type="password"
                minLength={6}
                value={authForm.password}
                onChange={(event) => setAuthForm({ ...authForm, password: event.target.value })}
              />
            </label>

            <button
              className="rounded-xl bg-brand-cta px-4 py-3 font-bold text-white disabled:cursor-default disabled:opacity-60"
              disabled={loading}
              type="submit"
            >
              {loading ? "Aguarde..." : authMode === "register" ? "Criar conta" : "Entrar"}
            </button>
          </form>
        </section>
      ) : (
        <main className="grid gap-4">
          <section className="rounded-[20px] border border-brand-line bg-brand-panel p-4 shadow-[0_8px_26px_rgba(44,30,9,0.08)] backdrop-blur">
            <h2 className="m-0 text-2xl font-bold text-brand-night">Ola, {user.name}</h2>
            <p className="mt-2 text-brand-muted">
              Perfil: <strong>{user.role === "parent" ? "Pai/Mae" : "Filho"}</strong>
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="rounded-full bg-brand-chip px-3 py-1 text-sm">Pendentes: {ownTasksSummary.pending}</span>
              <span className="rounded-full bg-brand-chip px-3 py-1 text-sm">Concluidas: {ownTasksSummary.completed}</span>
              <span className="rounded-full bg-brand-chip px-3 py-1 text-sm">Membros: {members.length}</span>
            </div>
          </section>

          {isParent ? (
            <section className="grid gap-4 lg:grid-cols-2">
              <article className="rounded-[20px] border border-brand-line bg-brand-panel p-4 shadow-[0_8px_26px_rgba(44,30,9,0.08)] backdrop-blur">
                <h3 className="m-0 text-xl font-bold text-brand-night">Novo membro</h3>
                <form className="mt-3 grid gap-3" onSubmit={(event) => void submitMember(event)}>
                  <label className="grid gap-1 text-sm font-semibold text-brand-night">
                    Nome
                    <input
                      className="rounded-xl border border-brand-line bg-white/90 px-3 py-2"
                      required
                      value={memberForm.name}
                      onChange={(event) => setMemberForm({ ...memberForm, name: event.target.value })}
                    />
                  </label>
                  <label className="grid gap-1 text-sm font-semibold text-brand-night">
                    Email
                    <input
                      className="rounded-xl border border-brand-line bg-white/90 px-3 py-2"
                      required
                      type="email"
                      value={memberForm.email}
                      onChange={(event) => setMemberForm({ ...memberForm, email: event.target.value })}
                    />
                  </label>
                  <label className="grid gap-1 text-sm font-semibold text-brand-night">
                    Senha
                    <input
                      className="rounded-xl border border-brand-line bg-white/90 px-3 py-2"
                      required
                      minLength={6}
                      type="password"
                      value={memberForm.password}
                      onChange={(event) => setMemberForm({ ...memberForm, password: event.target.value })}
                    />
                  </label>
                  <label className="grid gap-1 text-sm font-semibold text-brand-night">
                    Papel
                    <select
                      className="rounded-xl border border-brand-line bg-white/90 px-3 py-2"
                      value={memberForm.role}
                      onChange={(event) =>
                        setMemberForm({ ...memberForm, role: event.target.value as "parent" | "child" })
                      }
                    >
                      <option value="child">Filho</option>
                      <option value="parent">Pai/Mae</option>
                    </select>
                  </label>
                  <button
                    className="rounded-xl bg-brand-cta px-4 py-3 font-bold text-white disabled:cursor-default disabled:opacity-60"
                    disabled={loading}
                    type="submit"
                  >
                    Adicionar membro
                  </button>
                </form>
              </article>

              <article className="rounded-[20px] border border-brand-line bg-brand-panel p-4 shadow-[0_8px_26px_rgba(44,30,9,0.08)] backdrop-blur">
                <h3 className="m-0 text-xl font-bold text-brand-night">Nova tarefa</h3>
                <form className="mt-3 grid gap-3" onSubmit={(event) => void submitTask(event)}>
                  <label className="grid gap-1 text-sm font-semibold text-brand-night">
                    Titulo
                    <input
                      className="rounded-xl border border-brand-line bg-white/90 px-3 py-2"
                      required
                      value={taskForm.title}
                      onChange={(event) => setTaskForm({ ...taskForm, title: event.target.value })}
                    />
                  </label>
                  <label className="grid gap-1 text-sm font-semibold text-brand-night">
                    Descricao
                    <textarea
                      className="min-h-24 rounded-xl border border-brand-line bg-white/90 px-3 py-2"
                      value={taskForm.description}
                      onChange={(event) => setTaskForm({ ...taskForm, description: event.target.value })}
                    />
                  </label>
                  <label className="grid gap-1 text-sm font-semibold text-brand-night">
                    Responsavel
                    <select
                      className="rounded-xl border border-brand-line bg-white/90 px-3 py-2"
                      required
                      value={taskForm.responsible_id}
                      onChange={(event) => setTaskForm({ ...taskForm, responsible_id: event.target.value })}
                    >
                      <option value="">Selecione...</option>
                      {members.map((member) => (
                        <option key={member.id} value={member.id}>
                          {member.name} ({member.role})
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="grid gap-1 text-sm font-semibold text-brand-night">
                    Prazo
                    <input
                      className="rounded-xl border border-brand-line bg-white/90 px-3 py-2"
                      required
                      type="datetime-local"
                      value={taskForm.due_at}
                      onChange={(event) => setTaskForm({ ...taskForm, due_at: event.target.value })}
                    />
                  </label>
                  <button
                    className="rounded-xl bg-brand-cta px-4 py-3 font-bold text-white disabled:cursor-default disabled:opacity-60"
                    disabled={loading}
                    type="submit"
                  >
                    Criar tarefa
                  </button>
                </form>
              </article>
            </section>
          ) : null}

          <section className="rounded-[20px] border border-brand-line bg-brand-panel p-4 shadow-[0_8px_26px_rgba(44,30,9,0.08)] backdrop-blur">
            <h3 className="m-0 text-xl font-bold text-brand-night">Tarefas</h3>
            <div className="mt-3 grid gap-3">
              {tasks.length === 0 ? <p className="m-0 text-brand-muted">Nenhuma tarefa ainda.</p> : null}

              {tasks.map((task) => (
                <article
                  className="flex flex-col gap-3 rounded-2xl border border-dashed border-brand-line bg-[#fffaf0] p-4 md:flex-row md:items-center md:justify-between"
                  key={task.id}
                >
                  <div>
                    <h4 className="m-0 text-lg font-bold text-brand-night">{task.title}</h4>
                    <p className="my-2 text-brand-muted">{task.description || "Sem descricao"}</p>
                    <small className="text-brand-muted">
                      Prazo: {new Date(task.due_at).toLocaleString("pt-BR")} | Status: {task.status}
                    </small>
                  </div>

                  {task.status !== "completed" ? (
                    <button
                      className="rounded-xl bg-brand-accent px-4 py-2 font-bold text-white disabled:cursor-default disabled:opacity-60"
                      disabled={loading}
                      onClick={() => void markTaskAsCompleted(task.id)}
                      type="button"
                    >
                      Concluir
                    </button>
                  ) : (
                    <span className="font-bold text-brand-primary">Concluida</span>
                  )}
                </article>
              ))}
            </div>
          </section>
        </main>
      )}
    </div>
  );
}

export default App;
