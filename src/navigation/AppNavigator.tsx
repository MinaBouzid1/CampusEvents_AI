import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '../context/AuthContext';
import LoginScreen from '../screens/LoginScreen';
import AdminEventsScreen from '../screens/admin/AdminEventsScreen';
import AdminEventFormScreen from '../screens/admin/AdminEventFormScreen';
import StudentEventsScreen from '../screens/student/StudentEventsScreen';
import EventDetailsScreen from '../screens/student/EventDetailsScreen';
import FavoritesScreen from '../screens/student/FavoritesScreen';
import MyRegistrationsScreen from '../screens/student/MyRegistrationsScreen';
import AssistantScreen from '../screens/student/AssistantScreen';

export type RootStackParamList = {
  Login: undefined;
  AdminMain: undefined;
  AdminEventForm: { eventId?: string } | undefined;
  StudentMain: undefined;
  EventDetails: { eventId: string };
  Assistant: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator();

function AdminTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: '#2563eb',
        tabBarInactiveTintColor: '#64748b',
        headerShown: true,
      }}
    >
      <Tab.Screen
        name="Events"
        component={AdminEventsScreen}
        options={{
          title: 'Gestion Événements',
          tabBarIcon: ({ color, size }) => <Ionicons name="calendar" size={size} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
}

function StudentTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: '#2563eb',
        tabBarInactiveTintColor: '#64748b',
        headerShown: true,
      }}
    >
      <Tab.Screen
        name="Events"
        component={StudentEventsScreen}
        options={{
          title: 'Événements',
          tabBarIcon: ({ color, size }) => <Ionicons name="search" size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="Favorites"
        component={FavoritesScreen}
        options={{
          title: 'Favoris',
          tabBarIcon: ({ color, size }) => <Ionicons name="heart" size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="Registrations"
        component={MyRegistrationsScreen}
        options={{
          title: 'Inscriptions',
          tabBarIcon: ({ color, size }) => <Ionicons name="checkbox" size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="Assistant"
        component={AssistantScreen}
        options={{
          title: 'Assistant IA',
          tabBarIcon: ({ color, size }) => <Ionicons name="sparkles" size={size} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!user ? (
        <Stack.Screen name="Login" component={LoginScreen} />
      ) : user.role === 'admin' ? (
        <>
          <Stack.Screen name="AdminMain" component={AdminTabs} />
          <Stack.Screen
            name="AdminEventForm"
            component={AdminEventFormScreen}
            options={{ headerShown: true, title: 'Événement' }}
          />
        </>
      ) : (
        <>
          <Stack.Screen name="StudentMain" component={StudentTabs} />
          <Stack.Screen
            name="EventDetails"
            component={EventDetailsScreen}
            options={{ headerShown: true, title: 'Détails' }}
          />
        </>
      )}
    </Stack.Navigator>
  );
}
