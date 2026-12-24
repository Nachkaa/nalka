# Console d'usage

`/admin` montre au propriétaire de Nalka qui utilise l'application, uniquement avec des totaux : aucun nom, e-mail, titre d'événement ni information sur les réservations.

- Accès : `User.isAdmin` en base, relu à chaque affichage. Tout autre compte connecté reçoit une page introuvable ; un visiteur est renvoyé vers la connexion.
- « Sans lien avec toi » : la personne s'est connectée, et aucune chaîne d'événements communs ne la relie au propriétaire. Un proche inscrit sans jamais rejoindre d'événement y figure donc aussi.
- L'activité sur 7 et 30 jours est déduite de l'expiration des sessions (30 jours, prolongée au plus une fois par jour). Une déconnexion efface cette trace.
- Un événement ou un compte supprimé disparaît des totaux. Les visites sans connexion ne sont pas mesurées.

## Lire les chiffres et ouvrir l'accès depuis le VPS

En tant que `deploy`, avec l'adresse utilisée pour se connecter à Nalka :

```bash
git -C /home/deploy/app/nalka fetch origin main
git -C /home/deploy/app/nalka show FETCH_HEAD:scripts/admin/usage.mjs > /tmp/nalka-usage.mjs
/home/deploy/.nvm/versions/node/v22.21.1/bin/node --env-file=/home/deploy/app/nalka-deploy/shared/runtime.env /tmp/nalka-usage.mjs ADRESSE
```

Sans option, le script lit les totaux dans une transaction en lecture seule. Avec `--grant-console` à la fin, il passe aussi `isAdmin` à vrai pour ce compte, et rien d'autre. Pour retirer l'accès, remettre `isAdmin` à faux.
