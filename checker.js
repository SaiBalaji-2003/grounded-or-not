const policy = "You may return unopened items within 30 days. A receipt is required. Shipping fees are not refundable."

const examples = {
  Supported: "You can return unopened items within 30 days. A receipt is required.",
  Unsupported: "We provide a prepaid return label.",
  Mixed: "A receipt is required and shipping fees are refundable. Refunds arrive in 24 hours.",
  Deadline: "You may return unopened items within 60 days.",
  Unrelated: "The store opens at noon."
}

function claims(text) {
  // Split conjunctions only when the right side looks like another clause.
  return text.split(/(?<!\d)\.|\.(?!\d)|[!?;\n]+|,?\s+(?:but|and)\s+(?=[^.!?;\n]*?\b(?:is|are|can|may|will|must|includes?|takes?|costs?)\b)/i)
    .map(s => s.trim().replace(/^[-*•]\s+/, "")).filter(Boolean)
}

function normalize(text) {
  return text.toLowerCase()
    .replace(/\b(is|are|do|does)n['’]t\b/g, "$1 not")
    .replace(/\b(?:cannot|can['’]t)\b/g, "can not")
    .replace(/\bmay(?! not\b)/g, "can")
    .replace(/\b(?:a|an|the)\b/g, " ")
    .replace(/[,":“”]/g, " ").replace(/\s+/g, " ").trim()
}

function compare(claim, source) {
  if (!claim || !source) return
  if (claim === source) return "supported"

  // Only infer a conflict when the remaining wording matches in order.
  const positive = s => s.replace(/\bnot /g, "")
  if (positive(claim) === positive(source))
    return "opposite wording"

  const deadline = /\bwithin \d+(?:\.\d+)? (?:days?|hours?|weeks?)\b/
  if (deadline.test(claim) && deadline.test(source) &&
      claim.replace(/(\bwithin )\d+(?:\.\d+)?/, "$1#") ===
      source.replace(/(\bwithin )\d+(?:\.\d+)?/, "$1#"))
    return "different stated deadline"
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
    return {claim, verdict: "unsupported", evidence: [], reason: "no matching policy clause found"}
  })
}

if (typeof module !== "undefined") {
  module.exports = {check, examples, policy}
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
