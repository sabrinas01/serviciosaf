/*
  Comportamiento compartido del sitio:
  - Menú móvil accesible
  - Seguimiento declarativo de eventos (GA4)
  - Aparición de secciones (.reveal) y línea de tiempo (#timeline-section)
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
    const targets = document.querySelectorAll(".reveal, #timeline-section");
    if (!targets.length) return;

    const activate = (el) => {
      el.classList.add("active");
      if (el.id === "timeline-section") {
        const line = el.querySelector(".timeline-line-anim");
        if (line) line.classList.add("active");

        el.querySelectorAll(".timeline-item").forEach((item, index) => {
          setTimeout(() => {
            item.classList.add("active");
          }, 600 + index * 400);
        });
      }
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
  });
})();
