document.addEventListener("DOMContentLoaded", () => {
    const toggle = document.querySelector(".menu-toggle");
    const nav = document.querySelector(".nav");

    if (toggle && nav) {
        toggle.addEventListener("click", () => {
            const open = nav.classList.toggle("open");
            toggle.setAttribute("aria-expanded", String(open));
            toggle.textContent = open ? "×" : "☰";
        });

        nav.querySelectorAll("a").forEach(link => {
            link.addEventListener("click", () => {
                nav.classList.remove("open");
                toggle.setAttribute("aria-expanded", "false");
                toggle.textContent = "☰";
            });
        });
    }

    const year = document.getElementById("year");
    if (year) year.textContent = new Date().getFullYear();

    const form = document.getElementById("project-form");
    const result = document.getElementById("form-result");

    if (form && result) {

    const params = new URLSearchParams(location.search);
    const wanted = params.get("servico");

    if (wanted) {
        for (const option of form.elements.service.options) {
            if (option.text.toLowerCase() === wanted.toLowerCase()) {
                form.elements.service.value = option.value;
            }
        }
    }

    form.addEventListener("submit", async event => {
        event.preventDefault();

        if (!form.reportValidity()) return;

        const button = form.querySelector('button[type="submit"]');
        const data = new FormData(form);

        button.disabled = true;
        button.textContent = "A enviar...";

        result.hidden = false;
        result.textContent = "A enviar o teu pedido...";

        try {
            if (!window.supabase) {
                throw new Error("Não foi possível carregar o serviço. Tenta novamente.");
            }

            const client = window.supabase.createClient(
                window.NOSKCAJ_SUPABASE_URL,
                window.NOSKCAJ_SUPABASE_KEY
            );

            const { error } = await client
                .from("pedidos")
                .insert({
                    nome: String(data.get("name")).trim(),
                    email: String(data.get("email")).trim(),
                    negocio: String(data.get("business") || "").trim() || null,
                    servico: String(data.get("service")),
                    mensagem: String(data.get("message")).trim(),
                    estado: "Pendente"
                });

            if (error) throw error;

            result.textContent =
                "Pedido enviado com sucesso! Obrigado pelo contacto. A equipa da noskcaj irá analisar o teu pedido.";

            form.reset();

        } catch (error) {
            console.error(error);
            result.textContent =
                "Não foi possível enviar o pedido. Verifica a ligação e tenta novamente.";
        }

        button.disabled = false;
        button.innerHTML = 'Enviar pedido <span>↗</span>';
        result.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
    }

    const scene = document.querySelector(".hero-visual");
    if (scene && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const objects = scene.querySelectorAll("[data-depth]");
      let frame = 0;
      scene.addEventListener("pointermove", event => {
        const rect=scene.getBoundingClientRect();
        const x=(event.clientX-rect.left)/rect.width-.5;
        const y=(event.clientY-rect.top)/rect.height-.5;
        cancelAnimationFrame(frame);
        frame=requestAnimationFrame(()=>{
          objects.forEach(object=>{
            const depth=Number(object.dataset.depth||10);
            object.style.translate=`${x*depth}px ${y*depth}px`;
          });
          const sculpture=scene.querySelector(".metal-sculpture");
          if(sculpture) sculpture.style.transform=`translate(calc(-50% + ${x*10}px),calc(-50% + ${y*10}px)) rotateX(${-y*13-13}deg) rotateY(${x*18-22}deg)`;
        });
      });
      scene.addEventListener("pointerleave",()=>{
        scene.querySelectorAll("[data-depth]").forEach(object=>object.style.translate="");
        const sculpture=scene.querySelector(".metal-sculpture");
        if(sculpture) sculpture.style.transform="";
      });
    }
    if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const items=document.querySelectorAll(".service-card,.project,.detail,.contact-form");
      items.forEach(item=>item.classList.add("reveal-ready"));
      const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add("revealed");observer.unobserve(entry.target);}}),{threshold:.12});
      items.forEach(item=>observer.observe(item));
    }
});
