/* Optional guided quote helper. No external service, tracking or automatic submission. */
(function () {
  'use strict';
  if (!window.HTMLDialogElement || document.getElementById('l250-assistant')) return;

  var model = window.launchQuote;
  if (!model) return;
  var extras = model.extras, selected = new Set(), step = 0;
  function currency(value) { return '£' + value.toLocaleString('en-GB'); }
  function total() { return model.quoteFor('start', selected).total; }

  var launcher = document.createElement('button');
  launcher.type = 'button'; launcher.className = 'l250-launcher'; launcher.textContent = 'Help me choose · from £250';
  launcher.setAttribute('aria-haspopup', 'dialog'); launcher.setAttribute('aria-controls', 'l250-assistant');
  var dialog = document.createElement('dialog');
  dialog.id = 'l250-assistant'; dialog.className = 'l250-assistant'; dialog.setAttribute('aria-labelledby', 'l250-title');
  dialog.innerHTML = '<div class="l250-top"><span>LAUNCH250 / QUOTE HELPER</span><button type="button" data-close aria-label="Close quote helper">×</button></div><div class="l250-body"></div><div class="l250-bottom"><div><span>Build total</span><strong data-total aria-live="polite">£250</strong></div><p>Hosting included for year one, then £60/year or host it yourself. Domain separate, usually £10–£15/year.</p></div>';
  var builder = document.querySelector('[data-builder]');
  var form = document.querySelector('[data-form]');
  if (builder) builder.before(launcher);
  else if (form) form.prepend(launcher);
  else document.querySelector('.pagehead .shell').append(launcher);
  document.body.appendChild(dialog);
  var body = dialog.querySelector('.l250-body');
  function button(text, action, secondary) {
    var el = document.createElement('button'); el.type = 'button'; el.className = secondary ? 'l250-secondary' : 'l250-primary'; el.textContent = text; el.addEventListener('click', action); return el;
  }
  function draw(focus) {
    body.replaceChildren();
    var eyebrow = document.createElement('p'); eyebrow.className = 'l250-progress'; eyebrow.textContent = step < extras.length ? 'Question ' + (step + 1) + ' of ' + extras.length + ' · every extra is optional' : 'Your choices · nothing to pay now'; body.appendChild(eyebrow);
    var title = document.createElement('h2'); title.id = 'l250-title'; title.tabIndex = -1;
    title.textContent = step < extras.length ? extras[step].question : 'A website that fits your business.'; body.appendChild(title);
    if (step < extras.length) {
      var item = extras[step], detail = document.createElement('p'); detail.textContent = item.detail; body.appendChild(detail);
      var offer = document.createElement('div'); offer.className = 'l250-offer'; offer.textContent = item.name + ' · +' + currency(item.price); body.appendChild(offer);
      var actions = document.createElement('div'); actions.className = 'l250-actions';
      actions.appendChild(button('Yes, include this', function () { selected.add(item.id); step++; draw(true); }));
      actions.appendChild(button('No thanks', function () { selected.delete(item.id); step++; draw(true); }, true)); body.appendChild(actions);
    } else {
      var intro = document.createElement('p'); intro.textContent = 'Here is your build price. Remove any extras below. We will confirm the scope and fixed price before you commit.'; body.appendChild(intro);
      var list = document.createElement('div'); list.className = 'l250-choices';
      var base = document.createElement('p'); base.textContent = 'One-page website · £250'; list.appendChild(base);
      extras.concat(model.hosting).forEach(function (item) {
        var label = document.createElement('label'), check = document.createElement('input'); check.type = 'checkbox'; check.checked = selected.has(item.id);
        check.addEventListener('change', function () { check.checked ? selected.add(item.id) : selected.delete(item.id); dialog.querySelector('[data-total]').textContent = total(); });
        label.appendChild(check); label.appendChild(document.createTextNode(item.name + ' · +' + currency(item.price) + (item.recurring ? '/year' : ''))); list.appendChild(label);
      }); body.appendChild(list);
      body.appendChild(button('Continue to my enquiry', function () {
        dialog.close();
        model.apply(model.quoteFor('start', selected));
      }));
    }
    var nav = document.createElement('div'); nav.className = 'l250-nav';
    if (step > 0) nav.appendChild(button('Back', function () { step--; draw(true); }, true));
    if (step < extras.length) nav.appendChild(button('Review my quote now', function () { step = extras.length; draw(true); }, true));
    body.appendChild(nav);
    dialog.querySelector('[data-total]').textContent = total();
    if (focus) { title.focus(); dialog.scrollTop = 0; }
  }
  function open(review) {
    var existing = model.current();
    selected = new Set(existing ? existing.ids : []);
    step = review ? extras.length : 0;
    draw(false);
    dialog.showModal();
    dialog.scrollTop = 0;
    dialog.querySelector('[data-close]').focus();
  }
  model.edit = function () { open(true); };
  launcher.addEventListener('click', function () { open(false); });
  dialog.querySelector('[data-close]').addEventListener('click', function () { dialog.close(); });
  dialog.addEventListener('click', function (event) { if (event.target === dialog) { var r = dialog.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close(); } });
}());
