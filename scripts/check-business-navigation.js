const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { chromium, webkit } = require("playwright");
const root = path.resolve(__dirname, "..");
const businesses = [
"Construction & Property","Restaurants, Food & Hospitality","Transportation & Automotive","Retail & Shopping","Agriculture & Farming","Manufacturing & Industrial","Banking, Finance & Insurance","Healthcare & Medical","Beauty, Personal Care & Wellness","Education & Training","Technology & Digital Businesses","Media, Marketing & Entertainment","Professional & Consulting Services","Cleaning, Maintenance & Home Services","Travel, Tourism & Recreation","Sports & Fitness","Energy, Utilities & Natural Resources","Events, Weddings & Creative Services","Personal, Family & Community Services","Wholesale, Distribution & Trading","Other Specialized Businesses","Taxi & Rideshare","Construction Demo House","Transportation & Taxi Business"
];
const businessId = n => n==="Construction Demo House"||n==="Transportation & Taxi Business"?"core:"+n:"industry:"+n;
const mime={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".png":"image/png",".jpg":"image/jpeg",".svg":"image/svg+xml"};
async function main(){
 const server=http.createServer((req,res)=>{
  const pathname=decodeURIComponent(new URL(req.url,"http://127.0.0.1").pathname);
  const file=path.resolve(root,"."+pathname);
  if(!file.startsWith(root+path.sep)&&file!==root){res.writeHead(403).end("Forbidden");return;}
  fs.readFile(pathname.endsWith("/")?path.join(file,"index.html"):file,(err,data)=>{
   if(err){res.writeHead(404).end("Not found");return;}
   res.writeHead(200,{"content-type":mime[path.extname(file)]||"application/octet-stream"});res.end(data);
  });
 });
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 const base="http://127.0.0.1:"+server.address().port;
 const browser=await chromium.launch({headless:true});
 try{
  const context=await browser.newContext();
  await context.addInitScript(owned=>{
   localStorage.setItem("virtualEarthChallengeProgressV1",JSON.stringify({ownedBusinesses:owned,coins:100000,bankCoins:100000}));
   localStorage.setItem("virtualEarthBusinessAccountsV1",JSON.stringify({accounts:{}}));
  },businesses.map(businessId).concat("core:Restaurant Business"));
  const page=await context.newPage();
  await page.route("https://**/*",route=>route.abort());
  for(const name of businesses){
   await page.goto(base+"/industry-business.html?business="+encodeURIComponent(name),{waitUntil:"domcontentloaded"});
   assert((await page.locator("#businessTitle").textContent()).includes(name),name+": dashboard did not load");
   assert.equal(await page.locator("#overview").isVisible(),true,name+": overview hidden");
   if(name===businesses[0]){
    await page.locator('.tab[data-tab="orders"]').click();
    assert(new URL(page.url()).pathname.endsWith("/industry-business.html"),"Work tab unexpectedly navigated");
    assert.equal(await page.locator("#orders").isVisible(),true,"Work tab failed");
    await page.locator('.tab[data-tab="overview"]').click();
    assert.equal(await page.locator("#overview").isVisible(),true,"Overview tab failed");
   }
   const dashboardUrl=page.url();
   await page.locator("#overview .two .panel").nth(1).click({position:{x:20,y:20}});
   assert.equal(page.url(),dashboardUrl,name+": informational panel should not act like a folder");
   const insightsFolder=page.locator("#veBusinessFolders [data-section='insights']");
   assert.equal(await insightsFolder.count(),1,name+": Business Insights folder missing");
   await insightsFolder.click();
   await page.waitForURL(/business-section\.html/);
   assert.equal(new URL(page.url()).searchParams.get("section"),"insights",name+": insights folder opened wrong section");
   assert.equal(await page.locator("#heading").textContent(),"Business Insights",name+": insights detail failed");
   await page.goBack();
   await page.waitForURL(/industry-business\.html/);
   assert.equal(await page.locator("#businessTitle").isVisible(),true,name+": return from insights failed");
   await page.locator("#veBusinessFolders [data-section='assets']").click();
   await page.waitForURL(/business-section\.html/);
   assert.equal(new URL(page.url()).searchParams.get("section"),"assets",name+": Assets & Resources folder opened wrong section");
   assert.equal(await page.locator("#heading").textContent(),"Assets & Resources",name+": asset detail failed");
   await page.goBack();
   await page.waitForURL(/industry-business\.html/);
   assert.equal(await page.locator("#businessTitle").isVisible(),true,name+": return from assets failed");
  }
  await page.goto(base+"/restaurant-business.html",{waitUntil:"domcontentloaded"});
  await page.locator("#overview .grid .item").first().click({position:{x:20,y:20}});
  await page.waitForURL(/business-section\.html/);
  assert.equal(new URL(page.url()).searchParams.get("business"),"Restaurant Business");
  assert.equal(await page.locator("#heading").textContent(),"Customer service");
  assert.equal(await page.locator(".subfolder").count(),4,"Restaurant folder should show four nested folders");
  await page.locator(".subfolder").first().click();
  await page.waitForURL(/business-section\.html.*item=/);
  assert.equal(await page.locator("#heading").textContent(),"Incoming customer orders");
  await page.goBack();await page.waitForURL(/business-section\.html/);
  await page.goBack();await page.waitForURL(/restaurant-business\.html/);
  assert.equal(await page.locator("h1").first().textContent(),"Restaurant Business");
  // Reproduce the user's actual route: Business & Commerce -> business dashboard -> browser Back.
  await page.goto(base+"/category.html?category=work&subcategory=business",{waitUntil:"domcontentloaded"});
  await page.getByRole("link",{name:/Construction & Property/}).click();
  await page.waitForURL(/industry-business\.html/);
  assert.equal(new URL(page.url()).searchParams.get("business"),"Construction & Property");
  await page.goBack();
  await page.waitForURL(/category\.html/);
  assert.equal(new URL(page.url()).searchParams.get("subcategory"),"business","Browser Back did not return to Business & Commerce");
  await page.goForward();
  await page.waitForURL(/industry-business\.html/);
  assert.equal(await page.locator("#businessTitle").isVisible(),true,"Browser Forward did not restore the business dashboard");
  console.log("PASS: "+businesses.length+" industry dashboards, explicit Business Insights and Assets folders, informational panels remain non-clickable, dashboard tabs, Restaurant nested folders, and browser Back navigation.");
  await context.close();

  // WebKit is used as an additional Safari-engine check for the reported Back-button problem.
  const safariEngine=await webkit.launch({headless:true});
  try{
   const safariContext=await safariEngine.newContext();
   await safariContext.addInitScript(owned=>{
    localStorage.setItem("virtualEarthChallengeProgressV1",JSON.stringify({ownedBusinesses:owned,coins:100000,bankCoins:100000}));
    localStorage.setItem("virtualEarthBusinessAccountsV1",JSON.stringify({accounts:{}}));
   },businesses.map(businessId).concat("core:Restaurant Business"));
   const safariPage=await safariContext.newPage();
   await safariPage.route("https://**/*",route=>route.abort());
   await safariPage.goto(base+"/category.html?category=work&subcategory=business",{waitUntil:"domcontentloaded"});
   await safariPage.getByRole("link",{name:/Construction & Property/}).click();
   await safariPage.waitForURL(/industry-business\.html/);
   await safariPage.locator("#overview .two .panel").nth(1).click({position:{x:20,y:20}});
   await safariPage.waitForURL(/business-section\.html/);
   await safariPage.goBack();
   await safariPage.waitForURL(/industry-business\.html/);
   assert.equal(await safariPage.locator("#businessTitle").isVisible(),true,"WebKit Back from folder failed");
   await safariPage.goBack();
   await safariPage.waitForURL(/category\.html/);
   assert.equal(new URL(safariPage.url()).searchParams.get("subcategory"),"business","WebKit Back to Business & Commerce failed");
   await safariContext.close();
  }finally{await safariEngine.close();}
  console.log("PASS: "+businesses.length+" industry dashboards, explicit folder navigation, Restaurant nested folders, Chromium history, and WebKit/Safari-engine Back navigation.");
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
