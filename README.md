# CampusEvents AI

Application mobile multiplateforme (Expo / React Native) qui centralise les événements du campus universitaire et aide chaque étudiant à trouver les événements qui lui correspondent, en utilisant un LLM comme moteur de raisonnement sur le catalogue.

## 🎯 Objectif métier

- **Admin** : crée, modifie et supprime les événements du catalogue
- **Étudiant** : consulte le catalogue, s'inscrit aux événements, gère ses favoris, et interagit avec l'assistant IA

## 🚀 Démarrage rapide

### Prérequis
- Node.js >= 18
- npm ou yarn
- Expo CLI (`npm install -g expo-cli`)

### Installation

```bash
# 1. Extraire le ZIP et naviguer dans le dossier
cd CampusEventsAI

# 2. Installer les dépendances
npm install

# 3. Lancer l'application
npx expo start
```

Scannez le QR code avec l'application **Expo Go** sur votre téléphone, ou appuyez sur `a` pour lancer l'émulateur Android / `i` pour l'émulateur iOS.

## 🔐 Comptes de démo

| Rôle | Email | Mot de passe |
|------|-------|-------------|
| Admin | `admin@campus.ma` | `admin123` |
| Étudiant | `etudiant@campus.ma` | `etudiant123` |

La session est persistante : si l'utilisateur ferme et rouvre l'app, il reste connecté.

## 🗂️ Architecture du projet

```
CampusEventsAI/
├── App.tsx                    # Point d'entrée, initialise la DB
├── src/
│   ├── types/
│   │   └── index.ts           # Types TypeScript (Event, Registration, Favorite, LLMResult, User)
│   ├── database/
│   │   ├── init.ts            # Création des tables SQLite
│   │   ├── events.ts          # CRUD événements + requêtes filtrées
│   │   ├── registrations.ts   # CRUD inscriptions
│   │   ├── favorites.ts       # CRUD favoris
│   │   └── llmResults.ts      # Cache des résultats IA
│   ├── context/
│   │   └── AuthContext.tsx    # Authentification avec session persistante (AsyncStorage)
│   ├── services/
│   │   └── llm.ts             # Intégration API LLM + 4 prompts structurés
│   ├── screens/
│   │   ├── LoginScreen.tsx    # Écran de connexion
│   │   ├── admin/
│   │   │   ├── AdminEventsScreen.tsx      # Liste admin avec CRUD
│   │   │   └── AdminEventFormScreen.tsx   # Formulaire création/modification
│   │   └── student/
│   │       ├── StudentEventsScreen.tsx    # Catalogue avec recherche et filtres
│   │       ├── EventDetailsScreen.tsx     # Détails, inscription, favoris
│   │       ├── FavoritesScreen.tsx        # Mes favoris
│   │       ├── MyRegistrationsScreen.tsx  # Mes inscriptions
│   │       └── AssistantScreen.tsx        # 4 fonctionnalités IA
│   └── navigation/
│       └── AppNavigator.tsx   # Navigation conditionnelle selon le rôle
├── assets/                    # Icônes et images
├── app.json                   # Configuration Expo
├── package.json
├── tsconfig.json
└── babel.config.js
```

## 🗄️ Base de données SQLite

### Tables
- **events** : catalogue des événements
- **registrations** : inscriptions des étudiants
- **favorites** : favoris des étudiants
- **llm_results** : cache des résultats IA

### Contraintes métier implémentées
- Pas d'inscription en double (`eventId + userId` unique)
- Inscription désactivée si l'événement est complet ou passé
- Suppression en CASCADE des inscriptions et favoris associés à un événement supprimé
- Cache IA avec expiration (24h par défaut)

## 🤖 Fonctionnalités IA — Assistant

4 fonctionnalités accessibles depuis l'onglet **Assistant IA** :

### 1. Recherche en langage naturel
L'étudiant exprime sa recherche en langage libre. Le LLM identifie les événements pertinents avec justification.

**Exemples :**
- "quelque chose sur l'IA ce weekend"
- "un atelier pratique, pas trop tôt le matin"
- "un événement pour préparer ma recherche de stage"

### 2. Recommandation personnalisée
Le LLM analyse les favoris et inscriptions passées pour suggérer 3 événements pertinents à venir.

