(function(){
  function escapar(s){
    return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  }
  function texto(s){
    return String(s||'').replace(/\u00a0/g,' ').replace(/[\u200b\ufeff]/g,'').trim();
  }
  function extraer(html){
    var raiz=document.createElement('div');
    raiz.innerHTML=typeof html==='string'?html:(html&&html.innerHTML)||'';
    raiz.querySelectorAll('button,.agora-pdf-button,script,style,iframe,video,audio').forEach(function(n){n.remove()});
    raiz.querySelectorAll('[hidden]').forEach(function(n){n.hidden=false});
    var bloques=[];
    function inline(n){
      if(n&&n.textContent!==undefined)return n.textContent;
      var out='';
      n.childNodes.forEach(function(ch){
        if(ch.nodeType===3)out+=ch.nodeValue;
        else if(ch.nodeType===1){
          if(ch.tagName==='BR')out+='\\n';
          else if(ch.tagName==='IMG'){var alt=ch.getAttribute('alt');if(alt)out+=' [Imagen: '+alt+'] ';}
          else out+=inline(ch);
        }
      });
      return out;
    }
    function recorrer(n){
      n.childNodes.forEach(function(ch){
        if(ch.nodeType===3){var tx=texto(ch.nodeValue);if(tx)bloques.push({tag:'P',text:tx});return}
        if(ch.nodeType!==1)return;
        var tag=ch.tagName;
        if(tag==='IMG'){var alt=ch.getAttribute('alt');if(alt)bloques.push({tag:'P',text:'[Imagen: '+alt+']'});return}
        if(/^H[1-6]$/.test(tag)||['P','LI','BLOCKQUOTE','PRE','FIGCAPTION','DT','DD'].indexOf(tag)>=0){
          var tx=texto(inline(ch));if(tx)bloques.push({tag:tag,text:tx});return;
        }
        if(tag==='TR'){
          var cells=Array.prototype.map.call(ch.querySelectorAll('th,td'),function(td){return texto(inline(td))}).filter(Boolean);
          if(cells.length)bloques.push({tag:'P',text:cells.join('  |  ')});return;
        }
        recorrer(ch);
      });
    }
    recorrer(raiz);
    return bloques;
  }
  function htmlArticulo(item){
    var html='<article class="articulo"><header><div class="marca">EL ÁGORA · '+escapar(item.coleccion||'ENCICLOPEDIA')+'</div><h1>'+escapar(item.titulo||'Artículo')+'</h1>';
    if(item.categoria)html+='<p class="categoria">'+escapar(item.categoria)+'</p>';
    if(item.resumen)html+='<p class="resumen">'+escapar(item.resumen)+'</p>';
    html+='</header><main>';
    extraer(item.contenido).forEach(function(b){
      var tag=b.tag;
      if(tag==='LI')html+='<p class="lista">• '+escapar(b.text)+'</p>';
      else if(tag==='BLOCKQUOTE')html+='<blockquote>'+escapar(b.text).replace(/\\n/g,'<br>')+'</blockquote>';
      else if(tag==='PRE')html+='<pre>'+escapar(b.text)+'</pre>';
      else if(/^H[1-6]$/.test(tag))html+='<h2>'+escapar(b.text)+'</h2>';
      else if(tag==='FIGCAPTION')html+='<p class="pie">'+escapar(b.text)+'</p>';
      else html+='<p>'+escapar(b.text).replace(/\\n/g,'<br>')+'</p>';
    });
    return html+'</main><footer>EL ÁGORA</footer></article>';
  }
  function ejecutar(op){
    var boton=op.boton,etiqueta=boton?boton.textContent:'';
    if(boton){if(boton.disabled)return;boton.disabled=true;boton.textContent='Preparando documento…';}
    try{
      var articulos=op.articulos||[op];
      var ventana=window.open('','_blank');
      if(!ventana){
        alert('Safari ha bloqueado la ventana del PDF. Permite las ventanas emergentes para el sitio El Ágora y vuelve a pulsar el botón.');
        return;
      }
      var html='<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+escapar(op.titulo||'El Ágora')+'</title><style>'+
      '@page{size:A4;margin:19mm 18mm 20mm}*{box-sizing:border-box}body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#20252b;font-size:11pt;line-height:1.65;-webkit-text-size-adjust:100%;font-kerning:none;font-variant-ligatures:none;font-feature-settings:normal;margin:0}.articulo{page-break-after:always;break-after:page}.articulo:last-child{page-break-after:auto;break-after:auto}.marca{font:700 8pt -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;letter-spacing:1.2px;font-variant-ligatures:none;color:#2a6ebb;border-bottom:1px solid #2a6ebb;padding-bottom:8px;margin-bottom:17px}h1{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;font-size:23pt;font-variant-ligatures:none;line-height:1.2;color:#24384b;margin:0 0 8px}h2{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;font-size:15pt;font-variant-ligatures:none;line-height:1.3;color:#24384b;margin:18px 0 7px;break-after:avoid}.categoria{font:9pt -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#667580;margin:0 0 10px}.resumen{font-style:italic;color:#586571}.articulo p{margin:0 0 9px;white-space:normal}.lista{padding-left:12px}blockquote{margin:12px 0 14px;padding-left:14px;border-left:2px solid #9aa8b4;color:#566675;font-style:italic}pre{white-space:pre-wrap;font:9pt monospace;background:#f3f5f7;padding:9px}.pie{font-size:9pt;color:#667580;font-style:italic}footer{position:fixed;bottom:-13mm;left:0;right:0;border-top:1px solid #dce1e6;padding-top:5px;font:8pt -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#89939c}@media screen{body{max-width:820px;margin:28px auto;padding:25px}.articulo{padding:28px;margin-bottom:25px;border:1px solid #ddd}footer{display:none}}'+
      '</style></head><body>';
      articulos.forEach(function(item){html+=htmlArticulo(Object.assign({coleccion:op.coleccion},item))});
      html+='<script>window.onload=function(){setTimeout(function(){window.focus();window.print()},700)};<\/script></body></html>';
      ventana.document.open();ventana.document.write(html);ventana.document.close();
    }catch(err){
      console.error('Error al preparar el PDF:',err);
      alert('No se pudo preparar el documento: '+(err&&err.message?err.message:'error desconocido'));
    }finally{
      if(boton){boton.disabled=false;boton.textContent=etiqueta||'Descargar PDF ↓';}
    }
  }
  window.AgoraPDF={descargar:ejecutar,descargarColeccion:ejecutar};
})();