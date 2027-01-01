/* Boot guard. Loads first. If a script fails to load, throws a syntax error or leaves the page blank,
   this shows a readable diagnostic instead of an empty page. It has no dependencies and uses inline
   styles on purpose, so it still works when the stylesheets or other scripts are the thing that broke.
   A slow first route is not a failure: the panel waits out a grace period, watches #root, and removes
   itself the moment real content is drawn, so it can never sit on top of a rendered page. */
(function(){
  var errs=[],started=false,shown=false,settled=false;
  var startedAt=0,suppressUntil=0,timers=[],poll=null,observer=null;
  var GRACE=9000,FATAL_GRACE=4000,MAX_RELOADS=3;
  var NEED=["CFG","Ico","Art","Supa","Theme","Core","Mock"];
  function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
  function short(u){try{return String(u).replace(location.origin,"")}catch(e){return String(u)}}
  function now(){return Date.now()}
  function elapsed(){return startedAt?now()-startedAt:0}
  function add(kind,msg,where){errs.push({kind:kind,msg:String(msg||"Unknown error"),where:where||"",at:new Date().toISOString()});if(started&&!settled)schedule(300)}
  window.addEventListener("error",function(e){
    var t=e.target;
    if(t&&t!==window&&(t.tagName==="SCRIPT"||t.tagName==="LINK")){add("load","Could not load "+short(t.src||t.href),"");return}
    add("script",e.message||"Script error",short(e.filename)+(e.lineno?":"+e.lineno+(e.colno?":"+e.colno:""):""));
  },true);
  window.addEventListener("unhandledrejection",function(e){var r=e.reason;add("promise",r&&r.message?r.message:String(r||"Unhandled promise rejection"),"")});
  /* Drawn means a person can see real content: visible text in #root, not one of a few class names.
     Auth, setup, shell and public layouts all qualify; an empty root or a lone spinner does not. */
  function drawn(){
    var r=document.getElementById("root");
    if(!r||!r.children||!r.children.length)return false;
    var text=String(r.innerText||r.textContent||"").replace(/\s+/g," ").trim();
    if(text.length>=24)return true;
    if(text.length<4)return false;
    var el=r.querySelector("main,section,form,h1,h2,.top,.shell,.w");
    return !!(el&&(!el.getClientRects||el.getClientRects().length));
  }
  function blank(){return!drawn()}
  function missing(){return NEED.filter(function(n){return typeof window[n]==="undefined"})}
  function fatal(){return missing().length>0&&errs.some(function(x){return x.kind==="load"||x.kind==="script"})}
  function reloadState(){
    try{
      var s=JSON.parse(sessionStorage.getItem("en_boot_reloads")||"null");
      if(s&&s.path===location.pathname&&now()-s.at<300000)return s;
    }catch(e){}
    return{path:location.pathname,count:0,at:now()};
  }
  function saveReloads(s){try{sessionStorage.setItem("en_boot_reloads",JSON.stringify(s))}catch(e){}}
  function details(){
    var m=missing(),out=["Everneed web diagnostics","Page: "+location.href,"Time: "+new Date().toISOString(),"Browser: "+navigator.userAgent,
      "Render: "+(drawn()?"content drawn":"nothing drawn yet")+" after "+Math.round(elapsed()/1000)+"s",
      "Reloads from this panel: "+reloadState().count+" of "+MAX_RELOADS];
    if(m.length)out.push("Missing: "+m.join(", "));
    errs.forEach(function(x,i){out.push((i+1)+". ["+x.kind+"] "+x.msg+(x.where?" at "+x.where:""))});
    return out.join("\n");
  }
  function dismiss(){
    var p=document.getElementById("boot-panel");
    if(p&&p.parentNode)p.parentNode.removeChild(p);
    shown=false;
  }
  function stopWatching(){
    timers.forEach(function(t){clearTimeout(t)});timers=[];
    if(poll){clearInterval(poll);poll=null}
    if(observer){try{observer.disconnect()}catch(e){}observer=null}
  }
  /* Content on screen wins over every earlier error: close the panel and stand down. */
  function settle(){
    if(!drawn())return false;
    settled=true;stopWatching();dismiss();
    saveReloads({path:location.pathname,count:0,at:now()});
    return true;
  }
  function panel(){
    if(shown||settle())return;shown=true;
    var m=missing(),hint="",title="Everneed couldn’t load this page",slow=!errs.length&&!m.length;
    if(errs.some(function(x){return x.kind==="load"}))hint="A file did not download. If you just deployed, wait a minute and reload. If it keeps happening, the build step that copies the shared files may have failed.";
    else if(errs.some(function(x){return x.kind==="script"&&/syntax|unexpected|token|identifier/i.test(x.msg)}))hint="A script has a syntax error, so the browser skipped that whole file.";
    else if(m.length)hint="A required script did not finish loading ("+m.join(", ")+").";
    else{title="Still loading Everneed";hint="This is taking longer than usual, so the page may still be on its way. Keep waiting — this message closes by itself as soon as the page appears."}
    var capped=reloadState().count>=MAX_RELOADS;
    if(capped)hint+=" Reloading from here has already been tried "+MAX_RELOADS+" times, so it will not be offered again for this page.";
    var d=document.createElement("div");d.id="boot-panel";d.setAttribute("role","alert");
    d.style.cssText="position:fixed;inset:0;z-index:99999;display:grid;place-items:center;padding:20px;background:rgba(8,12,11,.92);font:16px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#eef3f1";
    d.innerHTML='<div style="width:min(560px,100%);max-height:100%;overflow:auto;background:#121a18;border:1px solid #2a3835;border-radius:20px;padding:24px;box-shadow:0 30px 80px rgba(0,0,0,.5)">'
      +'<div style="font-weight:700;font-size:1.25rem;margin-bottom:6px">'+esc(title)+'</div>'
      +'<p style="margin:0 0 14px;color:#b6c4c0">'+esc(hint)+'</p>'
      +'<pre id="boot-d" style="margin:0 0 16px;padding:12px;border-radius:12px;background:#0a0f0e;color:#9fb3ad;font:12px/1.5 ui-monospace,Menlo,Consolas,monospace;white-space:pre-wrap;word-break:break-word;max-height:38vh;overflow:auto">'+esc(details())+'</pre>'
      +'<div style="display:flex;gap:10px;flex-wrap:wrap"><button id="boot-w" style="flex:1 1 140px;padding:12px 18px;border-radius:99px;border:0;background:#3fd39a;color:#04140d;font:inherit;font-weight:700;cursor:pointer">Keep waiting</button>'
      +(capped?"":'<button id="boot-r" style="flex:1 1 140px;padding:12px 18px;border-radius:99px;border:1px solid #3a4a46;background:transparent;color:inherit;font:inherit;font-weight:600;cursor:pointer">Reload</button>')
      +'<button id="boot-c" style="flex:1 1 140px;padding:12px 18px;border-radius:99px;border:1px solid #3a4a46;background:transparent;color:inherit;font:inherit;font-weight:600;cursor:pointer">Copy details</button></div></div>';
    document.body.appendChild(d);
    document.getElementById("boot-w").onclick=function(){
      dismiss();
      if(settle())return;
      suppressUntil=now()+20000;schedule(20100);
    };
    var rb=document.getElementById("boot-r");
    if(rb)rb.onclick=function(){
      if(settle())return;
      var s=reloadState();
      if(s.count>=MAX_RELOADS){dismiss();suppressUntil=now()+20000;schedule(20100);return}
      s.count+=1;s.at=now();saveReloads(s);
      location.reload();
    };
    document.getElementById("boot-c").onclick=function(){
      var t=details(),b=this;
      function ok(){b.textContent="Copied"}
      try{navigator.clipboard.writeText(t).then(ok,function(){var p=document.getElementById("boot-d");var r=document.createRange();r.selectNodeContents(p);var s=getSelection();s.removeAllRanges();s.addRange(r);b.textContent="Selected, press copy"})}
      catch(e){ok()}
    };
    /* The route may still land while this is open; keep watching so it closes itself. */
    watch();
  }
  function schedule(ms){timers.push(setTimeout(check,ms))}
  function watch(){
    if(settled)return;
    var r=document.getElementById("root");
    if(r&&window.MutationObserver&&!observer){
      observer=new MutationObserver(function(){if(!settle()&&shown){var p=document.getElementById("boot-d");if(p)p.textContent=details()}});
      try{observer.observe(r,{childList:true,subtree:true,characterData:true})}catch(e){observer=null}
    }
    if(!poll)poll=setInterval(function(){if(settle())return;if(elapsed()>120000){clearInterval(poll);poll=null}},500);
  }
  function check(){
    if(settled||settle())return;
    if(shown){var p=document.getElementById("boot-d");if(p)p.textContent=details();return}
    if(now()<suppressUntil)return;
    var wait=fatal()?FATAL_GRACE:GRACE;
    if(elapsed()>=wait)panel();
    else schedule(wait-elapsed()+50);
  }
  document.addEventListener("visibilitychange",function(){if(!document.hidden&&started&&!settled)check()});
  window.Boot={
    errors:function(){return errs.slice()},
    details:details,
    drawn:drawn,
    start:function(){
      if(started)return;
      started=true;startedAt=now();
      var m=missing();
      watch();
      if(typeof window.Core==="undefined"||typeof window.Core.start!=="function"){
        add("script","Core did not load"+(m.length?" (missing: "+m.join(", ")+")":""),"");
        if(!settle())panel();
        return;
      }
      try{window.Core.start()}catch(e){add("script",e&&e.message?e.message:String(e),"Core.start")}
      /* The first route may fetch account/session data on a slow phone connection. Give it a real
         grace period, watch #root the whole time, and only then call the page blank. */
      schedule(GRACE+50);
    }
  };
})();
