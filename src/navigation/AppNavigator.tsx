import React, { useEffect, useState } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { NavigationContainer, useNavigationContainerRef } from '@react-navigation/native';
import { Text, View, Modal, StyleSheet, TouchableOpacity, Alert, ActivityIndicator, DeviceEventEmitter } from 'react-native';
import CalendarPicker from 'react-native-calendar-picker';
import ShareMenu, { ShareCallback } from 'react-native-share-menu';
import { v4 as uuidv4 } from 'uuid';

import DashboardScreen from '../screens/DashboardScreen';
import ItineraryScreen from '../screens/ItineraryScreen';
import ProfileScreen from '../screens/ProfileScreen';
import { RootStackParamList, BottomTabParamList } from './types';
import Icon from 'react-native-vector-icons/Ionicons';
import Feather from 'react-native-vector-icons/Feather';
import { getDbConnection, dbAddPlace, getPlacesByDate } from '../Database';

const Tab = createBottomTabNavigator<BottomTabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

function HomeTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName = 'home';
          if (route.name === 'DashboardTab') {
            iconName = focused ? 'calendar' : 'calendar-outline';
          } else if (route.name === 'ProfileTab') {
            iconName = focused ? 'person' : 'person-outline';
          }
          return <Icon name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#00adf5',
        tabBarInactiveTintColor: 'gray',
        headerShown: false,
      })}
    >
      <Tab.Screen name="DashboardTab" component={DashboardScreen} options={{ title: 'Dashboard' }} />
      <Tab.Screen name="ProfileTab" component={ProfileScreen} options={{ title: 'Profile' }} />
    </Tab.Navigator>
  );
}

