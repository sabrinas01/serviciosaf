/*
  Comportamiento compartido del sitio:
  - Menú móvil accesible
  - Seguimiento declarativo de eventos (GA4)
  - Aparición de secciones (.reveal)
  - Cuaderno de etapas de Servicios
  - Línea de tiempo de Sobre Mí
  - Fallbacks progresivos para <dialog> (commandfor/command y closedby="any")
*/
(() => {
  const trackEvent = (name, params) => {
    if (typeof window.gtag !== "function") return;
    window.gtag("event", name, params || {});
  };

  const initMenuMobile = () => {
    const btn = document.querySelector("[data-menu-toggle]");
    const menu = document.getElementById("menu-mobile");
    if (!btn || !menu) return;

    const icon = btn.querySelector("[data-menu-icon]");
    const setOpen = (open) => {
      menu.classList.toggle("hidden", !open);
      btn.setAttribute("aria-expanded", String(open));
      btn.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
      if (icon) icon.textContent = open ? "close" : "menu";
    };

    btn.addEventListener("click", () => setOpen(menu.classList.contains("hidden")));
    menu.addEventListener("click", (e) => {
      if (e.target.closest("a")) setOpen(false);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !menu.classList.contains("hidden")) {
        setOpen(false);
        btn.focus();
      }
    });
  };

  const initTracking = () => {
    document.querySelectorAll("[data-track]").forEach((el) => {
      const names = el.dataset.track.split(",").map((s) => s.trim()).filter(Boolean);
      let params = {};
      if (el.dataset.trackParams) {
        try {
          params = JSON.parse(el.dataset.trackParams);
        } catch {
          params = {};
        }
      }
      el.addEventListener("click", () => {
        names.forEach((name) => trackEvent(name, params));
      });
    });
  };

  const initReveal = () => {
    const targets = document.querySelectorAll(".reveal");
    if (!targets.length) return;

    const activate = (el) => {
      el.classList.add("active");
    };

    if (!("IntersectionObserver" in window)) {
      targets.forEach(activate);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            activate(entry.target);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );

    targets.forEach((el) => observer.observe(el));
  };

  const initCuaderno = () => {
    const cuaderno = document.querySelector(".ss-cuaderno");
    if (!cuaderno) return;

    const hojas = [...cuaderno.querySelectorAll(".ss-pagina")];
    const indice = document.querySelector(".ss-indice");
    const controles = document.querySelector(".ss-controles");
    const siguiente = controles.querySelector("[data-siguiente]");
    const numero = controles.querySelector("[data-numero]");
    let actual = 0;
    let arrancando = false;

    const mostrar = (n) => {
      hojas.forEach((hoja, i) => {
        hoja.classList.toggle("ss-actual", i === n);
        hoja.classList.toggle("ss-oculta", i !== n && !hoja.classList.contains("ss-arranca"));
      });
      indice.querySelectorAll("[data-hoja]").forEach((b) => {
        b.setAttribute("aria-pressed", String(Number(b.dataset.hoja) === n));
      });
      numero.textContent = n + 1;
      siguiente.textContent = n === hojas.length - 1 ? "Volver a la primera hoja" : "Arrancar hoja y ver la siguiente";
    };

    const ir = (n) => {
      if (n === actual || arrancando) return;
      const vieja = hojas[actual];
      actual = n;
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        arrancando = true;
        vieja.classList.add("ss-arranca");
        setTimeout(() => {
          arrancando = false;
          vieja.classList.remove("ss-arranca");
          mostrar(actual);
        }, 750);
      }
      mostrar(actual);
    };

    cuaderno.classList.add("es-interactivo");
    indice.hidden = false;
    controles.hidden = false;
    indice.querySelectorAll("[data-hoja]").forEach((b) => b.addEventListener("click", () => ir(Number(b.dataset.hoja))));
    siguiente.addEventListener("click", () => ir((actual + 1) % hojas.length));
    mostrar(0);
  };

  // La línea se dibuja etapa por etapa al entrar en pantalla. Sin JavaScript se ve completa.
  const initTrayectoria = () => {
    const etapas = document.querySelectorAll(".timeline-item");
    if (!etapas.length || !("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.filter((entry) => entry.isIntersecting).forEach((entry, turno) => {
          entry.target.style.setProperty("--turno", turno);
          entry.target.classList.replace("tl-espera", "tl-on");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.35 }
    );

    etapas.forEach((etapa) => {
      etapa.classList.add("tl-espera");
      observer.observe(etapa);
    });
  };

  const initDialogFallbacks = () => {
    if (!("commandForElement" in HTMLButtonElement.prototype)) {
      document.querySelectorAll("button[commandfor][command]").forEach((btn) => {
        const dialog = document.getElementById(btn.getAttribute("commandfor"));
        if (!dialog) return;

        const command = btn.getAttribute("command");
        if (command === "show-modal") {
          btn.addEventListener("click", () => dialog.showModal());
          dialog.addEventListener("close", () => btn.focus());
        } else if (command === "close") {
          btn.addEventListener("click", () => dialog.close());
        }
      });
    }

    if (!("closedBy" in HTMLDialogElement.prototype)) {
      const outside = (e, dialog) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };

      document.querySelectorAll('dialog[closedby="any"]').forEach((dialog) => {
        let pressedOutside = false;
        dialog.addEventListener("pointerdown", (e) => {
          pressedOutside = outside(e, dialog);
        });
        dialog.addEventListener("pointerup", (e) => {
          if (pressedOutside && outside(e, dialog)) dialog.close();
        });
      });
    }
  };

  document.addEventListener("DOMContentLoaded", () => {
    initMenuMobile();
    initTracking();
    initReveal();
    initDialogFallbacks();
    initCuaderno();
    initTrayectoria();
  });
})();
