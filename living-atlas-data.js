/* Virtual Earth · Living Atlas data pack · Release 1 */
window.VELivingAtlasData = Object.freeze({
  hubs: [
    { id:"toronto", name:"Toronto", country:"Canada", role:"Home Hub", lat:43.6532, lon:-79.3832, discovered:true },
    { id:"djibouti", name:"Djibouti", country:"Djibouti", role:"Port Gateway", lat:11.5886, lon:43.1456, discovered:true },
    { id:"jimma", name:"Jimma", country:"Ethiopia", role:"Coffee Origin", lat:7.6667, lon:36.8333, discovered:false, resource:"coffee" }
  ],
  economy: {
    pilotSacks:20, purchasePrice:30, transportCost:180, employeeWage:60,
    restaurantSacks:12, restaurantPrice:70,
    baseStamina:10, baseCalories:20, carefulHandlingStamina:2, wrongGuessStamina:3
  },
  market: { initialPrice:52, priceStep:1, minimumPrice:24, recoveryDays:7, repeatDays:1 },
  route: { transitMs:5000, maximumLoss:5 },
  events: [
    { title:"Heavy rain", safe:"Use the covered cargo plan", risk:"Take the faster uncovered road", riskLoss:2 },
    { title:"Port paperwork delay", safe:"Wait for verified clearance", risk:"Use the quick processing lane", riskLoss:1 },
    { title:"Damaged packaging", safe:"Repack before dispatch", risk:"Ship with basic wrapping", riskLoss:2 }
  ]
});