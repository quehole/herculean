(function () {
  document.documentElement.classList.add("has-js");
  const body = document.body;
  const toggle = document.querySelector("[data-menu-toggle]");
  const nav = document.querySelector("[data-nav]");

  if (toggle && nav) {
    const closeMenu = () => {
      body.classList.remove("nav-open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Open navigation");
    };
    toggle.addEventListener("click", () => {
      const isOpen = body.classList.toggle("nav-open");
      toggle.setAttribute("aria-expanded", String(isOpen));
      toggle.setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
    });
    nav.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeMenu();
    });
  }

  const currentPage = body.dataset.page;
  document.querySelectorAll("[data-nav-link]").forEach((link) => {
    const path = new URL(link.href, window.location.origin).pathname.replace(/\/$/, "") || "/";
    const active = (currentPage === "home" && path === "/") ||
      (currentPage === "valorant" && path === "/valorant") ||
      (currentPage === "news" && path === "/news") ||
      (currentPage === "about" && path === "/about") ||
      (currentPage === "join" && path === "/join");
    if (active) link.setAttribute("aria-current", "page");
  });

  document.querySelectorAll("[data-year]").forEach((node) => {
    node.textContent = new Date().getFullYear();
  });

  const revealItems = document.querySelectorAll("[data-reveal]");
  if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const observer = new IntersectionObserver((entries, instance) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          instance.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -35px 0px" });
    revealItems.forEach((item) => observer.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add("is-visible"));
  }

  const header = document.querySelector(".site-header");
  let lastScroll = 0;
  if (header) {
    window.addEventListener("scroll", () => {
      const current = window.scrollY;
      header.classList.toggle("is-scrolled", current > 12);
      lastScroll = current;
    }, { passive: true });
  }
})();