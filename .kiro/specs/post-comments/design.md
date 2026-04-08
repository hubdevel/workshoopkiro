# Document de conception — Commentaires sur les posts

## Vue d'ensemble

Cette conception décrit l'implémentation complète de la fonctionnalité de commentaires pour l'application de micro-blogging. Elle couvre trois couches : les handlers Lambda backend (création, récupération, suppression de commentaires), les endpoints API Gateway, et les composants React frontend (affichage des commentaires, formulaire de saisie).

La table DynamoDB `CommentsTable` existe déjà avec un GSI `postId-index`. L'implémentation suit les patterns établis dans le codebase : handlers CommonJS avec middleware `withAuth`, service API fetch-based, composants React avec hooks `useAuth()` et `useLanguage()`, et CSS plain avec les custom properties du design system.

## Architecture

```mermaid
sequenceDiagram
    participant U as Utilisateur
    participant FE as React Frontend
    participant API as API Gateway
    participant LB as Lambda Handlers
    participant DB as DynamoDB

    U->>FE: Clique sur "commentaires" d'un post
    FE->>API: GET /posts/{postId}/comments
    API->>LB: getComments handler
    LB->>DB: Query CommentsTable (GSI postId-index)
    DB-->>LB: Liste de commentaires
    LB-->>API: 200 { comments, nextToken }
    API-->>FE: Réponse JSON
    FE-->>U: Affiche les commentaires

    U->>FE: Soumet un nouveau commentaire
    FE->>API: POST /posts/{postId}/comments
    API->>LB: createComment handler
    LB->>DB: GetCommand PostsTable (vérifier post existe)
    LB->>DB: PutCommand CommentsTable
    LB->>DB: UpdateCommand PostsTable (commentsCount +1)
    DB-->>LB: Succès
    LB-->>API: 201 { comment }
    API-->>FE: Réponse JSON
    FE-->>U: Ajoute le commentaire à la liste

    U->>FE: Supprime son commentaire
    FE->>API: DELETE /posts/{postId}/comments/{commentId}
    API->>LB: deleteComment handler
    LB->>DB: GetCommand CommentsTable (vérifier propriétaire)
    LB->>DB: DeleteCommand CommentsTable
    LB->>DB: UpdateCommand PostsTable (commentsCount -1)
    DB-->>LB: Succès
    LB-->>API: 200 { message }
    API-->>FE: Réponse JSON
    FE-->>U: Retire le commentaire de la liste
```

### Décisions architecturales

1. **Un handler Lambda par opération** : Cohérent avec le pattern existant (`createPost.js`, `getPosts.js`, `likePost.js`). Trois fichiers : `createComment.js`, `getComments.js`, `deleteComment.js`.

2. **Pas de mise à jour de commentaire** : Les exigences ne mentionnent pas l'édition. On garde le scope minimal.

3. **Compteur `commentsCount` sur le post** : Mis à jour atomiquement via `UpdateCommand` avec expression `SET commentsCount = commentsCount + :val`, identique au pattern de `likePost.js`.

4. **Pagination par curseur** : Même mécanisme `nextToken` encodé en base64/URL que `getPosts.js` pour la pagination des commentaires.

5. **Composant `CommentSection` inline** : Affiché sous chaque post dans le feed, avec toggle d'ouverture/fermeture. Pas de page dédiée aux commentaires.

## Composants et interfaces

### Backend — Handlers Lambda

#### `createComment.js`
- **Route** : `POST /posts/{postId}/comments`
- **Auth** : `withAuth` middleware
- **Entrée** : `{ content: string }` dans le body, `postId` dans les path parameters
- **Logique** :
  1. Valider que `content` est non-vide et ≤ 280 caractères
  2. Vérifier que le post existe dans PostsTable
  3. Créer l'enregistrement dans CommentsTable (id UUID v4, postId, userId, content, createdAt, updatedAt)
  4. Incrémenter `commentsCount` du post
  5. Retourner 201 avec l'objet commentaire
- **Env vars** : `COMMENTS_TABLE`, `POSTS_TABLE`, `USERS_TABLE`

