const $ = selector => document.querySelector(selector)
const ref = $("#ref"), input = $("#answer"), output = $("#report")

function add(parent, tag, text = "", className = "") {
  const el = document.createElement(tag)
  el.textContent = text
  el.className = className
  parent.append(el)
  return el
}

function questions(items) {
  $("#questions").replaceChildren()
  $("#reply").replaceChildren()
  for (const [question, answer] of items) {
    const button = add($("#questions"), "button", question)
    button.onclick = () => {
      for (const b of $("#questions").children)
        b.setAttribute("aria-pressed", String(b === button))
      $("#reply").textContent = answer
    }
  }
}

function resetReport() {
  output.textContent = "Check the answer to see evidence for each claim."
  questions([
    ["What should I paste?", "Use short policy sentences and the customer-facing answer. Separate independent claims with periods."],
    ["Which facts are required?", "Open Required facts and select only the terms the customer needs for this question."],
    ["How can I test a contradiction?", "Try Deadline, then change 60 days to 30 days and check again."]
  ])
}

function required() {
  return Array.from(document.querySelectorAll("#facts input:checked"), e => e.value)
}

function updateTitle() {
  $("#requiredTitle").textContent = "Required facts · " + required().length + " selected"
}

function buildFacts(example = false) {
  $("#facts").replaceChildren()
  for (const fact of new Set(claims(ref.value))) {
    const label = add($("#facts"), "label")
    const box = add(label, "input")
    box.type = "checkbox"
    box.value = fact
    box.checked = example && fact === "A receipt is required"
    box.onchange = () => { updateTitle(); resetReport() }
    label.append(" " + fact)
  }
  updateTitle()
}

function download(data) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], {type:"application/json"}))
  const link = document.createElement("a")
  link.href = url
  link.download = "policy-review.json"
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function render() {
  resetReport()
  if (!claims(ref.value).length || !claims(input.value).length) {
    output.textContent = "Enter a reference policy and an answer first."
    return
  }
  const report = audit(ref.value, input.value, required())
  const {results, coverage} = report
  const issues = results.filter(r => r.verdict !== "supported")
  const gaps = coverage.filter(c => c.status !== "covered")
  output.replaceChildren()
  const row = add(output, "div", "", "row")
  add(row, "h2", "Claim review")
  add(row, "button", "Export JSON ↓").onclick = () => download(report)
  add(output, "p", (results.length - issues.length) + " of " + results.length +
    " supported · " + issues.length + " to review")
  for (const [index, r] of results.entries()) {
    const article = add(output, "article")
    article.style.setProperty("--delay", Math.min(400, 70 + index * 85) + "ms")
    add(article, "b", r.verdict, r.verdict)
    add(article, "strong", r.claim)
    add(article, "p", r.reason.charAt(0).toUpperCase() + r.reason.slice(1))
    for (const quote of r.evidence) add(article, "blockquote", "“" + quote + "”")
  }
  if (coverage.length) {
    add(output, "h3", "Required facts")
    for (const c of coverage) {
      const line = add(output, "p")
      add(line, "b", c.status, c.status)
      line.append(c.fact)
    }
  }
  const conflict = results.find(r => r.verdict === "contradicted")
  const fallback = issues[0]
  questions([
    ["What should I review first?", conflict ?
      "Check “" + conflict.claim + "” against “" + conflict.evidence[0] + "”. Resolve the conflict before sending." :
      fallback ? "Review “" + fallback.claim + "”. " + fallback.reason + "." :
      "All claims matched. Check whether any important conditions were left out."],
    ["Which facts might be missing?", !coverage.length ? "Select required facts and check again." :
      gaps.length ? "Verify these policy terms in the answer — " + gaps.map(c => c.fact).join(". ") :
      "All selected facts have a supporting match."],
    ["What wording can I reuse?", [...new Set(results.filter(r => r.verdict === "supported")
      .flatMap(r => r.evidence))].join(". ") || "No verified claims yet. Start with an applicable policy sentence."],
    ["Can this checker be wrong?", "Yes. It checks wording and selected patterns. It can miss synonyms or misunderstand conditions. A missing match is a prompt for human review."]
  ])
}

function deselect() {
  for (const b of $("nav").querySelectorAll("button")) b.setAttribute("aria-pressed","false")
}
for (const [name, answer] of Object.entries(examples)) {
  const button = add($("nav"), "button", name)
  button.onclick = () => {
    deselect()
    button.setAttribute("aria-pressed","true")
    ref.value = policy
    input.value = answer
    buildFacts(true)
    render()
  }
  if (name === "Mixed") button.click()
}
ref.oninput = () => { deselect(); buildFacts(); resetReport() }
input.oninput = () => { deselect(); resetReport() }
$("#run").onclick = () => {
  output.classList.remove("fresh")
  render()
  const bounds = output.getBoundingClientRect()
  output.classList.add("fresh")
  if (bounds.top < 0 || bounds.top > innerHeight * .45) {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches
    output.scrollIntoView({block:"start", behavior: reduced ? "auto" : "smooth"})
  }
}
$("#clear").onclick = () => {
  ref.value = input.value = ""
  ref.oninput()
  ref.focus()
}
