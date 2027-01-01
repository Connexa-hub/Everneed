/* Boot guard: loads first, no dependencies, inline styles. Shows a diagnostic if a script fails
   or the page stays blank. A slow first route is not a failure: the panel waits out a grace
   period, watches #root, and removes itself the moment real content is drawn. */
(function(){
  var errs=[],started=false,shown=false,settled=false,startedAt=0,suppressUntil=0;
  var timers=[],poll=null,observer=null,GRACE=9000,FATAL=4000,MAXR=3;
  var NEED=["CFG","Ico","Art","Supa","Theme","Core","Mock"];
  function $(id){return document.getElementById(id)}
  function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
  function elapsed(){return startedAt?Date.now()-startedAt:0}
  function add(kind,msg,where){errs.push({kind:kind,msg:String(msg||"Unknown error"),where:where||""});if(started&&!settled)schedule(300)}
  window.addEventListener("error",function(e){
    var t=e.target;
    if(t&&t!==window&&(t.tagName==="SCRIPT"||t.tagName==="LINK")){add("load","Could not load "+String(t.src||t.href).replace(location.origin,""),"");return}
    add("script",e.message||"Script error",String(e.filename||"").replace(location.origin,"")+(e.lineno?":"+e.lineno:""));
  },true);
  window.addEventListener("unhandledrejection",function(e){var r=e.reason;add("promise",r&&r.message?r.message:String(r||"Unhandled rejection"),"")});
  /* Drawn = visible real text in #root; empty root or a lone spinner does not count. */
  function drawn(){
    var r=$("root");
    if(!r||!r.children||!r.children.length)return false;
    var text=String(r.innerText||r.textContent||"").replace(/\s+/g," ").trim();
    if(text.length>=24)return true;
    if(text.length<4)return false;
    var el=r.querySelector("main,section,form,h1,h2,.top,.shell,.w");
    return !!(el&&(!el.getClientRects||el.getClientRects().length));
  }
  function missing(){return NEED.filter(function(n){return typeof window[n]==="undefined"})}
  function fatal(){return missing().length>0&&errs.some(function(x){return x.kind==="load"||x.kind==="script"})}
  function reloads(){
    try{var s=JSON.parse(sessionStorage.getItem("en_br")||"null");
      if(s&&s.path===location.pathname&&Date.now()-s.at<300000)return s;}catch(e){}
    return{path:location.pathname,count:0,at:Date.now()};
  }
  function saveReloads(s){try{sessionStorage.setItem("en_br",JSON.stringify(s))}catch(e){}}
  function details(){
    var m=missing(),out=["Everneed web diagnostics","Page: "+location.href,"Time: "+new Date().toISOString(),
      "Browser: "+navigator.userAgent,
      "Render: "+(drawn()?"drawn":"nothing yet")+" after "+Math.round(elapsed()/1000)+"s; panel reloads "+reloads().count+"/"+MAXR];
    if(m.length)out.push("Missing: "+m.join(", "));
    errs.forEach(function(x,i){out.push((i+1)+". ["+x.kind+"] "+x.msg+(x.where?" at "+x.where:""))});
    return out.join("\n");
  }
  function dismiss(){var p=$("boot-panel");if(p&&p.parentNode)p.parentNode.removeChild(p);shown=false}
  /* Content on screen wins over every earlier error: close the panel and stand down. */
  function settle(){
    if(!drawn())return false;
    settled=true;timers.forEach(clearTimeout);timers=[];
    if(poll){clearInterval(poll);poll=null}
    if(observer){try{observer.disconnect()}catch(e){}observer=null}
    dismiss();saveReloads({path:location.pathname,count:0,at:Date.now()});
    return true;
  }
  function waitMore(){dismiss();if(!settle()){suppressUntil=Date.now()+20000;schedule(20100)}}
  function panel(){
    if(shown||settle())return;shown=true;
    var m=missing(),title="Everneed couldn’t load this page",hint;
    if(errs.some(function(x){return x.kind==="load"}))hint="A file did not download. Wait a minute and reload; if it keeps happening, the shared-file build step may have failed.";
    else if(errs.some(function(x){return x.kind==="script"&&/syntax|unexpected|token|identifier/i.test(x.msg)}))hint="A script has a syntax error, so the browser skipped that whole file.";
    else if(m.length)hint="A required script did not finish loading ("+m.join(", ")+").";
    else{title="Still loading Everneed";hint="This is taking longer than usual. Keep waiting — this message closes by itself as soon as the page appears."}
    var capped=reloads().count>=MAXR;
    if(capped)hint+=" Reloading here was already tried "+MAXR+" times, so it is not offered again for this page.";
    var d=document.createElement("div");d.id="boot-panel";d.setAttribute("role","alert");
    d.innerHTML='<style>#boot-panel{position:fixed;inset:0;z-index:99999;display:grid;place-items:center;padding:20px;background:rgba(8,12,11,.92);font:16px/1.5 system-ui,sans-serif;color:#eef3f1}'
      +'#boot-panel>div{width:min(560px,100%);max-height:100%;overflow:auto;background:#121a18;border:1px solid #2a3835;border-radius:20px;padding:24px}'
      +'#boot-panel h2{font-size:1.25rem;margin:0 0 6px}#boot-panel p{margin:0 0 14px;color:#b6c4c0}'
      +'#boot-d{margin:0 0 16px;padding:12px;border-radius:12px;background:#0a0f0e;color:#9fb3ad;font:12px/1.5 ui-monospace,monospace;white-space:pre-wrap;word-break:break-word;max-height:38vh;overflow:auto}'
      +'#boot-panel .row{display:flex;gap:10px;flex-wrap:wrap}#boot-panel button{flex:1 1 140px;padding:12px 18px;border-radius:99px;font:inherit;font-weight:600;cursor:pointer;border:1px solid #3a4a46;background:transparent;color:inherit}'
      +'#boot-w{border:0;background:#3fd39a;color:#04140d;font-weight:700}</style>'
      +'<div><h2>'+esc(title)+'</h2><p>'+esc(hint)+'</p><pre id="boot-d">'+esc(details())+'</pre>'
      +'<div class="row"><button id="boot-w">Keep waiting</button>'
      +(capped?"":'<button id="boot-r">Reload</button>')
      +'<button id="boot-c">Copy details</button></div></div>';
    document.body.appendChild(d);
    $("boot-w").onclick=waitMore;
    var rb=$("boot-r");
    if(rb)rb.onclick=function(){
      if(settle())return;
      var s=reloads();
      if(s.count>=MAXR){waitMore();return}
      s.count+=1;s.at=Date.now();saveReloads(s);location.reload();
    };
    $("boot-c").onclick=function(){
      var b=this;
      try{navigator.clipboard.writeText(details()).then(function(){b.textContent="Copied"},function(){
        var p=$("boot-d"),r=document.createRange();r.selectNodeContents(p);
        var s=getSelection();s.removeAllRanges();s.addRange(r);b.textContent="Selected, press copy";})}
      catch(e){b.textContent="Copied"}
    };
    watch();
  }
  function schedule(ms){timers.push(setTimeout(check,ms))}
  function watch(){
    if(settled)return;
    var r=$("root");
    if(r&&window.MutationObserver&&!observer){
      observer=new MutationObserver(function(){if(!settle()&&shown){var p=$("boot-d");if(p)p.textContent=details()}});
      try{observer.observe(r,{childList:true,subtree:true,characterData:true})}catch(e){observer=null}
    }
    if(!poll)poll=setInterval(function(){if(!settle()&&elapsed()>120000){clearInterval(poll);poll=null}},500);
  }
  function check(){
    if(settled||settle())return;
    if(shown){var p=$("boot-d");if(p)p.textContent=details();return}
    if(Date.now()<suppressUntil)return;
    var wait=fatal()?FATAL:GRACE;
    if(elapsed()>=wait)panel();else schedule(wait-elapsed()+50);
  }
  window.Boot={
    start:function(){
      if(started)return;
      started=true;startedAt=Date.now();watch();
      var m=missing();
      if(typeof window.Core==="undefined"||typeof window.Core.start!=="function"){
        add("script","Core did not load"+(m.length?" (missing: "+m.join(", ")+")":""),"");
        if(!settle())panel();
        return;
      }
      try{window.Core.start()}catch(e){add("script",e&&e.message?e.message:String(e),"Core.start")}
      schedule(GRACE+50);
    }
  };
})();
