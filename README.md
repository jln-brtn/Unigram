# unigram Portal - Portail Captif avec Bot Telegram et UniFi

Un portail captif moderne avec validation des connexions via un bot Telegram et intégration complète avec les contrôleurs UniFi.

## 🚀 Fonctionnalités

- **Portail captif web** : Interface moderne pour les demandes de connexion
- **Bot Telegram intégré** : Validation des connexions en temps réel via Telegram
- **Intégration UniFi** : Autorisation/blocage automatique des clients UniFi
- **Gestion des sessions** : Support des redirections et sessions UniFi
- **API REST** : Endpoints pour gérer les demandes et vérifier les statuts
- **Validation automatique** : Sécurisation et validation des données d'entrée
- **Interface responsive** : Compatible mobile et desktop

## 📦 Installation

```sh
bun install
```

## ⚙️ Configuration

### 1. Variables d'environnement

Copiez le fichier d'exemple et configurez vos variables :

```sh
cp .env.example .env
```

Éditez le fichier `.env` avec vos configurations :

```bash
# Configuration du serveur
PORT=3000
NODE_ENV=development

# Configuration Telegram (REQUIS pour le bot)
TELEGRAM_BOT_TOKEN=votre_token_bot_ici
TELEGRAM_ADMIN_USER_ID=votre_id_utilisateur_ici

# Configuration UniFi (REQUIS pour l'intégration)
UNIFI_CONTROLLER_URL=https://192.168.1.1:8443
UNIFI_USERNAME=admin
UNIFI_PASSWORD=votre_mot_de_passe_unifi
UNIFI_SITE=default
UNIFI_AUTH_DURATION=480
UNIFI_STRICT_SSL=false
```

### 2. Configuration du Bot Telegram

Consultez le guide détaillé : [TELEGRAM_SETUP.md](./TELEGRAM_SETUP.md)

**Résumé rapide :**
1. Créez un bot avec @BotFather sur Telegram
2. Obtenez votre ID utilisateur avec @userinfobot
3. Configurez les variables d'environnement

### 3. Configuration UniFi

#### Prérequis
- Accès administrateur à votre contrôleur UniFi
- URL du contrôleur accessible (généralement `https://IP:8443`)

#### Configuration du portail captif UniFi
1. Dans l'interface UniFi, allez dans **Settings > Guest Control**
2. Activez le **Guest Portal** 
3. Sélectionnez **External Portal Server**
4. Configurez l'URL de redirection : `http://votre-serveur:3000`
5. Optionnel : Configurez des paramètres personnalisés comme `?id={session_id}&mac={client_mac}`

