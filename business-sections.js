(()=>{"use strict";
const params=new URLSearchParams(location.search);
const name=location.pathname.toLowerCase().includes("restaurant-business")?"Restaurant Business":(params.get("business")||"Business");
const tabSections={overview:"insights",orders:"work",messages:"inbox",operations:"operations",finance:"finance",performance:"reputation"};
const clean=s=>(s||"").replace(/[\s·•]+/g," ").trim();
function getLabel(el){
 if(el.matches(".ledger-row"))return clean(el.querySelector("span")?.textContent||el.textContent).slice(0,110);
 if(el.matches(".stat"))return clean(el.querySelector("small")?.textContent||el.textContent).slice(0,110);
 return clean(el.querySelector("h3,h2,strong")?.textContent||el.textContent).slice(0,110);
}
function sectionFor(el,label){
 const explicit=el.closest("#finance")?"finance":el.closest("#messages")?"inbox":el.closest("#orders")?"work":el.closest("#operations")?"operations":el.closest("#performance")?"reputation":"";
 if(explicit)return explicit;
 const t=label.toLowerCase();
 if(/cash|revenue|transaction|ledger|business account|payroll|expense|financial|funds|points/.test(t))return "finance";
 if(/message|inbox|customer.*partner/.test(t))return "inbox";
 if(/team|employee|staff|capacity|hire|roster/.test(t))return "operations";
 if(/vehicle|fleet|taxi|truck|driver/.test(t))return "fleet";
 if(/asset|resource|stock|supply|equipment|inventory|ingredient|tool/.test(t))return "assets";
 if(/reputation|performance|rating|quality|reliability/.test(t))return "reputation";
 if(/market|demand|insight|supplier|trading/.test(t))return "insights";
 return "work";
}
function navigate(section,label){
 location.href="business-section.html?business="+encodeURIComponent(name)+"&section="+encodeURIComponent(section)+"&item="+encodeURIComponent(label);
}
document.addEventListener("click",e=>{
 const tab=e.target.closest(".tabs [data-tab]");
 if(tab){
  e.preventDefault();e.stopImmediatePropagation();
  const key=tab.dataset.tab||"overview";
  navigate(tabSections[key]||"insights",key==="overview"?"Morning Briefing":clean(tab.textContent));
  return;
 }
 const assetTab=e.target.closest(".tabs [data-ve-assets]");
 if(assetTab)return;
 const el=e.target.closest(".card,.item,.stat,.ledger-row,.order,.panel,[data-folder]");
 if(!el||e.target.closest("button,a,input,textarea,select,option,label,[contenteditable='true'],[data-no-folder]"))return;
 if(el.closest(".tabs"))return;
 const label=getLabel(el)||"Business details";
 e.preventDefault();e.stopImmediatePropagation();
 navigate(sectionFor(el,label),label);
},true);
const style=document.createElement("style");
style.textContent=".ve-folder-clickable{cursor:pointer!important;transition:border-color .15s,transform .15s}.ve-folder-clickable:hover,.ve-folder-clickable:focus-visible{border-color:#8be0bd!important;outline:2px solid #8be0bd55;outline-offset:2px;transform:translateY(-1px)}";
document.head.appendChild(style);
function decorate(){
 document.querySelectorAll(".card,.item,.stat,.ledger-row,.order,.panel,[data-folder]").forEach(el=>{
  if(el.closest(".tabs")||el.querySelector("button")&&el.matches(".order"))return;
  el.classList.add("ve-folder-clickable");
  if(!el.hasAttribute("tabindex"))el.setAttribute("tabindex","0");
  if(!el.hasAttribute("role"))el.setAttribute("role","link");
 });
}
decorate();
document.addEventListener("keydown",e=>{
 if(e.key!=="Enter"&&e.key!==" ")return;
 const el=e.target.closest(".ve-folder-clickable");
 if(!el||e.target.closest("button,a,input,textarea,select"))return;
 e.preventDefault();const label=getLabel(el)||"Business details";navigate(sectionFor(el,label),label);
});
})();