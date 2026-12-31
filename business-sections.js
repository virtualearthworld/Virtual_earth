(()=>{"use strict";
const params=new URLSearchParams(location.search);
const name=location.pathname.toLowerCase().includes("restaurant-business")?"Restaurant Business":(params.get("business")||"Business");
const tabSections={overview:"insights",orders:"work",messages:"inbox",operations:"operations",finance:"finance",performance:"reputation"};
const clean=s=>(s||"").replace(/[\\s·•]+/g," ").trim();
function getLabel(el){
 const heading=el.querySelector(":scope > h3,:scope > h2,:scope > strong,h3,h2,strong,small");
 return clean(heading?.textContent||el.getAttribute("aria-label")||el.dataset.folder||el.textContent).slice(0,110);
}
function sectionFor(el,label){
 const explicit=el.closest("#assets")?"assets":el.closest("#finance")?"finance":el.closest("#messages")?"inbox":el.closest("#orders")?"work":el.closest("#operations")?"operations":el.closest("#performance")?"reputation":"";
 if(explicit)return explicit;
 const t=label.toLowerCase();
 if(/cash|revenue|transaction|ledger|business account|payroll|expense|financial|funds|points/.test(t))return "finance";
 if(/message|inbox|customer.*partner/.test(t))return "inbox";
 if(/team|employee|staff|capacity|hire|roster/.test(t))return "operations";
 if(/vehicle|fleet|taxi|truck|driver/.test(t))return "fleet";
 if(/asset|resource|stock|supply|equipment|inventory|ingredient|tool/.test(t))return "assets";
 if(/reputation|performance|rating|quality|reliability/.test(t))return "reputation";
 if(/market|demand|insight|supplier|trading|briefing|activity/.test(t))return "insights";
 return "work";
}
function destination(section,label){
 return "business-section.html?business="+encodeURIComponent(name)+"&section="+encodeURIComponent(section)+"&item="+encodeURIComponent(label);
}
function navigate(section,label){location.assign(destination(section,label));}
function interactive(target){return !!target.closest("button,a,input,textarea,select,option,label,[contenteditable='true'],[data-no-folder]");}
document.addEventListener("click",e=>{
 const tab=e.target.closest(".tabs [data-tab]");
 if(tab){e.preventDefault();e.stopImmediatePropagation();const key=tab.dataset.tab||"overview";navigate(tabSections[key]||"insights",key==="overview"?"Morning Briefing":clean(tab.textContent));return;}
 if(e.target.closest(".tabs [data-ve-assets]"))return;
 const el=e.target.closest(".card,.item,.stat,.ledger-row,.order,[data-folder],.panel");
 if(!el||interactive(e.target)||el.closest(".tabs"))return;
 // Panels are folders only when they have a clear heading; this prevents blank panel space
 // and action-only panels from hijacking normal page interaction.
 if(el.matches(".panel")&&!el.querySelector("h2,h3,[data-folder]"))return;
 const label=getLabel(el)||"Business details";
 e.preventDefault();e.stopImmediatePropagation();navigate(sectionFor(el,label),label);
},true);
const style=document.createElement("style");
style.textContent=".ve-folder-clickable{cursor:pointer!important;transition:border-color .15s,transform .15s}.ve-folder-clickable:hover,.ve-folder-clickable:focus-visible{border-color:#8be0bd!important;outline:2px solid #8be0bd55;outline-offset:2px;transform:translateY(-1px)}";
document.head.appendChild(style);
function decorate(){
 document.querySelectorAll(".card,.item,.stat,.ledger-row,.order,[data-folder],.panel").forEach(el=>{
  if(el.closest(".tabs")||el.matches(".panel")&&!el.querySelector("h2,h3,[data-folder]"))return;
  if(el.querySelector("button")&&el.matches(".order"))return;
  el.classList.add("ve-folder-clickable");
  if(!el.hasAttribute("tabindex"))el.setAttribute("tabindex","0");
  if(!el.hasAttribute("role"))el.setAttribute("role","link");
  if(!el.hasAttribute("aria-label"))el.setAttribute("aria-label","Open "+(getLabel(el)||"business details"));
 });
}
decorate();
document.addEventListener("keydown",e=>{
 if(e.key!=="Enter"&&e.key!==" ")return;
 const el=e.target.closest(".ve-folder-clickable");
 if(!el||interactive(e.target))return;
 e.preventDefault();navigate(sectionFor(el,getLabel(el)||"Business details"),getLabel(el)||"Business details");
});
})();