#### `getComments.js`
- **Route** : `GET /posts/{postId}/comments?limit=10&nextToken=...`
- **Auth** : `withAuth` middleware
- **Logique** :
  1. Query le GSI `postId-index` avec `ScanIndexForward: true` (chronologique)
  2. Appliquer la limite (défaut 10)
  3. Gérer la pagination via `ExclusiveStartKey` / `LastEvaluatedKey`
  4. Retourner la liste et le `nextToken`
- **Env vars** : `COMMENTS_TABLE`, `USERS_TABLE`

#### `deleteComment.js`
- **Route** : `DELETE /posts/{postId}/comments/{commentId}`
- **Auth** : `withAuth` middleware
- **Logique** :
  1. Récupérer le commentaire par `id` dans CommentsTable
  2. Vérifier que `userId` du commentaire correspond à `event.user.id`
  3. Supprimer le commentaire
  4. Décrémenter `commentsCount` du post
  5. Retourner 200 avec message de confirmation
- **Env vars** : `COMMENTS_TABLE`, `POSTS_TABLE`, `USERS_TABLE`

### Frontend — Composants React

#### `CommentSection.tsx` (nouveau composant dans `src/components/`)
- **Props** : `{ postId: string, commentsCount: number, onCommentsCountChange: (delta: number) => void }`
- **État** :
  - `isOpen: boolean` — toggle d'affichage
  - `comments: Comment[]` — liste chargée
  - `loading: boolean` — état de chargement
  - `error: string | null` — message d'erreur
  - `nextToken: string | null` — pagination
  - `newComment: string` — contenu du champ de saisie
  - `submitting: boolean` — état de soumission
- **Comportement** :
  - Au clic sur le bouton commentaires → toggle `isOpen`, charge les commentaires si pas encore chargés
  - Affiche la liste des commentaires avec nom d'auteur (lien profil), contenu, horodatage relatif
  - Bouton "charger plus" si `nextToken` existe
  - Formulaire de saisie avec compteur de caractères (280 max)
  - Bouton supprimer visible uniquement pour les commentaires de l'utilisateur courant

### Frontend — Service API

Ajout d'un objet `commentsApi` dans `src/services/api.ts` :

```typescript
export const commentsApi = {
  getComments: async (postId: string, token: string, options?: { limit?: number; nextToken?: string }) => { ... },
  createComment: async (postId: string, content: string, token: string) => { ... },
  deleteComment: async (postId: string, commentId: string, token: string) => { ... },
};
```

### Frontend — Type TypeScript

Ajout dans `src/types/` :

```typescript
// src/types/comment.ts
export interface Comment {
  id: string;
  postId: string;
  userId: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  user?: User;
}
```

### Infrastructure — CDK

Ajout dans `app-stack.ts` :
- 3 `NodejsFunction` pour les handlers de commentaires
- Permissions `grantReadWriteData` sur `commentsTable` et `postsTable`
- Endpoints API Gateway sous `/posts/{postId}/comments` et `/posts/{postId}/comments/{commentId}`

## Modèles de données

### CommentsTable (existante)

| Attribut    | Type   | Description                          |
|-------------|--------|--------------------------------------|
| `id`        | String | Clé de partition, UUID v4            |
| `postId`    | String | ID du post parent                    |
| `userId`    | String | ID de l'auteur du commentaire        |
| `content`   | String | Contenu textuel (max 280 caractères) |
| `createdAt` | String | Horodatage ISO 8601                  |
| `updatedAt` | String | Horodatage ISO 8601                  |

**GSI `postId-index`** :
- Clé de partition : `postId`
- Clé de tri : `createdAt`
- Projection : ALL

### PostsTable (existante — champ impacté)

| Attribut        | Type   | Impact                                      |
|-----------------|--------|---------------------------------------------|
| `commentsCount` | Number | Incrémenté/décrémenté lors de create/delete  |

### Objet Comment (réponse API)

