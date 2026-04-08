# Tech Stack & Build

## Monorepo Structure
Yarn workspaces monorepo with three packages: `frontend`, `backend`, `infrastructure`.

## Frontend
- **Framework**: React 18 + TypeScript (strict mode)
- **Bundler**: Vite 4
- **Routing**: react-router-dom v6
- **Styling**: Plain CSS with CSS custom properties (no CSS-in-JS, no Tailwind)
- **i18n**: Custom lightweight system in `src/i18n/translations.ts` — flat key map with `{ en, fr }` values
- **State**: React Context (AuthContext, LanguageContext) — no external state library
- **E2E Tests**: Playwright (Chromium, Firefox, WebKit)
- **Target**: ES2020, module bundler resolution

## Backend
- **Runtime**: Node.js 22 (AWS Lambda)
- **Language**: JavaScript (CommonJS `require`/`module.exports`) — not TypeScript despite tsconfig presence
- **Database**: DynamoDB (on-demand billing, document client)
- **Auth**: AWS Cognito (JWT token decoding + Cognito fallback in middleware)
- **ID generation**: uuid v4
- **Test framework**: Jest (devDependency, no tests written yet)

## Infrastructure
- **IaC**: AWS CDK v2 (TypeScript)
- **Services**: Cognito, DynamoDB, API Gateway (REST), Lambda (NodejsFunction with esbuild), S3 + CloudFront
- **Stack name**: MicroBloggingAppStack

## Common Commands

```bash
# Frontend
yarn start:frontend          # Dev server (Vite, port 5173)
yarn build:frontend          # TypeScript check + Vite build
yarn workspace frontend lint # ESLint

# Infrastructure
yarn workspace infrastructure build  # Compile CDK TypeScript
yarn deploy:infra                    # cdk deploy
yarn workspace infrastructure diff   # cdk diff

# Full deploy (build backend + deploy infra + deploy frontend + invalidate CDN)
yarn deploy

# E2E tests (from frontend/)
yarn test:e2e
```

## Environment Variables
Frontend uses `VITE_API_URL` (set in `frontend/.env`) pointing to the API Gateway endpoint.
