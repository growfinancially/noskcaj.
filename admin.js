
document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("admin-login");
    const login = document.getElementById("login-panel");
    const dashboard = document.getElementById("dashboard");
    const message = document.getElementById("login-message");
    const logout = document.getElementById("logout");
    const ordersList = document.getElementById("orders-list");
    const dashboardMessage = document.getElementById("dashboard-message");

    if (!window.supabase || !window.NOSKCAJ_SUPABASE_URL || !window.NOSKCAJ_SUPABASE_KEY) {
        message.textContent = "Não foi possível carregar o serviço de administração. Atualiza a página e tenta novamente.";
        const submit = form.querySelector('button[type="submit"]');
        if (submit) submit.disabled = true;
        return;
    }

    const client = window.supabase.createClient(
        window.NOSKCAJ_SUPABASE_URL,
        window.NOSKCAJ_SUPABASE_KEY
    );

    let allOrders = [];
    let activeFilter = "Todos";
    const statuses = ["Pendente", "Em andamento", "Concluído"];

    function el(tag, className = "", text = "") {
        const node = document.createElement(tag);
        if (className) node.className = className;
        node.textContent = text;
        return node;
    }

    function updateStats() {
        document.getElementById("total-count").textContent = allOrders.length;
        document.getElementById("pending-count").textContent =
            allOrders.filter(o => o.estado === "Pendente").length;
        document.getElementById("done-count").textContent =
            allOrders.filter(o => o.estado === "Concluído").length;
    }

    function renderOrders() {
        ordersList.replaceChildren();

        const filtered = allOrders.filter(order =>
            activeFilter === "Todos" || order.estado === activeFilter
        );

        if (!filtered.length) {
            ordersList.append(el("div", "admin-card", "Não foram encontrados pedidos."));
            return;
        }

        filtered.forEach(order => {
            const card = el("article", "admin-card order-card");
            const head = el("div", "order-head");
            head.append(
                el("h3", "", order.nome),
                el("span", "order-badge", order.estado)
            );
            card.append(head);

            const details = el("div", "order-info");
            details.append(
                el("p", "", "Email: " + order.email),
                el("p", "", "Negócio: " + (order.negocio || "Não indicado")),
                el("p", "", "Serviço: " + order.servico),
                el("p", "", "Mensagem: " + order.mensagem),
                el("p", "small-muted", "Recebido: " +
                    new Date(order.created_at).toLocaleString("pt-PT"))
            );
            card.append(details);

            const controls = el("div", "order-controls");
            const label = el("label", "", "Estado do pedido");
            const select = el("select", "order-status");

            statuses.forEach(value => {
                const option = el("option", "", value);
                option.value = value;
                select.append(option);
            });

            select.value = order.estado;
            label.append(select);

            const save = el("button", "btn btn-dark btn-small", "Guardar alteração");
            save.type = "button";
            save.addEventListener("click", async () => {
                save.disabled = true;
                save.textContent = "A guardar...";

                const { error } = await client
                    .from("pedidos")
                    .update({ estado: select.value })
                    .eq("id", order.id);

                if (error) {
                    dashboardMessage.textContent = "Erro ao atualizar: " + error.message;
                    save.disabled = false;
                    save.textContent = "Guardar alteração";
                    return;
                }

                await loadOrders();
                dashboardMessage.textContent = "Estado atualizado com sucesso.";
            });

            const remove = el("button", "btn btn-outline btn-small", "Eliminar pedido");
            remove.type = "button";
            remove.addEventListener("click", async () => {
                const confirmed = window.confirm(
                    "Tens a certeza de que queres eliminar o pedido de " +
                    order.nome + "? Esta ação não pode ser desfeita."
                );
                if (!confirmed) return;

                remove.disabled = true;
                remove.textContent = "A eliminar...";

                const { error } = await client
                    .from("pedidos")
                    .delete()
                    .eq("id", order.id);

                if (error) {
                    dashboardMessage.textContent = "Erro ao eliminar: " + error.message;
                    remove.disabled = false;
                    remove.textContent = "Eliminar pedido";
                    return;
                }

                await loadOrders();
                dashboardMessage.textContent = "Pedido eliminado com sucesso.";
            });

            controls.append(label, save, remove);
            card.append(controls);
            ordersList.append(card);
        });
    }

    async function loadOrders() {
        dashboardMessage.textContent = "A carregar pedidos...";

        const { data, error } = await client
            .from("pedidos")
            .select("*")
            .order("created_at", { ascending: false });

        if (error) {
            dashboardMessage.textContent = "Erro ao carregar pedidos: " + error.message;
            return;
        }

        allOrders = data || [];
        updateStats();
        renderOrders();
        dashboardMessage.textContent = "Pedidos atualizados.";
    }

    function createTools() {
        if (document.getElementById("order-tools")) return;

        const tools = el("div", "order-tools");
        tools.id = "order-tools";
        const filters = el("div", "order-filters");

        ["Todos", ...statuses].forEach(value => {
            const button = el(
                "button",
                value === activeFilter ? "filter-btn active" : "filter-btn",
                value
            );
            button.type = "button";
            button.addEventListener("click", () => {
                activeFilter = value;
                filters.querySelectorAll("button").forEach(btn => {
                    btn.classList.toggle("active", btn.textContent === value);
                });
                renderOrders();
            });
            filters.append(button);
        });

        tools.append(filters);
        dashboard.insertBefore(tools, ordersList);
    }

    async function showSession(session) {
        if (!session) {
            login.hidden = false;
            dashboard.hidden = true;
            return;
        }

        if (session.user.app_metadata?.role !== "admin") {
            await client.auth.signOut();
            login.hidden = false;
            dashboard.hidden = true;
            message.textContent = "Esta conta não tem permissões de administrador.";
            return;
        }

        login.hidden = true;
        dashboard.hidden = false;
        createTools();
        await loadOrders();
    }

    form.addEventListener("submit", async event => {
        event.preventDefault();
        message.textContent = "A validar acesso...";
        const data = new FormData(form);

        const { data: result, error } = await client.auth.signInWithPassword({
            email: data.get("email"),
            password: data.get("password")
        });

        if (error) {
            message.textContent = "Email ou palavra-passe incorretos.";
            return;
        }

        await showSession(result.session);
    });

    logout.addEventListener("click", async () => {
        await client.auth.signOut();
        form.reset();
        message.textContent = "Sessão terminada.";
        login.hidden = false;
        dashboard.hidden = true;
    });

    client.auth.getSession().then(({ data }) => {
        showSession(data.session);
    });
});
