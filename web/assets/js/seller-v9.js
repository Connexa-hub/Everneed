/* Seller app shell v9 — Lenient-approved 2026-12-23.
   v3 layouts/parity + v6 semantic icon actions (wallet opens, coin in; door light;
   typing dots; bell rings; box opens; awning rolls; bars grow) + shopper v11 thin outlines (Lenient 2026-12-26, supersedes bold)
   and semibold tab text + v8 compact tab bar (snug pill, icon/text close) + v9 big
   centre plus floating in its pill, protruding above the tab bar.
   Frame only: screens/data/actions stay in ds-seller.js / workspace.js. No mock data. */
window.SellerV9 = (function () {
  var S = 'fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"';
  function svg(name, inner) {
    return '<svg class="sv9-ic ic-' + name + '" viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" ' + S + '>' + inner + '</svg>';
  }
  var ICONS = {
    home: function () { return svg('home', '<path d="M4 11 12 4l8 7"/><path d="M6 9.5V20h12V9.5"/><path class="p-light" d="M9.5 20v-5.5h5V20" fill="var(--gold,#E3B93E)" stroke="none"/><path class="p-door" d="M9.5 20v-5.5h5V20"/>'); },
    orders: function () { return svg('orders', '<path class="p-flap-l" d="M4 8l8-3.5L20 8"/><path d="M4 8v10.5h16V8"/><path d="M4 8h16"/><path class="p-receipt" d="M9 12h6M9 15h4"/>'); },
    products: function () { return svg('products', '<path class="p-tag" d="M4 4h7l9 9-7 7-9-9z"/><circle class="p-hole" cx="8" cy="8" r="1.6" fill="currentColor" stroke="none"/><path class="p-spark" d="M18.5 3.5v3M17 5h3"/>'); },
    messages: function () { return svg('messages', '<path class="p-bubble" d="M4 5h16v11H9l-5 4z"/><circle class="p-dot d1" cx="8.5" cy="10.5" r="1.3" fill="currentColor" stroke="none"/><circle class="p-dot d2" cx="12" cy="10.5" r="1.3" fill="currentColor" stroke="none"/><circle class="p-dot d3" cx="15.5" cy="10.5" r="1.3" fill="currentColor" stroke="none"/>'); },
    wallet: function () { return svg('wallet', '<circle class="p-coin" cx="12" cy="4.5" r="2.6" fill="var(--gold,#E3B93E)"/><path class="p-wallet" d="M4 8.5h13a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H4z"/><path d="M4 8.5V7a2 2 0 0 1 2-2h11"/><circle cx="16.5" cy="14.5" r="1.3" fill="currentColor" stroke="none"/>'); },
    bell: function () { return svg('bell', '<path class="p-bell" d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 3h-15z"/><path class="p-clap" d="M10 21a2.2 2.2 0 0 0 4 0"/><path class="p-arc a1" d="M4 6a8 8 0 0 1 2-2.5M20 6a8 8 0 0 0-2-2.5"/>'); },
    store: function () { return svg('store', '<path class="p-awning" d="M4 10l1.5-5h13L20 10a2.7 2.7 0 0 1-5.3 0 2.7 2.7 0 0 1-5.4 0A2.7 2.7 0 0 1 4 10z"/><path d="M6 13v7h12v-7"/><path class="p-sign" d="M10 20v-4h4v4"/>'); },
    growth: function () { return svg('growth', '<path class="p-bar b1" d="M5 20v-5"/><path class="p-bar b2" d="M10 20v-8"/><path class="p-bar b3" d="M15 20V9"/><path class="p-arrow" d="M4 11l6-4 4 3 6-6"/><path d="M16 4h4v4"/>'); },
    team: function () { return svg('team', '<circle class="p-head h1" cx="9" cy="8" r="3.2"/><path d="M3.5 20c.6-3.4 2.8-5 5.5-5s4.9 1.6 5.5 5"/><circle class="p-head h2" cx="17" cy="9" r="2.6"/><path d="M16 15.2c2.3.2 4 1.7 4.5 4.8"/>'); },
    account: function () { return svg('account', '<circle class="p-ring" cx="12" cy="12" r="9"/><circle cx="12" cy="10" r="3"/><path d="M6 19c1.2-2.6 3.4-4 6-4s4.8 1.4 6 4"/>'); },
    search: function () { return svg('search', '<circle class="p-lens" cx="10.5" cy="10.5" r="6"/><path class="p-handle" d="M15 15l5.5 5.5"/><path class="p-spark" d="M10.5 7.5v3M9 9h3"/>'); },
    hub: function () { return svg('hub', '<circle cx="12" cy="12" r="2.6" fill="currentColor" stroke="none"/><circle class="p-node n1" cx="12" cy="4" r="2"/><circle class="p-node n2" cx="19" cy="16" r="2"/><circle class="p-node n3" cx="5" cy="16" r="2"/><path class="p-link" d="M12 6v3.5M14 13.5l3 1.5M10 13.5l-3 1.5"/>'); },
    more: function () { return svg('more', '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect class="p-cell" x="13" y="13" width="7" height="7" rx="2"/>'); },
    gear: function () { return svg('gear', '<circle cx="12" cy="12" r="3.2"/><path class="p-gear" d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>'); },
    shield: function () { return svg('shield', '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/><path class="p-check" d="M9 12l2.2 2.2L15.5 10"/>'); },
    crown: function () { return svg('crown', '<path class="p-crown" d="M4 18l-1-9 5.5 4L12 5l3.5 8L21 9l-1 9z"/><path d="M5 21h14"/>'); },
    moon: function () { return svg('moon', '<path class="p-moon" d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>'); },
    chart: function () { return svg('chart', '<path d="M4 4v16h16"/><path class="p-line" d="M7 15l4-5 3.5 3L19 7"/><circle class="p-dot d1" cx="7" cy="15" r="1.4" fill="currentColor" stroke="none"/><circle class="p-dot d2" cx="11" cy="10" r="1.4" fill="currentColor" stroke="none"/><circle class="p-dot d3" cx="14.5" cy="13" r="1.4" fill="currentColor" stroke="none"/><circle class="p-dot d4" cx="19" cy="7" r="1.6" fill="var(--gold,#E3B93E)" stroke="none"/>'); },
    clip: function () { return svg('clip', '<rect x="6" y="4.5" width="12" height="17" rx="2"/><path class="p-clip" d="M9.5 4.5a2.5 2.5 0 0 1 5 0"/><path d="M9.5 11h5M9.5 14.5h5"/><path class="p-check" d="M9.3 18.2l1.8 1.8 3.4-3.6"/>'); },
    truck: function () { return svg('truck', '<path class="p-truck" d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><path class="p-speed" d="M1.5 10h2M1.5 13.5h2"/><circle class="p-wheel" cx="7" cy="18" r="1.9"/><circle class="p-wheel" cx="17" cy="18" r="1.9"/><path d="M8.9 18h6.2"/>'); },
    cart: function () { return svg('cart', '<g class="p-cartbody"><path d="M3 4h2l2.4 12.2a1.8 1.8 0 0 0 1.8 1.4h8.9a1.8 1.8 0 0 0 1.8-1.4L21.5 8H6"/><circle class="p-wheel" cx="9.5" cy="20.6" r="1.4"/><circle class="p-wheel" cx="17.5" cy="20.6" r="1.4"/></g><rect class="p-item" x="11" y="1.5" width="4.4" height="4.4" rx="1"/>'); },
    plus: function () { return svg('plus', '<path class="p-plus" d="M12 5v14M5 12h14"/>'); }
  };
  var ALIAS = { receipt: 'orders', box: 'products', chat: 'messages', user: 'account', bag: 'products', set: 'gear', cash: 'wallet', trend: 'growth', users: 'team', okc: 'shield', alert: 'bell', sparkle: 'hub', clock: 'search' };
  function icon(name) { return (ICONS[ALIAS[name] || name] || ICONS.more)(); }

  /* Bottom tab bar v9: Home / Orders / floating centre + / Products / Messages.
     Compact (v8): snug pill, icon and thick label close. Centre plus big, gold
     pill protruding above the bar (v9), fan of quick actions on tap. */
  function tabBar(cur) {
    function tab(k, href, ic, label) {
      return '<a class="sv9-tab' + (cur === k ? ' on' : '') + '" href="' + href + '"' +
        (cur === k ? ' aria-current="page"' : '') + ' aria-label="' + label + '">' +
        icon(ic) + '<span>' + label + '</span></a>';
    }
    return '<div class="sv9-wrap">' +
      '<button type="button" class="sv9-pull" data-act="ds-amenu" aria-label="Pull up for more sections" aria-haspopup="dialog"><i></i><i></i></button>' +
      '<nav class="sv9-bar" aria-label="Seller navigation">' +
      tab('home', '/portal', 'home', 'Home') +
      tab('orders', '/portal/orders', 'orders', 'Orders') +
      '<span class="sv9-centre"><button type="button" class="sv9-plus" data-act="sv9-fan" aria-label="Quick actions" aria-haspopup="true" aria-expanded="false">' + icon('plus') + '</button>' +
      '<span class="sv9-fan" hidden>' +
      '<a href="/portal/product/new">' + icon('products') + '<span>Add product</span></a>' +
      '<button type="button" data-act="ds-quick">' + icon('wallet') + '<span>Quick sale</span></button>' +
      '<a href="/portal/earnings">' + icon('wallet') + '<span>Earnings</span></a>' +
      '<a href="/portal/settings">' + icon('store') + '<span>My store</span></a>' +
      '</span></span>' +
      tab('products', '/portal/products', 'products', 'Products') +
      '<a class="sv9-tab' + (cur === 'msg' ? ' on' : '') + '" href="/inbox"' +
      (cur === 'msg' ? ' aria-current="page"' : '') + ' aria-label="Messages">' +
      icon('messages') + '<span>Messages</span><span class="nbd" hidden>0</span></a>' +
      '</nav></div>';
  }

  /* More sections (browser-seller parity): every portal section reachable. */
  var MORE = [
    ['Overview', '/portal', 'home'], ['Orders', '/portal/orders', 'orders'],
    ['Products', '/portal/products', 'products'], ['Add product', '/portal/product/new', 'plus'],
    ['Messages', '/inbox', 'messages'], ['Earnings', '/portal/earnings', 'wallet'],
    ['Notifications', '/portal/notifications', 'bell'], ['Store settings', '/portal/settings', 'store'],
    ['Plan', '/portal/plan', 'crown'], ['Verification', '/portal/verification', 'shield'],
    ['Appearance', '/portal/appearance', 'moon'], ['Account', '/me', 'account'],
    ['Operations', '/portal/products', 'hub'], ['Quick sale', '/portal/orders', 'wallet']
  ];

  /* Animated empties: swap the static duo tile for the semantic v9 icon
     (loops gently via .ds-empty rules). Runs on bind and as screens render. */
  function upgradeEmpties(root) {
    var els = (root || document).querySelectorAll('.ds-empty:not(.sv9-empty)');
    Array.prototype.forEach.call(els, function (el) {
      var duo = el.querySelector('.ds-duo');
      if (!duo) return;
      duo.innerHTML = icon(el.getAttribute('data-empty-icon') || 'hub');
      el.classList.add('sv9-empty', 'play');
    });
  }
  function bind() {
    upgradeEmpties(document);
    if (bind.done) return; bind.done = true;
    if (window.MutationObserver) {
      new MutationObserver(function () { upgradeEmpties(document); })
        .observe(document.body, { childList: true, subtree: true });
    }
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-act="sv9-fan"]');
      var fan = document.querySelector('.sv9-fan');
      if (b && fan) {
        var open = fan.hidden; fan.hidden = !open;
        b.setAttribute('aria-expanded', String(open));
        b.classList.toggle('open', open);
        return;
      }
      if (fan && !e.target.closest('.sv9-centre')) {
        fan.hidden = true;
        var p = document.querySelector('.sv9-plus');
        if (p) { p.setAttribute('aria-expanded', 'false'); p.classList.remove('open'); }
      }
      /* Replay the semantic action on tap before navigation settles. */
      var t = e.target.closest && e.target.closest('.sv9-tab,.sv9-mi');
      if (t) { t.classList.remove('play'); void t.offsetWidth; t.classList.add('play'); }
    });
    /* Pull-tab drag up opens More, same as tapping it. */
    var y0 = null;
    document.addEventListener('pointerdown', function (e) {
      if (e.target.closest && e.target.closest('.sv9-pull')) y0 = e.clientY;
    });
    document.addEventListener('pointerup', function (e) {
      if (y0 != null && y0 - e.clientY > 28) {
        var b = document.querySelector('.sv9-pull');
        if (b) b.click();
      }
      y0 = null;
    });
  }
  return { icon: icon, tabBar: tabBar, MORE: MORE, bind: bind, upgradeEmpties: upgradeEmpties };
})();
