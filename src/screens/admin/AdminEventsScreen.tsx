import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { Event } from '../../types';
import { getAllEvents, deleteEvent } from '../../database/events';
import { useAuth } from '../../context/AuthContext';

type AdminNav = NativeStackNavigationProp<RootStackParamList>;

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default function AdminEventsScreen() {
  const [events, setEvents] = useState<Event[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const navigation = useNavigation<AdminNav>();
  const { logout, user } = useAuth();

  const loadEvents = useCallback(() => {
    setEvents(getAllEvents());
  }, []);

  useFocusEffect(loadEvents);

  const onRefresh = () => {
    setRefreshing(true);
    loadEvents();
    setRefreshing(false);
  };

  const handleDelete = (event: Event) => {
    Alert.alert(
      'Confirmer la suppression',
      `Supprimer "${event.title}" ? Cette action est irréversible et supprimera aussi les inscriptions et favoris associés.`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: () => {
            deleteEvent(event.id);
            loadEvents();
          },
        },
      ]
    );
  };

  const renderItem = ({ item }: { item: Event }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={[styles.badge, { backgroundColor: getCategoryColor(item.category) }]}>
          <Text style={styles.badgeText}>{item.category}</Text>
        </View>
        <View style={styles.actions}>
          <TouchableOpacity onPress={() => navigation.navigate('AdminEventForm', { eventId: item.id })}>
            <Ionicons name="create-outline" size={22} color="#2563eb" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => handleDelete(item)} style={{ marginLeft: 16 }}>
            <Ionicons name="trash-outline" size={22} color="#dc2626" />
          </TouchableOpacity>
        </View>
      </View>
      <Text style={styles.title}>{item.title}</Text>
      <Text style={styles.meta}>{formatDate(item.startDateTime)}</Text>
      <Text style={styles.meta}>📍 {item.locationName}</Text>
      <Text style={styles.meta}>👤 {item.organizerName}</Text>
      {item.capacity !== undefined && (
        <Text style={styles.meta}>
          🪑 {item.registeredCount} / {item.capacity} inscrits
        </Text>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={events}
        keyExtractor={e => e.id}
        renderItem={renderItem}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>Aucun événement dans le catalogue.</Text>
            <Text style={styles.emptySub}>Créez votre premier événement avec le bouton +</Text>
          </View>
        }
        contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
      />
      <TouchableOpacity style={styles.fab} onPress={() => navigation.navigate('AdminEventForm', {})}>
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>
      <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
        <Text style={styles.logoutText}>🚪 Déconnexion ({user?.email})</Text>
      </TouchableOpacity>
    </View>
  );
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
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  actions: { flexDirection: 'row', alignItems: 'center' },
  title: { fontSize: 17, fontWeight: '700', color: '#0f172a', marginBottom: 6 },
  meta: { fontSize: 14, color: '#475569', marginTop: 2 },
  empty: { alignItems: 'center', marginTop: 80 },
  emptyText: { fontSize: 16, fontWeight: '600', color: '#334155' },
  emptySub: { fontSize: 14, color: '#64748b', marginTop: 8, textAlign: 'center' },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 80,
    backgroundColor: '#2563eb',
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  logoutBtn: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  logoutText: { fontSize: 14, color: '#475569', fontWeight: '500' },
});
