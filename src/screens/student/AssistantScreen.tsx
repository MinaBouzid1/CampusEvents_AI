import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { Event, LLMResultType } from '../../types';
import {
  searchEventsNaturalLanguage,
  recommendEvents,
  planWeek,
  askCatalogQuestion,
  LLMResponse,
  setLLMApiKey,
  getLLMApiKey,
} from '../../services/llm';
import {
  getAllEvents,
  getUpcomingEvents,
} from '../../database/events';
import { getFavoritesByUser } from '../../database/favorites';
import { getRegistrationsByUser } from '../../database/registrations';
import { saveLLMResult, getLLMResultByType } from '../../database/llmResults';
import * as Crypto from 'expo-crypto';

type AIType = LLMResultType;

const AI_TYPES: { type: AIType; label: string; icon: any; placeholder: string }[] = [
  { type: 'search', label: 'Recherche', icon: 'search', placeholder: 'quelque chose sur l\'IA ce weekend' },
  { type: 'recommendation', label: 'Recommandations', icon: 'star', placeholder: 'Suggère des événements pour moi' },
  { type: 'planning', label: 'Planification', icon: 'calendar', placeholder: 'J\'ai cours lundi matin, aide-moi à planifier' },
  { type: 'qa', label: 'Q/R Catalogue', icon: 'help-circle', placeholder: 'Quels clubs sont actifs ce mois-ci ?' },
];

