(() => {
  'use strict';
  const frame = document.getElementById('private-ledger');
  const status = document.getElementById('status');
  const retry = document.getElementById('retry');
  const link = document.getElementById('open');
  const origin = new URL(link.href).origin;
  const snow = document.getElementById('holiday-snow');
  const day = new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'}).format(new Date()).slice(5);
  if(snow) snow.hidden = !(day >= '12-01' && day < '12-26');
  if (window.self !== window.top) return;
  let timeout;
  function connect() {
    clearTimeout(timeout);
    retry.hidden = true;
    status.textContent = 'Connecting to your private ledger…';
    const url = new URL('/', origin);
    url.searchParams.set('theme',document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
    link.href = url.href;
    url.searchParams.set('embed','ledger');
    frame.src = url.href;
    timeout = setTimeout(() => {
      status.textContent = 'Open Ledger in a new tab to sign in, then try again here. If your browser blocks embedded sign-in, continue in the new tab.';
      retry.hidden = false;
    }, 5500);
  }
  window.addEventListener('message',event => {
    if (event.origin !== origin || event.source !== frame.contentWindow || event.data !== 'ledger-ready') return;
    clearTimeout(timeout);
    document.body.classList.add('ready');
  });
  retry.addEventListener('click',connect);
  connect();
})();
