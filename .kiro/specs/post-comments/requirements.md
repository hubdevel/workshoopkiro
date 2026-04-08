# Document d'exigences — Commentaires sur les posts

## Introduction

Cette fonctionnalité permet aux utilisateurs authentifiés d'ajouter des commentaires sur les posts dans leur fil d'actualité. Les commentaires sont affichés sous chaque post, triés par ordre chronologique. L'infrastructure DynamoDB (table `CommentsTable` avec un GSI `postId-index`) existe déjà ; il reste à implémenter les handlers backend, les endpoints API, le service frontend et l'interface utilisateur.

## Glossaire

- **Système_Commentaires** : Ensemble des composants backend (handlers Lambda) et frontend (composants React, service API) responsables de la gestion des commentaires.
- **Commentaire** : Objet contenant un identifiant unique, l'identifiant du post parent, l'identifiant de l'auteur, le contenu textuel, et les horodatages de création et de mise à jour.
- **Post** : Publication courte (280 caractères max) créée par un utilisateur, possédant un compteur `commentsCount`.
- **Utilisateur_Authentifié** : Utilisateur connecté via Cognito dont l'identité est vérifiée par le middleware `withAuth`.
- **API_Gateway** : Point d'entrée REST qui route les requêtes HTTP vers les fonctions Lambda appropriées.
- **CommentsTable** : Table DynamoDB existante avec `id` comme clé de partition et un GSI `postId-index` (clé de partition : `postId`, clé de tri : `createdAt`).

## Exigences

### Exigence 1 : Créer un commentaire

**User Story :** En tant qu'utilisateur authentifié, je veux ajouter un commentaire à un post, afin de pouvoir réagir au contenu publié par d'autres utilisateurs.

#### Critères d'acceptation

1. WHEN un Utilisateur_Authentifié soumet un commentaire avec un contenu non vide pour un post existant, THE Système_Commentaires SHALL créer un enregistrement Commentaire dans la CommentsTable avec un identifiant UUID v4, le `postId` du post parent, le `userId` de l'auteur, le contenu, et les horodatages `createdAt` et `updatedAt`.
2. WHEN un Commentaire est créé avec succès, THE Système_Commentaires SHALL incrémenter le champ `commentsCount` du Post parent de 1 dans la table Posts.
3. WHEN un Commentaire est créé avec succès, THE Système_Commentaires SHALL retourner une réponse HTTP 201 contenant l'objet Commentaire créé.
4. WHEN un Utilisateur_Authentifié soumet un commentaire avec un contenu vide ou composé uniquement d'espaces, THE Système_Commentaires SHALL retourner une réponse HTTP 400 avec un message d'erreur descriptif.
5. WHEN un Utilisateur_Authentifié soumet un commentaire dont le contenu dépasse 280 caractères, THE Système_Commentaires SHALL retourner une réponse HTTP 400 avec un message d'erreur indiquant la limite de caractères.
6. WHEN un Utilisateur_Authentifié soumet un commentaire pour un `postId` qui n'existe pas dans la table Posts, THE Système_Commentaires SHALL retourner une réponse HTTP 404 avec un message indiquant que le post est introuvable.
7. IF une erreur interne survient lors de la création du Commentaire, THEN THE Système_Commentaires SHALL retourner une réponse HTTP 500 avec un message d'erreur et journaliser l'erreur.

### Exigence 2 : Récupérer les commentaires d'un post

**User Story :** En tant qu'utilisateur authentifié, je veux voir les commentaires associés à un post, afin de lire les réactions des autres utilisateurs.

#### Critères d'acceptation

1. WHEN un Utilisateur_Authentifié demande les commentaires d'un post existant, THE Système_Commentaires SHALL retourner la liste des Commentaires triés par `createdAt` en ordre chronologique (du plus ancien au plus récent).
2. WHEN un Utilisateur_Authentifié demande les commentaires d'un post sans spécifier de limite, THE Système_Commentaires SHALL retourner un maximum de 10 Commentaires par défaut.
3. WHEN un Utilisateur_Authentifié fournit un paramètre `limit` valide, THE Système_Commentaires SHALL retourner au maximum le nombre de Commentaires spécifié.
4. WHEN le nombre total de Commentaires dépasse la limite, THE Système_Commentaires SHALL retourner un `nextToken` permettant de récupérer la page suivante.
5. WHEN un Utilisateur_Authentifié fournit un `nextToken` valide, THE Système_Commentaires SHALL retourner les Commentaires suivants à partir de la position indiquée.
6. WHEN un Utilisateur_Authentifié demande les commentaires d'un post qui n'a aucun commentaire, THE Système_Commentaires SHALL retourner une liste vide avec un `nextToken` nul.
7. IF une erreur interne survient lors de la récupération des Commentaires, THEN THE Système_Commentaires SHALL retourner une réponse HTTP 500 avec un message d'erreur et journaliser l'erreur.

### Exigence 3 : Supprimer un commentaire

**User Story :** En tant qu'utilisateur authentifié, je veux supprimer un commentaire que j'ai écrit, afin de pouvoir retirer une réaction que je ne souhaite plus afficher.

#### Critères d'acceptation

