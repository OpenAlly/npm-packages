---
"@openally/result": patch
---

Defer formatting Err stack traces until read, preallocate successful result arrays in combine and combineWithAllErrors, and stop collecting success values after the first error.
