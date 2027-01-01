/* Admin finance (WEB-AD12 + WEB-AD16, read-only, Claude 6). Loaded on demand by ds-admin-sections.js for /admin/finance.
   Three tabs: Balances (/admin/finance), Ledger (/admin/finance/ledger[/<store id>]), Payouts (/admin/finance/payouts).
   Reads (existing on staging, checked 2 Dec 2026; RLS = admin, or the store owner for their own rows):
   - ledger_entries (id, store_id, order_id, seller_order_id, kind, amount, currency, status, note, created_at)
   - payouts (id, store_id, amount, currency, reference, method, paid_at, period)
   - stores (id, name) for names, and rpc store_balance(p_store), a read-only function that returns null for non-admins.
   Rules this file keeps:
   - Read only. No record_payout, no refund, no write of any kind, and no export of anything but the ledger rows themselves.
   - No money totals are calculated here. The only balance shown is the number the server returns for a store, and only when every
     ledger row read for that store is in the base currency. Counts of entries are counts, not money.
   - The verified finance journal (private.finance_*) is not readable by clients, so this screen shows the legacy ledger and says so.
   - A missing value says "Not available", never 0. Failures say so without raw server text.
   A per-store server projection for admins (available, in progress, paid out, currency) is CX-06. Until it exists nothing here adds money up. */
