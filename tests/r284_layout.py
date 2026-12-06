
# Round 284 layout check: modal options panel fits / no overlaps / clickable (run via browser_automation)
JS = """(() => {
 const vw=innerWidth, vh=innerHeight;
 const R=e=>{const r=e.getBoundingClientRect();return {l:r.left,t:r.top,r:r.right,b:r.bottom,w:r.width,h:r.height}};
 const ov=(a,b)=>Math.min(a.r,b.r)-Math.max(a.l,b.l)>1 && Math.min(a.b,b.b)-Math.max(a.t,b.t)>1;
 const p=document.querySelector('[data-testid=modal-options-panel]');
 const link=document.querySelector('[data-testid=modal-options-link]');
 const mark=document.querySelector('[data-testid=eigengrau-mark]');
 const pr=R(p), out=[];
 if(pr.l<0||pr.t<0||pr.r>vw||pr.b>vh) out.push('panel outside viewport '+JSON.stringify(pr));
 if(ov(pr,R(link))) out.push('panel overlaps link');
 if(mark && R(mark).w>0 && ov(pr,R(mark))) out.push('panel overlaps mark');
 const ids=['mode-list-item-milkyway','sleep-length','wait-button','rotate-button','keep-button','awake-button','awake-timer','awake-alarm-line'];
 const els=ids.map(i=>p.querySelector('[data-testid='+i+']'));
 const pace=p.querySelector('.rotate-pace'); if(pace){ids.push('rotate-pace');els.push(pace);}
 els.forEach((e,i)=>{ if(!e){out.push('missing '+ids[i]);return;}
   const r=R(e); if(r.w==0) {out.push('zero '+ids[i]);return;}
   if(r.l<pr.l-1||r.r>pr.r+1||r.t<pr.t-1||r.b>pr.b+1) out.push(ids[i]+' outside panel');
   const h=document.elementFromPoint((r.l+r.r)/2,(r.t+r.b)/2);
   if(!h||!(e===h||e.contains(h))) out.push(ids[i]+' intercepted by '+(h?(h.dataset.testid||h.className):'null'));
 });
 for(let i=0;i<els.length;i++)for(let j=i+1;j<els.length;j++){ if(els[i]&&els[j]&&!els[i].contains(els[j])&&!els[j].contains(els[i])&&ov(R(els[i]),R(els[j]))) out.push('overlap '+ids[i]+' / '+ids[j]); }
 return {panel:pr, issues:out};
})()"""
