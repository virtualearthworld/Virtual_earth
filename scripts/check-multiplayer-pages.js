const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.resolve(__dirname, "..");
const pages = fs.readdirSync(root).filter(name => name.endsWith(".html"));
const failures = [];
for (const name of pages) {
  const html = fs.readFileSync(path.join(root, name), "utf8");
  if (!html.includes('src="multiplayer-config.js"')) failures.push(name + ": missing multiplayer-config.js");
  if (!html.includes('src="multiplayer-client.js"')) failures.push(name + ": missing multiplayer-client.js");
  if ((html.match(/src="multiplayer-client\.js"/g) || []).length !== 1) failures.push(name + ": expected exactly one multiplayer client include");
}
for (const name of ["multiplayer-client.js", "multiplayer-config.js"]) {
  try { new vm.Script(fs.readFileSync(path.join(root, name), "utf8"), { filename: name }); }
  catch (error) { failures.push(name + ": " + error.message); }
}
const world = fs.readFileSync(path.join(root, "multiplayer-world.html"), "utf8");
for (const match of world.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)) {
  if (match[1].trim()) {
    try { new vm.Script(match[1], { filename: "multiplayer-world.html inline script" }); }
    catch (error) { failures.push("multiplayer-world.html inline script: " + error.message); }
  }
}
const schema = fs.readFileSync(path.join(root, "supabase", "schema.sql"), "utf8");
for (const table of ["player_profiles", "player_saves", "world_presence", "world_businesses", "world_messages"]) {
  if (!schema.includes("public." + table)) failures.push("schema missing " + table);
}
if (failures.length) {
  console.error("Virtual Earth multiplayer checks FAILED:");
  failures.forEach(item => console.error(" - " + item));
  process.exit(1);
}
console.log("Virtual Earth multiplayer checks passed.");
console.log("Checked " + pages.length + " HTML pages, multiplayer JavaScript syntax, shared-world inline script and 5 backend tables.");