```json
{
  "id": "uuid-v4",
  "postId": "uuid-du-post",
  "userId": "uuid-de-l-auteur",
  "content": "Texte du commentaire",
  "createdAt": "2025-01-27T10:30:00.000Z",
  "updatedAt": "2025-01-27T10:30:00.000Z"
}
```


## Propriétés de correction

*Une propriété est une caractéristique ou un comportement qui doit rester vrai pour toutes les exécutions valides d'un système — essentiellement, une déclaration formelle de ce que le système doit faire. Les propriétés servent de pont entre les spécifications lisibles par l'humain et les garanties de correction vérifiables par la machine.*

### Propriété 1 : Création de commentaire produit un objet valide

*Pour tout* contenu non-vide de longueur ≤ 280 caractères et tout post existant, l'appel à `createComment` doit retourner un statut 201 et un objet commentaire contenant un `id` au format UUID v4, le `postId` du post parent, le `userId` de l'auteur authentifié, le contenu soumis, et des horodatages `createdAt` et `updatedAt` valides au format ISO 8601.

**Valide : Exigences 1.1, 1.3**

### Propriété 2 : Validation du contenu rejette les entrées invalides

*Pour toute* chaîne composée uniquement d'espaces blancs (espaces, tabulations, retours à la ligne) ou *pour toute* chaîne de longueur supérieure à 280 caractères, l'appel à `createComment` doit retourner un statut 400 et ne pas créer d'enregistrement dans la base de données.

**Valide : Exigences 1.4, 1.5**

### Propriété 3 : Commentaires retournés en ordre chronologique

*Pour tout* post ayant des commentaires, la liste retournée par `getComments` doit être triée par `createdAt` en ordre croissant — c'est-à-dire que pour tout indice `i`, `comments[i].createdAt <= comments[i+1].createdAt`.

**Valide : Exigence 2.1**

### Propriété 4 : La pagination respecte la limite

*Pour toute* valeur de `limit` positive fournie en paramètre, le nombre de commentaires retournés par `getComments` doit être inférieur ou égal à cette limite.

**Valide : Exigence 2.3**

### Propriété 5 : L'autorisation de suppression correspond à la propriété du commentaire

*Pour tout* commentaire et tout utilisateur authentifié, la suppression réussit (200) si et seulement si le `userId` de l'utilisateur correspond au `userId` du commentaire. Si les identifiants ne correspondent pas, le système retourne 403.

**Valide : Exigences 3.1, 3.4**

### Propriété 6 : Le rendu d'un commentaire contient les informations requises

*Pour tout* commentaire avec des données utilisateur associées, le rendu dans l'interface doit contenir le nom d'affichage de l'auteur (sous forme de lien vers son profil), le contenu du commentaire, et un horodatage relatif. Le bouton de suppression doit être visible si et seulement si l'utilisateur courant est l'auteur du commentaire.

**Valide : Exigences 4.3, 4.4**

### Propriété 7 : Le compteur de caractères et l'état du bouton reflètent la saisie

*Pour toute* chaîne saisie dans le champ de commentaire, le compteur doit afficher `280 - longueur(saisie)` caractères restants. Le bouton de soumission doit être désactivé si la saisie est vide ou si elle dépasse 280 caractères. Le compteur doit s'afficher en rouge lorsque la limite est dépassée.

**Valide : Exigences 5.2, 5.3, 5.4**

### Propriété 8 : En-têtes CORS présents sur toutes les réponses

*Pour tout* appel aux handlers de commentaires (création, récupération, suppression), quel que soit le code de statut retourné (201, 200, 400, 403, 404, 500), la réponse doit inclure les en-têtes `Access-Control-Allow-Origin: *` et `Access-Control-Allow-Credentials: true`.

**Valide : Exigence 6.4**

## Gestion des erreurs

### Backend

