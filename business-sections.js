(()=>{"use strict";
const params=new URLSearchParams(location.search);
const name=location.pathname.toLowerCase().includes("restaurant-business")?"Restaurant Business":(params.get("business")||"Business");
const viewSections={overview:"insights",orders:"work",messages:"inbox",operations:"operations",assets:"assets",finance:"finance",performance:"reputation",trade:"assets",career:"operations",market:"insights"};
const clean=s=>String(s||"").replace(/[\s·•]+/g," ").trim();
function labelOf(el){
 const h=el.querySelector(":scope > h3,:scope > h2,:scope > strong,h3,h2,strong,small");
 return clean(h?.textContent||el.getAttribute("aria-label")||el.dataset.folder||el.textContent).slice(0,110);
}
function sectionFor(el,label){
 const view=el.closest(".view");
 if(view&&viewSections[view.id])return viewSections[view.id];
 const t=label.toLowerCase();
 if(/cash|revenue|transaction|ledger|account|payroll|expense|financial|funds|business points|sales/.test(t))return "finance";
 if(/message|inbox|correspondence|customer.*partner/.test(t))return "inbox";
 if(/team|employee|staff|capacity|hire|roster|career/.test(t))return "operations";
 if(/vehicle|fleet|taxi|truck|driver|transport/.test(t))return "fleet";
 if(/asset|resource|stock|supply|equipment|inventory|ingredient|tool|purchase|upgrade/.test(t))return "assets";
 if(/reputation|performance|rating|quality|reliability/.test(t))return "reputation";
 if(/market|demand|insight|supplier|trading|briefing|activity|report/.test(t))return "insights";
 if(/order|request|work|project|job|service|customer/.test(t))return "work";
 return "insights";
}
function navigate(section,label){
 const url=new URL("business-section.html",location.href);
 url.searchParams.set("business",name);
 url.searchParams.set("section",section);
 url.searchParams.set("item",label);
 location.href=url.href;
}
function isControl(target){return !!target.closest("button,a,input,textarea,select,option,label,[contenteditable='true'],[data-no-folder]");}
const selector=".item,.card,.stat,.ledger-row,.order,[data-folder],.panel";
function eligible(el){
 if(!el||el.closest(".tabs"))return false;
 if(el.matches(".panel")&&!el.querySelector("h2,h3,[data-folder]"))return false;
 if(el.matches(".order")&&el.querySelector("button"))return false;
 return true;
}
document.addEventListener("click",e=>{
 if(isControl(e.target))return;
 const el=e.target.closest(selector);
 if(!eligible(el))return;
 const label=labelOf(el)||"Business details";
 e.preventDefault();e.stopPropagation();
 navigate(sectionFor(el,label),label);
},true);
const style=document.createElement("style");
style.textContent=".ve-folder-clickable{cursor:pointer!important;transition:border-color .15s,transform .15s}.ve-folder-clickable:hover,.ve-folder-clickable:focus-visible{border-color:#8be0bd!important;outline:2px solid #8be0bd55;outline-offset:2px;transform:translateY(-1px)}";
document.head.appendChild(style);
function decorate(){
 document.querySelectorAll(selector).forEach(el=>{
  if(!eligible(el))return;
  el.classList.add("ve-folder-clickable");
  if(!el.hasAttribute("tabindex"))el.setAttribute("tabindex","0");
  if(!el.hasAttribute("role"))el.setAttribute("role","link");
  if(!el.hasAttribute("aria-label"))el.setAttribute("aria-label","Open "+(labelOf(el)||"business details"));
 });
}
decorate();
document.addEventListener("keydown",e=>{
 if(e.key!=="Enter"&&e.key!==" ")return;
 const el=e.target.closest(".ve-folder-clickable");
 if(!eligible(el)||isControl(e.target))return;
 e.preventDefault();navigate(sectionFor(el,labelOf(el)||"Business details"),labelOf(el)||"Business details");
});
})();