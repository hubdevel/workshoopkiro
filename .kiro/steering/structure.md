# Project Structure

```
/
├── frontend/                    # React SPA
│   └── src/
│       ├── components/          # Shared UI components
│       ├── contexts/            # React Context providers (Auth, Language)
│       ├── i18n/                # Translation strings (en/fr)
│       ├── pages/               # Route-level page components
│       ├── services/            # API client (fetch-based, grouped by domain)
│       ├── types/               # TypeScript interfaces (User, Post)
│       ├── App.tsx              # Root component with routing and layout
│       └── main.tsx             # Entry point
│
├── backend/                     # AWS Lambda functions
│   └── src/
│       ├── common/              # Shared middleware (auth)
│       └── functions/           # Lambda handlers grouped by domain
│           ├── auth/            # register, login
│           ├── posts/           # createPost, getPosts, likePost
│           ├── users/           # getProfile, updateProfile, follow/unfollow
│           └── monitoring/      # Custom CloudWatch metrics
│
├── infrastructure/              # AWS CDK app
│   ├── bin/                     # CDK app entry point
│   └── lib/                     # Stack definitions (app-stack.ts)
│
├── DESIGN_LANGUAGE.md           # Full design system reference
└── package.json                 # Root workspace config
```

## Conventions
- Backend Lambda handlers: one function per file, exported as `exports.handler`, wrapped with `withAuth` middleware when auth is required.
- Backend responses always include CORS headers (`Access-Control-Allow-Origin: *`).
- Frontend pages are in `src/pages/`, reusable components in `src/components/`.
- Frontend API calls go through `src/services/api.ts` — organized as `authApi`, `usersApi`, `postsApi` objects.
- All user-facing strings must use the `t()` translation function from `useLanguage()` — never hardcode English or French text.
- DynamoDB tables use on-demand billing and `id` as partition key (except Follows: `followerId`/`followeeId` composite, Likes: `userId`/`postId` composite).
- Infrastructure defines all Lambda functions inline in `app-stack.ts` using `NodejsFunction` with esbuild bundling.
