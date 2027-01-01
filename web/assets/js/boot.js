/* Boot: loads first, starts Core. No user-facing overlay ever;
   failures go to the console only (invisible internal telemetry). */
(function(){
  var started=false;
  function log(kind,msg){try{console.warn("[everneed boot]",kind,msg)}catch(e){}}
  window.addEventListener("error",function(e){
    var t=e.target;
    if(t&&t!==window&&(t.tagName==="SCRIPT"||t.tagName==="LINK"))log("load",String(t.src||t.href||""));
    else log("script",(e.message||"Script error")+(e.lineno?":"+e.lineno:""));
  },true);
  window.addEventListener("unhandledrejection",function(e){
    var r=e.reason;log("promise",r&&r.message?r.message:String(r||"Unhandled rejection"));
  });
  window.Boot={
    start:function(){
      if(started)return;started=true;
      if(!window.Core||typeof window.Core.start!=="function"){log("script","Core did not load");return}
      try{window.Core.start()}catch(e){log("script",e&&e.message?e.message:String(e))}
    }
  };
})();
