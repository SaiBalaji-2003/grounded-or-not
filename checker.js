const policy = "You may return unopened items within 30 days. A receipt is required. Shipping fees are not refundable."

const examples = {
  Supported: "You can return unopened items within 30 days. A receipt is required.",
  Unsupported: "We provide a prepaid return label.",
  Mixed: "A receipt is required and shipping fees are refundable. Refunds arrive in 24 hours.",
  Deadline: "You may return unopened items within 60 days.",
  Conditions: "You can return items within 30 days. You need a receipt.",
  Paraphrase: "You have 30 days to return unopened items. Shipping charges are non-refundable.",
  Unrelated: "The store opens at noon."
}

function claims(text) {
  // Split conjunctions only when the right side looks like another clause.
  // Preserve decimal points without requiring regex lookbehind on older browsers.
  const separated = text.replace(/\./g, (dot, i) =>
    /\d/.test(text[i-1]) && /\d/.test(text[i+1]) ? dot : "\n")
  const joined = /,?\s+(?:but|and)\s+(?=(?:[\w’'-]+\s+){0,4}(?:is|are|can|may|will|must|includes?|takes?|costs?|arrives?|provides?)\b)/i
  const scoped = /\b(if|unless|except|only|when|provided|subject to|either|or)\b/i
  return separated.split(/[!?;\n]+/)
    .flatMap(line => scoped.test(line) ? [line] : line.split(joined))
    .map(s => s.trim().replace(/^[-*•]\s+/, "")).filter(Boolean)
}

function normalize(text) {
  return text.toLowerCase()
    .replace(/\b(is|are|do|does)n['’]t\b/g, "$1 not")
    .replace(/\b(?:cannot|can['’]t)\b/g, "can not")
    .replace(/\byou may\b/g, "you can")
    .replace(/\bshipping charges\b/g, "shipping fees")
    .replace(/\bnon[- ]?refundable\b/g, "not refundable")
    .replace(/\b(thirty|sixty|seven|fourteen)\b/g, n =>
      ({thirty:30, sixty:60, seven:7, fourteen:14})[n])
    .replace(/^you have (\d+ days?) to return (.+)$/, "you can return $2 within $1")
    .replace(/^you (?:need|must provide) (?:a )?receipt$/, "receipt is required")
    .replace(/\b(?:a|an|the)\b/g, " ")
    .replace(/[,":“”]/g, " ").replace(/\s+/g, " ").trim()
}

function compare(claim, source) {
  if (!claim || !source) return
  if (claim === source) return "supported"

  // Only infer a conflict when the remaining wording matches in order.
  if (/\b(if|unless|except|only if|or)\b/.test(claim + " " + source)) return
  const positive = s => s.replace(/\bnot /g, "")
  if (positive(claim) === positive(source))
    return "opposite wording"

  // A price or return window is a policy term. Different delivery
  // estimates alone do not prove a logical contradiction.
  const term = /(?:[$€£₹]\s?\d+(?:\.\d+)?|\b\d+(?:\.\d+)?%|\b\d+(?= (?:days?|hours?|weeks?)\b))/
  const value = claim.match(term)?.[0]
  const original = source.match(term)?.[0]
  if (!value || !original || value === original) return
  if (claim.replace(term, "#") !== source.replace(term, "#")) return
  if (/^\d+$/.test(value) && !/\b(return|returns|window|deadline)\b/.test(source)) return
  if (/\b(up to|at least|minimum|maximum|under|over|not)\b/.test(source)) return
  const unit = token => token.match(/[€£₹$%]/)?.[0] || "time"
  if (unit(value) !== unit(original)) return
  return 'policy states ' + original + ' instead of ' + value
}

function check(reference, answer) {
  const sources = claims(reference).map(text => ({text, key: normalize(text)}))
  return claims(answer).map(claim => {
    const key = normalize(claim)
    const matches = sources.map(s => ({evidence: s.text, reason: compare(key, s.key)}))
      .filter(m => m.reason)
    const exact = matches.find(m => m.reason === "supported")
    const conflict = matches.find(m => m.reason !== "supported")
    if (exact && conflict)
      return {claim, verdict: "unclear", evidence: [exact.evidence, conflict.evidence], reason: "inconsistent reference"}
    if (exact)
      return {claim, verdict: "supported", evidence: [exact.evidence], reason: "matching wording"}
    if (conflict)
      return {claim, verdict: "contradicted", evidence: [conflict.evidence], reason: conflict.reason}
    const restricted = key && sources.find(s =>
      s.key.startsWith(key + " if ") || s.key.startsWith(key + " only ") ||
      s.key.startsWith(key + " unless ") || s.key.startsWith(key + " except ") ||
      s.key.replace(/\b(unopened|unused|eligible) /, "") === key)
    if (restricted)
      return {claim, verdict: "unsupported", evidence: [restricted.text], reason: "a policy restriction is missing"}
    return {claim, verdict: "unsupported", evidence: [], reason: "no matching policy clause found"}
  })
}

// Required facts are selected by the reviewer, never inferred from relevance.
function audit(reference, answer, required = []) {
  const results = check(reference, answer)
  const coverage = required.map(fact => {
    const key = normalize(fact)
    const supported = results.some(r => r.verdict === "supported" &&
      r.evidence.some(e => normalize(e) === key))
    const disputed = results.some(r => r.verdict === "contradicted" &&
      r.evidence.some(e => normalize(e) === key))
    return {fact, status: supported ? "covered" : disputed ? "contradicted" : "unverified"}
  })
  return {results, coverage}
}

if (typeof module !== "undefined") {
  module.exports = {check, examples, policy, audit, claims}
  if (require.main === module) {
    const args = process.argv.slice(2)
    if (!args.length) {
      for (const [name, answer] of Object.entries(examples))
        console.log(name, check(policy, answer))
    } else if (args.length === 2) {
      console.log(JSON.stringify(check(...args), null, 2))
    } else {
      console.error('Usage: node checker.js "reference" "answer"')
      process.exitCode = 1
    }
  }
}
