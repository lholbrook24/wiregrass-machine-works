// Mobile menu
(function(){
  var b=document.querySelector('.menu-btn'),n=document.getElementById('nav');
  if(b&&n){b.addEventListener('click',function(){var o=n.classList.toggle('open');b.setAttribute('aria-expanded',o)});}
  var y=document.getElementById('yr'); if(y) y.textContent=new Date().getFullYear();
})();
// Quote form -> prefilled email
(function(){
  var f=document.getElementById('quote-form'); if(!f) return;
  f.addEventListener('submit',function(e){
    e.preventDefault();
    var d=new FormData(f), v=function(k){return (d.get(k)||'').toString().trim()};
    var procs=d.getAll('process').join(', ')||'Not specified';
    var subject='Quote request: '+(v('company')||v('name'))+' ('+procs+', qty '+v('quantity')+')';
    var body=[
      'Name: '+v('name'),
      'Company: '+(v('company')||'-'),
      'Email: '+v('email'),
      'Phone: '+(v('phone')||'-'),
      'Work type: '+procs,
      'Material: '+(v('material')||'Not sure'),
      'Quantity: '+v('quantity'),
      'Needed by: '+(v('needed_by')||'Flexible'),
      'Delivery: '+v('delivery'),
      'Repeat part: '+(d.get('repeat')?'Yes':'No'),
      '',
      'Description:',
      v('description'),
      '',
      '(Drawings / photos attached)'
    ].join('\r\n');
    window.location.href='mailto:Logan@wiregrassmachineworks.com?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
    document.getElementById('form-msg').classList.add('show');
  });
})();
