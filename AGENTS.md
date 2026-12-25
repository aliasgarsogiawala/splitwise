# Project guide for coding agents

Next.js App Router, TypeScript, Tailwind CSS v4, shadcn/ui.

## Before you finish a change

- `pnpm run lint`
- `pnpm run typecheck`
- `pnpm run build`

## Code

- Read the relevant guide in `node_modules/next/dist/docs/` before using a Next.js API.
- Read environment variables through `required()` in `src/lib/env.ts`, and add new ones to `.env.example`.
- Never commit secrets. `.env.local` stays on your machine.

## Design

- Theme values live in `src/app/globals.css`. Use those tokens, not one-off colours.
- Avoid the template look: decorative gradients, identical card grids and filler icons.
- Check every page at phone width.

## Copy

- Plain, specific sentences. No inflated claims.
- Never invent testimonials, statistics, clients or prices. Ask, or leave a clearly marked gap.
- Run user-facing text through the `humanizer` skill before shipping it.

## Figma

- When given a Figma link, read the design through the Figma MCP server and map it onto the existing tokens and components.
