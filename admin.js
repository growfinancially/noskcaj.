document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("admin-login");
    const login = document.getElementById("login-panel");
    const dashboard = document.getElementById("dashboard");
    const message = document.getElementById("login-message");
    const logout = document.getElementById("logout");
    const ordersList = document.getElementById("orders-list");
    const dashboardMessage = document.getElementById("dashboard-message");

    const client = window.supabase.createClient(
        window.NOSKCAJ_SUPABASE_URL,
        window.NOSKCAJ_SUPABASE_KEY
    );

    let allOrders = [];
    let activeFilter = "Todos";
    let searchTerm = "";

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

        const filtered = allOrders.filter(order => {
            const matchesStatus =
                activeFilter === "Todos" || order.estado === activeFilter;

            const content = [
                order.nome,
                order.email,
                order.negocio,
                order.servico,
                order.mensagem
            ].join(" ").toLowerCase();

            return matchesStatus && content.includes(searchTerm);
        });

        if (!filtered.length) {
            ordersList.append(
                el("div", "admin-card", "Não foram encontrados pedidos.")
            );
            return;
        }

        filtered.forEach(order => {
            const card = el("article", "admin-card order-card");
            const head = el("div", "order-head");
            const title = el("h3", "", order.nome);
            const status = el("span", "order-badge", order.estado);

            head.append(title, status);
            card.append(head);

            const details = el("div", "order-info");

            details.append(
                el("p", "", "Email: " + order.email),
                el("p", "", "Negócio: " + (order.negocio || "Não indicado")),
                el("p", "", "Serviço: " + order.servico),
                el("p", "", "Mensagem: " + order.mensagem),
                el(
                    "p",
                    "small-muted",
                    "Recebido: " + new Date(order.created_at).toLocaleString("pt-PT")
                )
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
                    dashboardMessage.textContent = "Erro: " + error.message;
                    save.disabled = false;
                    save.textContent = "Guardar alteração";
                    return;
                }

                await loadOrders();
                dashboardMessage.textContent = "Estado atualizado com sucesso.";
            });

            controls.append(label, save);
            card.append(controls);
            ordersList.append(card);
        });
    }

    async function loadOrders() {
        dashboardMessage.textContent = "A atualizar pedidos...";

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

        const search = el("input", "order-search");
        search.type = "search";
        search.placeholder = "Pesquisar nome, email ou negócio...";

        search.addEventListener("input", () => {
            searchTerm = search.value.toLowerCase().trim();
            renderOrders();
        });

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

        const refresh = el("button", "btn btn-outline refresh-orders", "↻ Atualizar pedidos");
        refresh.type = "button";
        refresh.addEventListener("click", loadOrders);

        tools.append(search, filters, refresh);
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
