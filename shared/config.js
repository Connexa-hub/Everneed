/* Website config. Live by default; only preview hosts select staging. */
(function(){
  /* Preview-only staging switch. Production hosts (everneed.pages.dev and custom domains) remain LIVE. */
  var STAGING_READY=true;

  var LIVE={url:"https://zpgasfweaixwsktlueje.supabase.co",key:"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpwZ2FzZndlYWl4d3NrdGx1ZWplIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTMyMDE5NjQsImV4cCI6MjEwODc3Nzk2NH0.X6bf9sp2RC5q_icqcN3BUQyJVmIKF9H5pglpYeqPMZM"};
  var STAGING={url:"https://vjiadqygpyebpisxslbx.supabase.co",key:"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZqaWFkcXlncHllYnBpc3hzbGJ4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ0ODMzNzksImV4cCI6MjExMDA1OTM3OX0.DKdQaz5TKu5I2Le9m4Bq40h3_q9J5oYqXEn3IZZsKIU"};
  var host=(typeof location!=="undefined"&&location.hostname)||"";
  /* Only staging hosts can select staging: Pages previews, the staging domain,
     the everneed-staging Vercel project, and local development. */
  var preview=/^(localhost|127\.0\.0\.1)$/.test(host)||/^[a-z0-9-]+\.everneed\.pages\.dev$/.test(host)||host==="staging.connexahub.dpdns.org"||/^everneed-staging(-[a-z0-9-]+)?\.vercel\.app$/.test(host);
  /* Native seller bundle forces env via EV_ENV. */
  var forced=(typeof window!=="undefined"&&window.EV_NATIVE_SELLER===true&&(window.EV_ENV==="live"||window.EV_ENV==="staging"))?window.EV_ENV:null;
  var env=forced||((STAGING_READY&&preview)?"staging":"live");
  /* Canonical public web origin for copied/shared links. Never location.origin:
     in the Capacitor app that is localhost/capacitor, and on a preview host it
     is an address external shoppers should not receive. Staging links always
     land on the staging domain; live links keep a real public custom/production
     host, otherwise the production web host. */
  var publicOrigin=env==="staging"?"https://staging.connexahub.dpdns.org"
    :(/^(localhost|127\.0\.0\.1)$/.test(host)||!host?"https://everneed.pages.dev":"https://"+host);
  window.CFG={name:"Everneed",baseCurrency:"NGN",env:env,publicOrigin:publicOrigin,turnstileSitekey:"0x4AAAAAAHMIEWjCTC9Zvn7k",authEmail:{connexaStoreUrl:"https://connexahub.dpdns.org",playStoreUrl:"",appStoreUrl:""},
    supabase:env==="staging"?STAGING:LIVE,
    collections:["Groceries","Electricals","Accessories","Skincare"],
    countries:{NG:"Nigeria",GH:"Ghana",KE:"Kenya",ZA:"South Africa",GB:"United Kingdom",US:"United States"}};
  /* Staging ribbon. */
  if(env==="staging"&&typeof document!=="undefined"){
    var tag=function(){
      if(document.getElementById("env-ribbon"))return;
      var d=document.createElement("div");d.id="env-ribbon";d.textContent="STAGING: test data only";
      d.style.cssText="position:fixed;left:50%;bottom:calc(8px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:99998;padding:5px 12px;border-radius:99px;background:#f5b301;color:#1a1300;font:700 11px/1.2 system-ui,sans-serif;letter-spacing:.04em;pointer-events:none;box-shadow:0 2px 10px rgba(0,0,0,.3)";
      document.body.appendChild(d);
    };
    if(document.body)tag();else document.addEventListener("DOMContentLoaded",tag);
  }
})();