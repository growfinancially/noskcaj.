document.addEventListener("DOMContentLoaded", () => {
  const menuButton = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".nav");
  if (menuButton && nav) {
    menuButton.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      menuButton.setAttribute("aria-expanded", String(open));
      menuButton.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    });
    nav.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
      nav.classList.remove("open");
      menuButton.setAttribute("aria-expanded", "false");
    }));
  }

  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  const revealItems = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealItems.forEach(item => observer.observe(item));
  } else {
    revealItems.forEach(item => item.classList.add("visible"));
  }

  const form = document.getElementById("project-form");
  const result = document.getElementById("form-result");
  if (form && result) {
    form.addEventListener("submit", event => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const data = new FormData(form);
      const summary = [
        "PEDIDO DE PROJETO — NOSKCAJ",
        "Nome: " + data.get("name"),
        "Email: " + data.get("email"),
        "Negócio: " + (data.get("business") || "Não indicado"),
        "Serviço: " + data.get("service"),
        "Mensagem: " + data.get("message")
      ].join("\n");
      result.hidden = false;
      result.innerHTML = "";
      const heading = document.createElement("strong");
      heading.textContent = "Pedido preparado com sucesso.";
      const explanation = document.createElement("p");
      explanation.textContent = "Esta versão do site não envia o pedido nem o guarda. Copia o resumo abaixo e envia-o manualmente ao responsável pela noskcaj.";
      const preview = document.createElement("pre");
      preview.textContent = summary;
      const copyButton = document.createElement("button");
      copyButton.type = "button";
      copyButton.textContent = "Copiar resumo do pedido";
      copyButton.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(summary);
          copyButton.textContent = "Resumo copiado";
        } catch {
          preview.focus?.();
          const selection = window.getSelection();
          const range = document.createRange();
          range.selectNodeContents(preview);
          selection.removeAllRanges();
          selection.addRange(range);
          copyButton.textContent = "Seleciona e copia o texto";
        }
      });
      result.append(heading, explanation, preview, copyButton);
      result.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  }
});
      
