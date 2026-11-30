"use strict";

document.addEventListener("DOMContentLoaded", () => {

    const body = document.body;

    const year = document.getElementById("year");
    const menuToggle = document.querySelector(".menu-toggle");
    const navigation = document.querySelector(".navigation");
    const cursorGlow = document.querySelector(".cursor-glow");

    const reducedMotion = window
        .matchMedia("(prefers-reduced-motion: reduce)")
        .matches;


    /* =====================================================
       CURRENT YEAR
    ====================================================== */

    if (year) {
        year.textContent = new Date().getFullYear();
    }


    /* =====================================================
       MOBILE NAVIGATION
    ====================================================== */

    if (menuToggle && navigation) {

        const close = () => {
            navigation.classList.remove("open");
            menuToggle.setAttribute("aria-expanded", "false");
            menuToggle.textContent = menuToggle.dataset.closeLabel || "Menu";
        };

        menuToggle.addEventListener("click", () => {

            const isOpen = navigation.classList.toggle("open");

            menuToggle.setAttribute("aria-expanded", String(isOpen));
            menuToggle.textContent = isOpen
                ? (menuToggle.dataset.closeLabel || "Close")
                : (menuToggle.dataset.openLabel || "Menu");
        });

        navigation.querySelectorAll("a").forEach((link) => link.addEventListener("click", close));
    }


    /* =====================================================
       SCROLL REVEAL
    ====================================================== */

    const revealElements = document.querySelectorAll(".reveal");

    if (revealElements.length && "IntersectionObserver" in window && !reducedMotion) {

        const observer = new IntersectionObserver((entries, current) => {

            entries.forEach((entry) => {

                if (!entry.isIntersecting) return;

                entry.target.classList.add("is-visible");
                current.unobserve(entry.target);
            });

        }, {
            threshold: 0.1,
            rootMargin: "0px 0px -40px 0px"
        });

        revealElements.forEach((element, index) => {
            element.style.transitionDelay = `${Math.min(index * 40, 200)}ms`;
            observer.observe(element);
        });

    } else {
        revealElements.forEach((element) => element.classList.add("is-visible"));
    }


    /* =====================================================
       POINTER GLOW
    ====================================================== */

    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

    if (cursorGlow && finePointer.matches && !reducedMotion) {

        body.classList.add("has-pointer");

        let pointerX = 0;
        let pointerY = 0;
        let currentX = 0;
        let currentY = 0;

        window.addEventListener("pointermove", (event) => {
            pointerX = event.clientX;
            pointerY = event.clientY;
        }, { passive: true });

        const animatePointer = () => {

            currentX += (pointerX - currentX) * 0.12;
            currentY += (pointerY - currentY) * 0.12;

            cursorGlow.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;

            requestAnimationFrame(animatePointer);
        };

        animatePointer();
    }


    /* =====================================================
       PROJECT FILTERS
    ====================================================== */

    const filterButtons = document.querySelectorAll("[data-filter]");
    const filterable = document.querySelectorAll("[data-tags]");
    const filterCount = document.querySelector(".filter-count");

    if (filterButtons.length && filterable.length) {

        const apply = (value) => {

            let visible = 0;

            filterable.forEach((card) => {

                const tags = (card.dataset.tags || "").split(" ");
                const show = value === "all" || tags.includes(value);

                card.dataset.hidden = show ? "false" : "true";

                if (show) visible += 1;
            });

            filterButtons.forEach((button) => {
                button.setAttribute(
                    "aria-pressed",
                    String(button.dataset.filter === value)
                );
            });

            if (filterCount) {
                filterCount.textContent =
                    `${visible} / ${filterable.length}`;
            }
        };

        filterButtons.forEach((button) => {
            button.addEventListener("click", () => apply(button.dataset.filter));
        });

        const initial = [...filterButtons]
            .find((button) => button.getAttribute("aria-pressed") === "true");

        apply(initial ? initial.dataset.filter : "all");
    }


    /* =====================================================
       KEYBOARD STATE
    ====================================================== */

    window.addEventListener("keydown", (event) => {
        if (event.key === "Tab") body.classList.add("keyboard-navigation");
    });

    window.addEventListener("pointerdown", () => {
        body.classList.remove("keyboard-navigation");
    });

});
