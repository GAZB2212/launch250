// Offline integration tests. Run with Node 20+ and jsdom@26. Never submit to a network.
const { JSDOM } = require('jsdom');
const { readFileSync, readdirSync } = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../..');
const file = p => readFileSync(path.join(root, p), 'utf8');
const base = 'https://launch250.co.uk/';
const pages = readdirSync(root).filter(p => p.endsWith('.html') && p !== 'admin.html');
async function page(url) {
  const u = new URL(url, base);
  const {window: w} = new JSDOM(file(u.pathname.substring(1) || 'index.html'), {url:u.href,runScripts:'outside-only',pretendToBeVisual:true});
  const d = w.document;
  const one = s => d.querySelector(s);
  const calls = [];
  w.matchMedia = () => ({matches:true,addEventListener(){}});
  w.HTMLElement.prototype.scrollIntoView = () => {};
  w.HTMLDialogElement.prototype.showModal = function () {this.open=true};
  w.HTMLDialogElement.prototype.close = function () {this.open=false};
  w.fetch = async (url, opts) => {
    calls.push({url, ...JSON.parse(opts.body)});
    return {ok:true,json:async()=>({ok:true})};
  };
  await new Promise(resolve=>w.addEventListener('load',resolve,{once:true}));
  for(const s of d.querySelectorAll('script[src^="assets/js/"]')) w.eval(file(s.getAttribute('src').split('?')[0]));
  function click(text) {
    const button = [...d.querySelectorAll('button')].find(b=>b.textContent===text);
    assert.ok(button,text); button.click();
  }
  function fill(){
    for (const [name,value] of Object.entries({name:'Form test',business:'Example',email:'test@example.com',message:'My original draft'})) one('[name='+name+']').value=value;
  }
  function submit() { one('form').dispatchEvent(new w.Event('submit',{cancelable:true})); }
  return {w,d,one,click,calls,fill,submit};
}
const settled = () => new Promise(resolve=>setImmediate(resolve));
(async()=>{
  assert.equal(pages.length,10);
  for (const p of pages) {
    const {w,one,click,calls,fill,submit}=await page(p);
    assert.ok(one('.l250-launcher'),p);
    one('.l250-launcher').click();
    click('Yes, include this'); assert.equal(one('[data-total]').textContent,'£425');
    click('Review my quote now');
    if (one('form')) {
      fill(); click('Continue to my enquiry');
      assert.equal(one('[name=message]').value,'My original draft');
      assert.match(one('[name=quote]').value,/Build total £425/);
      one('[data-edit]').click();
      assert.ok(one('dialog input').checked);
      click('Continue to my enquiry');
      submit(); submit(); await settled();
      assert.equal(calls.length,1,p);
      assert.ok(calls[0].url.endsWith('/functions/v1/launch250-enquiry'));
      assert.match(calls[0].package,/£425/); assert.equal(calls[0].page,'/'+p);
      assert.equal(calls[0].message,calls[0].quote+'\n\nMy original draft');
      assert.ok(one('[data-form-ok].is-on'));
    }
    w.close();
  }
  for (const name of ['index','pricing']) {
    const {w,d,one}=await page(name+'.html');
    assert.equal(one('[data-quote-total]').textContent,'£250');
    for (const item of w.launchQuote.extras.concat(w.launchQuote.hosting)) {
      const box=one('[data-extra="'+item.id+'"]');
      assert.equal(+box.dataset.price,item.price);
      assert.ok(box.closest('.addon').querySelector('.addon__price').textContent.includes('£'+item.price));
      box.click();
    }
    assert.equal(one('[data-quote-total]').textContent,'£1,740');
    assert.match(one('[data-quote-lines]').textContent,/£60\/year/);
    const next=await page(one('.quote .btn').href);
    assert.equal(next.one('.enquiry-heading strong').textContent,'£1,740 build');
    assert.equal(next.one('.enquiry-quote .quote__line').textContent,'One-page website£250');
    assert.equal(next.one('select[name=package]').disabled,true);
    next.fill(); next.one('[data-edit]').click(); next.one('dialog input').click();
    next.click('Continue to my enquiry');
    assert.match(next.one('[name=quote]').value,/£1,565/);
    assert.equal(next.one('[name=message]').value,'My original draft');
    next.one('[data-remove]').click();
    assert.equal(next.one('select[name=package]').disabled,false);
    assert.ok(!next.w.location.search);
    assert.equal(next.one('[name=message]').value,'My original draft');
    next.w.close();
    if(name==='pricing') for (const [key,price] of [['start',250],['grower',600],['shop',950]]) {
      const tier=await page(one('#tiers a[href*="plan='+key+'"]').href);
      assert.equal(tier.one('.enquiry-heading strong').textContent,'£'+price+' build');
      tier.w.close();
    }
    w.close();
  }
  const test=await page('contact.html?plan=start&extras=booking,booking,bad,hosting&price=1#quote-form');
  const {w,one,submit,fill,calls}=test;
  assert.equal(one('.enquiry-heading strong').textContent,'£425 build');
  submit(); assert.equal(calls.length,0);
  fill(); one('[name=company_url]').value='spam'; submit(); assert.equal(calls.length,0);
  one('[name=company_url]').value='';
  const success=w.fetch;
  for (const reply of [{ok:false},{ok:true,json:async()=>({ok:false})},{ok:true,json:async()=>({})},null]) {
    w.fetch=async()=>{if(!reply)throw new Error('offline');return reply};
    submit();await settled();
    assert.equal(one('.form-error').hidden,false);
    assert.ok(!one('[data-form-ok].is-on'));
    assert.ok(!one('button[type=submit]').disabled);
    assert.equal(one('[name=message]').value,'My original draft');
  }
  w.fetch=success;submit();await settled();
  assert.equal(calls.length,1);
  assert.ok(one('[data-form-ok].is-on'));w.close();
  console.log('Passed: 10 public pages, 8 enquiry forms, 3 packages, both builders, draft edits, hosting, validation, failure, retries and duplicate prevention.');
})().catch(e=>{console.error(e);process.exitCode=1});
