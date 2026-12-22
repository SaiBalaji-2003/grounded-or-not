// Usage: node offline.js > grounded.html
const fs = require("node:fs")
const read = name => fs.readFileSync(__dirname + "/" + name, "utf8")
const html = read("index.html")
  .replace(/<link rel="stylesheet" href="style.css[^"]*">/, () => "<style>" + read("style.css") + "</style>")
  .replace(/<script src="([\w.]+)[^"]*"><\/script>/g, (_, file) => "<script>" + read(file) + "</script>")
process.stdout.write(html)
