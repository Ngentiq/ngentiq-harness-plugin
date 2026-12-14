<!-- Copyright (c) 2026 Ngentiq LLC. All rights reserved. -->

# PRD checks

Step 6 runs these checks over the new PRD, beside the shared checks in `checks.md` in the folder of the nq-review-prd skill. This file holds only the checks that apply to the writer.

## Writer checks

These checks apply to the writer only.

| Check | Finding when |
|-------|--------------|
| Real paths | A path that the PRD names as existing is not on disk. |
| Invented data | A metric, number, user count or market fact has no source in Steps 1 to 3 and no `ASSUMPTION` marker. |
| Secret value | The PRD holds a password, token, key or other secret value. |
