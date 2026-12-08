(() => {
  "use strict";

  /* ---------------------------------------------------------------------
   * Central business data — edit here once the practice details are final.
   * Every element with data-field="key" in the HTML mirrors this object.
   * ------------------------------------------------------------------- */
  const BUSINESS = {
    // addressLine1: "Musterstraße 1",
    // addressLine2: "55116 Mainz",
    // phone: "+49 177 2377368",
    // email: "info@physiotherapie-ens.de",
  };
  void BUSINESS; // placeholder hook for future centralised data-binding

  /* ---------------------------- Language toggle ---------------------------- */
  const root = document.documentElement;
  const langDeBtn = document.getElementById("langDe");
  const langEnBtn = document.getElementById("langEn");
  const STORAGE_KEY = "pe-lang";

  function applyLanguage(lang) {
    const nodes = document.querySelectorAll("[data-de]");
    nodes.forEach((el) => {
      const value = lang === "en" ? el.getAttribute("data-en") : el.getAttribute("data-de");
      if (value === null) return;
      el.textContent = value;
    });

    document.querySelectorAll("[data-de-placeholder]").forEach((el) => {
      const value = lang === "en" ? el.getAttribute("data-en-placeholder") : el.getAttribute("data-de-placeholder");
      if (value !== null) el.setAttribute("placeholder", value);
    });

    document.querySelectorAll("[data-de-alt]").forEach((el) => {
      const value = lang === "en" ? el.getAttribute("data-en-alt") : el.getAttribute("data-de-alt");
      if (value !== null) el.setAttribute("alt", value);
    });

    document.querySelectorAll("[data-de-aria]").forEach((el) => {
      const value = lang === "en" ? el.getAttribute("data-en-aria") : el.getAttribute("data-de-aria");
      if (value !== null) el.setAttribute("aria-label", value);
    });

    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      const value = lang === "en" ? metaDesc.getAttribute("data-en") : metaDesc.getAttribute("data-de");
      if (value) metaDesc.setAttribute("content", value);
    }

    root.lang = lang;
    langDeBtn.setAttribute("aria-pressed", String(lang === "de"));
    langEnBtn.setAttribute("aria-pressed", String(lang === "en"));
    try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) { /* storage unavailable */ }
  }

  let initialLang = "de";
  try {
    initialLang = localStorage.getItem(STORAGE_KEY) || "de";
  } catch (e) { /* storage unavailable */ }
  applyLanguage(initialLang);

  langDeBtn.addEventListener("click", () => applyLanguage("de"));
  langEnBtn.addEventListener("click", () => applyLanguage("en"));

  /* ---------------------------- Header scroll state ---------------------------- */
  const header = document.getElementById("siteHeader");
  const onScroll = () => {
    header.classList.toggle("is-scrolled", window.scrollY > 24);
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---------------------------- Mobile navigation ---------------------------- */
  const navToggle = document.getElementById("navToggle");
  const mobileNav = document.getElementById("mobileNav");

  function closeMobileNav() {
    mobileNav.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
  }
  function openMobileNav() {
    mobileNav.classList.add("is-open");
    navToggle.setAttribute("aria-expanded", "true");
    document.body.style.overflow = "hidden";
  }
  navToggle.addEventListener("click", () => {
    const isOpen = mobileNav.classList.contains("is-open");
    isOpen ? closeMobileNav() : openMobileNav();
  });
  mobileNav.querySelectorAll("a").forEach((a) => a.addEventListener("click", closeMobileNav));
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeMobileNav();
  });

  /* ---------------------------- Reveal on scroll ---------------------------- */
  const revealEls = document.querySelectorAll("[data-reveal]");
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!prefersReducedMotion && "IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry, index) => {
          if (entry.isIntersecting) {
            entry.target.style.setProperty("--i", index % 6);
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0, rootMargin: "0px 0px -6% 0px" }
    );
    revealEls.forEach((el) => io.observe(el));

    // Safety net: a large/instant scroll jump (scrollbar drag, Page Down,
    // programmatic jump) can skip over elements without ever rendering a
    // frame where they intersect, leaving them permanently hidden. Force-
    // reveal anything that has already passed the viewport on scroll/resize.
    let ticking = false;
    const forceRevealPassed = () => {
      ticking = false;
      revealEls.forEach((el) => {
        if (!el.classList.contains("is-visible") && el.getBoundingClientRect().top < window.innerHeight) {
          el.classList.add("is-visible");
          io.unobserve(el);
        }
      });
    };
    const scheduleForceReveal = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(forceRevealPassed);
    };
    window.addEventListener("scroll", scheduleForceReveal, { passive: true });
    window.addEventListener("resize", scheduleForceReveal);
    scheduleForceReveal();
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  }

  /* ---------------------------- Hero video (always playing) ---------------------------- */
  // The hero video is purely decorative and must always run: no pause button,
  // no pause for "reduce motion", and automatic restarts whenever a browser stops it.
  const heroVideo = document.getElementById("heroVideo");

  if (heroVideo) {
    heroVideo.muted = true;
    heroVideo.defaultMuted = true;
    heroVideo.setAttribute("muted", "");

    let heroInView = true;

    const tryPlay = () => {
      if (!heroInView || document.hidden || !heroVideo.paused) return;
      const attempt = heroVideo.play();
      if (attempt && typeof attempt.catch === "function") attempt.catch(() => {});
    };

    tryPlay();
    ["loadedmetadata", "loadeddata", "canplay", "canplaythrough"].forEach((ev) =>
      heroVideo.addEventListener(ev, tryPlay)
    );

    // If anything pauses the video while it is visible, start it again.
    heroVideo.addEventListener("pause", () => {
      if (heroInView && !document.hidden) window.setTimeout(tryPlay, 150);
    });

    document.addEventListener("visibilitychange", tryPlay);
    window.addEventListener("pageshow", tryPlay);

    // Browsers that block autoplay usually allow it after the first interaction.
    ["pointerdown", "touchstart", "keydown", "scroll"].forEach((ev) =>
      window.addEventListener(ev, tryPlay, { passive: true })
    );

    // Pause only while the hero is scrolled out of view (saves battery), resume on return.
    if ("IntersectionObserver" in window) {
      const heroIo = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            heroInView = entry.isIntersecting;
            if (!heroInView && !heroVideo.paused) {
              heroVideo.pause();
            } else {
              tryPlay();
            }
          });
        },
        { threshold: 0.1 }
      );
      heroIo.observe(heroVideo);
    }
  }

  /* ---------------------------- FAQ accordion (single-open) ---------------------------- */
  const faqItems = document.querySelectorAll(".faq-item");
  faqItems.forEach((item) => {
    item.addEventListener("toggle", () => {
      if (item.open) {
        faqItems.forEach((other) => {
          if (other !== item) other.open = false;
        });
      }
    });
  });

  /* ---------------------------------------------------------------------
   * Contact form
   * This is a static site with no backend: submitting opens a pre-filled
   * mailto: draft to the practice address. The request only arrives once
   * the visitor sends that e-mail, so the form is NOT cleared and the
   * visitor gets a clear "please send it now" notice plus fallbacks
   * (copy the request / copy the address / phone) for when no e-mail
   * app opens, e.g. on computers that only use webmail.
   * ------------------------------------------------------------------- */
  const form = document.getElementById("contactForm");
  const status = document.getElementById("formStatus");
  const PRACTICE_EMAIL = "info@physiotherapie-ens.de";
  const PRACTICE_PHONE = "+49 177 2377368";
  const PRACTICE_PHONE_LINK = "tel:+491772377368";

  // Element with German/English text that follows the language toggle.
  function bilingual(tag, de, en, className) {
    const el = document.createElement(tag);
    el.setAttribute("data-de", de);
    el.setAttribute("data-en", en);
    el.textContent = root.lang === "en" ? en : de;
    if (className) el.className = className;
    return el;
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise((resolve, reject) => {
      const helper = document.createElement("textarea");
      helper.value = text;
      helper.setAttribute("readonly", "");
      helper.style.position = "fixed";
      helper.style.opacity = "0";
      document.body.appendChild(helper);
      helper.select();
      try {
        document.execCommand("copy") ? resolve() : reject(new Error("copy failed"));
      } catch (err) {
        reject(err);
      } finally {
        document.body.removeChild(helper);
      }
    });
  }

  function copyButton(labelDe, labelEn, getText) {
    const btn = bilingual("button", labelDe, labelEn, "btn btn-ghost");
    btn.type = "button";
    btn.addEventListener("click", () => {
      const isEn = root.lang === "en";
      const original = btn.textContent;
      copyText(getText())
        .then(() => { btn.textContent = isEn ? "Copied ✓" : "Kopiert ✓"; })
        .catch(() => { btn.textContent = isEn ? "Please copy manually" : "Bitte manuell kopieren"; })
        .finally(() => { setTimeout(() => { btn.textContent = original; }, 2500); });
    });
    return btn;
  }

  function showSendNotice(requestText) {
    status.replaceChildren();

    status.appendChild(bilingual(
      "p",
      "Fast geschafft: Bitte senden Sie die E-Mail jetzt ab.",
      "Almost done: please send the e-mail now.",
      "form-status__title"
    ));

    status.appendChild(bilingual(
      "p",
      "Ihr E-Mail-Programm sollte sich mit Ihrer Anfrage geöffnet haben. Erst wenn Sie die E-Mail dort absenden, kommt Ihre Anfrage bei mir an.",
      "Your e-mail app should have opened with your request. It only reaches me once you send the e-mail there."
    ));

    const fallback = document.createElement("p");
    fallback.appendChild(bilingual(
      "span",
      `Hat sich nichts geöffnet? Kopieren Sie Ihre Anfrage und senden Sie sie aus Ihrem E-Mail-Postfach (z. B. Gmail, GMX, Web.de) an ${PRACTICE_EMAIL}. Oder rufen Sie mich an:`,
      `Nothing opened? Copy your request and send it from your e-mail account (e.g. Gmail) to ${PRACTICE_EMAIL}. Or give me a call:`
    ));
    fallback.appendChild(document.createTextNode(" "));
    const phoneLink = document.createElement("a");
    phoneLink.href = PRACTICE_PHONE_LINK;
    phoneLink.textContent = PRACTICE_PHONE;
    fallback.appendChild(phoneLink);
    status.appendChild(fallback);

    const actions = document.createElement("div");
    actions.className = "form-status__actions";
    actions.appendChild(copyButton("Anfrage kopieren", "Copy request", () => requestText));
    actions.appendChild(copyButton("E-Mail-Adresse kopieren", "Copy e-mail address", () => PRACTICE_EMAIL));
    status.appendChild(actions);

    status.classList.add("is-visible", "notice");
  }

  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      status.classList.remove("is-visible", "success", "error", "notice");

      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      const data = new FormData(form);
      const name = String(data.get("name") || "").trim();
      const email = String(data.get("email") || "").trim();
      const phone = String(data.get("phone") || "").trim();
      const time = String(data.get("time") || "").trim();
      const message = String(data.get("message") || "").trim();

      const isEn = root.lang === "en";
      const subject = isEn ? `Appointment request from ${name}` : `Terminanfrage von ${name}`;
      const headerLines = isEn
        ? [`Name: ${name}`, `E-mail: ${email}`, phone && `Phone: ${phone}`, time && `Preferred time: ${time}`]
        : [`Name: ${name}`, `E-Mail: ${email}`, phone && `Telefon: ${phone}`, time && `Bevorzugte Zeit: ${time}`];
      // Blank line between the contact details and the message.
      const body = [...headerLines.filter(Boolean), "", message].join("\n");

      const mailto = `mailto:${PRACTICE_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      const requestText = `${isEn ? "Subject" : "Betreff"}: ${subject}\n\n${body}`;

      // Show the notice first, then hand over to the e-mail app.
      // The form is deliberately not cleared: nothing has been sent yet.
      showSendNotice(requestText);
      window.location.href = mailto;
    });
  }
})();
