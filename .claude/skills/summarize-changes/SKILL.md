---
description: Reviews uncommitted changes made previously by Claude Code and checks whether they are correct and follow good practices. Use when you want a quality review of the code before committing.
---

## Current changes

!`git diff HEAD`

## Instructions

Review the diff above as if you were a senior code reviewer. Do not summarize what changed; instead, evaluate:

1. **Correctness**: Does the code do what it appears to intend? Are there bugs, unhandled edge cases, race conditions, or logic that doesn't fit with the rest of the codebase?
2. **Best practices**: Does it follow the project's existing conventions and style? Are there unclear variable names, overly long functions, duplicated code, or violations of principles like DRY/SOLID where applicable?
3. **Error handling**: Are there missing validations, exception handling, or null/undefined checks?
4. **Security**: Are there hardcoded values (credentials, URLs, tokens), unsanitized data being used unsafely, or insecure dependencies?
5. **Tests**: Do the changes break existing tests, or do they need new tests that weren't added?
6. **Performance**: Are there unnecessarily costly or inefficient operations introduced by the change?

For each issue found, state:
- File and line (if identifiable in the diff)
- Why it's a problem
- A concrete suggestion for fixing it

If no issues are found, say so explicitly and briefly explain why the change looks solid. If the diff is empty, state that there are no uncommitted changes.