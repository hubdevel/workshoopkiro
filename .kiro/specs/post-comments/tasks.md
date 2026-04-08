# Tâches d'implémentation — Commentaires sur les posts

## Tâche 1 : Backend — Handler createComment

- [ ] 1.1 Créer `backend/src/functions/comments/createComment.js` avec le handler Lambda enveloppé par `withAuth`
- [ ] 1.2 Implémenter la validation du contenu (non-vide, ≤ 280 caractères) avec réponses 400 appropriées
- [ ] 1.3 Implémenter la vérification d'existence du post (GetCommand sur PostsTable) avec réponse 404
- [ ] 1.4 Implémenter la création du commentaire (PutCommand sur CommentsTable avec UUID v4, postId, userId, content, timestamps)
- [ ] 1.5 Implémenter l'incrémentation atomique de `commentsCount` sur le post (UpdateCommand sur PostsTable)
- [ ] 1.6 Retourner 201 avec l'objet commentaire créé, incluant les en-têtes CORS
- [ ] 1.7 Implémenter la gestion d'erreur 500 avec journalisation `console.error`

## Tâche 2 : Backend — Handler getComments

- [ ] 2.1 Créer `backend/src/functions/comments/getComments.js` avec le handler Lambda enveloppé par `withAuth`
- [ ] 2.2 Implémenter la query sur le GSI `postId-index` avec `ScanIndexForward: true` (ordre chronologique)
- [ ] 2.3 Implémenter la pagination : paramètre `limit` (défaut 10), `nextToken` encodé/décodé via `encodeURIComponent`/`JSON.parse`
- [ ] 2.4 Retourner 200 avec `{ comments, nextToken }`, incluant les en-têtes CORS
- [ ] 2.5 Implémenter la gestion d'erreur 500 avec journalisation

## Tâche 3 : Backend — Handler deleteComment

- [ ] 3.1 Créer `backend/src/functions/comments/deleteComment.js` avec le handler Lambda enveloppé par `withAuth`
- [ ] 3.2 Implémenter la récupération du commentaire par `id` (GetCommand) avec réponse 404 si inexistant
- [ ] 3.3 Implémenter la vérification d'autorisation (`comment.userId === event.user.id`) avec réponse 403
- [ ] 3.4 Implémenter la suppression du commentaire (DeleteCommand sur CommentsTable)
- [ ] 3.5 Implémenter la décrémentation atomique de `commentsCount` sur le post (UpdateCommand sur PostsTable)
- [ ] 3.6 Retourner 200 avec message de confirmation, incluant les en-têtes CORS
- [ ] 3.7 Implémenter la gestion d'erreur 500 avec journalisation

## Tâche 4 : Infrastructure — CDK Lambda + API Gateway

- [ ] 4.1 Ajouter les 3 `NodejsFunction` (createComment, getComments, deleteComment) dans `infrastructure/lib/app-stack.ts` avec runtime Node.js 22 et variables d'environnement (COMMENTS_TABLE, POSTS_TABLE, USERS_TABLE)
- [ ] 4.2 Accorder les permissions DynamoDB : `grantReadWriteData` sur commentsTable et postsTable, `grantReadData` sur usersTable pour chaque fonction
- [ ] 4.3 Ajouter les endpoints API Gateway : `POST /posts/{postId}/comments`, `GET /posts/{postId}/comments`, `DELETE /posts/{postId}/comments/{commentId}` avec intégration Lambda

## Tâche 5 : Frontend — Type Comment et service API

- [ ] 5.1 Créer `frontend/src/types/comment.ts` avec l'interface `Comment` (id, postId, userId, content, createdAt, updatedAt, user?)
- [ ] 5.2 Ajouter l'objet `commentsApi` dans `frontend/src/services/api.ts` avec les méthodes `getComments`, `createComment`, `deleteComment`

## Tâche 6 : Frontend — Composant CommentSection

- [ ] 6.1 Créer `frontend/src/components/CommentSection.tsx` avec le toggle d'ouverture/fermeture et le chargement des commentaires
- [ ] 6.2 Implémenter l'affichage de chaque commentaire : nom d'auteur (lien profil), contenu, horodatage relatif, bouton supprimer conditionnel
- [ ] 6.3 Implémenter le formulaire de saisie : champ texte, compteur de caractères (280 max), bouton soumission avec états désactivé/chargement
- [ ] 6.4 Implémenter la pagination « charger plus » quand `nextToken` existe
- [ ] 6.5 Implémenter la gestion d'erreurs : messages traduits pour échec de chargement, soumission, et suppression
- [ ] 6.6 Intégrer `CommentSection` dans le composant post du Feed (`frontend/src/pages/Feed.tsx`)

## Tâche 7 : Internationalisation

- [ ] 7.1 Ajouter les clés de traduction en/fr dans `frontend/src/i18n/translations.ts` : placeholder saisie, bouton soumettre, bouton supprimer, confirmation suppression, messages d'erreur, « charger plus », « aucun commentaire », compteur de caractères

## Tâche 8 : Styles CSS

- [ ] 8.1 Ajouter les styles CSS pour la section commentaires dans `frontend/src/App.css` : liste de commentaires, formulaire de saisie, compteur de caractères, boutons, états d'erreur, en respectant le design system (purple #8b5cf6, border-radius 9999px pour boutons, system font stack)

## Tâche 9 : Tests property-based (fast-check)

- [ ] 9.1 Écrire le test property-based pour la Propriété 1 : création de commentaire avec contenu valide aléatoire → objet commentaire complet
  - [ ] 🧪 PBT: Property 1 — Création de commentaire produit un objet valide
- [ ] 9.2 Écrire le test property-based pour la Propriété 2 : validation rejette contenu whitespace et contenu > 280 caractères
  - [ ] 🧪 PBT: Property 2 — Validation du contenu rejette les entrées invalides
- [ ] 9.3 Écrire le test property-based pour la Propriété 3 : commentaires retournés triés par createdAt croissant
  - [ ] 🧪 PBT: Property 3 — Commentaires retournés en ordre chronologique
- [ ] 9.4 Écrire le test property-based pour la Propriété 4 : nombre de résultats ≤ limit
  - [ ] 🧪 PBT: Property 4 — La pagination respecte la limite
- [ ] 9.5 Écrire le test property-based pour la Propriété 5 : suppression réussit ssi userId correspond
  - [ ] 🧪 PBT: Property 5 — L'autorisation de suppression correspond à la propriété du commentaire
- [ ] 9.6 Écrire le test property-based pour la Propriété 8 : en-têtes CORS présents sur toutes les réponses
  - [ ] 🧪 PBT: Property 8 — En-têtes CORS présents sur toutes les réponses
