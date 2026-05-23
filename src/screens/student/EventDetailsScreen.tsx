import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useRoute } from '@react-navigation/native';
import { RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { Event } from '../../types';
import { getEventById, incrementRegisteredCount, decrementRegisteredCount } from '../../database/events';
import { createRegistration, deleteRegistration, isUserRegistered } from '../../database/registrations';
import { addFavorite, removeFavorite, isUserFavorite } from '../../database/favorites';
import { useAuth } from '../../context/AuthContext';
import * as Crypto from 'expo-crypto';

type DetailsRoute = RouteProp<RootStackParamList, 'EventDetails'>;

export default function EventDetailsScreen() {
  const route = useRoute<DetailsRoute>();
  const { eventId } = route.params;
  const { user } = useAuth();

  const [event, setEvent] = useState<Event | null>(null);
  const [isRegistered, setIsRegistered] = useState(false);
  const [isFav, setIsFav] = useState(false);

  const loadData = useCallback(() => {
    const ev = getEventById(eventId);
    setEvent(ev);
    if (ev && user) {
      setIsRegistered(isUserRegistered(eventId, user.email));
      setIsFav(isUserFavorite(eventId, user.email));
    }
  }, [eventId, user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRegister = () => {
    if (!event || !user) return;
    const isPast = new Date(event.startDateTime) < new Date();
    const isFull = event.capacity !== undefined && event.registeredCount >= event.capacity;

    if (isPast) {
      Alert.alert('Impossible', "Cet événement est déjà passé.");
      return;
    }
    if (isFull) {
      Alert.alert('Complet', "Cet événement a atteint sa capacité maximale.");
      return;
    }
    if (isRegistered) {
      deleteRegistration(event.id, user.email);
      decrementRegisteredCount(event.id);
      setIsRegistered(false);
      Alert.alert('Annulé', 'Votre inscription a été annulée.');
    } else {
      createRegistration({
        id: Crypto.randomUUID(),
        eventId: event.id,
        userId: user.email,
        createdAt: new Date().toISOString(),
        status: 'confirmed',
      });
      incrementRegisteredCount(event.id);
      setIsRegistered(true);
      Alert.alert('Inscrit', 'Vous êtes inscrit à cet événement !');
    }
    loadData();
  };

  const handleFavorite = () => {
    if (!event || !user) return;
    if (isFav) {
      removeFavorite(event.id, user.email);
      setIsFav(false);
    } else {
      addFavorite({ eventId: event.id, userId: user.email, createdAt: new Date().toISOString() });
      setIsFav(true);
    }
  };

  if (!event) {
    return (
      <View style={styles.center}>
        <Text>Événement introuvable</Text>
      </View>
    );
  }

  const isPast = new Date(event.startDateTime) < new Date();
  const isFull = event.capacity !== undefined && event.registeredCount >= event.capacity;

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
      <View style={[styles.badge, { backgroundColor: getCategoryColor(event.category) }]}>
        <Text style={styles.badgeText}>{event.category}</Text>
      </View>

      <Text style={styles.title}>{event.title}</Text>

      <View style={styles.infoRow}>
        <Ionicons name="calendar" size={18} color="#64748b" />
        <Text style={styles.infoText}>Début: {formatDate(event.startDateTime)}</Text>
      </View>
      {event.endDateTime && (
        <View style={styles.infoRow}>
          <Ionicons name="time" size={18} color="#64748b" />
          <Text style={styles.infoText}>Fin: {formatDate(event.endDateTime)}</Text>
        </View>
      )}
      <View style={styles.infoRow}>
        <Ionicons name="location" size={18} color="#64748b" />
        <Text style={styles.infoText}>{event.locationName}</Text>
      </View>
      {event.locationAddress && (
        <View style={styles.infoRow}>
          <Ionicons name="navigate" size={18} color="#64748b" />
          <Text style={styles.infoText}>{event.locationAddress}</Text>
        </View>
      )}
      <View style={styles.infoRow}>
        <Ionicons name="person" size={18} color="#64748b" />
        <Text style={styles.infoText}>{event.organizerName}</Text>
      </View>
      {event.capacity !== undefined && (
        <View style={styles.infoRow}>
          <Ionicons name="people" size={18} color="#64748b" />
          <Text style={styles.infoText}>
            {event.registeredCount} / {event.capacity} inscrits
            {isFull ? ' (Complet)' : ''}
          </Text>
        </View>
      )}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Description</Text>
        <Text style={styles.description}>{event.description}</Text>
      </View>

      {event.tags && event.tags.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Tags</Text>
          <View style={styles.tags}>
            {event.tags.map(tag => (
              <View key={tag} style={styles.tagChip}>
                <Text style={styles.tagText}>{tag}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.actionBtn, isRegistered ? styles.cancelBtn : styles.registerBtn,
            (isPast || isFull) && !isRegistered && styles.disabledBtn]}
          onPress={handleRegister}
          disabled={(isPast || isFull) && !isRegistered}
        >
          <Ionicons
            name={isRegistered ? 'close-circle' : 'checkmark-circle'}
            size={20}
            color={isRegistered ? '#dc2626' : '#fff'}
          />
          <Text style={[styles.actionBtnText, isRegistered && styles.cancelBtnText]}>
            {isRegistered ? 'Annuler inscription' : "S'inscrire"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.actionBtn, styles.favBtn]} onPress={handleFavorite}>
          <Ionicons name={isFav ? 'heart' : 'heart-outline'} size={20} color="#ef4444" />
          <Text style={[styles.actionBtnText, styles.favBtnText]}>
            {isFav ? 'Retirer des favoris' : 'Ajouter aux favoris'}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function getCategoryColor(cat: string): string {
  switch (cat) {
    case 'Talk': return '#3b82f6';
    case 'Workshop': return '#8b5cf6';
    case 'Club': return '#10b981';
    case 'Exam': return '#ef4444';
    default: return '#64748b';
  }
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20, marginBottom: 12 },
  badgeText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  title: { fontSize: 24, fontWeight: '700', color: '#0f172a', marginBottom: 16 },
  infoRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10, gap: 10 },
  infoText: { fontSize: 15, color: '#475569' },
  section: { marginTop: 20 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: '#0f172a', marginBottom: 8 },
  description: { fontSize: 15, color: '#334155', lineHeight: 22 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tagChip: { backgroundColor: '#f1f5f9', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1, borderColor: '#e2e8f0' },
  tagText: { fontSize: 13, color: '#475569', fontWeight: '500' },
  actions: { marginTop: 28, gap: 12 },
  actionBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 14, borderRadius: 10, gap: 8 },
  registerBtn: { backgroundColor: '#2563eb' },
  cancelBtn: { backgroundColor: '#fef2f2', borderWidth: 1, borderColor: '#fecaca' },
  favBtn: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#e2e8f0' },
  disabledBtn: { backgroundColor: '#e2e8f0', opacity: 0.6 },
  actionBtnText: { fontSize: 16, fontWeight: '600', color: '#fff' },
  cancelBtnText: { color: '#dc2626' },
  favBtnText: { color: '#ef4444' },
});
