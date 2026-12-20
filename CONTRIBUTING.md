# Contributing to Stride

Thank you for your interest in contributing to **Stride**.

## Development Workflow

1. Fork or branch from `main`.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env` and add your development Supabase credentials.
4. Run quality checks before opening a pull request:
   ```bash
   npm run typecheck
   npm run lint
   npm run test:run
   npm run build
   ```

## Code Standards

- Use TypeScript with strict mode enabled.
- Keep business logic and pure calculations separate from UI components so they remain unit-testable.
- Validate all user inputs and imports with Zod schemas in `src/lib/validation/schemas.ts`.
- Never commit `.env` files, personal data exports, or Supabase service-role keys.
