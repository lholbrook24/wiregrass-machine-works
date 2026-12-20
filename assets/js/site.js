var CFG = window.WMW_CONFIG || {};
var EMAIL = 'Logan@wiregrassmachineworks.com';

// Google Analytics 4 (only if an ID is set)
(function(){
  if(!CFG.gaId) return;
  var s=document.createElement('script'); s.async=true;
  s.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(CFG.gaId);
  document.head.appendChild(s);
  window.dataLayer=window.dataLayer||[];
  window.gtag=function(){dataLayer.push(arguments);};
  gtag('js',new Date()); gtag('config',CFG.gaId);
  // count clicks on email links
  document.addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('a[href^="mailto:"]');
    if(a) gtag('event','email_click',{link_text:a.textContent.trim()});
  });
})();
function track(name,params){ if(window.gtag) gtag('event',name,params||{}); }

// Mobile menu + year
(function(){
  var b=document.querySelector('.menu-btn'),n=document.getElementById('nav');
  if(b&&n){b.addEventListener('click',function(){var o=n.classList.toggle('open');b.setAttribute('aria-expanded',o)});}
  var y=document.getElementById('yr'); if(y) y.textContent=new Date().getFullYear();
})();

// Quote form
(function(){
  var f=document.getElementById('quote-form'); if(!f) return;
  var msg=document.getElementById('form-msg'), btn=document.getElementById('q-submit');
  var fileInput=document.getElementById('q-files'), list=document.getElementById('file-list');
  var MAX_FILES=10, MAX_BYTES=25*1024*1024;

  // Pre-select a product when arriving from /parts.html?product=...
  var PRODUCTS={
    'nameplates':['Nameplates & engraved tags','Laser engraving','Text or logo, plate size, material (aluminum, stainless, brass, plastic), mounting holes or adhesive, quantity.'],
    'spacers-bushings':['Spacers & bushings','Lathe / turning','Outside diameter, inside diameter, length, material, tolerance on the bore if it matters, quantity.'],
    'pins-collars':['Pins & shaft collars','Lathe / turning','Diameter, length, material, any holes, grooves or threads, collar style (set-screw or split), quantity.'],
    '3d-prints':['3D printed parts','3D printing','What the part does, rough size, where it will be used (heat, sun, oil, impact), color if it matters. Attach an STL/STEP file or photos.'],
    'brackets-plates':['Brackets & plates','CNC milling','Material and thickness, overall size, hole sizes and locations, bends or finish. Attach a DXF, drawing or sketch.'],
    'broken-part-match':['Broken Part Match (free estimate)','Not sure','What the part is from (make and model), what it does, how it failed, and key sizes if you have calipers. Attach photos with a ruler in the shot. Say if you want the old part back.'],
    'spares-kit':['Spares kit','Not sure','Part name, how often it wears out, the quantities you want priced (for example 2, 5 and 10), and material if known. Attach a drawing or photos.'],
    'prototype-fast':['Prototype Fast','3D printing','What the part needs to do, rough size, and what it will be made of in the end. Attach a sketch, photos or CAD file. Mention if you want an NDA first.'],
    'replacement-parts':['Replacement part from a sample','Not sure','What the part is from, what it does, how it failed, and whether you can mail it in. Attach clear photos with a ruler in the shot.']
  };
  (function(){
    var key=(new URLSearchParams(location.search).get('product')||'').toLowerCase(), p=PRODUCTS[key];
    if(!p) return;
    var box=document.getElementById('product-pick'), desc=document.getElementById('q-desc');
    box.innerHTML='Quoting: <strong></strong> <a href="/parts.html">Change</a>';
    box.querySelector('strong').textContent=p[0]; box.hidden=false;
    [].forEach.call(f.querySelectorAll('input[name=process]'),function(c){ if(c.value===p[1]) c.checked=true; });
    if(!desc.value) desc.value='Product: '+p[0]+'\n\n';
    desc.placeholder=p[2];
    track('select_item',{item_id:key,item_name:p[0]});
  })();

  function show(html,err){ msg.innerHTML=html; msg.classList.add('show'); msg.classList.toggle('err',!!err); }
  function mb(n){ return (n/1048576).toFixed(1)+' MB'; }
  fileInput.addEventListener('change',function(){
    var fs=[].slice.call(fileInput.files), tot=fs.reduce(function(s,x){return s+x.size},0);
    list.textContent=fs.length? fs.length+' file(s), '+mb(tot)+': '+fs.map(function(x){return x.name}).join(', ') : '';
  });
  function readFile(file){
    return new Promise(function(res,rej){
      var r=new FileReader();
      r.onload=function(){ res({name:file.name,type:file.type,data:String(r.result).split(',')[1]||''}); };
      r.onerror=rej; r.readAsDataURL(file);
    });
  }
  function collect(){
    var d=new FormData(f), v=function(k){return (d.get(k)||'').toString().trim()};
    return {name:v('name'),company:v('company'),email:v('email'),phone:v('phone'),
      process:d.getAll('process').join(', '),material:v('material'),quantity:v('quantity'),
      needed_by:v('needed_by'),delivery:v('delivery'),repeat:!!d.get('repeat'),
      description:v('description'),website:v('website')};
  }
  function mailtoFallback(p){
    var subject='Quote request: '+(p.company||p.name)+' ('+(p.process||'Not specified')+', qty '+p.quantity+')';
    var body=['Name: '+p.name,'Company: '+(p.company||'-'),'Email: '+p.email,'Phone: '+(p.phone||'-'),
      'Work type: '+(p.process||'Not specified'),'Material: '+(p.material||'Not sure'),'Quantity: '+p.quantity,
      'Needed by: '+(p.needed_by||'Flexible'),'Delivery: '+p.delivery,'Repeat part: '+(p.repeat?'Yes':'No'),
      '','Description:',p.description,'','(Drawings / photos attached)'].join('\r\n');
    window.location.href='mailto:'+EMAIL+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
  }

  f.addEventListener('submit',function(e){
    e.preventDefault();
    if(!f.checkValidity()){ f.reportValidity(); return; }
    var p=collect(), fs=[].slice.call(fileInput.files);
    var tot=fs.reduce(function(s,x){return s+x.size},0);
    if(fs.length>MAX_FILES){ show('Please attach 10 files or fewer. Zip them up or share a link in the description.',true); return; }
    if(tot>MAX_BYTES){ show('Those files add up to '+mb(tot)+', over the 25 MB limit. Share a Google Drive, Dropbox or WeTransfer link in the description instead.',true); return; }

    if(!CFG.quoteEndpoint){
      mailtoFallback(p);
      show('Your email app should now be open with the details filled in. <strong>Attach your drawings or photos, then hit send.</strong> If nothing opened, email <a href="mailto:'+EMAIL+'">'+EMAIL+'</a>.');
      track('generate_lead',{method:'mailto'});
      return;
    }
    btn.disabled=true; btn.textContent=fs.length?'Uploading files...':'Sending...';
    show('Sending your request'+(fs.length?' and uploading '+fs.length+' file(s). This can take a minute on a slow connection.':'...'));
    Promise.all(fs.map(readFile)).then(function(files){
      p.files=files;
      return fetch(CFG.quoteEndpoint,{method:'POST',body:JSON.stringify(p)}); // text/plain: no CORS preflight
    }).then(function(r){ return r.json(); }).then(function(res){
      if(!res.ok) throw new Error(res.error||'failed');
      f.reset(); list.textContent='';
      show('<strong>Got it. Thanks!</strong> Your reference number is <strong>'+res.ref+'</strong>. A confirmation is on its way to your inbox, and we will get back to you within one business day.');
      track('generate_lead',{method:'form',files:fs.length});
    }).catch(function(err){
      show('Sorry, that did not go through'+(err&&err.message&&err.message!=='failed'&&err.message.indexOf('Failed')!==0?' ('+err.message+')':'')+'. Please email your request and files to <a href="mailto:'+EMAIL+'">'+EMAIL+'</a> and we will take it from there.',true);
    }).then(function(){ btn.disabled=false; btn.textContent='Send Quote Request'; });
  });
})();
