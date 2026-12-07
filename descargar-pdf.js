(function(){
  var cargaPDF=null;
  function cargarMotor(){
    if(window.jspdf&&window.jspdf.jsPDF)return Promise.resolve(window.jspdf.jsPDF);
    if(!cargaPDF){
      cargaPDF=new Promise(function(resolve,reject){
        var terminado=false,s=document.createElement('script');
        var limite=setTimeout(function(){if(!terminado){terminado=true;cargaPDF=null;reject(new Error('El generador de PDF tardó demasiado en cargar. Comprueba la conexión e inténtalo otra vez.'))}},12000);
        s.src='https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
        s.onload=function(){if(terminado)return;terminado=true;clearTimeout(limite);if(window.jspdf&&window.jspdf.jsPDF)resolve(window.jspdf.jsPDF);else{cargaPDF=null;reject(new Error('No se pudo iniciar el generador de PDF.'))}};
        s.onerror=function(){if(terminado)return;terminado=true;clearTimeout(limite);cargaPDF=null;reject(new Error('No se pudo descargar el generador de PDF. Comprueba tu conexión.'))};
        document.head.appendChild(s);
      });
    }
    return cargaPDF;
  }
  function nombreSeguro(s){
    return String(s||'articulo').normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').replace(/[^a-zA-Z0-9_-]+/g,'_').replace(/^_+|_+$/g,'').slice(0,90)||'articulo';
  }
  function textoPlano(s){
    return String(s||'').replace(/\\u00a0/g,' ').replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/[—–]/g,'-').replace(/…/g,'...').replace(/[\\u200b\\ufeff]/g,'').trim();
  }
  function extraer(contenido){
    var raiz=document.createElement('div');
    raiz.innerHTML=typeof contenido==='string'?contenido:(contenido&&contenido.innerHTML)||'';
    raiz.querySelectorAll('button,.agora-pdf-button,script,style,iframe,video,audio').forEach(function(n){n.remove()});
    raiz.querySelectorAll('[hidden]').forEach(function(n){n.hidden=false});
    var bloques=[];
    function inline(n){
      var out='';
      n.childNodes.forEach(function(ch){
        if(ch.nodeType===3)out+=ch.nodeValue;
        else if(ch.nodeType===1){
          var tag=ch.tagName;
          if(tag==='BR')out+='\\n';
          else if(tag==='IMG'){var alt=ch.getAttribute('alt');if(alt)out+=' [Imagen: '+alt+'] ';}
          else out+=inline(ch);
        }
      });
      return out;
    }
    function walk(n){
      n.childNodes.forEach(function(ch){
        if(ch.nodeType===3){if(textoPlano(ch.nodeValue))bloques.push({tipo:'P',texto:textoPlano(ch.nodeValue)});return}
        if(ch.nodeType!==1)return;
        var tag=ch.tagName;
        if(tag==='IMG'){var alt=ch.getAttribute('alt');if(alt)bloques.push({tipo:'P',texto:'[Imagen: '+alt+']'});return}
        if(/^H[1-6]$/.test(tag)||['P','LI','BLOCKQUOTE','PRE','FIGCAPTION','DT','DD'].indexOf(tag)>=0){
          var t=textoPlano(inline(ch));if(t)bloques.push({tipo:tag,texto:t});return;
        }
        if(tag==='TR'){
          var celdas=Array.prototype.map.call(ch.querySelectorAll('th,td'),function(td){return textoPlano(inline(td))}).filter(Boolean);
          if(celdas.length)bloques.push({tipo:'P',texto:celdas.join('  |  ')});return;
        }
        if(tag==='SVG'){var st=textoPlano(ch.textContent);if(st)bloques.push({tipo:'P',texto:st});return}
        walk(ch);
      });
    }
    walk(raiz);
    return bloques;
  }
  function construirPDF(op,JS){
    var pdf=new JS({orientation:'portrait',unit:'mm',format:'a4',compress:true});
    var W=210,H=297,L=19,R=19,ancho=W-L-R,y=25,total=1;
    var paginas=[];
    function nuevaPagina(){pdf.addPage();total++;y=23}
    function comprobar(h){if(y+h>H-22)nuevaPagina()}
    function escribir(texto,estilo){
      texto=textoPlano(texto);if(!texto)return;
      estilo=estilo||{};
      var size=estilo.size||11,alto=estilo.line||6.1;
      pdf.setFont('times',estilo.font||'normal');pdf.setFontSize(size);
      pdf.setTextColor.apply(pdf,estilo.color||[42,48,55]);
      var lineas=pdf.splitTextToSize(texto,ancho-(estilo.indent||0));
      lineas.forEach(function(linea){comprobar(alto);pdf.text(linea,L+(estilo.indent||0),y);y+=alto});
      y+=estilo.after===undefined?3:estilo.after;
    }
    function cabecera(titulo,subtitulo,primera){
      pdf.setFillColor(36,56,75);pdf.rect(0,0,W,5,'F');
      pdf.setFont('helvetica','bold');pdf.setFontSize(8);pdf.setTextColor(42,110,187);
      pdf.text('EL ÁGORA  /  '+String(op.coleccion||'ENCICLOPEDIA').toLocaleUpperCase('es'),L,15);
      pdf.setFont('times','bold');pdf.setFontSize(24);pdf.setTextColor(36,56,75);
      var ls=pdf.splitTextToSize(textoPlano(titulo||'Artículo'),ancho);
      pdf.text(ls,L,29);y=29+ls.length*10+2;
      if(subtitulo){pdf.setFont('helvetica','normal');pdf.setFontSize(9);pdf.setTextColor(100,112,122);pdf.text(textoPlano(subtitulo),L,y);y+=8}
      pdf.setDrawColor(42,110,187);pdf.setLineWidth(.5);pdf.line(L,y,W-R,y);y+=10;
    }
    function articulo(item,index){
      if(index>0||y>30)nuevaPagina();
      cabecera(item.titulo,item.categoria||'',true);
      if(item.resumen)escribir(item.resumen,{font:'italic',size:11,color:[88,101,113],after:8});
      var bloques=extraer(item.contenido);
      bloques.forEach(function(b){
        var t=b.tipo,heading=/^H[1-6]$/.test(t),style={};
        if(heading){style={font:'bold',size:t==='H1'?17:t==='H2'?15:t==='H3'?13:12,color:[36,56,75],line:t==='H1'?8:7,after:3};}
        else if(t==='LI'){style={indent:5,after:2};b.text='• '+b.text;}
        else if(t==='BLOCKQUOTE'){style={font:'italic',indent:7,color:[85,99,112],after:5};}
        else if(t==='FIGCAPTION'||t==='DT'||t==='DD'){style={size:10,color:[85,99,112],after:3};}
        else if(t==='PRE'){style={size:9,font:'normal',line:5.2,after:5};}
        escribir(b.text,style);
      });
      y+=5;
    }
    if(op.articulos){
      cabecera(op.titulo||'Enciclopedia',op.subtitulo||'Edición completa',true);
      escribir('Esta edición reúne los artículos de consulta de El Ágora.',{font:'italic',color:[88,101,113],after:10});
      op.articulos.forEach(function(item,i){articulo(item,i)});
    }else{
      cabecera(op.titulo,op.categoria||'',true);
      if(op.resumen)escribir(op.resumen,{font:'italic',size:11,color:[88,101,113],after:8});
      extraer(op.contenido).forEach(function(b){
        var t=b.tipo,heading=/^H[1-6]$/.test(t),style={};
        if(heading)style={font:'bold',size:t==='H1'?17:t==='H2'?15:t==='H3'?13:12,color:[36,56,75],line:7,after:3};
        else if(t==='LI'){style={indent:5,after:2};b.text='• '+b.text}
        else if(t==='BLOCKQUOTE')style={font:'italic',indent:7,color:[85,99,112],after:5};
        else if(t==='FIGCAPTION'||t==='DT'||t==='DD')style={size:10,color:[85,99,112],after:3};
        else if(t==='PRE')style={size:9,line:5.2,after:5};
        escribir(b.text,style);
      });
    }
    var paginasTotal=pdf.internal.getNumberOfPages();
    for(var i=1;i<=paginasTotal;i++){
      pdf.setPage(i);pdf.setDrawColor(220,225,230);pdf.setLineWidth(.3);pdf.line(L,H-15,W-R,H-15);
      pdf.setFont('helvetica','normal');pdf.setFontSize(8);pdf.setTextColor(125,135,145);
      pdf.text('EL ÁGORA  ·  '+textoPlano(op.coleccion||'ENCICLOPEDIA'),L,H-9);
      pdf.text(i+' / '+paginasTotal,W-R,H-9,{align:'right'});
    }
    return pdf;
  }
  async function ejecutar(op){
    var boton=op.boton,etiqueta=boton?boton.textContent:'';
    if(boton){if(boton.disabled)return;boton.disabled=true;boton.textContent='Preparando PDF…';}
    try{
      var JS=await cargarMotor();
      if(boton)boton.textContent='Generando páginas…';
      var pdf=construirPDF(op,JS);
      if(boton)boton.textContent='Guardando PDF…';
      pdf.save(nombreSeguro(op.nombreArchivo||op.titulo||'el_agora')+'.pdf');
    }catch(err){
      console.error('Error al generar PDF:',err);
      alert(err&&err.message?err.message:'No se pudo crear el PDF. Inténtalo de nuevo.');
    }finally{
      if(boton){boton.disabled=false;boton.textContent=etiqueta||'Descargar PDF ↓';}
    }
  }
  window.AgoraPDF={descargar:ejecutar,descargarColeccion:ejecutar};
})();