### 3. Assistant de planification
L'étudiant décrit ses contraintes horaires, le LLM produit un planning sans conflit.

**Exemple :**
- "J'ai cours lundi et mercredi matin, un exam jeudi. Aide-moi à planifier ma semaine."

### 4. Questions sur le catalogue global
L'étudiant pose une question ouverte sur l'ensemble des événements.

**Exemples :**
- "Y a-t-il des événements utiles pour une carrière en data science ?"
- "Quels clubs sont actifs ce mois-ci ?"
- "Quels événements ont encore des places disponibles ?"

## 🔧 Configuration de la clé API LLM

1. Créez un compte sur [OpenRouter](https://openrouter.ai)
2. Obtenez une clé API gratuite
3. Dans l'application, allez dans l'onglet **Assistant IA**
4. Saisissez votre clé API (bouton "Configurer la clé API")
5. La clé est stockée en mémoire uniquement (jamais sur disque)

**Modèle utilisé par défaut :** `google/gemini-2.0-flash-exp:free` (gratuit via OpenRouter)

## 📋 Modèles de données

### Event
```typescript
{
  id: string;
  title: string;
  description: string;
  category: 'Talk' | 'Workshop' | 'Club' | 'Exam' | 'Other';
  startDateTime: string;    // ISO 8601
  endDateTime?: string;
  locationName: string;
  locationAddress?: string;
  organizerName: string;
  capacity?: number;
  registeredCount: number;
  imageUrl?: string;
  tags?: string[];
  createdAt: string;
}
```

### Registration
```typescript
{
  id: string;
  eventId: string;
  userId: string;
  createdAt: string;
  status: 'confirmed' | 'cancelled';
}
```

### Favorite
```typescript
{
  eventId: string;
  userId: string;
  createdAt: string;
}
```

### LLMResult
```typescript
{
  id: string;
  eventId?: string;         // null pour les résultats transversaux
  userId: string;
  type: 'search' | 'recommendation' | 'planning' | 'qa';
  inputText: string;
  outputText: string;
  createdAt: string;
}
```

## 🛡️ Sécurité
- Clé API jamais codée en dur dans le repository
- Clé API saisie localement par l'utilisateur
- Avertissement affiché : "Ne soumettez pas de données personnelles ou sensibles"
- Données d'authentification jamais transmises au LLM

## 🧪 Tests manuels suggérés

### Scénario Admin
1. Connexion avec `admin@campus.ma` / `admin123`
2. Créer un événement (vérifier les validations)
3. Modifier l'événement
4. Supprimer l'événement (vérifier la confirmation)
5. Déconnexion

### Scénario Étudiant
1. Connexion avec `etudiant@campus.ma` / `etudiant123`
2. Rechercher un événement
3. Filtrer par catégorie et période
4. S'inscrire à un événement
5. Ajouter aux favoris
6. Consulter "Mes inscriptions" et "Favoris"
7. Utiliser l'Assistant IA avec une clé API
8. Vérifier le cache IA (même requête = résultat instantané)
9. Déconnexion et vérifier la persistance de session

## 📝 Notes techniques

- **Navigation :** React Navigation (Native Stack + Bottom Tabs)
- **Gestion d'état :** React Context API
- **Base de données :** expo-sqlite (SQLite locale)
- **UUID :** expo-crypto
- **Persistance session :** AsyncStorage
- **Icônes :** @expo/vector-icons (Ionicons)

## 📦 Dépendances principales

```json
{
  "expo": "~52.0.0",
  "expo-sqlite": "~15.0.0",
  "expo-crypto": "~14.0.0",
  "@react-native-async-storage/async-storage": "1.23.1",
  "@react-navigation/native": "^7.0.0",
  "@react-navigation/bottom-tabs": "^7.0.0",
  "@react-navigation/native-stack": "^7.0.0",
  "react-native-screens": "~4.0.0",
  "react-native-safe-area-context": "~4.12.0",
  "react-native-gesture-handler": "~2.20.0",
  "react-native-reanimated": "~3.16.0"
}
```

---

Projet réalisé dans le cadre du mini-projet Développement Mobile — CampusEvents AI.