1. WHEN un Utilisateur_Authentifié demande la suppression d'un Commentaire dont le `userId` correspond à son propre identifiant, THE Système_Commentaires SHALL supprimer le Commentaire de la CommentsTable.
2. WHEN un Commentaire est supprimé avec succès, THE Système_Commentaires SHALL décrémenter le champ `commentsCount` du Post parent de 1 dans la table Posts.
3. WHEN un Commentaire est supprimé avec succès, THE Système_Commentaires SHALL retourner une réponse HTTP 200 avec un message de confirmation.
4. WHEN un Utilisateur_Authentifié demande la suppression d'un Commentaire dont le `userId` ne correspond pas à son propre identifiant, THE Système_Commentaires SHALL retourner une réponse HTTP 403 avec un message indiquant que l'opération est interdite.
5. WHEN un Utilisateur_Authentifié demande la suppression d'un Commentaire avec un identifiant qui n'existe pas, THE Système_Commentaires SHALL retourner une réponse HTTP 404 avec un message indiquant que le commentaire est introuvable.
6. IF une erreur interne survient lors de la suppression du Commentaire, THEN THE Système_Commentaires SHALL retourner une réponse HTTP 500 avec un message d'erreur et journaliser l'erreur.

### Exigence 4 : Afficher les commentaires dans l'interface utilisateur

**User Story :** En tant qu'utilisateur, je veux voir les commentaires sous chaque post dans le fil d'actualité, afin de suivre les conversations.

#### Critères d'acceptation

1. THE Système_Commentaires SHALL afficher un bouton ou lien cliquable sous chaque post indiquant le nombre de commentaires, en utilisant la fonction de traduction `t()` pour tous les libellés.
2. WHEN un Utilisateur_Authentifié clique sur le bouton commentaires d'un post, THE Système_Commentaires SHALL afficher la liste des Commentaires associés sous le post concerné.
3. WHEN la liste des Commentaires est affichée, THE Système_Commentaires SHALL afficher pour chaque Commentaire le nom d'affichage de l'auteur (sous forme de lien vers son profil), le contenu du commentaire, et l'horodatage relatif de création.
4. WHEN un Utilisateur_Authentifié est l'auteur d'un Commentaire affiché, THE Système_Commentaires SHALL afficher un bouton de suppression à côté de ce Commentaire.
5. WHEN le nombre de Commentaires dépasse la limite de la page, THE Système_Commentaires SHALL afficher un mécanisme de chargement des commentaires suivants (bouton « charger plus »).
6. IF le chargement des Commentaires échoue, THEN THE Système_Commentaires SHALL afficher un message d'erreur traduit à l'utilisateur.

### Exigence 5 : Formulaire de saisie de commentaire

**User Story :** En tant qu'utilisateur authentifié, je veux disposer d'un champ de saisie pour écrire et soumettre un commentaire, afin de participer facilement aux conversations.

#### Critères d'acceptation

1. WHEN la section commentaires d'un post est ouverte, THE Système_Commentaires SHALL afficher un champ de saisie de texte et un bouton de soumission sous la liste des commentaires existants.
2. WHILE un Utilisateur_Authentifié saisit du texte dans le champ de commentaire, THE Système_Commentaires SHALL afficher un compteur de caractères indiquant le nombre de caractères restants sur 280.
3. WHILE le champ de saisie est vide, THE Système_Commentaires SHALL désactiver le bouton de soumission.
4. WHILE le contenu du champ de saisie dépasse 280 caractères, THE Système_Commentaires SHALL désactiver le bouton de soumission et afficher le compteur de caractères en rouge.
5. WHEN un Utilisateur_Authentifié soumet un commentaire avec succès, THE Système_Commentaires SHALL vider le champ de saisie, ajouter le nouveau Commentaire à la liste affichée, et mettre à jour le compteur de commentaires du post.
6. WHILE la soumission d'un commentaire est en cours, THE Système_Commentaires SHALL désactiver le bouton de soumission et afficher un indicateur de chargement.
7. IF la soumission du commentaire échoue, THEN THE Système_Commentaires SHALL conserver le texte saisi dans le champ et afficher un message d'erreur traduit.

### Exigence 6 : Endpoints API pour les commentaires

**User Story :** En tant que développeur, je veux des endpoints REST dédiés aux commentaires, afin d'intégrer la fonctionnalité dans l'architecture API existante.

#### Critères d'acceptation

1. THE API_Gateway SHALL exposer un endpoint `POST /posts/{postId}/comments` pour créer un commentaire, protégé par le middleware `withAuth`.
2. THE API_Gateway SHALL exposer un endpoint `GET /posts/{postId}/comments` pour récupérer les commentaires d'un post, protégé par le middleware `withAuth`.
3. THE API_Gateway SHALL exposer un endpoint `DELETE /posts/{postId}/comments/{commentId}` pour supprimer un commentaire, protégé par le middleware `withAuth`.
4. THE API_Gateway SHALL inclure les en-têtes CORS (`Access-Control-Allow-Origin: *`, `Access-Control-Allow-Credentials: true`) dans toutes les réponses des endpoints de commentaires.
5. THE Système_Commentaires SHALL ajouter les méthodes `createComment`, `getComments`, et `deleteComment` au service API frontend (`src/services/api.ts`).

### Exigence 7 : Internationalisation des commentaires

**User Story :** En tant qu'utilisateur francophone ou anglophone, je veux que tous les textes liés aux commentaires soient traduits dans ma langue, afin de naviguer confortablement dans l'application.

#### Critères d'acceptation

1. THE Système_Commentaires SHALL ajouter les clés de traduction pour tous les libellés liés aux commentaires dans le fichier `src/i18n/translations.ts`, avec des valeurs en anglais et en français.
2. THE Système_Commentaires SHALL utiliser la fonction `t()` du hook `useLanguage()` pour afficher tous les textes liés aux commentaires dans l'interface utilisateur.
3. THE Système_Commentaires SHALL inclure au minimum les traductions pour : le placeholder du champ de saisie, le bouton de soumission, le bouton de suppression, le message de confirmation de suppression, les messages d'erreur, le libellé « charger plus », et le message « aucun commentaire ».
