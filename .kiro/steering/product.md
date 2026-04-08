# Product Overview

Micro Blogging App — a Twitter/X-style social platform where users can create short-form posts (280 char limit), follow other users, and like posts.

## Core Features
- User registration and authentication (Cognito-backed)
- Create, view, and like posts (feed with infinite scroll)
- User profiles with follow/unfollow
- Bilingual UI: English and French (toggle, defaults to French)
- Post feed with sorting (newest / popular)

## Domain Model
- **User**: id, username, email, displayName, bio, avatarUrl, followersCount, followingCount
- **Post**: id, userId, content, createdAt, updatedAt, likesCount, commentsCount
- Comments feature has table infrastructure but is not yet implemented in the UI or backend handlers.

## Design Language
See `DESIGN_LANGUAGE.md` at the repo root for the full design system (colors, typography, spacing, components). Key points:
- Purple (#8b5cf6) accent on white/light-gray backgrounds
- Fully rounded buttons (border-radius: 9999px)
- System font stack
- Mobile-first responsive layout
