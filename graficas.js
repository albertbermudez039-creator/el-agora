/* Motor de gráficas cartesianas de El Ágora. Sin dependencias externas. */
(function(){
"use strict";
function compile(source){
 var tokens=String(source).match(/(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?|[a-zA-Z_]+|\*\*|[()+\-*/^,]/g)||[],pos=0;
 function peek(){return tokens[pos]}
 function take(){return tokens[pos++]}
 function atom(){
  var t=take(); if(!t)throw Error("Expresión incompleta");
  if(t==="+")return atom(); if(t==="-")return function(x){return -atomValue(x)};
  if(t==="("){var n=expr();if(take()!==")")throw Error("Falta )");return n}
  if(/^\d/.test(t)||/^\./.test(t)){var v=Number(t);return function(){return v}}
  var name=t.toLowerCase();
  if(name==="x")return function(x){return x};
  if(name==="pi")return function(){return Math.PI};
  if(name==="e")return function(){return Math.E};
  var fns={sin:Math.sin,cos:Math.cos,tan:Math.tan,asin:Math.asin,acos:Math.acos,atan:Math.atan,sqrt:Math.sqrt,abs:Math.abs,ln:Math.log,log:Math.log10,exp:Math.exp};
  if(fns[name]){if(take()!=="(")throw Error("Se esperaba ( después de "+t);var arg=expr();if(take()!==")")throw Error("Falta )");return function(x){return fns[name](arg(x))}}
  throw Error("Símbolo no reconocido: "+t);
 }
 function atomValue(x){return x}
 function power(){var n=atom();if(peek()==="^"||peek()==="**"){take();var r=power();return function(x){return Math.pow(n(x),r(x))}}return n}
 function unary(){if(peek()==="+"){take();return unary()}if(peek()==="-"){take();var n=unary();return function(x){return -n(x)}}return power()}
 function term(){var n=unary();while(peek()==="*"||peek()==="/"){var op=take(),r=unary(),left=n;n=op==="*"?function(x){return left(x)*r(x)}:function(x){return left(x)/r(x)}}return n}
 function expr(){var n=term();while(peek()==="+"||peek()==="-"){var op=take(),r=term(),left=n;n=op==="+"?function(x){return left(x)+r(x)}:function(x){return left(x)-r(x)}}return n}
 var fn=expr();if(pos!==tokens.length)throw Error("No se pudo interpretar la expresión");return fn;
}
function niceStep(span){var raw=span/8,p=Math.pow(10,Math.floor(Math.log10(raw))),q=raw/p;return (q<1.5?1:q<3.5?2:q<7.5?5:10)*p}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function draw(el){
 var o=el.dataset,w=760,h=430,m={l:66,r:24,t:34,b:54},W=w-m.l-m.r,H=h-m.t-m.b;
 var xmin=Number(o.xmin??-5),xmax=Number(o.xmax??5),ymin=Number(o.ymin??-5),ymax=Number(o.ymax??5);
 if(!(xmax>xmin&&ymax>ymin))throw Error("Los intervalos deben ser crecientes");
 var X=x=>m.l+(x-xmin)/(xmax-xmin)*W,Y=y=>m.t+(ymax-y)/(ymax-ymin)*H;
 var sx=Number(o.xstep||niceStep(xmax-xmin)),sy=Number(o.ystep||niceStep(ymax-ymin)),out=[],clipId="agClip"+Math.random().toString(36).slice(2);
 out.push('<svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+esc(o.title||"Gráfica cartesiana")+'" xmlns="http://www.w3.org/2000/svg"><defs><clipPath id="'+clipId+'"><rect x="'+m.l+'" y="'+m.t+'" width="'+W+'" height="'+H+'"/></clipPath></defs><rect width="'+w+'" height="'+h+'" fill="#fff"/>');
 for(var x=Math.ceil(xmin/sx)*sx;x<=xmax+sx*.001;x+=sx){var xx=X(x);out.push('<path d="M'+xx+' '+m.t+'V'+(m.t+H)+'" stroke="#d7dce2" stroke-width="1" stroke-dasharray="1.5 4"/>');if(Math.abs(x)>sx*.001)out.push('<text x="'+xx+'" y="'+(Math.max(m.t+13,Math.min(m.t+H+20,(0>=ymin&&0<=ymax?Y(0):m.t+H)+20)))+'" text-anchor="middle" font-size="13" fill="#222">'+Number(x.toPrecision(4))+'</text>')}
 for(var y=Math.ceil(ymin/sy)*sy;y<=ymax+sy*.001;y+=sy){var yy=Y(y);out.push('<path d="M'+m.l+' '+yy+'H'+(m.l+W)+'" stroke="#d7dce2" stroke-width="1" stroke-dasharray="1.5 4"/>');if(Math.abs(y)>sy*.001)out.push('<text x="'+(Math.max(14,Math.min(m.l-12,w-8)))+'" y="'+(yy+4)+'" text-anchor="end" font-size="13" fill="#222">'+Number(y.toPrecision(4))+'</text>')}
 var zeroX=(xmin<=0&&xmax>=0)?X(0):m.l,zeroY=(ymin<=0&&ymax>=0)?Y(0):m.t+H;
 out.push('<path d="M'+m.l+' '+zeroY+'H'+(m.l+W)+' M'+zeroX+' '+m.t+'V'+(m.t+H)+'" stroke="#222" stroke-width="1.8"/>');
 out.push('<text x="'+(m.l+W-4)+'" y="'+(zeroY-9)+'" text-anchor="end" font-size="14" fill="#222">x</text><text x="'+(zeroX+9)+'" y="'+(m.t+12)+'" font-size="14" fill="#222">y</text><text x="'+(zeroX-8)+'" y="'+(zeroY+17)+'" text-anchor="end" font-size="12" fill="#222">0</text>');
 if(o.horizontalAsymptote!==undefined){var ay=Number(o.horizontalAsymptote);if(ay>=ymin&&ay<=ymax)out.push('<path d="M'+m.l+' '+Y(ay)+'H'+(m.l+W)+'" stroke="#c28a24" stroke-width="1.8" stroke-dasharray="7 5"/><text x="'+(m.l+W-5)+'" y="'+(Y(ay)-7)+'" text-anchor="end" font-size="13" fill="#8a5b0a">y = '+ay+'</text>')}
 if(o.verticalAsymptote!==undefined){var ax=Number(o.verticalAsymptote);if(ax>=xmin&&ax<=xmax)out.push('<path d="M'+X(ax)+' '+m.t+'V'+(m.t+H)+'" stroke="#c28a24" stroke-width="1.8" stroke-dasharray="7 5"/><text x="'+(X(ax)+6)+'" y="'+(m.t+16)+'" font-size="13" fill="#8a5b0a">x = '+ax+'</text>')}
 if(o.epsilon&&o.delta&&o.limitX!==undefined&&o.limitY!==undefined){var lx=Number(o.limitX),ly=Number(o.limitY),ep=Number(o.epsilon),de=Number(o.delta);
 out.push('<rect x="'+m.l+'" y="'+Y(ly+ep)+'" width="'+W+'" height="'+(Y(ly-ep)-Y(ly+ep))+'" fill="#f3c969" opacity=".22"/><rect x="'+X(lx-de)+'" y="'+m.t+'" width="'+(X(lx+de)-X(lx-de))+'" height="'+H+'" fill="#72a9e8" opacity=".20"/>');
 out.push('<path d="M'+m.l+' '+Y(ly+ep)+'H'+(m.l+W)+' M'+m.l+' '+Y(ly-ep)+'H'+(m.l+W)+' M'+X(lx-de)+' '+m.t+'V'+(m.t+H)+' M'+X(lx+de)+' '+m.t+'V'+(m.t+H)+'" stroke="#9a741e" stroke-dasharray="5 5" fill="none"/>');
 out.push('<text x="'+(m.l+8)+'" y="'+(Y(ly+ep)-7)+'" font-size="12" fill="#8a5b0a">L + ε</text><text x="'+(m.l+8)+'" y="'+(Y(ly-ep)+15)+'" font-size="12" fill="#8a5b0a">L − ε</text><text x="'+X(lx-de)+'" y="'+(m.t+H-8)+'" text-anchor="middle" font-size="12" fill="#1d4ed8">a − δ</text><text x="'+X(lx+de)+'" y="'+(m.t+H-8)+'" text-anchor="middle" font-size="12" fill="#1d4ed8">a + δ</text>');
 }
 try{var fn=compile(o.expression||"x"),d="",last=null,n=1400;for(var i=0;i<=n;i++){var xv=xmin+(xmax-xmin)*i/n,yv=fn(xv),valid=Number.isFinite(yv)&&yv>ymin-(ymax-ymin)*3&&yv<ymax+(ymax-ymin)*3,px=X(xv),py=Y(yv);if(o.holeX!==undefined&&Math.abs(xv-Number(o.holeX))<(xmax-xmin)/n*1.25)valid=false;if(!valid){last=null;continue}if(last&&Math.abs(py-last.y)<H*.28)d+="L"+px.toFixed(2)+" "+py.toFixed(2);else d+="M"+px.toFixed(2)+" "+py.toFixed(2);last={y:py}}out.push('<path d="'+d+'" clip-path="url(#'+clipId+')" fill="none" stroke="#174bff" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>')}catch(e){out.push('<text x="'+(m.l+12)+'" y="'+(m.t+24)+'" fill="#b91c1c" font-size="14">'+esc(e.message)+'</text>')}
 if(o.openPointX!==undefined&&o.openPointY!==undefined)out.push('<circle cx="'+X(Number(o.openPointX))+'" cy="'+Y(Number(o.openPointY))+'" r="5.5" fill="#fff" stroke="#174bff" stroke-width="2.2"/>');
 if(o.solidPointX!==undefined&&o.solidPointY!==undefined)out.push('<circle cx="'+X(Number(o.solidPointX))+'" cy="'+Y(Number(o.solidPointY))+'" r="5.8" fill="#174bff" stroke="#fff" stroke-width="1.5"/>');
 if(o.limitX!==undefined&&o.limitY!==undefined)out.push('<path d="M'+X(Number(o.limitX))+' '+zeroY+'V'+Y(Number(o.limitY))+' M'+zeroX+' '+Y(Number(o.limitY))+'H'+X(Number(o.limitX))+'" stroke="#777" stroke-dasharray="4 4" fill="none"/><circle cx="'+X(Number(o.limitX))+'" cy="'+Y(Number(o.limitY))+'" r="3" fill="#174bff"/>');
 // El título se muestra fuera del área de trazado para no tapar la curva.
 out.push('</svg>');el.innerHTML=out.join("");
}
window.AgoraGraph={render:function(el){try{draw(el)}catch(e){el.innerHTML="<p style=\"color:#a00;padding:12px\">Error al dibujar: "+String(e.message||e)+"</p>"}},renderAll:function(root){var nodes=(root||document).querySelectorAll(".grafica-matematica");for(var i=0;i<nodes.length;i++){this.render(nodes[i])}return nodes.length},compile:compile};
})();