function ShareHandlerWrapper({ children }: { children: React.ReactNode }) {
  const [modalVisible, setModalVisible] = useState(false);
  const [sharedText, setSharedText] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const handleShare = (item: any) => {
    if (!item || !item.data) return;
    const textData = Array.isArray(item.data) ? item.data[0] : item.data;
    if (typeof textData === 'string') {
      setSharedText(textData);
      setModalVisible(true);
    }
  };

  useEffect(() => {
    ShareMenu.getInitialShare(handleShare);
    const listener = ShareMenu.addNewShareListener(handleShare);
    return () => {
      listener.remove();
    };
  }, []);

  const expandUrl = async (inputUrl: string): Promise<string> => {
    if (!inputUrl || (!inputUrl.includes('goo.gl') && !inputUrl.includes('maps.app.goo.gl'))) return inputUrl;
    try {
      const response = await fetch(inputUrl, { method: 'HEAD' });
      if (response.url && response.url !== inputUrl) {
        return response.url;
      }
      if (!response.url || response.url === inputUrl) {
         const getResponse = await fetch(inputUrl, { method: 'GET' });
         if (getResponse.url && getResponse.url !== inputUrl) {
            return getResponse.url;
         }
      }
      return inputUrl;
    } catch (error) {
      try {
        const response = await fetch(inputUrl, { method: 'GET' });
        return response.url && response.url !== inputUrl ? response.url : inputUrl;
      } catch (err) {
        return inputUrl;
      }
    }
  };

  const extractNameFromUrl = (url: string, fallbackName: string): string => {
    const placeMatch = url.match(/\/(?:place|search)\/([^\/?]+)/);
    if (placeMatch && placeMatch[1]) {
      return decodeURIComponent(placeMatch[1].replace(/\+/g, ' ')).split('@')[0].trim();
    }
    const qMatch = url.match(/[\?&]q=([^&]+)/);
    if (qMatch && qMatch[1]) {
      return decodeURIComponent(qMatch[1].replace(/\+/g, ' ')).split('@')[0].trim();
    }
    return fallbackName;
  };

  const onDateChange = async (date: any) => {
    if (date) {
      setIsSaving(true);
      const d = new Date(date);
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const dateString = `${year}-${month}-${day}`;
      
      try {
        // Parse Google Maps text: it usually looks like "Place Name \n Address \n https://goo.gl/..."
        let name = "Shared Place";
        let url = "";

        const lines = sharedText.split('\n');
        if (lines.length > 0 && lines[0].trim()) {
           name = lines[0].trim();
        }
        
        // Extract URL using regex
        const urlMatch = sharedText.match(/(https?:\/\/[^\s]+)/);
        if (urlMatch) {
          url = urlMatch[0];
          if (lines.length === 1) {
            name = "Shared Place Link"; // If only URL was shared
          }
        }

        let finalUrl = url;
        if (url) {
          finalUrl = await expandUrl(url);
          name = extractNameFromUrl(finalUrl, name);
        }

        const db = await getDbConnection();
        const existingPlaces = await getPlacesByDate(db, dateString);
        await dbAddPlace(db, dateString, {
          id: uuidv4(),
          name,
          url: finalUrl,
          isDone: false
        }, existingPlaces.length);

        setModalVisible(false);
        setIsSaving(false);
        setSharedText("");
        DeviceEventEmitter.emit('RefreshDashboard');
        Alert.alert("Success", "Place added to your itinerary for " + dateString + "!");
      } catch (err) {
        console.error("Error saving shared place:", err);
        setIsSaving(false);
      }
    }
  };
  return (
    <View style={{ flex: 1 }}>
      {children}
      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
           <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Add to Itinerary</Text>
              <Text style={styles.modalSub}>Select a date for this place</Text>
              {isSaving ? (
                <View style={{ padding: 40, alignItems: 'center' }}>
                  <ActivityIndicator size="large" color="#3B82F6" />
                  <Text style={{ marginTop: 12, color: '#64748B' }}>Extracting location details...</Text>
                </View>
              ) : (
                <CalendarPicker
                   onDateChange={onDateChange}
                   selectedDayColor="#3B82F6"
                   selectedDayTextColor="#ffffff"
                   textStyle={{
                     fontFamily: 'System',
                     color: '#334155',
                     fontWeight: '500' as const
                   }}
                   monthTitleStyle={{
                     fontWeight: 'bold' as const,
                     fontSize: 22,
                     color: '#0F172A'
                   }}
                   yearTitleStyle={{
                     fontWeight: 'bold' as const,
                     fontSize: 22,
                     color: '#0F172A'
                   }}
                   previousComponent={<Feather name="chevron-left" size={28} color="#3B82F6" />}
                   nextComponent={<Feather name="chevron-right" size={28} color="#3B82F6" />}
                />
              )}
              <TouchableOpacity 
                onPress={() => {
                  if (!isSaving) setModalVisible(false);
                }} 
                style={[styles.cancelButton, isSaving && { opacity: 0.5 }]}
                disabled={isSaving}
              >
                 <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
           </View>
        </View>
      </Modal>
    </View>
  );
}

export default function AppNavigator() {
  const navigationRef = useNavigationContainerRef();

  return (
    <ShareHandlerWrapper>
      <NavigationContainer ref={navigationRef}>
        <Stack.Navigator>
          <Stack.Screen 
            name="HomeTabs" 
            component={HomeTabs} 
            options={{ title: 'Triply', headerTitleAlign: 'center' }} 
          />
          <Stack.Screen 
            name="Itinerary" 
            component={ItineraryScreen} 
            options={({ route }) => ({ title: `Itinerary - ${route.params.date}` })}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </ShareHandlerWrapper>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    width: '90%',
    alignItems: 'center'
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  modalSub: {
    fontSize: 16,
    color: '#666',
    marginBottom: 20,
  },
  cancelButton: {
    marginTop: 20,
    padding: 12,
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
    width: '100%',
    alignItems: 'center'
  },
  cancelText: {
    color: '#64748B',
    fontWeight: 'bold',
    fontSize: 16,
  }
});
