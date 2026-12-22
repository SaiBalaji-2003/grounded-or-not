# Grounded or not?

[Try the browser demo](https://saibalaji-2003.github.io/grounded-or-not/) or open index.html locally. Everything runs on your device.

With Node.js 18 or newer, run all five examples with one command.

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
