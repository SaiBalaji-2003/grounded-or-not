const test = require("node:test")
const assert = require("node:assert/strict")
const {check, policy, examples} = require("./checker")

const expected = {
  Supported: ["supported", "supported"],
  Unsupported: ["unsupported"],
  Mixed: ["supported", "contradicted", "unsupported"],
  Deadline: ["contradicted"],
  Unrelated: ["unsupported"]
}
for (const [name, verdicts] of Object.entries(expected)) {
  test(name, () => {
    const results = check(policy, examples[name])
    assert.deepEqual(results.map(r => r.verdict), verdicts)
    for (const r of results)
      for (const quote of r.evidence) assert.ok(policy.includes(quote))
  })
}

test("quotes the conflicting policy and preserves the answer clause", () => {
  const result = check(policy, examples.Mixed)[1]
  assert.equal(result.claim, "shipping fees are refundable")
  assert.deepEqual(result.evidence, ["Shipping fees are not refundable"])
})

test("dropping a restriction loses support", () => {
  assert.equal(check(policy, "You can return items within 30 days.")[0].verdict, "unsupported")
})

test("handles empty input and inconsistent sources", () => {
  assert.deepEqual(check(policy, ""), [])
  assert.equal(check("", "Delivery is free.")[0].verdict, "unsupported")
  assert.equal(check("Delivery is free. Delivery isn't free.", "Delivery is free.")[0].verdict, "unclear")
})

const {audit, claims} = require("./checker")
for (const [reference, answer, expected] of [
  ["Delivery costs $4.99.", "Delivery costs $9.99.", "contradicted"],
  ["Delivery costs $5.", "Delivery costs €5.", "unsupported"],
  ["The fee is 12%.", "The fee is 15%.", "contradicted"],
  ["Delivery is free only for members.", "Delivery is free.", "unsupported"],
  ["Delivery is free if you register.", "Delivery is free.", "unsupported"],
  ["Delivery takes 5 days.", "Delivery takes 3 days.", "unsupported"],
  ["Delivery takes 5 days.", "Delivery takes 5 hours.", "unsupported"],
  [policy, "You have thirty days to return unopened items.", "supported"],
  [policy, "You can't return unopened items within 30 days.", "contradicted"],
  [policy, "Proof of purchase is required.", "unsupported"],
  [policy, "You need a receipt.", "supported"],
  [policy, "Shipping charges are non-refundable.", "supported"],
  [policy, "Shipping fees are refundable if damaged.", "unsupported"]
]) {
  test(answer + " / " + reference.slice(0,22), () => {
    assert.equal(check(reference, answer)[0].verdict, expected)
  })
}

test("selected facts distinguish omission from contradiction", () => {
  const report = audit(policy, examples.Mixed, claims(policy))
  assert.deepEqual(report.coverage.map(c => c.status), ["unverified", "covered", "contradicted"])
  assert.deepEqual(audit(policy, examples.Mixed).coverage, [])
})

test("restrictions include the original evidence", () => {
  const report = check(policy, examples.Conditions)
  assert.deepEqual(report[0].evidence, [claims(policy)[0]])
  assert.deepEqual(report.map(r => r.verdict), ["unsupported","supported"])
  assert.deepEqual(check(policy, examples.Paraphrase).map(r => r.verdict), ["supported","supported"])
})

test("a shared condition must not become an unconditional promise", () => {
  const conditional = "If you register, delivery is free and returns are free."
  assert.equal(check(conditional, "Returns are free.")[0].verdict, "unsupported")
  assert.equal(claims(conditional).length, 1)
})

test("a month is not a permission verb", () => {
  assert.equal(check("Sale ends May 5.", "Sale ends can 5.")[0].verdict, "unsupported")
})