(function(){
  var C=window.Core,D=window.DS,S=window.AdminSections;if(!C||!D||!S)return;
  var esc=C.esc,A=C.A,enc=encodeURIComponent,PAGE=50,CHUNK=500,CAP=5000,SUM=1000,MAXSTORES=25;
  var BASE=(typeof CFG!=="undefined"&&CFG.baseCurrency)||"NGN";
  var LCOLS="id,store_id,created_at,kind,status,amount,currency,order_id,seller_order_id,note";
  var KIND={sale:["Sale","receipt"],commission:["Commission","list"],rental:["Rental","list"],refund:["Refund","alert"],payout:["Payout","wallet"],adjustment:["Adjustment","info"]};
  var ST={pending:["Pending","warn","clock"],available:["Available","ok","okc"],paid:["Paid out","brand","okc"],reversed:["Reversed","bad","alert"]};
  var TABS=[["all","All"],["pending","Pending"],["available","Available"],["paid","Paid out"],["reversed","Reversed"]];
  var NAV=[["","Balances"],["ledger","Ledger"],["payouts","Payouts"]];
  var L={store:"",tab:"all",kind:"",rows:[],more:false,req:0,busy:false},P={rows:[],more:false,req:0,busy:false},NAMES={};

  function dec(s){try{return decodeURIComponent(s)}catch(e){return s}}
  function okTab(t){return TABS.some(function(x){return x[0]===t})}
  function page(html){return{layout:"admin",active:"admin/finance",html:html,title:"Finance"}}
  function fmt(n,cur,sign){
    n=Number(n);if(!isFinite(n))return"";
    try{return new Intl.NumberFormat("en-NG",{style:"currency",currency:cur,minimumFractionDigits:n%1===0?0:2,maximumFractionDigits:2,signDisplay:sign?"exceptZero":"auto"}).format(n)}
    catch(e){return(sign&&n>0?"+":"")+String(cur||"")+" "+n}
  }
  function short(id,max,keep){id=String(id);return id.length>max?id.slice(0,keep)+"…"+id.slice(-4):id}
  function hint(e){
    var s=e&&e.status;
    if(s===401||s===403)return"You do not have access to finance records. Sign in as a platform admin.";
    return"Check your connection and try again.";
  }
  function problem(e){var h=hint(e);return h.charAt(0)==="Y"?h:"Finance data could not load. "+h}
  function fail(e){return page(head()+D.banner("error","Finance could not load",hint(e),{label:"Try again",act:"ds-sec-reload"}))}

  /* ---------- shared markup ---------- */
  function head(tab){
    var full=tab===undefined||tab==="";
    return'<h1 class="ds-title">Finance</h1><p class="ds-sub">Read-only view of the legacy seller ledger and recorded payouts.</p>'
      +(full?D.banner("info","Legacy ledger, read only","These figures come from Everneed's current seller ledger. They are not bank balances and they are not provider-confirmed. This screen cannot record payouts or change any entry.")
        :'<p class="ds-note" style="margin-top:0">Legacy ledger, read only. Not bank balances and not provider-confirmed.</p>')
      +(tab===undefined?"":'<nav class="ds-chips" aria-label="Finance sections" style="margin-top:12px">'+NAV.map(function(n){
        var on=n[0]===tab;return'<a class="ds-chip'+(on?" on":"")+'" style="min-width:44px;min-height:44px" href="/admin/finance'+(n[0]?"/"+n[0]:"")+'"'+(on?' aria-current="page"':"")+">"+esc(n[1])+"</a>"}).join("")+"</nav>");
  }
  function names(ids){
    var need=[];ids.forEach(function(i){if(i&&NAMES[i]===undefined&&need.indexOf(i)<0)need.push(i)});
    if(!need.length)return Promise.resolve();
    var jobs=[];for(var k=0;k<need.length;k+=50)jobs.push(Supa.get("stores?select=id,name&id=in.("+need.slice(k,k+50).map(enc).join(",")+")").then(function(r){(r||[]).forEach(function(s){NAMES[s.id]=s.name||s.id})},function(){}));
    return Promise.all(jobs).then(function(){need.forEach(function(i){if(NAMES[i]===undefined)NAMES[i]=null})});
  }
  function nm(id){return NAMES[id]||"Store "+short(id,12,6)}

  /* ---------- Balances ---------- */
  function counts(s){
    var parts=[];["pending","available","paid","reversed"].forEach(function(k){if(s.st[k])parts.push(s.st[k]+" "+ST[k][0].toLowerCase())});
    if(s.st.other)parts.push(s.st.other+" other");
    return s.n+(s.n===1?" entry":" entries")+(parts.length?": "+parts.join(", "):"");
  }
  function balances(){
    return Supa.get("ledger_entries?select=store_id,kind,status,currency&order=created_at.desc&limit="+SUM).then(function(rows){
      rows=rows||[];var capped=rows.length>=SUM,by={};
      rows.forEach(function(r){var s=by[r.store_id]||(by[r.store_id]={id:r.store_id,n:0,st:{},other:false});
        s.n++;s.st[ST[r.status]?r.status:"other"]=(s.st[ST[r.status]?r.status:"other"]||0)+1;if((r.currency||BASE)!==BASE)s.other=true});
      var list=Object.keys(by).map(function(k){return by[k]}).sort(function(a,b){return b.n-a.n}),more=list.length>MAXSTORES;
      list=list.slice(0,MAXSTORES);
      if(!list.length)return page(head("")+D.empty({icon:"wallet",title:"No ledger entries yet",text:"Entries appear here when sellers' orders are paid and delivered."}));
      return Promise.all([names(list.map(function(s){return s.id})),Promise.all(list.map(function(s){
        return Supa.rpc("store_balance",{p_store:s.id}).then(function(v){return v},function(){return undefined})}))]).then(function(a){
        var bal=a[1];
        var rowsHtml=list.map(function(s,i){
          var v=bal[i],show=!capped&&!s.other&&v!==null&&v!==undefined&&isFinite(Number(v)),why=s.other?"More than one currency":capped?"Entry list is capped":"";
          return D.row({icon:"store",title:nm(s.id),sub:counts(s)+(why?" · "+why:""),href:"/admin/finance/ledger/"+enc(s.id),
            end:'<span class="ds-odr"><b>'+esc(show?fmt(v,BASE):"Not available")+"</b><small>Available (legacy)</small></span>"});
        }).join("");
        return page(head("")+(capped?D.banner("warning","Entry list is capped","Only the latest "+SUM+" ledger entries were read, so entry counts may be incomplete and balances are not shown."):"")
          +(more?'<p class="ds-faint" style="font-size:var(--ds-t-s)">Showing the '+MAXSTORES+" stores with the most entries.</p>":"")
          +'<div class="ds-h" style="margin-top:12px"><h2>Stores</h2></div><div class="ds-rows">'+rowsHtml+"</div>"
          +'<p class="ds-note">Available (legacy) is the number the server returns for that store. Pending entries are not included until they become Available. Per-store totals for admins are not available yet (backend request CX-06).</p>');
      });
    });
  }

  /* ---------- Ledger ---------- */
  function lquery(store,tab,limit,off,kind){
    return"ledger_entries?select="+LCOLS+(store?"&store_id=eq."+enc(store):"")+(tab!=="all"?"&status=eq."+enc(tab):"")+(kind?"&kind=eq."+enc(kind):"")+"&order=created_at.desc,id.desc&limit="+limit+"&offset="+off;
  }
  function query(n){return D.query?D.query(n):""}
  function lrow(r){
    var k=KIND[r.kind]||[String(r.kind||"Entry"),"info"],s=ST[r.status]||[String(r.status||"Unknown"),"","info"],ref=r.seller_order_id||r.order_id,sub=[nm(r.store_id),C.when(r.created_at)];
    if(ref)sub.push("Order "+short(ref,14,6));
    var note=r.note==null?"":String(r.note).trim(),same=note.toLowerCase();
    if(note&&same!==String(k[0]).toLowerCase()&&same!==String(r.kind||"").toLowerCase())sub.push(note.length>80?note.slice(0,80)+"…":note);
    return D.row({icon:k[1],title:k[0],sub:sub.filter(Boolean).join(" · "),tone:r.status==="reversed"?"bad":r.status==="pending"?"warn":r.status==="available"?"ok":"",
      end:'<span class="ds-odr"><b>'+esc(fmt(r.amount,r.currency||BASE,true))+"</b>"+D.chip(s[0],s[1],s[2])+"</span>"});
  }
  function llist(){
    if(!L.rows.length)return L.tab==="all"&&!L.kind
      ?D.empty({icon:"wallet",title:L.store?"No entries for this store":"No ledger entries yet",text:"Entries appear here when orders are paid and delivered."})
      :D.empty({icon:"search",title:"Nothing here",text:"No entries match this filter."});
    return'<div class="ds-rows" aria-label="Ledger entries">'+L.rows.map(lrow).join("")+"</div>"
      +(L.more?'<button type="button" class="ds-btn o w" data-act="ds-fin-more" style="margin-top:12px">Show more</button>':"");
  }
  function ltabs(){
    return'<div class="ds-chips ds-pf" role="group" aria-label="Filter by status" style="margin-top:12px">'+TABS.map(function(t){
      var on=t[0]===L.tab;return'<button type="button" class="ds-chip'+(on?" on":"")+'" style="min-width:44px" data-act="ds-fin-f" data-id="'+t[0]+'" aria-pressed="'+on+'">'+esc(t[1])+"</button>"}).join("")+"</div>";
  }
  function kchips(){
    var ks=[["","All kinds"]].concat(Object.keys(KIND).map(function(k){return[k,KIND[k][0]]}));
    return'<div class="ds-chips ds-pf" role="group" aria-label="Filter by kind" style="margin-top:8px">'+ks.map(function(t){
      var on=t[0]===L.kind;return'<button type="button" class="ds-chip'+(on?" on":"")+'" style="min-width:44px" data-act="ds-fin-k" data-id="'+t[0]+'" aria-pressed="'+on+'">'+esc(t[1])+"</button>"}).join("")+"</div>";
  }
  function ledger(store){
    L.store=store;L.tab="all";L.req++;L.busy=false;
    var k=query("kind");L.kind=KIND[k]?k:"";
    return Supa.get(lquery(store,"all",PAGE+1,0,L.kind)).then(function(r){
      r=r||[];L.more=r.length>PAGE;L.rows=r.slice(0,PAGE);
      return names(L.rows.map(function(x){return x.store_id}).concat(store?[store]:[])).then(function(){
        return page(head("ledger")+'<div class="ds-acts" style="margin-top:12px"><button type="button" class="ds-btn o s" data-act="ds-fin-csv">'+D.icon("download",18)+"Export CSV</button>"
          +(store?'<a class="ds-btn o s" href="/admin/finance/ledger">All stores</a>':"")+"</div>"
          +(store?'<p class="ds-meta" style="margin-top:8px">Store: <b>'+esc(nm(store))+"</b></p>":"")
          +(L.kind==="commission"?'<p class="ds-note">Commission entries from the legacy ledger. The overview Platform revenue figure counts delivered-order commission, so the two may differ.</p>':"")
          +ltabs()+kchips()+'<div id="ds-fin-list" aria-live="polite">'+llist()+"</div>");
      });
    });
  }
  function paint(){var el=document.getElementById("ds-fin-list");if(el)el.innerHTML=llist()}
  function lerr(e,retry){var el=document.getElementById("ds-fin-list");if(el)el.innerHTML=D.banner("error","Could not load entries",problem(e),{label:"Try again",act:retry})+(L.rows.length?llist():"")}
  function lload(){
    var req=++L.req;
    var el=document.getElementById("ds-fin-list");if(el)el.innerHTML=D.skel("card",3);
    Supa.get(lquery(L.store,L.tab,PAGE+1,0,L.kind)).then(function(r){
      r=r||[];return names(r.map(function(x){return x.store_id})).then(function(){
        if(req!==L.req)return;L.more=r.length>PAGE;L.rows=r.slice(0,PAGE);paint()})
    }).catch(function(e){if(req!==L.req)return;L.rows=[];L.more=false;lerr(e,"ds-fin-retry")});
  }
  A["ds-fin-f"]=function(b){
    var t=b.getAttribute("data-id");if(!okTab(t))return;
    L.tab=t;
    Array.prototype.forEach.call(document.querySelectorAll('[data-act="ds-fin-f"]'),function(c){var on=c===b;c.classList.toggle("on",on);c.setAttribute("aria-pressed",on?"true":"false")});
    lload();
  };
  A["ds-fin-k"]=function(b){
    var t=b.getAttribute("data-id")||"";if(t&&!KIND[t])return;
    L.kind=t;
    Array.prototype.forEach.call(document.querySelectorAll('[data-act="ds-fin-k"]'),function(c){var on=c===b;c.classList.toggle("on",on);c.setAttribute("aria-pressed",on?"true":"false")});
    lload();
  };
  A["ds-fin-retry"]=function(){lload()};
  A["ds-fin-more"]=function(b){
    if(L.busy)return;L.busy=true;var req=L.req,off=L.rows.length;if(b)b.disabled=true;
    Supa.get(lquery(L.store,L.tab,PAGE+1,off,L.kind)).then(function(r){
      r=r||[];return names(r.map(function(x){return x.store_id})).then(function(){
        L.busy=false;if(req!==L.req)return;L.more=r.length>PAGE;L.rows=L.rows.concat(r.slice(0,PAGE));paint()})
    }).catch(function(e){L.busy=false;if(b)b.disabled=false;C.toast(problem(e),true)});
  };

  /* ---------- Payouts ---------- */
  function pquery(limit,off){return"payouts?select=id,store_id,amount,currency,reference,method,paid_at,period&order=paid_at.desc,id.desc&limit="+limit+"&offset="+off}
  function prow(r){
    var sub=[C.when(r.paid_at),r.method?String(r.method).replace(/_/g," "):"",r.reference?"Ref "+short(r.reference,24,12):"",r.period||""].filter(Boolean);
    return D.row({icon:"wallet",title:nm(r.store_id),sub:sub.join(" · "),end:'<span class="ds-odr"><b>'+esc(fmt(r.amount,r.currency||BASE,false))+"</b></span>"});
  }
  function plist(){
    if(!P.rows.length)return D.empty({icon:"wallet",title:"No payouts recorded yet",text:"Payouts are recorded by staff through the backend. This screen only lists them."});
    return'<div class="ds-rows" aria-label="Recorded payouts">'+P.rows.map(prow).join("")+"</div>"
      +(P.more?'<button type="button" class="ds-btn o w" data-act="ds-fin-pmore" style="margin-top:12px">Show more</button>':"");
  }
  function payouts(){
    P.req++;P.busy=false;
    return Supa.get(pquery(PAGE+1,0)).then(function(r){
      r=r||[];P.more=r.length>PAGE;P.rows=r.slice(0,PAGE);
      return names(P.rows.map(function(x){return x.store_id})).then(function(){
        return page(head("payouts")+'<div id="ds-fin-plist" aria-live="polite" style="margin-top:12px">'+plist()+"</div>"
          +'<p class="ds-note">A payout is a manual record that money was sent to a seller. It is not a provider-confirmed transfer.</p>');
      });
    });
  }
  A["ds-fin-pmore"]=function(b){
    if(P.busy)return;P.busy=true;var req=P.req,off=P.rows.length;if(b)b.disabled=true;
    Supa.get(pquery(PAGE+1,off)).then(function(r){
      r=r||[];return names(r.map(function(x){return x.store_id})).then(function(){
        P.busy=false;if(req!==P.req)return;P.more=r.length>PAGE;P.rows=P.rows.concat(r.slice(0,PAGE));
        var el=document.getElementById("ds-fin-plist");if(el)el.innerHTML=plist()})
    }).catch(function(e){P.busy=false;if(b)b.disabled=false;C.toast(problem(e),true)});
  };

  /* ---------- CSV export of the ledger (current store and status filter, newest first, up to CAP) ---------- */
  function cell(v,text){
    if(v===null||v===undefined)return"";
    v=String(v);
    if(text&&/^[=+\-@\t\r]/.test(v))v="'"+v; /* stop spreadsheet formulas in free text; numbers are written as they are */
    return/[",\n\r]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;
  }
  function toCsv(rows){
    var h=["entry_id","store_id","store_name","created_at","kind","status","amount","currency","order_id","seller_order_id","note"];
    return"\ufeff"+[h.join(",")].concat(rows.map(function(r){
      return[cell(r.id,1),cell(r.store_id,1),cell(NAMES[r.store_id],1),cell(r.created_at,1),cell(r.kind,1),cell(r.status,1),cell(r.amount,0),cell(r.currency,1),cell(r.order_id,1),cell(r.seller_order_id,1),cell(r.note,1)].join(",");
    })).join("\r\n")+"\r\n";
  }
  function fetchAll(store,tab,kind){
    var all=[];
    function next(){
      return Supa.get(lquery(store,tab,CHUNK,all.length,kind)).then(function(r){
        r=r||[];all=all.concat(r);
        if(r.length<CHUNK)return{rows:all,capped:false};
        if(all.length>=CAP)return{rows:all.slice(0,CAP),capped:true};
        return next();
      });
    }
    return next();
  }
  function save(name,text){
    var blob=new Blob([text],{type:"text/csv;charset=utf-8"}),file=null;
    try{file=new File([blob],name,{type:"text/csv"})}catch(e){}
    if(window.EV_NATIVE_SELLER){
      if(file&&navigator.canShare&&navigator.canShare({files:[file]}))return navigator.share({files:[file],title:name}).then(function(){return true},function(){return false});
      return Promise.resolve(null);
    }
    var u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=name;a.rel="noopener";document.body.appendChild(a);a.click();
    setTimeout(function(){URL.revokeObjectURL(u);if(a.parentNode)a.parentNode.removeChild(a)},4000);
    return Promise.resolve(true);
  }
  A["ds-fin-csv"]=function(b){
    if(L.busy)return;L.busy=true;if(b)b.disabled=true;
    var tab=L.tab,store=L.store,kind=L.kind;
    C.toast("Preparing your export…");
    fetchAll(store,tab,kind).then(function(res){
      if(!res.rows.length){C.toast("There are no entries to export for this filter.",true);return}
      return names(res.rows.map(function(x){return x.store_id})).then(function(){
        var name="everneed-ledger-"+(store?String(store).replace(/[^A-Za-z0-9_-]/g,""):"all-stores")+"-"+tab+(kind?"-"+kind:"")+"-"+new Date().toISOString().slice(0,10)+".csv";
        return save(name,toCsv(res.rows)).then(function(done){
          if(done===null)C.toast("Saving files is not available in the app yet. Open the admin area in a browser to export.",true);
          else if(done)C.toast(res.capped?"Exported the latest "+CAP+" entries.":"Exported "+res.rows.length+(res.rows.length===1?" entry.":" entries."));
        });
      });
    }).catch(function(e){C.toast(problem(e),true)}).then(function(){L.busy=false;if(b)b.disabled=false});
  };

  S.register({key:"finance",render:function(p){
    var sub=p[0]||"";
    if(sub==="ledger")return ledger(p[1]?dec(p[1]):"").catch(fail);
    if(sub==="payouts")return payouts().catch(fail);
    if(sub!=="")return{redirect:"/admin/finance"};
    return balances().catch(fail);
  }});

  /* Test hooks (pure functions only). */
  window.EVAdminFinance={csv:toCsv,fmt:fmt,lquery:lquery,pquery:pquery};
})();
