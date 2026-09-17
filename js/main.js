"use strict";

document.addEventListener("DOMContentLoaded", () => {

    const body = document.body;

    const year =
        document.getElementById("year");

    const menuToggle =
        document.querySelector(".menu-toggle");

    const navigation =
        document.querySelector(".navigation");

    const cursorGlow =
        document.querySelector(".cursor-glow");


    /* =====================================================
       CURRENT YEAR
    ====================================================== */

    if (year) {

        year.textContent =
            new Date().getFullYear();

    }


    /* =====================================================
       MOBILE NAVIGATION
    ====================================================== */

    if (menuToggle && navigation) {

        menuToggle.addEventListener(
            "click",
            () => {

                const isOpen =
                    navigation.classList.toggle("open");

                menuToggle.setAttribute(
                    "aria-expanded",
                    String(isOpen)
                );

                menuToggle.textContent =
                    isOpen
                        ? "Close"
                        : "Menu";

            }
        );


        navigation
            .querySelectorAll("a")
            .forEach((link) => {

                link.addEventListener(
                    "click",
                    () => {

                        navigation.classList.remove(
                            "open"
                        );

                        menuToggle.setAttribute(
                            "aria-expanded",
                            "false"
                        );

                        menuToggle.textContent =
                            "Menu";

                    }
                );

            });

    }


    /* =====================================================
       SCROLL REVEAL
    ====================================================== */

    const revealElements =
        document.querySelectorAll(".reveal");

    const reducedMotion =
        window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches;


    if (
        revealElements.length &&
        "IntersectionObserver" in window &&
        !reducedMotion
    ) {

        const observer =
            new IntersectionObserver(
                (entries, currentObserver) => {

                    entries.forEach(
                        (entry) => {

                            if (
                                !entry.isIntersecting
                            ) {
                                return;
                            }


                            entry.target.classList.add(
                                "is-visible"
                            );


                            currentObserver.unobserve(
                                entry.target
                            );

                        }
                    );

                },
                {
                    threshold: 0.12,

                    rootMargin:
                        "0px 0px -40px 0px"
                }
            );


        revealElements.forEach(
            (element, index) => {

                const delay =
                    Math.min(
                        index * 35,
                        180
                    );

                element.style.transitionDelay =
                    `${delay}ms`;

                observer.observe(element);

            }
        );

    } else {

        revealElements.forEach(
            (element) => {

                element.classList.add(
                    "is-visible"
                );

            }
        );

    }


    /* =====================================================
       SUBTLE DESKTOP POINTER EFFECT
    ====================================================== */

    const finePointer =
        window.matchMedia(
            "(hover: hover) and (pointer: fine)"
        );


    if (
        cursorGlow &&
        finePointer.matches &&
        !reducedMotion
    ) {

        body.classList.add(
            "has-pointer"
        );


        let pointerX = 0;
        let pointerY = 0;

        let currentX = 0;
        let currentY = 0;


        window.addEventListener(
            "pointermove",
            (event) => {

                pointerX =
                    event.clientX;

                pointerY =
                    event.clientY;

            },
            { passive: true }
        );


        const animatePointer =
            () => {

                currentX +=
                    (pointerX - currentX)
                    * 0.12;

                currentY +=
                    (pointerY - currentY)
                    * 0.12;


                cursorGlow.style.left =
                    `${currentX}px`;

                cursorGlow.style.top =
                    `${currentY}px`;


                requestAnimationFrame(
                    animatePointer
                );

            };


        animatePointer();

    }


    /* =====================================================
       KEYBOARD NAVIGATION
    ====================================================== */

    window.addEventListener(
        "keydown",
        (event) => {

            if (
                event.key === "Tab"
            ) {

                body.classList.add(
                    "keyboard-navigation"
                );

            }

        }
    );

});