export default function AssistantScreen() {
  const { user } = useAuth();
  const [activeType, setActiveType] = useState<AIType>('search');
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [apiKeyInput, setApiKeyInput] = useState(getLLMApiKey() || '');
  const [showKeyInput, setShowKeyInput] = useState(!getLLMApiKey());
  const [cacheUsed, setCacheUsed] = useState(false);

  const handleSubmit = async () => {
    if (!user || !input.trim()) return;
    if (!getLLMApiKey()) {
      setError('Clé API non configurée. Veuillez la saisir ci-dessous.');
      setShowKeyInput(true);
      return;
    }

    setIsLoading(true);
    setError(null);
    setResult(null);
    setCacheUsed(false);

    try {
      // Check cache first
      const cached = getLLMResultByType(user.email, activeType, input.trim());
      if (cached) {
        setResult(cached.outputText);
        setCacheUsed(true);
        setIsLoading(false);
        return;
      }

      const allEvents = getAllEvents();
      let response: LLMResponse;

      switch (activeType) {
        case 'search': {
          response = await searchEventsNaturalLanguage(input.trim(), allEvents);
          break;
        }
        case 'recommendation': {
          const favs = getFavoritesByUser(user.email);
          const regs = getRegistrationsByUser(user.email);
          const favEvents = favs.map(f => getEventByIdFromAll(f.eventId, allEvents)).filter(Boolean) as Event[];
          const regEvents = regs.map(r => getEventByIdFromAll(r.eventId, allEvents)).filter(Boolean) as Event[];
          const upcoming = getUpcomingEvents();
          response = await recommendEvents(user.email, favEvents, regEvents, upcoming);
          break;
        }
        case 'planning': {
          const upcoming = getUpcomingEvents();
          response = await planWeek(input.trim(), upcoming);
          break;
        }
        case 'qa': {
          response = await askCatalogQuestion(input.trim(), allEvents);
          break;
        }
        default:
          response = { success: false, content: '', error: 'Type inconnu' };
      }

      if (response.success) {
        setResult(response.content);
        // Save to cache
        saveLLMResult({
          id: Crypto.randomUUID(),
          userId: user.email,
          type: activeType,
          inputText: input.trim(),
          outputText: response.content,
          createdAt: new Date().toISOString(),
        });
      } else {
        setError(response.error || 'Une erreur est survenue');
      }
    } catch (e: any) {
      setError(`Erreur: ${e.message || 'Inconnue'}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveKey = () => {
    if (!apiKeyInput.trim()) {
      Alert.alert('Erreur', 'Veuillez saisir une clé API valide');
      return;
    }
    setLLMApiKey(apiKeyInput.trim());
    setShowKeyInput(false);
    Alert.alert('Succès', 'Clé API enregistrée pour cette session');
  };

  const activeConfig = AI_TYPES.find(t => t.type === activeType)!;

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <Text style={styles.header}>Assistant IA</Text>
        <Text style={styles.subheader}>Trouvez les événements qui vous correspondent grâce à l'intelligence artificielle</Text>

        <View style={styles.warningBox}>
          <Ionicons name="warning" size={18} color="#f59e0b" />
          <Text style={styles.warningText}>
            Ne soumettez pas de données personnelles ou sensibles au LLM.
          </Text>
        </View>

        {/* Type selector */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.typeScroll}>
          {AI_TYPES.map(t => (
            <TouchableOpacity
              key={t.type}
              style={[styles.typeChip, activeType === t.type && styles.typeChipActive]}
              onPress={() => {
                setActiveType(t.type);
                setResult(null);
                setError(null);
                setInput('');
              }}
            >
              <Ionicons name={t.icon} size={16} color={activeType === t.type ? '#fff' : '#475569'} />
              <Text style={[styles.typeChipText, activeType === t.type && styles.typeChipTextActive]}>
                {t.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* API Key input */}
        {showKeyInput && (
          <View style={styles.keyBox}>
            <Text style={styles.label}>Clé API OpenRouter</Text>
            <TextInput
              style={styles.keyInput}
              value={apiKeyInput}
              onChangeText={setApiKeyInput}
              placeholder="sk-or-v1-..."
              secureTextEntry
            />
            <TouchableOpacity style={styles.keyBtn} onPress={handleSaveKey}>
              <Text style={styles.keyBtnText}>Enregistrer la clé</Text>
            </TouchableOpacity>
            <Text style={styles.keyHint}>
              Obtenez une clé gratuite sur openrouter.ai. La clé n'est jamais stockée sur disque.
            </Text>
          </View>
        )}

        {!showKeyInput && (
          <TouchableOpacity onPress={() => setShowKeyInput(true)} style={styles.showKeyLink}>
            <Text style={styles.showKeyText}>Configurer la clé API</Text>
          </TouchableOpacity>
        )}

        {/* Input area */}
        <Text style={styles.label}>Votre demande</Text>
        <TextInput
          style={styles.textarea}
          value={input}
          onChangeText={setInput}
          placeholder={activeConfig.placeholder}
          multiline
          numberOfLines={4}
        />

        <TouchableOpacity
          style={[styles.submitBtn, isLoading && styles.submitBtnDisabled]}
          onPress={handleSubmit}
          disabled={isLoading || !input.trim()}
        >
          {isLoading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitBtnText}>Envoyer à l'IA</Text>
          )}
        </TouchableOpacity>

        {/* Loading */}
        {isLoading && (
          <View style={styles.statusBox}>
            <ActivityIndicator size="small" color="#2563eb" />
            <Text style={styles.statusText}>L'IA analyse votre demande...</Text>
          </View>
        )}

        {/* Error */}
        {error && (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle" size={20} color="#dc2626" />
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity onPress={handleSubmit} style={styles.retryBtn}>
              <Text style={styles.retryText}>Réessayer</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Result */}
        {result && (
          <View style={styles.resultBox}>
            {cacheUsed && (
              <View style={styles.cacheBadge}>
                <Ionicons name="time" size={12} color="#059669" />
                <Text style={styles.cacheText}>Résultat en cache</Text>
              </View>
            )}
            <Text style={styles.resultTitle}>Résultat</Text>
            <Text style={styles.resultText}>{result}</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function getEventByIdFromAll(id: string, events: Event[]): Event | undefined {
  return events.find(e => e.id === id);
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: { fontSize: 24, fontWeight: '700', color: '#0f172a', marginBottom: 4 },
  subheader: { fontSize: 14, color: '#64748b', marginBottom: 16 },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fffbeb',
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
    gap: 8,
    borderWidth: 1,
    borderColor: '#fde68a',
  },
  warningText: { flex: 1, fontSize: 13, color: '#92400e', fontWeight: '500' },
  typeScroll: { marginBottom: 16 },
  typeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 24,
    backgroundColor: '#f1f5f9',
    marginRight: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 6,
  },
  typeChipActive: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  typeChipText: { fontSize: 14, fontWeight: '600', color: '#475569' },
  typeChipTextActive: { color: '#fff' },
  label: { fontSize: 14, fontWeight: '600', color: '#334155', marginBottom: 8, marginTop: 8 },
  textarea: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    padding: 14,
    fontSize: 15,
    backgroundColor: '#fff',
    color: '#0f172a',
    height: 100,
    textAlignVertical: 'top',
  },
  submitBtn: {
    backgroundColor: '#2563eb',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 12,
  },
  submitBtnDisabled: { opacity: 0.5 },
  submitBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  statusBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 20,
    padding: 16,
  },
  statusText: { fontSize: 14, color: '#475569', fontWeight: '500' },
  errorBox: {
    backgroundColor: '#fef2f2',
    borderRadius: 10,
    padding: 16,
    marginTop: 20,
    borderWidth: 1,
    borderColor: '#fecaca',
    alignItems: 'center',
  },
  errorText: { fontSize: 14, color: '#991b1b', marginTop: 8, textAlign: 'center' },
  retryBtn: { marginTop: 12, paddingHorizontal: 20, paddingVertical: 8, backgroundColor: '#dc2626', borderRadius: 8 },
  retryText: { color: '#fff', fontWeight: '600' },
  resultBox: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginTop: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cacheBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    backgroundColor: '#d1fae5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginBottom: 8,
  },
  cacheText: { fontSize: 12, color: '#065f46', fontWeight: '600' },
  resultTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a', marginBottom: 8 },
  resultText: { fontSize: 15, color: '#334155', lineHeight: 22 },
  keyBox: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  keyInput: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    backgroundColor: '#f8fafc',
  },
  keyBtn: {
    backgroundColor: '#0f172a',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    marginTop: 10,
  },
  keyBtnText: { color: '#fff', fontWeight: '600' },
  keyHint: { fontSize: 12, color: '#64748b', marginTop: 8 },
  showKeyLink: { marginBottom: 12 },
  showKeyText: { color: '#2563eb', fontWeight: '600', fontSize: 14 },
});