#### Variables UniFi
- `UNIFI_CONTROLLER_URL` : URL complète du contrôleur (ex: https://192.168.1.1:8443)
- `UNIFI_USERNAME` : Nom d'utilisateur admin
- `UNIFI_PASSWORD` : Mot de passe admin  
- `UNIFI_SITE` : Nom du site (généralement "default")
- `UNIFI_AUTH_DURATION` : Durée d'accès en minutes (0 = illimité)
- `UNIFI_STRICT_SSL` : Vérification SSL (false pour certificats auto-signés)

## 🏃‍♂️ Démarrage

```sh
bun run dev
```

Ouvrez http://localhost:3000

## 📡 Utilisation

### Portail Web

1. L'utilisateur accède au portail captif
2. Il saisit ses informations (nom d'utilisateur, navigateur, OS)
3. Une demande est envoyée au serveur
4. L'administrateur reçoit une notification Telegram

### Bot Telegram

1. L'admin reçoit un message avec tous les détails de la connexion
2. Deux boutons permettent d'approuver ou rejeter
3. **Approval** : Le client est automatiquement autorisé dans UniFi
4. **Rejet** : Le client peut être bloqué dans UniFi (optionnel)
5. L'utilisateur voit le statut mis à jour sur le portail web

### Intégration UniFi

1. L'utilisateur se connecte au WiFi et est redirigé vers le portail
2. L'URL contient les paramètres de session UniFi (ID, MAC, etc.)
3. Ces informations sont affichées dans l'interface utilisateur
4. Lors de l'approbation, le client est autorisé automatiquement dans UniFi
5. L'accès Internet est immédiatement activé

### API Endpoints

- `POST /api/login` - Soumettre une demande de connexion
- `GET /api/status/:requestId` - Vérifier le statut d'une demande
- `GET /api/test` - Test de l'API
- `GET /api/stats` - Statistiques (optionnel)
- `GET /api/unifi/status` - Vérifier la connexion UniFi
- `POST /api/unifi/authorize` - Autoriser manuellement un client (tests)

## 🔧 Architecture

```
src/
├── config.ts           # Configuration de l'application
├── index.ts            # Point d'entrée principal
├── types.ts            # Définitions TypeScript
├── utils.ts            # Utilitaires
├── middleware/         # Middlewares personnalisés
├── routes/
│   ├── api.ts         # Routes API REST
│   ├── index.ts       # Router principal
│   └── web.ts         # Routes web
├── schemas/
│   └── validation.ts  # Schémas de validation Zod
├── services/
│   ├── telegram.ts    # Service Bot Telegram
│   └── unifi.ts       # Service UniFi
├── views/
│   └── index.html     # Interface utilisateur
└── assets/
    ├── script.js      # JavaScript côté client
    └── styles.css     # Styles CSS
```

## 🤖 Commandes Bot Telegram

- `/start` - Initialiser le bot
- `/status` - Afficher le statut et les demandes en attente

## 🛡️ Sécurité

- **Validation des données** : Toutes les entrées sont validées avec Zod
- **Accès restreint** : Seul l'admin configuré peut utiliser le bot
- **Expiration automatique** : Les demandes expirent après 30 minutes
- **Protection IP** : Journalisation des adresses IP des demandes

## 🐛 Dépannage

### Le bot ne fonctionne pas
- Vérifiez les variables d'environnement `TELEGRAM_BOT_TOKEN` et `TELEGRAM_ADMIN_USER_ID`
- Consultez les logs pour les erreurs de configuration

### UniFi ne fonctionne pas
- Vérifiez la connectivité avec `GET /api/unifi/status`
- Validez les variables d'environnement UniFi
- Assurez-vous que le contrôleur est accessible
- Vérifiez les certificats SSL si `UNIFI_STRICT_SSL=true`

### Pas de notifications
- Assurez-vous d'avoir envoyé `/start` au bot
- Vérifiez que votre ID utilisateur est correct

### Clients non autorisés dans UniFi
- Vérifiez les logs pour les erreurs d'API UniFi
- Assurez-vous que l'utilisateur UniFi a les bonnes permissions
- Vérifiez que l'adresse MAC du client est correctement détectée

### Erreurs de validation
- Vérifiez le format des données envoyées via l'API
- Consultez la documentation des schémas dans `src/schemas/validation.ts`

## 📝 Logs

L'application affiche des logs détaillés :

```
✅ Service Telegram initialisé avec succès
📝 Nouvelle demande de connexion: {...}
📱 Demande envoyée via Telegram pour la requête abc123
```

## 🔍 Développement

### Structure du projet
- **Hono** : Framework web rapide et léger
- **TypeScript** : Typage statique
- **Zod** : Validation des schémas
- **Bun** : Runtime et gestionnaire de paquets
- **node-telegram-bot-api** : Intégration Telegram

### Tests

```sh
# Tester l'API
curl -X POST http://localhost:3000/api/login \
  -H "Content-Type: application/json" \
  -d '{"username":"test","browser":"Chrome","os":"Windows"}'

# Vérifier le statut
curl http://localhost:3000/api/status/REQUEST_ID
```

## 📄 Licence

Projet HomeLab - Utilisation personnelle
