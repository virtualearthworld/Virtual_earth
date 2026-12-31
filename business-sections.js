(()=>{"use strict";
const params=new URLSearchParams(location.search),name=location.pathname.toLowerCase().includes("restaurant-business")?"Restaurant Business":(params.get("business")||"Business");
const sectionMap=[["assets","Assets & Resources"],["fleet","Fleet & Vehicles"],["work","Work & Requests"],["work","Customer Orders"],["inbox","Inbox"],["operations","Operations & Team"],["finance","Finance & Insights"],["insights","Market & Insights"],["reputation","Performance & Reputation"]];
const clean=s=>(s||"").replace(/[\s·•]+/g," ").trim();
function labelFor(el){if(el.classList.contains("ledger-row"))return clean(el.querySelector("span")?.textContent||el.textContent).slice(0,110);if(el.classList.contains("stat"))return clean(el.querySelector("small")?.textContent||el.textContent).slice(0,110);return clean(el.querySelector("h3,h2")?.textContent||el.querySelector("strong")?.textContent||el.textContent).slice(0,110)}
function inferSection(el){
 const explicit=el.closest("#finance")?"finance":el.closest("#messages")?"inbox":el.closest("#orders")?"work":el.closest("#operations")?"operations":el.closest("#performance")?"reputation":el.closest("#activity")?"finance":"";
 const text=labelFor(el).toLowerCase();
 if(explicit)return explicit;
 if(/cash|revenue|transaction|ledger|business account|payroll|expense|financial|funds|points/.test(text))return "finance";
 if(/message|inbox|customer.*partner/.test(text))return "inbox";
 if(/team|employee|staff|capacity|hire|roster/.test(text))return "operations";
 if(/vehicle|fleet|taxi|truck|driver/.test(text))return "fleet";
 if(/asset|resource|stock|supply|equipment|inventory|ingredient|tool/.test(text))return "assets";
 if(/reputation|performance|rating|quality|reliability/.test(text))return "reputation";
 if(/market|demand|insight|supplier|trading/.test(text))return "insights";
 return "work";
}
function openDetail(el){
 const label=labelFor(el)||"Business details";
 const section=inferSection(el);
 location.href="business-section.html?business="+encodeURIComponent(name)+"&section="+section+"&item="+encodeURIComponent(label);
}
document.addEventListener("click",e=>{
 const tab=e.target.closest(".tabs .tab");
 if(tab){
  if(tab.dataset.veAssets)return;
  const label=clean(tab.textContent.replace(/[^\p{L}\p{N}& ]/gu,""));
  const match=sectionMap.find(([key,title])=>label.toLowerCase().includes(title.toLowerCase()));
  if(match){e.preventDefault();e.stopImmediatePropagation();location.href="business-section.html?business="+encodeURIComponent(name)+"&section="+match[0];return}
 }
 const target=e.target.closest(".item,.stat,.ledger-row,.order,.panel");
 if(!target||e.target.closest("button,a,input,textarea,select,[data-jump]"))return;
 if(target.closest(".tabs"))return;
 e.preventDefault();e.stopImmediatePropagation();openDetail(target);
},true);
document.addEventListener("DOMContentLoaded",()=>{
 document.querySelectorAll(".item,.stat,.ledger-row,.order,.panel").forEach(el=>{
  if(el.querySelector("button")&&el.classList.contains("order"))return;
  el.classList.add("ve-clickable");el.setAttribute("role","link");el.setAttribute("tabindex","0");
  el.setAttribute("aria-label","Open details: "+labelFor(el).slice(0,90));
  el.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();openDetail(el)}});
 });
});
const style=document.createElement("style");style.textContent=".ve-clickable{cursor:pointer;transition:border-color .15s,transform .15s}.ve-clickable:hover,.ve-clickable:focus-visible{border-color:#8be0bd!important;outline:2px solid #8be0bd55;outline-offset:2px;transform:translateY(-1px)}.ledger-row.ve-clickable{border-radius:8px;padding-left:8px;padding-right:8px}";document.head.appendChild(style);
})();