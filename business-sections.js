(()=>{
"use strict";
const params=new URLSearchParams(location.search);
const isRestaurant=location.pathname.toLowerCase().includes("restaurant-business");
const name=isRestaurant?"Restaurant Business":(params.get("business")||"Business");
const folders=[
 {section:"work",icon:"📋",title:"Work & Orders",description:"Customer requests, active jobs and completed work."},
 {section:"inbox",icon:"✉️",title:"Inbox",description:"Customer and supplier messages and replies."},
 {section:"assets",icon:"🧰",title:"Assets & Resources",description:"Equipment, tools, stock and business purchases."},
 {section:"operations",icon:"👥",title:"Operations & Team",description:"Employees, hiring, capacity and daily operations."},
 {section:"finance",icon:"💰",title:"Finance & Insights",description:"Business cash, revenue, expenses and transactions."},
 {section:"insights",icon:"📊",title:"Business Insights",description:"Workload, demand, supplies and operating reports."},
 {section:"reputation",icon:"⭐",title:"Performance & Reputation",description:"Customer ratings, reliability and delivery quality."}
];
const lower=name.toLowerCase();
if(/taxi|transport|construction/.test(lower))folders.splice(3,0,{section:"fleet",icon:"🚚",title:"Fleet & Vehicles",description:"Company vehicles, driver assignments and inspections."});
function sectionUrl(section,item){
 const url=new URL("business-section.html",location.href);
 url.searchParams.set("business",name);
 url.searchParams.set("section",section);
 if(item)url.searchParams.set("item",item);
 return url.href;
}
const style=document.createElement("style");
style.textContent=`
.ve-business-folders{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;margin:16px 0 20px}
.ve-business-folder,.ve-restaurant-folder{display:block;min-width:0;padding:16px;border:1px solid #45616b;border-radius:14px;background:linear-gradient(145deg,#203640,#142630);color:inherit;text-decoration:none!important;transition:border-color .15s,transform .15s,background .15s}
.ve-business-folder:hover,.ve-business-folder:focus-visible,.ve-restaurant-folder:hover,.ve-restaurant-folder:focus-visible{border-color:#8be0bd;outline:2px solid #8be0bd55;outline-offset:2px;transform:translateY(-2px);background:linear-gradient(145deg,#29464a,#172f38)}
.ve-business-folder .ve-folder-icon{font-size:1.8rem;display:block;margin-bottom:7px}
.ve-business-folder strong,.ve-restaurant-folder h3{display:block;color:#f5f3eb;margin:0 0 5px}
.ve-business-folder p,.ve-restaurant-folder p{margin:0;color:#b4c2c2;font-size:.88rem}
.ve-folder-open{display:block;margin-top:12px;color:#8be0bd;font-size:.82rem;font-weight:800}
.ve-restaurant-folder{height:100%}
.ve-restaurant-folder img{width:100%;height:132px;object-fit:cover;border-radius:9px;display:block;margin-bottom:8px}
@media(max-width:520px){.ve-business-folders{grid-template-columns:1fr}}
`;
document.head.appendChild(style);
if(isRestaurant){
 const titles={"Customer service":"work","Ingredient supply":"assets","Build your restaurant":"operations"};
 document.querySelectorAll("#overview .grid > .item").forEach(card=>{
  const title=card.querySelector("h3")?.textContent.trim()||"";
  const section=titles[title];
  if(!section)return;
  const link=document.createElement("a");
  link.className=card.className+" ve-restaurant-folder";
  link.href=sectionUrl(section,title);
  link.setAttribute("aria-label","Open "+title);
  link.innerHTML=card.innerHTML+'<span class="ve-folder-open">Open folder →</span>';
  card.replaceWith(link);
 });
}else{
 const overview=document.querySelector("#overview");
 if(overview&&!document.getElementById("veBusinessFolders")){
  const nav=document.createElement("nav");
  nav.id="veBusinessFolders";
  nav.className="ve-business-folders";
  nav.setAttribute("aria-label","Business folders");
  nav.innerHTML=folders.map(f=>'<a class="ve-business-folder" data-section="'+f.section+'" href="'+sectionUrl(f.section)+'"><span class="ve-folder-icon" aria-hidden="true">'+f.icon+'</span><strong>'+f.title+'</strong><p>'+f.description+'</p><span class="ve-folder-open">Open folder →</span></a>').join("");
  overview.prepend(nav);
 }
}
})();