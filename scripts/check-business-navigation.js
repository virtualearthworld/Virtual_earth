const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { chromium, webkit } = require("playwright");
const root = path.resolve(__dirname, "..");
const businesses = [
"Construction & Property","Restaurants, Food & Hospitality","Transportation & Automotive","Retail & Shopping","Agriculture & Farming","Manufacturing & Industrial","Banking, Finance & Insurance","Healthcare & Medical","Beauty, Personal Care & Wellness","Education & Training","Technology & Digital Businesses","Media, Marketing & Entertainment","Professional & Consulting Services","Cleaning, Maintenance & Home Services","Travel, Tourism & Recreation","Sports & Fitness","Energy, Utilities & Natural Resources","Events, Weddings & Creative Services","Personal, Family & Community Services","Wholesale, Distribution & Trading","Other Specialized Businesses","Garbage Dumping","Taxi & Rideshare","Construction Demo House","Transportation & Taxi Business"
];
const businessId = n => n==="Construction Demo House"||n==="Transportation & Taxi Business"?"core:"+n:"industry:"+n;
const mime={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".png":"image/png",".jpg":"image/jpeg",".svg":"image/svg+xml"};
async function seed(context){
 await context.addInitScript(owned=>{
  localStorage.setItem("virtualEarthChallengeProgressV1",JSON.stringify({ownedBusinesses:owned,coins:100000,bankCoins:100000}));
  localStorage.setItem("virtualEarthBusinessAccountsV1",JSON.stringify({accounts:{}}));
 },businesses.map(businessId).concat("core:Restaurant Business"));
}
async function openAndCheckSections(page,name){
 await page.goto("http://127.0.0.1:"+page.context()._options?.baseURL+"/industry-business.html");
}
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
  const context=await browser.newContext();await seed(context);
  const page=await context.newPage();await page.route("https://**/*",route=>route.abort());
  for(const name of businesses){
   await page.goto(base+"/industry-business.html?business="+encodeURIComponent(name),{waitUntil:"domcontentloaded"});
   assert((await page.locator("#businessTitle").textContent()).includes(name),name+": dashboard did not load");
   assert.equal(await page.locator("#overview").isVisible(),true,name+": overview hidden");
   assert.equal(await page.locator("#overview .two .panel").count(),2,name+": briefing/insights layout changed");
   assert.equal(await page.locator('a.tab[data-tab="finance"]').count(),1,name+": Finance link missing");
   if(name==="Construction & Property"||name==="Garbage Dumping"){
    await page.locator('a.tab[data-tab="orders"]').click();
    await page.waitForURL(/business-section\.html.*section=work/);
    assert.equal(await page.locator("#heading").textContent(),"Work & Orders",name+": Work folder failed");
    await page.locator('#sectionNav a[href*="section=inbox"]').click();
    await page.waitForURL(/section=inbox/);
    assert.equal(await page.locator("#heading").textContent(),"Inbox",name+": Inbox folder failed");
    await page.goBack();await page.waitForURL(/section=work/);
    await page.goBack();await page.waitForURL(/industry-business\.html/);
   }
   await page.locator('a.tab[data-ve-assets="1"]').click();
   await page.waitForURL(/business-section\.html.*section=assets/);
   assert.equal(await page.locator("#heading").textContent(),"Assets & Resources",name+": Assets detail page failed");
   await page.goBack();await page.waitForURL(/industry-business\.html/);
  }
  await page.goto(base+"/restaurant-business.html",{waitUntil:"domcontentloaded"});
  assert.equal(await page.locator("#overview .grid .item").count(),3,"Restaurant overview cards changed");
  assert.equal(await page.locator("#veBusinessFolders").count(),0,"Duplicate restaurant folder grid was added");
  await page.locator('a.tab[data-view="orders"]').click();
  await page.waitForURL(/business-section\.html.*section=work/);
  assert.equal(await page.locator("#heading").textContent(),"Work & Orders","Restaurant Customer Orders folder failed");
  await page.goBack();await page.waitForURL(/restaurant-business\.html/);
  await page.goto(base+"/category.html?category=work&subcategory=business",{waitUntil:"domcontentloaded"});
  await page.getByRole("link",{name:/Construction & Property/}).click();
  await page.waitForURL(/industry-business\.html/);
  await page.locator('a.tab[data-tab="orders"]').click();
  await page.waitForURL(/business-section\.html.*section=work/);
  await page.goBack();await page.waitForURL(/industry-business\.html/);
  await page.goBack();await page.waitForURL(/category\.html/);
  assert.equal(new URL(page.url()).searchParams.get("subcategory"),"business","Back did not return to Business & Commerce");
  await page.goForward();await page.waitForURL(/industry-business\.html/);
  console.log("PASS: "+businesses.length+" industry businesses, direct detail-page navigation, asset folders, restaurant links and browser history.");
  await context.close();
  const safari=await webkit.launch({headless:true});
  try{
   const safariContext=await safari.newContext();await seed(safariContext);
   const safariPage=await safariContext.newPage();await safariPage.route("https://**/*",route=>route.abort());
   await safariPage.goto(base+"/category.html?category=work&subcategory=business",{waitUntil:"domcontentloaded"});
   await safariPage.getByRole("link",{name:/Construction & Property/}).click();
   await safariPage.waitForURL(/industry-business\.html/);
   await safariPage.locator('a.tab[data-tab="orders"]').click();
   await safariPage.waitForURL(/business-section\.html.*section=work/);
   await safariPage.goBack();await safariPage.waitForURL(/industry-business\.html/);
   await safariPage.goBack();await safariPage.waitForURL(/category\.html/);
   assert.equal(new URL(safariPage.url()).searchParams.get("subcategory"),"business","Safari Back did not return to Business & Commerce");
   await safariContext.close();
  }finally{await safari.close();}
  console.log("PASS: Safari business section links and browser Back navigation.");
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