| Scénario | Code HTTP | Message | Action |
|----------|-----------|---------|--------|
| Contenu vide ou espaces | 400 | Message descriptif (contenu vide) | Retour immédiat, pas d'écriture DB |
| Contenu > 280 caractères | 400 | Message indiquant la limite | Retour immédiat, pas d'écriture DB |
| Body manquant | 400 | "Missing request body" | Retour immédiat |
| Post inexistant (create) | 404 | "Post not found" | Retour après vérification GetCommand |
| Commentaire inexistant (delete) | 404 | "Comment not found" | Retour après vérification GetCommand |
| Utilisateur non-propriétaire (delete) | 403 | "Forbidden" | Retour après vérification userId |
| Token manquant/invalide | 401 | "Authentication failed" | Géré par middleware `withAuth` |
| Erreur DynamoDB / interne | 500 | "Error [creating/getting/deleting] comment" | `console.error()` + réponse 500 |

### Frontend

| Scénario | Comportement |
|----------|-------------|
| Échec chargement commentaires | Affiche message d'erreur traduit via `t()`, bouton réessayer |
| Échec soumission commentaire | Conserve le texte saisi, affiche message d'erreur traduit |
| Échec suppression commentaire | Affiche message d'erreur traduit, commentaire reste affiché |
| Réseau indisponible | Géré par le `catch` du `fetch`, message d'erreur générique traduit |

## Stratégie de tests

### Tests unitaires (Jest)

Tests backend avec mocks DynamoDB (`aws-sdk-client-mock`) :

- **createComment** : contenu valide → 201, contenu vide → 400, contenu trop long → 400, post inexistant → 404, erreur DB → 500
- **getComments** : retourne liste triée, pagination avec nextToken, liste vide, erreur DB → 500
- **deleteComment** : propriétaire → 200, non-propriétaire → 403, commentaire inexistant → 404, erreur DB → 500

Tests frontend avec React Testing Library :

- **CommentSection** : toggle ouverture/fermeture, affichage des commentaires, bouton charger plus, bouton supprimer conditionnel
- **Formulaire** : compteur de caractères, désactivation bouton, soumission réussie (vide le champ), soumission échouée (conserve le texte)

### Tests property-based (fast-check)

Bibliothèque : `fast-check` (déjà compatible avec Jest)
Configuration : minimum 100 itérations par propriété.

Chaque test property-based doit être annoté avec un commentaire référençant la propriété du document de conception :

```
// Feature: post-comments, Property 1: Création de commentaire produit un objet valide
```

Propriétés à implémenter :

1. **Propriété 1** : Générer des chaînes aléatoires non-vides de 1-280 caractères → vérifier que le handler retourne 201 avec un objet commentaire complet et valide.
2. **Propriété 2** : Générer des chaînes d'espaces blancs aléatoires (longueur 0-100) et des chaînes de longueur 281-1000 → vérifier que le handler retourne 400.
3. **Propriété 3** : Générer des listes aléatoires de commentaires avec des timestamps variés → vérifier que la sortie est triée par `createdAt` croissant.
4. **Propriété 4** : Générer des valeurs de `limit` aléatoires (1-50) → vérifier que le nombre de résultats ≤ limit.
5. **Propriété 5** : Générer des paires (userId demandeur, userId commentaire) → vérifier que la suppression réussit ssi les IDs correspondent, sinon 403.
6. **Propriété 8** : Générer des requêtes aléatoires vers chaque handler → vérifier la présence des en-têtes CORS dans toutes les réponses.

Les propriétés 6 et 7 (rendu UI et compteur de caractères) seront couvertes par des tests unitaires React Testing Library avec quelques exemples représentatifs, car le rendu DOM est coûteux pour 100+ itérations.

### Tests d'intégration

- Vérifier que les endpoints API Gateway sont correctement configurés et protégés par `withAuth`
- Vérifier que `commentsCount` est incrémenté/décrémenté correctement après création/suppression
- Vérifier la pagination end-to-end (créer N commentaires, paginer, vérifier pas de doublons)

### Tests E2E (Playwright)

- Scénario complet : ouvrir un post → ajouter un commentaire → vérifier qu'il apparaît → le supprimer → vérifier qu'il disparaît
- Vérifier que le compteur de commentaires se met à jour dans le feed
- Vérifier le comportement du compteur de caractères et la désactivation du bouton
