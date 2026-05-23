import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { Event } from '../../types';
import { getRegistrationsByUser, cancelRegistration, deleteRegistration } from '../../database/registrations';
import { getEventById, decrementRegisteredCount } from '../../database/events';
import { useAuth } from '../../context/AuthContext';

type StudentNav = NativeStackNavigationProp<RootStackParamList>;

export default function MyRegistrationsScreen() {
  const [events, setEvents] = useState<Event[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const { user } = useAuth();
  const navigation = useNavigation<StudentNav>();

  const loadRegistrations = useCallback(() => {
    if (!user) return;
    const regs = getRegistrationsByUser(user.email);
    const evs: Event[] = [];
    for (const r of regs) {
      const ev = getEventById(r.eventId);
      if (ev) evs.push(ev);
    }
    evs.sort((a, b) => new Date(a.startDateTime).getTime() - new Date(b.startDateTime).getTime());
    setEvents(evs);
  }, [user]);

  useFocusEffect(loadRegistrations);

  const onRefresh = () => {
    setRefreshing(true);
    loadRegistrations();
    setRefreshing(false);
  };

  const handleCancel = (eventId: string, eventTitle: string) => {
    if (!user) return;
    Alert.alert(
      'Annuler l\'inscription',
      `Voulez-vous annuler votre inscription à "${eventTitle}" ?`,
      [
        { text: 'Non', style: 'cancel' },
        {
          text: 'Oui, annuler',
          style: 'destructive',
          onPress: () => {
            deleteRegistration(eventId, user.email);
            decrementRegisteredCount(eventId);
            loadRegistrations();
            Alert.alert('Annulé', 'Votre inscription a été annulée.');
          },
        },
      ]
    );
  };

  const renderItem = ({ item }: { item: Event }) => {
    const isPast = new Date(item.startDateTime) < new Date();
    return (
      <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('EventDetails', { eventId: item.id })}>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <View style={[styles.badge, { backgroundColor: getCategoryColor(item.category) }]}>
              <Text style={styles.badgeText}>{item.category}</Text>
            </View>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.meta}>{formatDate(item.startDateTime)}</Text>
            <Text style={styles.meta}>📍 {item.locationName}</Text>
            {isPast && <Text style={styles.pastTag}>Terminé</Text>}
          </View>
          {!isPast && (
            <TouchableOpacity style={styles.cancelBtn} onPress={() => handleCancel(item.id, item.title)}>
              <Ionicons name="close-circle" size={22} color="#dc2626" />
            </TouchableOpacity>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={events}
        keyExtractor={e => e.id}
        renderItem={renderItem}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="checkbox-outline" size={48} color="#cbd5e1" />
            <Text style={styles.emptyText}>Aucune inscription</Text>
            <Text style={styles.emptySub}>Inscrivez-vous à des événements depuis le catalogue</Text>
          </View>
        }
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
      />
    </View>
  );
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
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
  row: { flexDirection: 'row', alignItems: 'center' },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, marginBottom: 8 },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  title: { fontSize: 17, fontWeight: '700', color: '#0f172a', marginBottom: 4 },
  meta: { fontSize: 14, color: '#475569', marginTop: 2 },
  pastTag: { fontSize: 12, color: '#94a3b8', marginTop: 6, fontStyle: 'italic' },
  cancelBtn: { padding: 8, marginLeft: 12 },
  empty: { alignItems: 'center', marginTop: 100 },
  emptyText: { fontSize: 16, fontWeight: '600', color: '#334155', marginTop: 12 },
  emptySub: { fontSize: 14, color: '#64748b', marginTop: 6, textAlign: 'center', paddingHorizontal: 40 },
});
