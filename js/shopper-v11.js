/* Shopper v11 (approved 2026-12-24): thin-outline semantic tab icons.
   Current pill geometry untouched (css/app.css nav). Each icon performs
   its meaning on select: door opens/light, awning rolls/sign flips,
   cart rolls/item drops/badge pops, Me ring completes/smile. */
window.ShopperV11=(function(){
var I={
home:'<path class="v11-roof" d="M3 11l9-8 9 8"/><path d="M5 9.5V21h14V9.5"/><polygon class="v11-light" points="10,21 14,21 16.5,13 10,13"/><path class="v11-door" d="M10 21v-8h4v8"/><circle class="v11-knob" cx="13.1" cy="17" r=".6"/>',
shop:'<path d="M4 21v-9h16v9"/><path d="M9.5 21v-5h5v5"/><g class="v11-awning"><path d="M3 12l1.2-6h15.6L21 12a2.6 2.6 0 0 1-5.2 0 2.6 2.6 0 0 1-5.2 0 2.6 2.6 0 0 1-5.2 0A2.6 2.6 0 0 1 3 12z"/></g><g class="v11-sign"><rect x="15.6" y="13.4" width="4.6" height="3" rx="1"/><path d="M17.9 13.4v-1.2"/></g>',
cart:'<g class="v11-cartbody"><path d="M3 4h2l2.4 12.2a1.8 1.8 0 0 0 1.8 1.4h8.9a1.8 1.8 0 0 0 1.8-1.4L21.5 8H6"/><circle class="v11-wheel" cx="9.5" cy="20.6" r="1.4"/><circle class="v11-wheel" cx="17.5" cy="20.6" r="1.4"/></g><rect class="v11-item" x="11" y="1.5" width="4.4" height="4.4" rx="1"/>',
me:'<circle class="v11-ring" cx="12" cy="12" r="10.2"/><circle class="v11-head" cx="12" cy="9" r="3.4"/><path d="M5.8 19.4c1.2-3 3.5-4.4 6.2-4.4s5 1.4 6.2 4.4"/><path class="v11-smile" d="M10.4 10.2c.5.6 1 .9 1.6.9s1.1-.3 1.6-.9"/>',
set:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle class="v11-knob1" cx="15" cy="7" r="2"/><circle class="v11-knob2" cx="9" cy="17" r="2"/>'};
function icon(n){return'<svg class="v11-ico v11-'+n+'" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(I[n]||I.home)+'</svg>'}
/* Animations play only when the active tab or the cart count changes, never on a plain re-render of the same state. */
function flags(pk,k,pn,n){return{go:!!k&&k!==pk,pop:pn!=null&&n!==pn}}
return{icon:icon,flags:flags,keys:Object.keys(I)};
})();
