# Grounded or not?

[Try the browser demo](https://saibalaji-2003.github.io/grounded-or-not/) or open index.html locally. Everything runs on your device.

With Node.js 18 or newer, run all seven examples with one command.

```sh
node checker.js
```

Run tests with `node --test`. No packages or API keys are needed. To check your own answer, pass the reference first.

```sh
node checker.js "A receipt is required. Shipping fees are not refundable." "A receipt is required and shipping fees are refundable. Refunds arrive in 24 hours."
```

| Claim | Verdict | Why |
| --- | --- | --- |
| A receipt is required | Supported | Matches the policy |
| shipping fees are refundable | Contradicted | The policy says shipping fees are not refundable |
| Refunds arrive in 24 hours | Unsupported | The policy gives no refund timeline |

## How it works

The demo and CLI call the same function, `check(reference, answer)`. It splits sentences and some joined clauses, then normalizes capitalization, articles, common contractions and permission wording. It compares whole clauses in order so dropping “unopened” from a return policy loses support.

A matching clause gives support. A difference in negation or the stated numeric deadline with otherwise matching wording signals a conflict. If both appear in the reference, the result is unclear. Each result includes the original claim, verdict, reason and any matching policy excerpts.

## What I would change

“Keep your proof of purchase” may be relevant to “A receipt is required” but the checker misses that connection. It also struggles with lists, abbreviations and conditions across sentences. Two different deadlines can be compatible when one is a stricter promise. Treat conflicts as review flags.

I would start with a labeled set of paraphrases and near misses, then test whether adding domain synonyms improves coverage without accepting answers that omit conditions.

## Reviewing an answer

1. Choose **Mixed** to see the difference between a contradiction and a claim with no evidence. **Conditions** shows why omitting “unopened” matters.
2. Open **Required facts** and select the policy clauses the customer needs. The sample cases preselect the receipt requirement. Editing the policy clears that selection.
3. Check claims, then use **Questions to ask** for a review prompt based on the results. These are local templates. They make no model calls.
4. Export JSON to retain the verdicts, quoted evidence and coverage report. Exports can include customer text. Keep them private.

For programmatic use the third argument to audit is an array of clauses selected from the policy.

~~~js
const { audit, claims, policy, examples } = require("./checker")
const required = claims(policy)
console.log(audit(policy, examples.Mixed, required))
~~~

Coverage is separate from claim correctness. A reply can be accurate but incomplete. An unverified fact may be missing or phrased differently. If an answer contains both a correct and incorrect version of a fact, review both claim verdicts.

## Design and evaluation

The checker compares each answer clause with each reference clause. This keeps evidence traceable and works best for short policies. It avoids splitting common conditional sentences and checks a small set of return phrases, negations, fees, percentages and return windows. It does not convert currencies or time units. A receipt and proof of purchase are deliberately distinct because a merchant might accept other documents.

The tests include changes to a single condition, number, currency or negation. They are regression tests, not an estimate of accuracy on unseen support conversations. The first improvement I would measure is how often the checker incorrectly supports answers with dropped conditions.

## Offline copy

Run `node offline.js > grounded.html` to bundle the interface and checker into a single file. Open it in a browser without a server or network connection. Motion follows your device’s reduced motion preference.
