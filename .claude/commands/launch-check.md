---
description: Check the app is ready to go live
---
Check this project is ready to launch and report what is not. Do not fix anything until asked.

1. Run the lint, typecheck and build scripts.
2. Compare `.env.example` with the variables the code reads.
3. Look for placeholder text, "lorem", TODO and the default values in `src/lib/site.ts`.
4. Check every route that reads private data verifies the user on the server.
5. Check for secrets in tracked files.
