import { Event, LLMResultType } from '../types';
import * as Crypto from 'expo-crypto';

const LLM_API_URL = 'https://openrouter.ai/api/v1/chat/completions';
const DEFAULT_MODEL = 'deepseek/deepseek-v4-flash:free';

export function setLLMApiKey(key: string) {
  // Store in memory only, not persistent for security
  (global as any).__LLM_API_KEY = key;
}

export function getLLMApiKey(): string | undefined {
  return (global as any).__LLM_API_KEY;
}

export interface LLMResponse {
  success: boolean;
  content: string;
  error?: string;
}

async function callLLM(systemPrompt: string, userMessage: string): Promise<LLMResponse> {
  const apiKey = getLLMApiKey();
  if (!apiKey) {
    return { success: false, content: '', error: 'Clé API non configurée. Veuillez la saisir dans les paramètres.' };
  }

  try {
    const response = await fetch(LLM_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://campusevents.local',
        'X-Title': 'CampusEvents AI',
      },
      body: JSON.stringify({
        model: DEFAULT_MODEL,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userMessage },
        ],
        temperature: 0.7,
        max_tokens: 2048,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      if (response.status === 401) {
        return { success: false, content: '', error: 'Clé API invalide ou expirée.' };
      }
      if (response.status === 429) {
        return { success: false, content: '', error: 'Quota API dépassé. Réessayez plus tard.' };
      }
      return { success: false, content: '', error: `Erreur API (${response.status}): ${errorText}` };
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || 'Pas de réponse du modèle.';
    return { success: true, content };
  } catch (error: any) {
    return { success: false, content: '', error: `Erreur réseau: ${error.message || 'Vérifiez votre connexion.'}` };
  }
}

// ========== PROMPT DESIGNS ==========

function formatEventCatalog(events: Event[]): string {
  return JSON.stringify(events.map(e => ({
    id: e.id,
    title: e.title,
    description: e.description.substring(0, 200),
    category: e.category,
    startDateTime: e.startDateTime,
    endDateTime: e.endDateTime,
    locationName: e.locationName,
    organizerName: e.organizerName,
    capacity: e.capacity,
    registeredCount: e.registeredCount,
    tags: e.tags,
  })), null, 2);
}

export async function searchEventsNaturalLanguage(query: string, events: Event[]): Promise<LLMResponse> {
  const systemPrompt = `Tu es un assistant intelligent pour une application d'événements universitaires. 
Ta mission est d'aider les étudiants à trouver des événements pertinents dans le catalogue.
Tu reçois une requête en langage naturel et un catalogue d'événements au format JSON.
Tu dois identifier les événements pertinents et retourner pour chacun :
- Le titre
- La date et heure
- Une courte justification de pourquoi cet événement correspond à la requête

Règles :
- Ne retourne que les événements pertinents (max 5)
- Si aucun événement ne correspond, dis-le clairement
- Sois concis et structuré
- Utilise le français`;

  const userMessage = `Requête: "${query}"

Catalogue des événements:
${formatEventCatalog(events)}`;

  return callLLM(systemPrompt, userMessage);
}

export async function recommendEvents(userId: string, favorites: Event[], registrations: Event[], upcomingEvents: Event[]): Promise<LLMResponse> {
  const systemPrompt = `Tu es un assistant de recommandation d'événements universitaires.
Tu analyses les favoris et inscriptions passés d'un étudiant pour suggérer 3 événements à venir pertinents.
Pour chaque suggestion, donne :
- Le titre de l'événement
- Une justification courte basée sur les centres d'intérêt observés

Règles :
- Ne suggère que des événements que l'étudiant n'a pas encore consultés
- Base-toi sur les catégories et tags des favoris/inscriptions
- Sois personnalisé et pertinent
- Utilise le français`;

  const userMessage = `Profil de l'étudiant (ID: ${userId})

Favoris passés:
${formatEventCatalog(favorites)}

Inscriptions passées:
${formatEventCatalog(registrations)}

Événements à venir disponibles:
${formatEventCatalog(upcomingEvents)}`;

  return callLLM(systemPrompt, userMessage);
}

export async function planWeek(constraints: string, weekEvents: Event[]): Promise<LLMResponse> {
  const systemPrompt = `Tu es un assistant de planification pour des événements universitaires.
Un étudiant te décrit ses contraintes horaires. Tu dois produire un planning de participation suggéré sur la semaine, sans conflit.
Pour chaque jour, suggère les événements pertinents en respectant les contraintes.

Règles :
- Respecte strictement les contraintes mentionnées
- Évite les chevauchements d'horaires
- Privilégie un rythme soutenable
- Présente le planning par jour de la semaine
- Utilise le français`;

  const userMessage = `Contraintes de l'étudiant: "${constraints}"

Événements de la semaine:
${formatEventCatalog(weekEvents)}`;

  return callLLM(systemPrompt, userMessage);
}

export async function askCatalogQuestion(question: string, events: Event[]): Promise<LLMResponse> {
  const systemPrompt = `Tu es un assistant expert du catalogue d'événements universitaires.
Tu réponds à des questions ouvertes sur l'ensemble des événements.
Tu as accès au catalogue complet et tu dois fournir des réponses précises et utiles.

Règles :
- Base-toi uniquement sur les données du catalogue fourni
- Si la question ne peut pas être répondu avec les données disponibles, dis-le
- Sois clair, structuré et concis
- Utilise le français`;

  const userMessage = `Question: "${question}"

Catalogue complet:
${formatEventCatalog(events)}`;

  return callLLM(systemPrompt, userMessage);
}
