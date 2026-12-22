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
