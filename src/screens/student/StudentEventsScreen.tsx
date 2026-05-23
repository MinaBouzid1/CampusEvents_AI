import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  RefreshControl,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { Event, EventCategory } from '../../types';
import { getAllEvents, searchEvents, getUpcomingEvents, getPastEvents, getEventsByCategory } from '../../database/events';
import { isUserFavorite } from '../../database/favorites';
import { isUserRegistered } from '../../database/registrations';
import { useAuth } from '../../context/AuthContext';

type StudentNav = NativeStackNavigationProp<RootStackParamList>;

const CATEGORIES: (EventCategory | 'All')[] = ['All', 'Talk', 'Workshop', 'Club', 'Exam', 'Other'];
const PERIODS = ['All', 'Upcoming', 'Past'] as const;
type Period = typeof PERIODS[number];

export default function StudentEventsScreen() {
  const [events, setEvents] = useState<Event[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<EventCategory | 'All'>('All');
  const [selectedPeriod, setSelectedPeriod] = useState<Period>('All');
  const [refreshing, setRefreshing] = useState(false);
  const [registrationStatus, setRegistrationStatus] = useState<Record<string, boolean>>({});
  const [favoriteStatus, setFavoriteStatus] = useState<Record<string, boolean>>({});
  const navigation = useNavigation<StudentNav>();
  const { user } = useAuth();

  const loadEvents = useCallback(() => {
    let data: Event[] = [];
    if (searchQuery.trim()) {
      data = searchEvents(searchQuery.trim());
    } else if (selectedCategory !== 'All') {
      data = getEventsByCategory(selectedCategory);
    } else if (selectedPeriod === 'Upcoming') {
      data = getUpcomingEvents();
    } else if (selectedPeriod === 'Past') {
      data = getPastEvents();
    } else {
      data = getAllEvents();
    }

    // Sort by date
    data.sort((a, b) => new Date(a.startDateTime).getTime() - new Date(b.startDateTime).getTime());
    setEvents(data);

    if (user) {
      const regMap: Record<string, boolean> = {};
      const favMap: Record<string, boolean> = {};
      for (const event of data) {
        regMap[event.id] = isUserRegistered(event.id, user.email);
        favMap[event.id] = isUserFavorite(event.id, user.email);
      }
      setRegistrationStatus(regMap);
      setFavoriteStatus(favMap);
    }
  }, [searchQuery, selectedCategory, selectedPeriod, user]);

  useFocusEffect(loadEvents);

  const onRefresh = () => {
    setRefreshing(true);
    loadEvents();
    setRefreshing(false);
  };

  const renderItem = ({ item }: { item: Event }) => {
    const isPast = new Date(item.startDateTime) < new Date();
    const isFull = item.capacity !== undefined && item.registeredCount >= item.capacity;
    const isRegistered = registrationStatus[item.id];
    const isFav = favoriteStatus[item.id];

    return (
      <TouchableOpacity style={[styles.card, isPast && styles.cardPast]} onPress={() => navigation.navigate('EventDetails', { eventId: item.id })}>
        <View style={styles.cardHeader}>
          <View style={[styles.badge, { backgroundColor: getCategoryColor(item.category) }]}>
            <Text style={styles.badgeText}>{item.category}</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {isRegistered && <Ionicons name="checkmark-circle" size={20} color="#10b981" />}
            {isFav && <Ionicons name="heart" size={20} color="#ef4444" />}
          </View>
        </View>
        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.meta}>📅 {formatDate(item.startDateTime)}</Text>
        <Text style={styles.meta}>📍 {item.locationName}</Text>
        {item.capacity !== undefined && (
          <Text style={[styles.meta, isFull && styles.fullText]}>
            🪑 {item.registeredCount} / {item.capacity}
            {isFull ? ' (Complet)' : ''}
          </Text>
        )}
        {isPast && <Text style={styles.pastBadge}>Terminé</Text>}
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.searchBar}>
        <Ionicons name="search" size={18} color="#94a3b8" />
        <TextInput
          style={styles.searchInput}
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Rechercher un événement..."
          placeholderTextColor="#94a3b8"
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={18} color="#94a3b8" />
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.filters}>
        <FlatList
          horizontal
          data={CATEGORIES}
          keyExtractor={c => c}
          showsHorizontalScrollIndicator={false}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.filterChip, selectedCategory === item && styles.filterChipActive]}
              onPress={() => setSelectedCategory(item)}
            >
              <Text style={[styles.filterChipText, selectedCategory === item && styles.filterChipTextActive]}>
                {item === 'All' ? 'Tous' : item}
              </Text>
            </TouchableOpacity>
          )}
          contentContainerStyle={{ paddingHorizontal: 12 }}
        />
      </View>

      <View style={styles.periodFilters}>
        {PERIODS.map(p => (
          <TouchableOpacity
            key={p}
            style={[styles.periodChip, selectedPeriod === p && styles.periodChipActive]}
            onPress={() => setSelectedPeriod(p)}
          >
            <Text style={[styles.periodChipText, selectedPeriod === p && styles.periodChipTextActive]}>
              {p === 'All' ? 'Tous' : p === 'Upcoming' ? 'À venir' : 'Passés'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={events}
        keyExtractor={e => e.id}
        renderItem={renderItem}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="calendar-outline" size={48} color="#cbd5e1" />
            <Text style={styles.emptyText}>Aucun événement trouvé</Text>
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
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 10,
    marginHorizontal: 16,
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  searchInput: { flex: 1, marginLeft: 8, fontSize: 15, color: '#0f172a' },
  filters: { marginTop: 12, marginBottom: 4 },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  filterChipActive: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  filterChipText: { fontSize: 13, fontWeight: '500', color: '#475569' },
  filterChipTextActive: { color: '#fff' },
  periodFilters: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 8,
    paddingHorizontal: 16,
  },
  periodChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  periodChipActive: { backgroundColor: '#0f172a', borderColor: '#0f172a' },
  periodChipText: { fontSize: 12, fontWeight: '500', color: '#475569' },
  periodChipTextActive: { color: '#fff' },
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
  cardPast: { opacity: 0.7, backgroundColor: '#f8fafc' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  title: { fontSize: 17, fontWeight: '700', color: '#0f172a', marginBottom: 6 },
  meta: { fontSize: 14, color: '#475569', marginTop: 2 },
  fullText: { color: '#dc2626', fontWeight: '600' },
  pastBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: '#94a3b8',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    fontSize: 11,
    color: '#fff',
    fontWeight: '600',
  },
  empty: { alignItems: 'center', marginTop: 80 },
  emptyText: { fontSize: 16, fontWeight: '600', color: '#334155', marginTop: 12 },
});
