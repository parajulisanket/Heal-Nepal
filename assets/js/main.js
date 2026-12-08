/* ==========================================================================
   HEAL Nepal – site scripts
   Plain JavaScript, no libraries. Each block only runs if its markup exists.
   ========================================================================== */
(function () {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------
     Header: condense on scroll
     ------------------------------------------------------------------ */
  const header = $('#site-header');
  if (header) {
    let ticking = false;
    const update = () => {
      header.classList.toggle('is-scrolled', window.scrollY > 10);
      ticking = false;
    };
    window.addEventListener('scroll', () => {
      if (!ticking) {
        window.requestAnimationFrame(update);
        ticking = true;
      }
    }, { passive: true });
    update();
  }

  /* ------------------------------------------------------------------
     Mobile menu (hamburger)
     ------------------------------------------------------------------ */
  const toggle = $('.menu-toggle');
  const menu = $('#mobile-menu');
  if (toggle && menu) {
    const setMenu = (open) => {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      menu.dataset.open = String(open);
      menu.inert = !open;
      document.documentElement.classList.toggle('menu-open', open);
    };

    toggle.addEventListener('click', () => {
      setMenu(toggle.getAttribute('aria-expanded') !== 'true');
    });

    // Close on Escape and return focus to the button
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setMenu(false);
        toggle.focus();
      }
    });

    // Close when a link is chosen (covers same-page #anchors)
    $$('a', menu).forEach((link) => link.addEventListener('click', () => setMenu(false)));

    // Close if the screen grows to desktop width
    window.matchMedia('(min-width: 1024px)').addEventListener('change', (e) => {
      if (e.matches) setMenu(false);
    });
  }

  /* ------------------------------------------------------------------
     Home: programme list swaps the photo beside it
     ------------------------------------------------------------------ */
  const programmeList = $('[data-programme-list]');
  if (programmeList) {
    const rows = $$('[data-programme]', programmeList);
    const panels = $$('[data-programme-panel]');
    const show = (key) => {
      rows.forEach((r) => r.classList.toggle('is-active', r.dataset.programme === key));
      panels.forEach((p) => p.classList.toggle('is-active', p.dataset.programmePanel === key));
    };
    rows.forEach((row) => {
      row.addEventListener('mouseenter', () => show(row.dataset.programme));
      row.addEventListener('focus', () => show(row.dataset.programme));
    });
  }

  /* ------------------------------------------------------------------
     Programmes page: highlight the section in view
     ------------------------------------------------------------------ */
  const spyLinks = $$('[data-spy]');
  if (spyLinks.length && 'IntersectionObserver' in window) {
    const sections = spyLinks
      .map((link) => document.getElementById(link.dataset.spy))
      .filter(Boolean);

    const setActive = (id) => {
      spyLinks.forEach((link) => {
        const active = link.dataset.spy === id;
        link.classList.toggle('is-active', active);
        if (active) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) setActive(entry.target.id);
      });
    }, { rootMargin: '-35% 0px -60% 0px' });

    sections.forEach((s) => observer.observe(s));
  }

  /* ------------------------------------------------------------------
     Gallery: filters
     ------------------------------------------------------------------ */
  const filterButtons = $$('[data-filter]');
  const galleryItems = $$('[data-category]');
  if (filterButtons.length && galleryItems.length) {
    filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const filter = btn.dataset.filter;
        filterButtons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        galleryItems.forEach((item) => {
          const match = filter === 'all' || item.dataset.category === filter;
          item.classList.remove('is-showing');
          item.classList.toggle('is-hidden', !match);
          if (match && !reduceMotion) {
            void item.offsetWidth; // restart the entrance animation
            item.classList.add('is-showing');
          }
        });
        const count = galleryItems.filter((i) => !i.classList.contains('is-hidden')).length;
        const live = $('[data-gallery-count]');
        if (live) live.textContent = `Showing ${count} photo${count === 1 ? '' : 's'}`;
      });
    });
  }

  /* ------------------------------------------------------------------
     Gallery: lightbox with keyboard and swipe support
     ------------------------------------------------------------------ */
  const lightbox = $('#lightbox');
  if (lightbox && typeof lightbox.showModal === 'function') {
    const img = $('.lightbox-img', lightbox);
    const caption = $('[data-lightbox-caption]', lightbox);
    const counter = $('[data-lightbox-counter]', lightbox);
    let visible = [];
    let index = 0;
    let lastTrigger = null;

    const render = () => {
      const item = visible[index];
      const source = $('img', item);
      img.src = source.dataset.full || source.src;
      img.alt = source.alt;
      caption.textContent = $('figcaption', item)?.textContent.trim() || '';
      counter.textContent = `${index + 1} of ${visible.length}`;
      // replay the zoom animation
      img.style.animation = 'none';
      void img.offsetWidth;
      img.style.animation = '';
    };

    const open = (item) => {
      visible = galleryItems.filter((i) => !i.classList.contains('is-hidden'));
      index = Math.max(0, visible.indexOf(item));
      render();
      lightbox.showModal();
      document.documentElement.classList.add('menu-open');
    };
    const step = (dir) => {
      index = (index + dir + visible.length) % visible.length;
      render();
    };

    $$('.gallery-open').forEach((btn) => {
      btn.addEventListener('click', () => {
        lastTrigger = btn;
        open(btn.closest('[data-category]'));
      });
    });

    $('[data-lightbox-prev]', lightbox).addEventListener('click', () => step(-1));
    $('[data-lightbox-next]', lightbox).addEventListener('click', () => step(1));
    $('[data-lightbox-close]', lightbox).addEventListener('click', () => lightbox.close());

    lightbox.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
    });
    // Click on the dark backdrop closes
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox || e.target.hasAttribute('data-lightbox-stage')) lightbox.close();
    });
    lightbox.addEventListener('close', () => {
      document.documentElement.classList.remove('menu-open');
      if (lastTrigger) lastTrigger.focus();
    });

    let touchX = null;
    lightbox.addEventListener('touchstart', (e) => { touchX = e.changedTouches[0].clientX; }, { passive: true });
    lightbox.addEventListener('touchend', (e) => {
      if (touchX === null) return;
      const dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
      touchX = null;
    });
  }

  /* ------------------------------------------------------------------
     Contact form
     - Set data-endpoint on the form (e.g. a Formspree URL) to send directly.
     - Without an endpoint it opens the visitor's email app with the message.
     ------------------------------------------------------------------ */
  const form = $('#contact-form');
  if (form) {
    const topicSelect = $('#topic', form);
    const status = $('.form-status', form);
    const topicButtons = $$('[data-topic]');

    const setTopic = (value) => {
      if (topicSelect && $$('option', topicSelect).some((o) => o.value === value)) {
        topicSelect.value = value;
      }
      topicButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.topic === value)));
    };

    // ?topic=partner from links on other pages
    const params = new URLSearchParams(window.location.search);
    if (params.get('topic')) setTopic(params.get('topic'));

    topicButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        setTopic(btn.dataset.topic);
        form.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
        window.setTimeout(() => $('#name', form)?.focus({ preventScroll: true }), reduceMotion ? 0 : 600);
      });
    });
    topicSelect?.addEventListener('change', () => setTopic(topicSelect.value));

    const rules = {
      name: (v) => (v.trim().length >= 2 ? '' : 'Enter your name.'),
      email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? '' : 'Enter an email address like name@example.com.'),
      message: (v) => (v.trim().length >= 10 ? '' : 'Write a message of at least 10 characters.'),
    };

    const showError = (field, message) => {
      const error = $(`#${field.id}-error`, form);
      field.setAttribute('aria-invalid', message ? 'true' : 'false');
      if (error) {
        error.textContent = message;
        error.hidden = !message;
      }
    };

    Object.keys(rules).forEach((name) => {
      const field = form.elements[name];
      field?.addEventListener('blur', () => {
        if (field.value) showError(field, rules[name](field.value));
      });
      field?.addEventListener('input', () => {
        if (field.getAttribute('aria-invalid') === 'true') showError(field, rules[name](field.value));
      });
    });

    const setStatus = (state, message) => {
      status.dataset.state = state;
      status.textContent = message;
      status.hidden = false;
    };

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      let firstInvalid = null;
      Object.keys(rules).forEach((name) => {
        const field = form.elements[name];
        const message = rules[name](field.value);
        showError(field, message);
        if (message && !firstInvalid) firstInvalid = field;
      });
      if (firstInvalid) {
        firstInvalid.focus();
        setStatus('error', 'Check the highlighted fields and try again.');
        return;
      }

      const data = new FormData(form);
      const endpoint = form.dataset.endpoint;
      const button = $('button[type="submit"]', form);

      if (endpoint) {
        button.disabled = true;
        button.textContent = 'Sending…';
        try {
          const res = await fetch(endpoint, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
          if (!res.ok) throw new Error(String(res.status));
          form.reset();
          setTopic('general');
          setStatus('success', 'Message sent. We will reply by email.');
        } catch (err) {
          setStatus('error', `The message didn't send. Email us at ${form.dataset.email} instead.`);
        } finally {
          button.disabled = false;
          button.textContent = 'Send message';
        }
        return;
      }

      // No endpoint yet: hand over to the visitor's email app
      const topicLabel = topicSelect.options[topicSelect.selectedIndex].text;
      const lines = [
        data.get('message'),
        '',
        `Name: ${data.get('name')}`,
        `Email: ${data.get('email')}`,
        data.get('phone') ? `Phone: ${data.get('phone')}` : '',
        data.get('organisation') ? `Organisation: ${data.get('organisation')}` : '',
      ].filter((line, i) => line !== '' || i === 1);
      const mailto = `mailto:${form.dataset.email}?subject=${encodeURIComponent(`${topicLabel} – website enquiry`)}&body=${encodeURIComponent(lines.join('\n'))}`;
      window.location.href = mailto;
      setStatus('success', `Your email app should open with the message ready to send. If it doesn't, email ${form.dataset.email}.`);
    });
  }

  /* ------------------------------------------------------------------
     Footer year
     ------------------------------------------------------------------ */
  $$('[data-year]').forEach((el) => { el.textContent = String(new Date().getFullYear()); });
})();
