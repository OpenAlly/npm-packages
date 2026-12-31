---
"@openally/timestore": patch
---

Remove identifiers that expire together so they cannot trigger duplicate expiry events. Forward each expiry to the configured event emitter.
