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

    function createElement(tag, className, text) {
        const element = document.createElement(tag);

        if (className) element.className = className;
        if (text !== undefined) element.textContent = text;

        return element;
    }

    async function loadOrders() {

        dashboardMessage.textContent = "A carregar pedidos...";

        const { data, error } = await client
            .from("pedidos")
            .select("*")
            .order("created_at", { ascending: false });

        if (error) {
            dashboardMessage.textContent =
                "Erro ao carregar pedidos: " + error.message;
            return;
        }

        ordersList.replaceChildren();

        document.getElementById("total-count").textContent = data.length;

        document.getElementById("pending-count").textContent =
            data.filter(order => order.estado === "Pendente").length;

        document.getElementById("done-count").textContent =
            data.filter(order => order.estado === "Concluído").length;

        if (data.length === 0) {
            ordersList.append(
                createElement("div", "admin-card", "Ainda não recebeste pedidos.")
            );

            dashboardMessage.textContent = "";
            return;
        }

        data.forEach(order => {

            const card = createElement("article", "admin-card");

            card.append(
                createElement("h3", "", order.nome),
                createElement("p", "", "Email: " + order.email),
                createElement("p", "", "Negócio: " + (order.negocio || "Não indicado")),
                createElement("p", "", "Serviço: " + order.servico),
                createElement("p", "", "Mensagem: " + order.mensagem),
                createElement(
                    "p",
                    "small-muted",
                    "Recebido: " + new Date(order.created_at).toLocaleString("pt-PT")
                )
            );

            const label = createElement("label", "", "Estado do pedido");

            const select = createElement("select", "");
            ["Pendente", "Em andamento", "Concluído"].forEach(status => {
                const option = createElement("option", "", status);
                option.value = status;
                select.append(option);
            });

            select.value = order.estado;

            label.append(select);

            const button = createElement("button", "btn btn-dark", "Guardar estado");
            button.type = "button";

            button.addEventListener("click", async () => {

                button.disabled = true;
                button.textContent = "A guardar...";

                const { error } = await client
                    .from("pedidos")
                    .update({ estado: select.value })
                    .eq("id", order.id);

                if (error) {
                    dashboardMessage.textContent =
                        "Erro ao atualizar: " + error.message;
                    button.disabled = false;
                    button.textContent = "Guardar estado";
                    return;
                }

                await loadOrders();
            });

            card.append(label, button);
            ordersList.append(card);

        });

        dashboardMessage.textContent = "";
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

            message.textContent =
                "Esta conta não tem permissões de administrador.";

            return;
        }

        login.hidden = true;
        dashboard.hidden = false;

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
            message.textContent =
                "Não foi possível iniciar sessão. Confirma os dados.";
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
