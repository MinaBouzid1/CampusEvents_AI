import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  Switch,
} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as Crypto from 'expo-crypto';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { Event, EventCategory } from '../../types';
import { createEvent, updateEvent, getEventById } from '../../database/events';

type FormRoute = RouteProp<RootStackParamList, 'AdminEventForm'>;

const CATEGORIES: EventCategory[] = ['Talk', 'Workshop', 'Club', 'Exam', 'Other'];

export default function AdminEventFormScreen() {
  const route = useRoute<FormRoute>();
  const navigation = useNavigation();
  const eventId = route.params?.eventId;
  const isEditing = !!eventId;

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<EventCategory>('Talk');
  const [startDateTime, setStartDateTime] = useState('');
  const [endDateTime, setEndDateTime] = useState('');
  const [locationName, setLocationName] = useState('');
  const [locationAddress, setLocationAddress] = useState('');
  const [organizerName, setOrganizerName] = useState('');
  const [capacity, setCapacity] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [tags, setTags] = useState('');
  const [hasEndDate, setHasEndDate] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (eventId) {
      const event = getEventById(eventId);
      if (event) {
        setTitle(event.title);
        setDescription(event.description);
        setCategory(event.category);
        setStartDateTime(event.startDateTime);
        if (event.endDateTime) {
          setEndDateTime(event.endDateTime);
          setHasEndDate(true);
        }
        setLocationName(event.locationName);
        setLocationAddress(event.locationAddress || '');
        setOrganizerName(event.organizerName);
        setCapacity(event.capacity?.toString() || '');
        setImageUrl(event.imageUrl || '');
        setTags(event.tags?.join(', ') || '');
      }
    }
  }, [eventId]);

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!title.trim()) newErrors.title = 'Le titre est obligatoire';
    if (!description.trim()) newErrors.description = 'La description est obligatoire';
    if (!startDateTime.trim()) newErrors.startDateTime = 'La date de début est obligatoire';
    if (!locationName.trim()) newErrors.locationName = 'Le lieu est obligatoire';
    if (!organizerName.trim()) newErrors.organizerName = "L'organisateur est obligatoire";

    const startDate = new Date(startDateTime);
    if (isNaN(startDate.getTime())) {
      newErrors.startDateTime = 'Format de date invalide (ISO 8601 attendu, ex: 2026-05-10T14:00)';
    }

    if (hasEndDate && endDateTime) {
      const endDate = new Date(endDateTime);
      if (isNaN(endDate.getTime())) {
        newErrors.endDateTime = 'Format de date invalide';
      } else if (endDate <= startDate) {
        newErrors.endDateTime = 'La date de fin doit être postérieure à la date de début';
      }
    }

    if (capacity) {
      const cap = parseInt(capacity, 10);
      if (isNaN(cap) || cap <= 0) {
        newErrors.capacity = 'La capacité doit être un entier positif';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = () => {
    if (!validate()) return;

    const event: Event = {
      id: eventId || Crypto.randomUUID(),
      title: title.trim(),
      description: description.trim(),
      category,
      startDateTime,
      endDateTime: hasEndDate ? endDateTime || undefined : undefined,
      locationName: locationName.trim(),
      locationAddress: locationAddress.trim() || undefined,
      organizerName: organizerName.trim(),
      capacity: capacity ? parseInt(capacity, 10) : undefined,
      registeredCount: 0,
      imageUrl: imageUrl.trim() || undefined,
      tags: tags.split(',').map(t => t.trim()).filter(Boolean),
      createdAt: new Date().toISOString(),
    };

    if (isEditing) {
      updateEvent(event);
      Alert.alert('Succès', 'Événement modifié avec succès');
    } else {
      createEvent(event);
      Alert.alert('Succès', 'Événement créé avec succès');
    }
    navigation.goBack();
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <Text style={styles.header}>{isEditing ? 'Modifier' : 'Créer'} un événement</Text>

      <FormField label="Titre *" value={title} onChangeText={setTitle} error={errors.title} />
      <FormField
        label="Description *"
        value={description}
        onChangeText={setDescription}
        error={errors.description}
        multiline
        numberOfLines={4}
      />

      <Text style={styles.label}>Catégorie *</Text>
      <View style={styles.chips}>
        {CATEGORIES.map(cat => (
          <TouchableOpacity
            key={cat}
            style={[styles.chip, category === cat && styles.chipActive]}
            onPress={() => setCategory(cat)}
          >
            <Text style={[styles.chipText, category === cat && styles.chipTextActive]}>{cat}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <FormField
        label="Date et heure de début * (YYYY-MM-DDTHH:mm)"
        value={startDateTime}
        onChangeText={setStartDateTime}
        error={errors.startDateTime}
        placeholder="2026-05-10T14:00"
      />

      <View style={styles.row}>
        <Text style={styles.label}>Ajouter une date de fin</Text>
        <Switch value={hasEndDate} onValueChange={setHasEndDate} />
      </View>
      {hasEndDate && (
        <FormField
          label="Date et heure de fin"
          value={endDateTime}
          onChangeText={setEndDateTime}
          error={errors.endDateTime}
          placeholder="2026-05-10T16:00"
        />
      )}

      <FormField label="Lieu *" value={locationName} onChangeText={setLocationName} error={errors.locationName} />
      <FormField
        label="Adresse du lieu"
        value={locationAddress}
        onChangeText={setLocationAddress}
        placeholder="Optionnel"
      />
      <FormField label="Organisateur *" value={organizerName} onChangeText={setOrganizerName} error={errors.organizerName} />
      <FormField
        label="Capacité maximale"
        value={capacity}
        onChangeText={setCapacity}
        error={errors.capacity}
        keyboardType="number-pad"
        placeholder="Optionnel"
      />
      <FormField label="URL de l'image" value={imageUrl} onChangeText={setImageUrl} placeholder="Optionnel" />
      <FormField
        label="Tags"
        value={tags}
        onChangeText={setTags}
        placeholder="Séparés par des virgules (ex: IA, carrière, data)"
      />

      <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
        <Text style={styles.saveButtonText}>{isEditing ? 'Modifier' : 'Créer'} l'événement</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

function FormField({
  label,
  value,
  onChangeText,
  error,
  multiline,
  numberOfLines,
  keyboardType,
  placeholder,
}: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  error?: string;
  multiline?: boolean;
  numberOfLines?: number;
  keyboardType?: 'default' | 'number-pad';
  placeholder?: string;
}) {
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[styles.input, multiline && styles.inputMultiline, error && styles.inputError]}
        value={value}
        onChangeText={onChangeText}
        multiline={multiline}
        numberOfLines={numberOfLines}
        keyboardType={keyboardType}
        placeholder={placeholder}
      />
      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: { fontSize: 22, fontWeight: '700', color: '#0f172a', marginBottom: 20 },
  label: { fontSize: 14, fontWeight: '600', color: '#334155', marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    backgroundColor: '#fff',
    color: '#0f172a',
  },
  inputMultiline: { textAlignVertical: 'top', height: 100 },
  inputError: { borderColor: '#dc2626' },
  errorText: { color: '#dc2626', fontSize: 13, marginTop: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  chipActive: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  chipText: { fontSize: 13, fontWeight: '500', color: '#475569' },
  chipTextActive: { color: '#fff' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  saveButton: {
    backgroundColor: '#2563eb',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  saveButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
