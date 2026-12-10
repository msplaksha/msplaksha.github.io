/* ============================================================
   MOSAIC Lab — footer art (collagen triple helix x chemistry
   + camera-capture / image-kernel divider). Self-contained,
   dependency-free, high-DPI. Targets .msc-footer on every page.
   ============================================================ */
(function(){
  "use strict";
  var TAU=6.28318, GID=0; function nid(){ return "mf"+(GID++); }
  var EL={C:"#6fc2a6",N:"#8a79d6",O:"#e089b0",S:"#d9b26a"};
  var RINGS={benzene:1,cyclohexane:1,pyridine:1,pyrimidine:1,phenol:1,naphthalene:1};
  var PAL;
  function pal(){ var L=(document.documentElement.getAttribute("data-theme")==="light");
    return L ? {g0:"#6b37c9",g1:"#0d7a5c",g2:"#e0533d",nu:"#6a5040",nuop:0.6}
             : {g0:"#7b61ff",g1:"#3ee8b5",g2:"#ff6fd8",nu:"#9aa6ba",nuop:0.26}; }
  function grad(id){ return '<defs><linearGradient id="'+id+'" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="'+PAL.g0+'"/><stop offset=".55" stop-color="'+PAL.g1+'"/><stop offset="1" stop-color="'+PAL.g2+'"/></linearGradient></defs>'; }
  function line(x1,y1,x2,y2,st,w,op){ return '<line x1="'+x1.toFixed(2)+'" y1="'+y1.toFixed(2)+'" x2="'+x2.toFixed(2)+'" y2="'+y2.toFixed(2)+'" stroke="'+st+'" stroke-width="'+w+'" opacity="'+op+'" stroke-linecap="round"/>'; }
  function smooth(pts){ if(pts.length<2)return""; var d="M"+pts[0][0].toFixed(2)+" "+pts[0][1].toFixed(2);
    for(var i=0;i<pts.length-1;i++){ var p0=pts[i-1]||pts[i],p1=pts[i],p2=pts[i+1],p3=pts[i+2]||p2;
      d+=" C"+(p1[0]+(p2[0]-p0[0])/6).toFixed(2)+" "+(p1[1]+(p2[1]-p0[1])/6).toFixed(2)+" "+(p2[0]-(p3[0]-p1[0])/6).toFixed(2)+" "+(p2[1]-(p3[1]-p1[1])/6).toFixed(2)+" "+p2[0].toFixed(2)+" "+p2[1].toFixed(2); } return d; }
  function strk(d,id,w,op){ return '<path d="'+d+'" fill="none" stroke="url(#'+id+')" stroke-width="'+w+'" stroke-linecap="round" opacity="'+op+'"/>'; }
  function ringPts(R,n,rot){ var p=[]; for(var i=0;i<n;i++){ var a=rot+i/n*TAU; p.push([Math.cos(a)*R,Math.sin(a)*R]); } return p; }
  function ringPath(p){ var d="M"+p[0][0].toFixed(2)+" "+p[0][1].toFixed(2); for(var i=1;i<p.length;i++) d+=" L"+p[i][0].toFixed(2)+" "+p[i][1].toFixed(2); return d+" Z"; }
  function poly(p,id,sw){ return '<path d="'+ringPath(p)+'" fill="none" stroke="url(#'+id+')" stroke-width="'+sw+'" stroke-linejoin="round"/>'; }
  function polyAbs(pts,id,sw,op){ var d="M"+pts[0][0].toFixed(2)+" "+pts[0][1].toFixed(2); for(var i=1;i<pts.length;i++) d+=" L"+pts[i][0].toFixed(2)+" "+pts[i][1].toFixed(2); return '<path d="'+d+' Z" fill="none" stroke="url(#'+id+')" stroke-width="'+sw+'" stroke-linejoin="round" opacity="'+(op||1)+'"/>'; }
  function dbl(p,edges,id){ var s=""; edges.forEach(function(e){ var a=p[e],c=p[(e+1)%p.length]; var ax=a[0]*0.68,ay=a[1]*0.68,cx=c[0]*0.68,cy=c[1]*0.68,tx=(cx-ax)*0.18,ty=(cy-ay)*0.18; s+=line(ax+tx,ay+ty,cx-tx,cy-ty,"url(#"+id+")",0.9,0.85); }); return s; }
  function het(p,i,c){ return '<circle cx="'+p[i][0].toFixed(2)+'" cy="'+p[i][1].toFixed(2)+'" r="1.9" fill="'+c+'"/>'; }
  function atom(x,y,c){ return '<circle cx="'+x.toFixed(2)+'" cy="'+y.toFixed(2)+'" r="2" fill="'+c+'"/>'; }
  function lbl(x,y,t,c,op){ return '<text x="'+x.toFixed(2)+'" y="'+y.toFixed(2)+'" font-family="ui-monospace,Consolas,monospace" font-size="5.1" fill="'+c+'" opacity="'+op+'">'+t+'</text>'; }
  function mol(kind,R,id){
    var pv=ringPts(R,6,-Math.PI/2);
    if(kind==="benzene") return poly(pv,id,1.1)+dbl(pv,[0,2,4],id);
    if(kind==="cyclohexane") return poly(pv,id,1.1);
    if(kind==="pyridine") return poly(pv,id,1.1)+dbl(pv,[1,3,5],id)+het(pv,0,EL.N);
    if(kind==="pyrimidine") return poly(pv,id,1.1)+dbl(pv,[1,3,5],id)+het(pv,0,EL.N)+het(pv,2,EL.N);
    if(kind==="phenol"){ var o=[pv[0][0]*1.75,pv[0][1]*1.75]; return poly(pv,id,1.1)+dbl(pv,[0,2,4],id)+line(pv[0][0],pv[0][1],o[0],o[1],"url(#"+id+")",1,0.9)+atom(o[0],o[1],EL.O)+lbl(o[0]+2.5,o[1]-1,"OH",EL.O,0.9); }
    if(kind==="naphthalene") return '<g transform="translate('+(-R*0.87).toFixed(2)+' 0)">'+poly(pv,id,1.05)+dbl(pv,[0,2,4],id)+'</g><g transform="translate('+(R*0.87).toFixed(2)+' 0)">'+poly(pv,id,1.05)+dbl(pv,[1,3,5],id)+'</g>';
    return poly(pv,id,1.1)+dbl(pv,[0,2,4],id);
  }
  function group(x,y,s,type,id,labels){
    var L=8.5, ex=x, ey=y+s*L, ly=(s>0? ey+4.5: ey-2.2);
    if(type==="=O"){ return line(x-0.9,y,ex-0.9,ey,"url(#"+id+")",0.95,0.85)+line(x+0.9,y,ex+0.9,ey,"url(#"+id+")",0.95,0.6)+atom(ex,ey,EL.O)+(labels?lbl(ex+2.8,ly,"O",EL.O,0.85):""); }
    var out=line(x,y,ex,ey,"url(#"+id+")",1,0.85);
    if(type==="OH") return out+atom(ex,ey,EL.O)+(labels?lbl(ex+2.8,ly,"OH",EL.O,0.9):"");
    if(type==="NH") return out+atom(ex,ey,EL.N)+(labels?lbl(ex+2.8,ly,"NH",EL.N,0.9):"");
    return out+atom(ex,ey,EL.C);
  }
  function helix(w,h,cfg){
    var id=nid(), b=grad(id), midY=h*0.56, amp=h*0.22, k=0.019, offs=[0,2.094,4.189], sc=[{R:8.5,op:1},{R:7,op:0.72},{R:6,op:0.5}];
    offs.forEach(function(o,si){ var p=[]; for(var x=0;x<=w;x+=6) p.push([x, midY+amp*Math.sin(x*k+0.4+o)]); b+=strk(smooth(p),id, si===0?1.05:0.85, si===0?0.55:0.3); });
    for(var hx=32;hx<w-14;hx+=48){ var yA=midY+amp*Math.sin(hx*k+0.4), yB=midY+amp*Math.sin(hx*k+0.4+2.094); b+=line(hx,yA,hx,yB,PAL.nu,0.7,PAL.nuop); }
    var pat=cfg.pattern, sp=cfg.spacing||56;
    offs.forEach(function(o,si){ var g='<g opacity="'+sc[si].op+'">', i=0, start=sp*si*0.34;
      for(var x=sp*0.5+start; x<w-14; x+=sp){ var y=midY+amp*Math.sin(x*k+0.4+o), tok=pat[(i+si)%pat.length], s=(y<midY?-1:1); i++;
        if(RINGS[tok]){ g+='<g transform="translate('+x.toFixed(2)+' '+y.toFixed(2)+')">'+mol(tok,sc[si].R,id)+'</g>'; }
        else g+=group(x,y,s,tok,id,si<2); }
      g+='</g>'; b+=g; });
    return b;
  }
  // ---- divider: wide focus-frame kernel + centred 7-blade iris portal (10x internal res) ----
  function afCorners(id,x1,y1,x2,y2,L,sw){ function c(x,y,dx,dy){ return '<path d="M'+(x+dx)+' '+y+' L'+x+' '+y+' L'+x+' '+(y+dy)+'" fill="none" stroke="url(#'+id+')" stroke-width="'+sw+'" stroke-linecap="round" stroke-linejoin="round" opacity="0.92"/>'; } return c(x1,y1,L,L)+c(x2,y1,-L,L)+c(x1,y2,L,-L)+c(x2,y2,-L,-L); }
  function edgeTicks(id,x1,y1,x2,y2){ var mx=(x1+x2)/2,my=(y1+y2)/2,t=3.4; return line(mx,y1,mx,y1+t,"url(#"+id+")",1,0.55)+line(mx,y2,mx,y2-t,"url(#"+id+")",1,0.55)+line(x1,my,x1+t,my,"url(#"+id+")",1,0.55)+line(x2,my,x2-t,my,"url(#"+id+")",1,0.55); }
  function knums8(id,cx,cy,sx,sy,fs){ var v=[["0","1","0"],["1","","1"],["0","1","0"]], s=""; for(var r=0;r<3;r++)for(var c=0;c<3;c++){ if(r===1&&c===1)continue;
    s+='<text x="'+(cx+(c-1)*sx).toFixed(2)+'" y="'+(cy+(r-1)*sy+fs*0.35).toFixed(2)+'" font-family="ui-monospace,Consolas,monospace" font-size="'+fs+'" fill="url(#'+id+')" text-anchor="middle" opacity="0.74">'+v[r][c]+'</text>'; } return s; }
  function iris(id,cx,cy,c){
    var s="", i, N=c.N, Ro=c.Ro, Ri=c.Ri, tw=(c.twist==null?0.85:c.twist), inner=[];
    for(i=0;i<N;i++){ var a=-Math.PI/2+i/N*TAU+tw; inner.push([cx+Math.cos(a)*Ri, cy+Math.sin(a)*Ri]); }
    if(c.housing) s+='<circle cx="'+cx+'" cy="'+cy+'" r="'+Ro+'" fill="none" stroke="url(#'+id+')" stroke-width="0.8" opacity="0.48"/>';
    for(i=0;i<N;i++){ var a=-Math.PI/2+i/N*TAU+tw, ox=cx+Math.cos(a-0.9)*Ro, oy=cy+Math.sin(a-0.9)*Ro;
      if(c.curve){ var mx=cx+Math.cos(a-0.5)*(Ro*0.82), my=cy+Math.sin(a-0.5)*(Ro*0.82);
        s+='<path d="M'+inner[i][0].toFixed(2)+' '+inner[i][1].toFixed(2)+' Q'+mx.toFixed(2)+' '+my.toFixed(2)+' '+ox.toFixed(2)+' '+oy.toFixed(2)+'" fill="none" stroke="url(#'+id+')" stroke-width="0.62" opacity="0.6"/>'; }
      else s+=line(inner[i][0],inner[i][1],ox,oy,"url(#"+id+")",0.62,0.6);
    }
    s+=polyAbs(inner,id,1.15,0.98);
    return s;
  }
  function dvFinal(){ var id=nid(), b=grad(id), cx=150,cy=13, x1=cx-64,y1=cy-10,x2=cx+64,y2=cy+10, s="";
    s+=line(20,cy,x1-6,cy,"url(#"+id+")",1,0.26)+line(x2+6,cy,280,cy,"url(#"+id+")",1,0.26);
    s+=afCorners(id,x1,y1,x2,y2,7,1.1)+edgeTicks(id,x1,y1,x2,y2);
    s+=knums8(id,cx,cy,42,7,5.4)+iris(id,cx,cy,{N:7,Ro:3.35,Ri:1.55,twist:0.85,curve:true,housing:true});
    return '<svg viewBox="0 0 3000 260" width="300" height="26" shape-rendering="geometricPrecision" text-rendering="geometricPrecision" preserveAspectRatio="xMidYMid meet"><g transform="scale(10)">'+b+s+'</g></svg>';
  }

  // ---- embers (picked from prototype r21): a soft blue glow under each benzene ring, breathing slowly at its own pace ----
  function rnd(seed){ return function(){ seed=(seed*16807)%2147483647; return (seed-1)/2147483646; }; }
  function embers(el,svg){
    var layer=el.querySelector(".msc-embers"); if(!layer){ layer=document.createElement("div"); layer.className="msc-embers"; layer.setAttribute("aria-hidden","true"); svg.after(layer); }
    var R=rnd(5), h="", g=svg.querySelectorAll("g[transform^='translate']");
    for(var i=0;i<g.length;i++){ var m=/translate\(([-\d.]+) ([-\d.]+)\)/.exec(g[i].getAttribute("transform")); if(!m) continue;
      var k=+g[i].parentNode.getAttribute("opacity")||1;
      h+='<i style="left:'+m[1]+'px;top:'+m[2]+'px;--k:'+k+';--t:'+(16+R()*14).toFixed(1)+'s;--d:'+(-R()*30).toFixed(1)+'s"></i>'; }
    layer.innerHTML=h;
    // they breathe only while the footer is on screen: 38 running animations kept the compositor drawing on every page
    if(!layer.dataset.io && "IntersectionObserver" in window){ layer.dataset.io="1"; layer.classList.add("off");
      new IntersectionObserver(function(es){ es.forEach(function(e){ layer.classList.toggle("off",!e.isIntersecting); }); }).observe(layer); }
  }
  // ---- woven art (picked from prototype r21): a Penrose rhombus tiling behind the whole footer, drawn once per width ----
  function penrose(w,h){
    var phi=(1+Math.sqrt(5))/2, tris=[], cx=w/2, cy=h*0.42, rad=Math.hypot(w,h)*0.62, R=rnd(7), i, n;
    for(i=0;i<10;i++){ var b=[cx+Math.cos((2*i-1)*Math.PI/10)*rad, cy+Math.sin((2*i-1)*Math.PI/10)*rad], c=[cx+Math.cos((2*i+1)*Math.PI/10)*rad, cy+Math.sin((2*i+1)*Math.PI/10)*rad];
      if(i%2===0){ var t=b; b=c; c=t; } tris.push([0,[cx,cy],b,c]); }
    function lerp(p,q,k){ return [p[0]+(q[0]-p[0])*k, p[1]+(q[1]-p[1])*k]; }
    for(n=0;n<6;n++){ var out=[]; tris.forEach(function(T){ var A=T[1],B=T[2],C=T[3];
      if(T[0]===0){ var Q=lerp(A,B,1/phi); out.push([0,C,Q,B],[1,Q,C,A]); }
      else { var Rr=lerp(B,A,1/phi), S=lerp(B,C,1/phi); out.push([1,S,C,A],[1,Rr,S,B],[0,S,Rr,A]); } }); tris=out; }
    var d="", lit="", f=function(x,y){ return x.toFixed(1)+" "+y.toFixed(1); };
    tris.forEach(function(T){ var A=T[1],B=T[2],C=T[3];
      if(Math.max(A[0],B[0],C[0])<-20||Math.min(A[0],B[0],C[0])>w+20||Math.max(A[1],B[1],C[1])<-20||Math.min(A[1],B[1],C[1])>h+20) return;
      d+="M"+f(C[0],C[1])+" L"+f(A[0],A[1])+" L"+f(B[0],B[1]);
      if(R()<0.012) lit+='<circle class="lit" cx="'+((A[0]+B[0]+C[0])/3).toFixed(1)+'" cy="'+((A[1]+B[1]+C[1])/3).toFixed(1)+'" r="1.6"/>'; });
    return '<svg width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'"><path d="'+d+'"/>'+lit+'</svg>';
  }
  function woven(el){ var w=el.clientWidth, h=el.clientHeight; if(!w||!h) return; var a=el.querySelector(".msc-weave");
    if(a && a.dataset.w==w && a.dataset.h==h) return;
    if(!a){ a=document.createElement("div"); a.className="msc-weave"; a.setAttribute("aria-hidden","true"); el.prepend(a); }
    a.dataset.w=w; a.dataset.h=h; a.innerHTML=penrose(w,h); }

  var CHEM={pattern:["phenol","OH","pyridine","NH","benzene","OH"],rotate:false,spacing:56}, SS=2;
  function renderDividers(){ var d=document.querySelectorAll(".msc-divider"); for(var i=0;i<d.length;i++){ d[i].innerHTML=dvFinal(); } }
  function renderHelix(){ var f=document.querySelectorAll(".msc-footer"); for(var i=0;i<f.length;i++){ var el=f[i], svg=el.querySelector(".msc-edge"); if(!svg) continue; var w=el.clientWidth||el.offsetWidth, h=110; if(!w) continue;
    svg.setAttribute("width",w); svg.setAttribute("height",h); svg.setAttribute("viewBox","0 0 "+(w*SS)+" "+(h*SS));
    svg.innerHTML='<g transform="scale('+SS+')" shape-rendering="geometricPrecision" text-rendering="geometricPrecision">'+helix(w,h,CHEM)+'</g>';
    embers(el,svg); woven(el); } }
  function renderAll(){ PAL=pal(); renderDividers(); renderHelix(); }
  function boot(){ renderAll();
    // the footer can grow after web fonts load; keep the tiling covering all of it
    if(window.ResizeObserver){ var ro=new ResizeObserver(function(es){ es.forEach(function(e){ woven(e.target); }); }); document.querySelectorAll(".msc-footer").forEach(function(el){ ro.observe(el); }); } }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",boot); else boot();
  var rt; window.addEventListener("resize",function(){ clearTimeout(rt); rt=setTimeout(function(){ PAL=pal(); renderHelix(); },180); });
  // re-render the art when the site theme toggles (data-theme flips on <html>)
  try{ var mo=new MutationObserver(function(m){ for(var i=0;i<m.length;i++){ if(m[i].attributeName==="data-theme"){ renderAll(); break; } } }); mo.observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]}); }catch(e){}
})();
