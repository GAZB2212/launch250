/* Launch250 — interactions
   No dependencies. Everything degrades gracefully without JS. */
(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------------------------------------------------------- nav */
  function initNav() {
    var head = document.querySelector('.site-head');
    var burger = document.querySelector('.burger');
    var links = document.querySelector('.nav__links');
    var scrim = document.querySelector('.nav-scrim');

    if (head) {
      var onScroll = function () {
        head.classList.toggle('is-stuck', window.scrollY > 8);
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }

    if (!burger || !links) return;

    var close = function () {
      burger.setAttribute('aria-expanded', 'false');
      links.classList.remove('is-open');
      if (scrim) scrim.classList.remove('is-open');
      document.body.classList.remove('is-locked');
    };

    burger.addEventListener('click', function () {
      var open = burger.getAttribute('aria-expanded') === 'true';
      if (open) return close();
      burger.setAttribute('aria-expanded', 'true');
      links.classList.add('is-open');
      if (scrim) scrim.classList.add('is-open');
      document.body.classList.add('is-locked');
    });

    if (scrim) scrim.addEventListener('click', close);
    links.addEventListener('click', function (e) {
      if (e.target.closest('a')) close();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') close();
    });
    // Reset the mobile panel if the viewport grows past the breakpoint.
    window.matchMedia('(min-width: 901px)').addEventListener('change', function (e) {
      if (e.matches) close();
    });
  }

  /* ------------------------------------------------------------- reveal */
  function initReveal() {
    var items = document.querySelectorAll('.reveal');
    if (!items.length) return;

    if (reduced || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });

    items.forEach(function (el, i) {
      // Stagger siblings that share a parent for a cascading entrance.
      if (!el.style.getPropertyValue('--d')) {
        var sibs = Array.prototype.filter.call(el.parentNode.children, function (n) {
          return n.classList && n.classList.contains('reveal');
        });
        var idx = sibs.indexOf(el);
        if (sibs.length > 1 && idx > -1) el.style.setProperty('--d', Math.min(idx, 6) * 80 + 'ms');
      }
      io.observe(el);
    });
  }

  /* ---------------------------------------------------------------- faq */
  function initFaq() {
    document.querySelectorAll('.faq__q').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var item = btn.closest('.faq__item');
        var open = btn.getAttribute('aria-expanded') === 'true';
        // One panel at a time keeps the list scannable.
        btn.closest('.faq').querySelectorAll('.faq__q').forEach(function (other) {
          other.setAttribute('aria-expanded', 'false');
          other.closest('.faq__item').classList.remove('is-open');
        });
        if (!open) {
          btn.setAttribute('aria-expanded', 'true');
          item.classList.add('is-open');
        }
      });
    });
  }

  /* ------------------------------------------------------ price builder */
  var GBP = new Intl.NumberFormat('en-GB', {
    style: 'currency', currency: 'GBP', maximumFractionDigits: 0
  });

  var extras = [
    { id: 'booking', name: 'Online booking', price: 175, question: 'Do customers need to book a time with you?', detail: 'Let customers book a slot straight into your calendar.' },
    { id: 'shop', name: 'Online shop', price: 450, question: 'Would you like to sell products on your website?', detail: 'Product pages, card payments and order emails for up to 25 products. Any payment-provider charges are separate and will be confirmed in your quote.' },
    { id: 'seo', name: 'SEO launch pack', price: 300, question: 'Would you like extra help being found in search?', detail: 'An optional SEO launch pack on top of the basic search-friendly setup included in every build. Rankings and enquiries are not guaranteed.' },
    { id: 'copy', name: 'Copywriting', price: 200, question: 'Would you like us to write the words?', detail: 'We interview you and write the website copy, so you do not have to start with a blank page.' },
    { id: 'pages', name: 'Extra pages (up to 5)', price: 150, question: 'Do you need more than one page?', detail: 'Add up to five extra pages for services, your story, a gallery or the areas you cover.' },
    { id: 'brand', name: 'Logo & brand kit', price: 125, question: 'Do you need a logo and a consistent look?', detail: 'A logo, colours, fonts and social profile artwork.' },
    { id: 'language', name: 'Second language', price: 90, question: 'Do your customers need a second language?', detail: 'Add a translated version of your website. We will confirm the language and scope in your written quote.' }
  ];
  var plans = new Map([
    ['start', { name: 'One-page website', price: 250 }],
    ['grower', { name: 'The Grower', price: 600, detail: 'Up to six pages, copywriting, SEO launch pack, gallery, reviews and three months of small edits.' }],
    ['shop', { name: 'The Shop', price: 950, detail: 'Everything in The Grower, up to 50 products, card payments, delivery options, stock training and six months of small edits.' }]
  ]);
  var hosting = { id: 'hosting', name: 'Hosting from year two', price: 60, recurring: true };

  // Only catalogue identifiers can travel in a link. Never trust a supplied price.
  function quoteFor(planId, choices) {
    var plan = plans.get(planId);
    var items = planId === 'start' ? extras.concat(hosting).filter(function (x) { return choices.has(x.id); }) : [];
    var ids = items.map(function (x) { return x.id; });
    var lines = [plan].concat(items);
    var total = lines.reduce(function (sum, item) { return sum + (item.recurring ? 0 : item.price); }, 0);
    var amount = GBP.format(total);
    var params = new URLSearchParams({ plan: planId });
    if (ids.length) params.set('extras', ids.join(','));
    var note = (ids.includes('hosting') ? 'Year one included. Hosting selected at £60/year from year two.' :
      'Hosting included for year one. Then £60/year or host it yourself.') + ' Domain separate, usually £10–£15/year.';
    var label = (planId === 'start' && items.some(function (x) { return !x.recurring; }) ? 'Custom website' : plan.name) + ' · ' + amount;
    function cost(item) { return GBP.format(item.price) + (item.recurring ? '/year' : ''); }
    return {
      id: planId, ids: ids, label: label, total: amount, params: params, note: note,
      summary: lines.map(function (item) { return item.name + ' ' + cost(item); }).join('\n') + '\nBuild total ' + amount + '\n' + note,
      render: function (container) {
        container.replaceChildren();
        lines.forEach(function (item) {
          var row = document.createElement('div');
          row.className = 'quote__line';
          var name = document.createElement('span'), value = document.createElement('b');
          name.textContent = item.name;
          value.textContent = cost(item);
          row.append(name, value);
          container.append(row);
        });
        if (plan.detail) {
          var info = document.createElement('p');
          info.textContent = plan.detail;
          container.append(info);
        }
      }
    };
  }

  function initBuilder() {
    var builder = document.querySelector('[data-builder]');
    var boxes = document.querySelectorAll('[data-builder] .addon input');
    var form = document.querySelector('[data-form]');
    var type = form && form.querySelector('select[name="package"]');
    var field = form && form.querySelector('[name="quote"]');
    var original = field && !field.hasAttribute('data-quote-field') ? field.value : '';
    var params = new URLSearchParams(location.search);
    var plan = params.get('plan');
    var current = plans.has(plan) && (type || plan === 'start')
      ? quoteFor(plan, new Set((params.get('extras') || '').split(','))) : null;
    var panel;
    if (form) {
      if (!field) {
        field = document.createElement('input');
        field.type = 'hidden'; field.name = 'quote'; form.append(field);
      }
      panel = document.createElement('section');
      panel.className = 'enquiry-quote'; panel.setAttribute('aria-label', 'Your website quote');
      panel.innerHTML = '<div class="enquiry-heading">Your selection <strong></strong></div>' +
        '<div class="quote__lines"></div><p class="terms"></p><div class="quote-actions">' +
        '<button type="button" data-edit>Edit choices</button><button type="button" data-remove>Remove quote</button></div>';
      form.prepend(panel);
      panel.querySelector('[data-edit]').onclick = function () {
        if (current.id === 'start' && window.launchQuote.edit) window.launchQuote.edit();
        else location.href = 'pricing.html?' + current.params + (current.id === 'start' ? '#addons' : '#tiers');
      };
      panel.querySelector('[data-remove]').onclick = function () {
        update(null, true);
        (type || form.elements.namedItem('name')).focus();
      };
    }

    function update(quote, remember) {
      current = quote;
      var display = quote || quoteFor('start', new Set());
      if (builder) {
        boxes.forEach(function (box) { box.checked = display.ids.includes(box.dataset.extra); });
        display.render(builder.querySelector('[data-quote-lines]'));
        var total = builder.querySelector('[data-quote-total]');
        total.textContent = display.total;
        if (!reduced) {
          total.classList.remove('is-bump');
          void total.offsetWidth;
          total.classList.add('is-bump');
        }
        builder.querySelector('[data-quote-sub]').textContent = display.note;
        builder.querySelector('.quote .btn').href = 'contact.html?' + display.params + '#quote-form';
      }
      if (form) {
        panel.hidden = !current;
        if (type) {
          type.disabled = !!current;
          type.closest('.field').hidden = !!current;
        }
        field.value = current ? current.summary : original || '';
        if (current) {
          current.render(panel.querySelector('.quote__lines'));
          panel.querySelector('strong').textContent = current.total + ' build';
          panel.querySelector('.terms').textContent = current.note;
          panel.querySelector('[data-edit]').textContent = current.id === 'start' ? 'Edit choices' : 'Compare packages';
        }
      }
      if (remember && location.protocol !== 'file:') {
        var url = new URL(location.href);
        url.searchParams.delete('plan'); url.searchParams.delete('extras');
        if (current) current.params.forEach(function (v, k) { url.searchParams.set(k, v); });
        history.replaceState(history.state, '', url);
      }
    }

    boxes.forEach(function (box) {
      box.addEventListener('change', function () {
        var selected = Array.from(boxes).filter(function (b) { return b.checked; });
        update(quoteFor('start', new Set(selected.map(function (b) { return b.dataset.extra; }))), true);
      });
    });
    update(current || (builder && form ? quoteFor('start', new Set()) : null));
    window.launchQuote = {
      extras: extras, hosting: hosting, quoteFor: quoteFor,
      current: function () { return current; },
      apply: function (quote) {
        if (!form || form.dataset.sent) {
          location.href = 'contact.html?' + quote.params + '#quote-form';
          return;
        }
        update(quote, true);
        form.scrollIntoView({block: 'start'});
        form.elements.namedItem('name').focus({preventScroll: true});
      }
    };
  }

  /* ------------------------------------------------------- counting nums */
  function initCounters() {
    var nums = document.querySelectorAll('[data-count]');
    if (!nums.length) return;

    if (reduced || !('IntersectionObserver' in window)) {
      nums.forEach(function (el) {
        el.textContent = el.getAttribute('data-prefix') + el.getAttribute('data-count') + el.getAttribute('data-suffix');
      });
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        io.unobserve(el);
        var target = Number(el.getAttribute('data-count'));
        var prefix = el.getAttribute('data-prefix') || '';
        var suffix = el.getAttribute('data-suffix') || '';
        var start = performance.now();
        var dur = 1300;
        (function tick(now) {
          var p = Math.min((now - start) / dur, 1);
          var eased = 1 - Math.pow(1 - p, 3);
          el.textContent = prefix + Math.round(target * eased).toLocaleString('en-GB') + suffix;
          if (p < 1) requestAnimationFrame(tick);
        })(start);
      });
    }, { threshold: 0.5 });

    nums.forEach(function (el) {
      el.textContent = (el.getAttribute('data-prefix') || '') + '0' + (el.getAttribute('data-suffix') || '');
      io.observe(el);
    });
  }

  /* --------------------------------------------------------------- form */
  function initForm() {
    document.querySelectorAll('[data-form]').forEach(function (form) {
      var btn = form.querySelector('button[type="submit"]');
      var label = btn.textContent;
      var error = document.createElement('div');
      error.className = 'form-error'; error.hidden = true; error.tabIndex = -1;
      error.setAttribute('role', 'alert');
      error.innerHTML = '<strong>We couldn’t confirm delivery.</strong> Your details are still here. ' +
        'Try again, <a href="mailto:hello@launch250.co.uk">email us</a> or <a href="https://wa.me/447522651942">message us on WhatsApp</a>.';
      btn.before(error);
      form.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (btn.disabled || form.querySelector('.hp input').value) return;
        for (var input of form.querySelectorAll('input[required], textarea[required]')) input.value = input.value.trim();
        if (!form.reportValidity()) return;
        var payload = Object.fromEntries(new FormData(form));
        var quote = window.launchQuote.current();
        if (quote) {
          payload.package = quote.label;
          payload.quote = quote.summary;
          // The existing inbox displays message and package, even when it omits quote.
          payload.message = quote.summary + '\n\n' + payload.message;
        }
        payload.page = location.pathname;
        error.hidden = true;
        btn.disabled = true; btn.textContent = 'Sending…';
        form.setAttribute('aria-busy', 'true');
        var controller = new AbortController();
        var timer = setTimeout(function () { controller.abort(); }, 20000);
        try {
          var response = await fetch(form.dataset.endpoint, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload), signal: controller.signal
          });
          if (!response.ok) throw new Error('Enquiry rejected');
          var result = await response.json();
          if (!result || result.error || !(result.ok === true || result.success === true || result.id)) {
            throw new Error('Unconfirmed response');
          }
          form.dataset.sent = 'true';
          btn.textContent = 'Enquiry received';
          var ok = form.querySelector('[data-form-ok]');
          ok.classList.add('is-on'); ok.tabIndex = -1;
          form.replaceChildren(ok);
          ok.focus({ preventScroll: true });
          ok.scrollIntoView({block: 'center'});
        } catch (_) {
          btn.disabled = false; btn.textContent = label;
          error.hidden = false; error.focus();
        } finally {
          clearTimeout(timer);
          form.removeAttribute('aria-busy');
        }
      });
      btn.disabled = false;
    });
  }

  /* --------------------------------------------------------------- year */
  function initYear() {
    document.querySelectorAll('[data-year]').forEach(function (el) {
      el.textContent = new Date().getFullYear();
    });
  }

  /* --------------------------------------------------------- bootstrap */
  function boot() {
    initNav();
    initReveal();
    initFaq();
    initBuilder();
    initCounters();
    initForm();
    initYear();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
