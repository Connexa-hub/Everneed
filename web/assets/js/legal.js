/* WEB-M06: public legal pages. /legal lists the policy documents Everneed has published; /legal/<slug> shows one.
   Everything comes from the policy_documents table (anonymous read is limited by the database to published documents whose
   effective date has passed), so this page never invents a policy, a version or an approval. It does not render policy text:
   text is added only when a document is approved, with its SHA-256 recorded. Until then the page says so plainly.
   Loaded on demand by ds-lazy.js. Seller sign-up already links here through policy_documents.content_url. */
(function(){
  "use strict";
  var C=window.Core;
  if(!C||!C.V)return;
  var esc=C.esc;
  var TYPES={seller_terms:"Seller terms",seller_privacy:"Seller privacy notice",marketplace_rules:"Marketplace rules",returns_refunds:"Returns and refunds policy",
    customer_terms:"Customer terms",customer_privacy:"Privacy notice",cookies:"Cookies and tracking"};
  var SELECT="policy_documents?select=id,country,locale,policy_type,version,title,content_url,content_sha256,effective_at&published=eq.true&locale=eq.en&order=country.asc,policy_type.asc";

  function typeLabel(t){return Object.prototype.hasOwnProperty.call(TYPES,t)?TYPES[t]:String(t||"Policy").replace(/_/g," ")}
  function isTest(d){return/^test/i.test(String(d.version||""))||/^TEST ONLY/i.test(String(d.title||""))}
  /* Only a plain same-site /legal/<slug> address becomes a link; anything else is shown as text. */
  function slugOf(d){var m=/^\/legal\/([a-z0-9][a-z0-9-]{0,80})$/.exec(String(d.content_url||""));return m?m[1]:""}
  function day(v){var t=Date.parse(v);return isNaN(t)?"":new Date(t).toISOString().slice(0,10)}
  function place(c){var m=(window.CFG&&window.CFG.countries)||{};return m[c]||c||""}
  function shell(title,inner){return{layout:"pub",active:"",title:title,html:'<section class="sec"><div class="w" style="max-width:760px">'+inner+"</div></section>"}}
  function badge(d){
    if(isTest(d))return'<span class="pill bad">Test only</span>';
    return d.content_sha256?'<span class="pill ok">Fingerprint recorded</span>':'<span class="pill">Awaiting approval record</span>';
  }
  function load(){
    return C.Supa?C.Supa.get(SELECT):(window.Supa?window.Supa.get(SELECT):Promise.reject(new Error("Policies are not available")));
  }
  function failed(title){return shell(title,'<h1>'+esc(title)+'</h1><div class="note err"><span><b>Policies could not be loaded</b>Please refresh the page and try again in a moment.</span></div><div class="row" style="margin-top:22px"><a class="btn o" href="/help">Help</a></div>')}

  function hub(list){
    var by={};
    list.forEach(function(d){(by[d.country]=by[d.country]||[]).push(d)});
    var body=Object.keys(by).sort().map(function(c){
      return'<h2 style="margin-top:28px">'+esc(place(c))+'</h2><div style="display:grid;gap:12px;margin-top:12px">'+by[c].map(function(d){
        var s=slugOf(d),inner='<b>'+esc(d.title||typeLabel(d.policy_type))+'</b><small style="display:block;margin-top:4px">'+esc(typeLabel(d.policy_type))+" · version "+esc(d.version)+(day(d.effective_at)?" · effective "+esc(day(d.effective_at)):"")+"</small>"
          +'<span style="display:block;margin-top:8px">'+badge(d)+"</span>";
        return s?'<a class="card" href="/legal/'+esc(s)+'">'+inner+"</a>":'<div class="card">'+inner+"</div>";
      }).join("")+"</div>";
    }).join("");
    return shell("Legal",'<h1>Legal</h1><p class="lead">The policies Everneed has published for your country.</p>'
      +(list.length?body:'<div class="note" style="margin-top:24px"><span><b>No policies are published yet</b>Everneed will list its terms and policies here once they are approved and published.</span></div>')
      +'<p class="sm" style="margin-top:28px">Policies still being prepared are not shown. Nothing on this page is legal advice.</p>');
  }

  function doc(list,slug){
    var d=list.filter(function(x){return slugOf(x)===slug})[0];
    if(!d)return shell("Legal",'<h1>Document not found</h1><p class="lead">We could not find a published policy at this address.</p><div class="row" style="margin-top:22px"><a class="btn" href="/legal">All policies</a></div>');
    var test=isTest(d),title=d.title||typeLabel(d.policy_type);
    var banner=test?'<div class="note err" style="margin-top:20px"><span><b>Test placeholder, not legal text</b>This record exists so the sign-up flow can be tested. It is not a policy and does not bind anyone.</span></div>'
      :'<div class="note" style="margin-top:20px"><span><b>Full text not published on this page yet</b>The text of this policy will appear here once it is approved. Until then, ask Everneed support for a copy.</span></div>';
    var rows=[["Applies to",typeLabel(d.policy_type)],["Country",place(d.country)],["Version",d.version],["Effective",day(d.effective_at)||"Not set"],
      ["Fingerprint (SHA-256)",d.content_sha256?String(d.content_sha256).slice(0,16)+"…":"Not recorded"]];
    return shell(title,'<p class="skick"><a href="/legal">Legal</a></p><h1>'+esc(title)+'</h1><span style="display:inline-block;margin-top:6px">'+badge(d)+"</span>"+banner
      +'<dl class="sf-state" style="margin-top:24px">'+rows.map(function(r){return"<dt>"+esc(r[0])+"</dt><dd>"+esc(r[1])+"</dd>"}).join("")+"</dl>"
      +'<div class="row" style="margin-top:24px"><a class="btn o" href="/legal">All policies</a></div>');
  }

  C.V.legal=function(p){
    var slug=p&&p[0]?String(p[0]).toLowerCase():"";
    return load().then(function(list){
      list=Array.isArray(list)?list:[];
      return slug?doc(list,slug):hub(list);
    },function(){return failed("Legal")});
  };
  window.EVLegal={slugOf:slugOf,isTest:isTest};
})();
