# Safety

Siaga is a contest prototype and decision-support demo. It is **not** an official system and is not affiliated with any government agency. In an emergency call 999 and follow instructions from the authorities. All data in this repository is synthetic.

## Design choices that limit harm
| Risk | What Siaga does |
|---|---|
| The small on-device model under-rates a life-threatening report | Deterministic rules set an urgency **floor**; the model can raise urgency by at most one level and can never lower it below the floor |
| The model invents needs or facts | Every claim needs a verbatim evidence sentence; model-only flags are shown dashed with "?" and more than three are discarded |
| Personal data reaches a cloud service | PII becomes tokens on the device; leakCheck blocks any send with a finding; the user must approve; no cloud fallback for anything that may contain PII |
| Over-trusting the situation report | The report says it is decision support, is not an official instruction, and is generated only from sanitised text |
| Adversarial text in a report (prompt injection) | Output is validated against a strict schema and the urgency floor still applies; the model could still mis-extract adversarial text |
| Misuse on real data | The UI states "Prototype, not an official system"; documentation says to use fictional data only |

## Human in the loop
Siaga ranks and summarises. People decide and act. Every card shows the original evidence sentence so a coordinator can check the model against the report.

## Not designed for
Real emergency dispatch, medical decisions, or processing real victim data. See [PRIVACY.md](PRIVACY.md) and the known limitations in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#known-limitations).
