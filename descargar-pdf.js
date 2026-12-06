(function(){
  var cargaPDF=null;
  function cargarMotor(){
    if(window.html2pdf)return Promise.resolve();
    if(!cargaPDF)cargaPDF=new Promise(function(resolve,reject){
      var s=document.createElement('script');
      s.src='https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
      s.onload=resolve;s.onerror=function(){cargaPDF=null;reject(new Error('No se pudo cargar el generador de PDF. Comprueba la conexión e inténtalo de nuevo.'))};
      document.head.appendChild(s);
    });
    return cargaPDF;
  }
  function nombreSeguro(s){
    return String(s||'articulo').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9_-]+/g,'_').replace(/^_+|_+$/g,'').slice(0,90)||'articulo';
  }
  async function descargar(op){
    var boton=op.boton;
    if(boton){boton.disabled=true;boton.textContent='Preparando PDF…'}
    var zona=null;
    try{
      await cargarMotor();
      zona=document.createElement('section');
      zona.className='agora-pdf-documento';
      zona.style.cssText='position:fixed;left:-100000px;top:0;width:180mm;padding:0 0 8mm;background:#fff;color:#202b35;font-family:Georgia,serif;font-size:11pt;line-height:1.65;z-index:-1;';
      var cab=document.createElement('header');
      cab.style.cssText='border-top:5px solid #2a6ebb;padding:12mm 0 7mm;margin-bottom:8mm;border-bottom:1px solid #cbd4dc;';
      var marca=document.createElement('div');marca.textContent='EL ÁGORA · '+(op.coleccion||'ENCICLOPEDIA');marca.style.cssText='font: bold 9pt Arial,sans-serif;letter-spacing:1.5px;color:#2a6ebb;margin-bottom:7mm;';
      var titulo=document.createElement('h1');titulo.textContent=op.titulo||'Artículo';titulo.style.cssText='font: bold 25pt Georgia,serif;line-height:1.2;color:#24384b;margin:0 0 5mm;';
      cab.appendChild(marca);cab.appendChild(titulo);
      if(op.categoria){var cat=document.createElement('p');cat.textContent=op.categoria;cat.style.cssText='font:10pt Arial,sans-serif;color:#667785;margin:0;';cab.appendChild(cat)}
      zona.appendChild(cab);
      if(op.resumen){var resumen=document.createElement('p');resumen.textContent=op.resumen;resumen.style.cssText='font-style:italic;color:#526170;margin:0 0 8mm;';zona.appendChild(resumen)}
      var cuerpo=op.contenido.cloneNode(true);
      cuerpo.querySelectorAll('.agora-pdf-button,button').forEach(function(n){n.remove()});
      cuerpo.querySelectorAll('[hidden]').forEach(function(n){n.hidden=false});
      cuerpo.querySelectorAll('iframe,video,audio,script').forEach(function(n){n.remove()});
      cuerpo.style.cssText='display:block!important;visibility:visible!important;width:100%;max-width:100%;overflow:visible!important;background:#fff;color:#202b35;font:11pt/1.65 Georgia,serif;';
      cuerpo.querySelectorAll('h1,h2,h3,h4').forEach(function(n){n.style.cssText+=';color:#24384b;break-after:avoid;page-break-after:avoid;margin-top:7mm;margin-bottom:3mm;font-family:Georgia,serif;'});
      cuerpo.querySelectorAll('p,li,blockquote').forEach(function(n){n.style.cssText+=';line-height:1.65;orphans:3;widows:3;'});
      cuerpo.querySelectorAll('.formula').forEach(function(n){n.style.cssText+=';font-family:"Cambria Math","STIX Two Math","Times New Roman",serif;text-align:center;background:#fafbfc;border-top:1px solid #d7dce0;border-bottom:1px solid #d7dce0;padding:4mm;margin:5mm auto;'});
      cuerpo.querySelectorAll('img').forEach(function(n){n.style.cssText+=';display:block;max-width:100%;height:auto;object-fit:contain;'});
      cuerpo.querySelectorAll('figure').forEach(function(n){n.style.cssText+=';break-inside:avoid;page-break-inside:avoid;'});
      cuerpo.querySelectorAll('table').forEach(function(n){n.style.cssText+=';width:100%;border-collapse:collapse;font-size:9pt;'});
      zona.appendChild(cuerpo);
      document.body.appendChild(zona);
      await new Promise(function(resolve){requestAnimationFrame(function(){setTimeout(resolve,250)})});
      var opciones={
        margin:[14,15,17,15],
        filename:nombreSeguro(op.titulo)+'.pdf',
        image:{type:'jpeg',quality:0.97},
        html2canvas:{scale:1.35,useCORS:true,allowTaint:false,backgroundColor:'#ffffff',logging:false,windowWidth:850,scrollX:0,scrollY:0},
        jsPDF:{unit:'mm',format:'a4',orientation:'portrait',compress:true},
        pagebreak:{mode:['css','legacy'],avoid:['figure','img','blockquote','tr']}
      };
      await window.html2pdf().set(opciones).from(zona).save();
    }catch(err){
      console.error('Error al generar PDF:',err);
      alert(err&&err.message?err.message:'No se pudo generar el PDF. Inténtalo de nuevo.');
    }finally{
      if(zona&&zona.parentNode)zona.parentNode.removeChild(zona);
      if(boton){boton.disabled=false;boton.textContent='Descargar PDF ↓'}
    }
  }
  window.AgoraPDF={descargar:descargar};
})();