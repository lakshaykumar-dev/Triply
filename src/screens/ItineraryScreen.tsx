import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, Linking, Modal, Alert, KeyboardAvoidingView, Platform, ActivityIndicator, PermissionsAndroid } from 'react-native';
import DraggableFlatList, { ScaleDecorator, RenderItemParams } from 'react-native-draggable-flatlist';
import { GestureHandlerRootView, Swipeable } from 'react-native-gesture-handler';
import { RouteProp, useRoute } from '@react-navigation/native';
import { RootStackParamList } from '../navigation/types';
import Feather from 'react-native-vector-icons/Feather';
import { getDbConnection, getPlacesByDate, dbAddPlace, dbUpdatePlace, dbRemovePlace, dbTogglePlaceDone, dbUpdatePlacesOrder } from '../Database';
import { Place } from '../StateContext';
import { v4 as uuidv4 } from 'uuid';
import { SQLiteDatabase } from 'react-native-sqlite-storage';
import { WebView } from 'react-native-webview';

type ItineraryScreenRouteProp = RouteProp<RootStackParamList, 'Itinerary'>;

export default function ItineraryScreen() {
  const route = useRoute<ItineraryScreenRouteProp>();
  const { date } = route.params;

  const [places, setPlaces] = useState<Place[]>([]);
  const [db, setDb] = useState<SQLiteDatabase | null>(null);

  const [addModalVisible, setAddModalVisible] = useState(false);
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');

  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingPlaceId, setEditingPlaceId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editUrl, setEditUrl] = useState('');

  const [isSaving, setIsSaving] = useState(false);

  const expandUrl = async (inputUrl: string): Promise<string> => {
    if (!inputUrl || !inputUrl.includes('goo.gl') && !inputUrl.includes('maps.app.goo.gl')) return inputUrl;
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
        console.warn("Could not expand URL:", err);
        return inputUrl;
      }
    }
  };

  useEffect(() => {
    if (Platform.OS === 'android') {
      PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION);
    }

    const loadData = async () => {
      try {
        const connection = await getDbConnection();
        setDb(connection);
        const fetchedPlaces = await getPlacesByDate(connection, date);
        setPlaces(fetchedPlaces);
      } catch (err) {
        console.error("Error loading SQLite db for itinerary:", err);
      }
    };
    loadData();
  }, [date]);

  const openAddModal = () => {
    setName('');
    setUrl('');
    setAddModalVisible(true);
  };

  const handleAddPlace = async () => {
    if (name.trim() && db) {
      setIsSaving(true);
      const finalUrl = await expandUrl(url.trim());
      const newPlace: Place = { id: uuidv4(), url: finalUrl, name: name.trim(), isDone: false };
      const updatedPlaces = [...places, newPlace];
      setPlaces(updatedPlaces);
      setName('');
      setUrl('');
      setAddModalVisible(false);
      await dbAddPlace(db, date, newPlace, updatedPlaces.length - 1);
      setIsSaving(false);
    }
  };

  const openEditModal = (place: Place) => {
    setEditingPlaceId(place.id);
    setEditName(place.name);
    setEditUrl(place.url);
    setEditModalVisible(true);
  };

  const handleEditSave = async () => {
    if (editingPlaceId && editName.trim() && db) {
      setIsSaving(true);
      const finalUrl = await expandUrl(editUrl.trim());
      setPlaces(prev => prev.map(p => p.id === editingPlaceId ? { ...p, name: editName.trim(), url: finalUrl } : p));
      await dbUpdatePlace(db, editingPlaceId, editName.trim(), finalUrl);
      setEditModalVisible(false);
      setEditingPlaceId(null);
      setIsSaving(false);
    }
  };

  const openUrl = (link: string) => {
    Linking.openURL(link).catch(err => console.error("Couldn't load page", err));
  };

  const removePlaceAction = async (id: string) => {
    if (db) {
      setPlaces(prev => prev.filter(p => p.id !== id));
      await dbRemovePlace(db, id);
    }
  };

  const confirmDelete = (id: string, name: string) => {
    Alert.alert(
      "Remove Place",
      `Are you sure you want to remove ${name} from your itinerary?`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Remove", style: "destructive", onPress: () => removePlaceAction(id) }
      ],
      { cancelable: true }
    );
  };

  const handleToggleDone = async (id: string) => {
    if (db) {
      const place = places.find(p => p.id === id);
      if (place) {
        setPlaces(prev => prev.map(p => p.id === id ? { ...p, isDone: !p.isDone } : p));
        await dbTogglePlaceDone(db, id, !place.isDone);
      }
    }
  };

  const handleDragEnd = async (newPlaces: Place[]) => {
    setPlaces(newPlaces);
    if (db) {
      await dbUpdatePlacesOrder(db, newPlaces);
    }
  };

  const getLocationQuery = (place: Place): string => {
    if (place.url) {
      // 1. Try to extract exact lat/lng coordinates if present (!3d... !4d...)
      const d3Match = place.url.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
      if (d3Match) {
         return `${d3Match[1]},${d3Match[2]}`;
      }

      // 2. Try the full address from the /place/ or /search/ route
      const placeMatch = place.url.match(/\/(?:place|search)\/([^\/?]+)/);
      if (placeMatch && placeMatch[1]) {
        const decoded = decodeURIComponent(placeMatch[1].replace(/\+/g, ' '));
        // If it looks like a generic name but we have @coordinates, use the coordinates for precision
        const atMatch = place.url.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
        if (decoded.split(' ').length <= 2 && atMatch) {
          return `${atMatch[1]},${atMatch[2]}`;
        }
        return decoded;
      }

      // 3. Fallback to extracting from q= parameter
      const qMatch = place.url.match(/[\?&]q=([^&]+)/);
      if (qMatch && qMatch[1]) {
        return decodeURIComponent(qMatch[1].replace(/\+/g, ' '));
      }
      
      // 4. Fallback to @lat,lng
      const atMatch = place.url.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
      if (atMatch) {
         return `${atMatch[1]},${atMatch[2]}`;
      }
    }
    // Final fallback is the user-provided name
    return place.name;
  };

  const mapUrl = useMemo(() => {
    const routePlaces = places.filter(p => !p.isDone);
    if (routePlaces.length === 0) return null;

    const destination = encodeURIComponent(getLocationQuery(routePlaces[routePlaces.length - 1]));
    
    let waypoints = '';
    if (routePlaces.length > 1) {
      const waypointsArray = routePlaces.slice(0, routePlaces.length - 1).map(p => getLocationQuery(p));
      waypoints = `&waypoints=${encodeURIComponent(waypointsArray.join('|'))}`;
    }

    return `https://www.google.com/maps/dir/?api=1&destination=${destination}${waypoints}`;
  }, [places]);

  const handleOpenRouteApp = () => {
    if (mapUrl) {
      Linking.openURL(mapUrl).catch(err => console.error("Couldn't open maps", err));
    } else {
      Alert.alert('No places', 'Add at least 1 pending place to create a route.');
    }
  };

  const renderRightActions = (item: Place) => (
    <View style={styles.swipeActionsContainer}>
      <TouchableOpacity 
        style={[styles.swipeAction, styles.editAction]} 
        onPress={() => openEditModal(item)}
      >
        <Feather name="edit-2" style={styles.swipeActionIcon} />
      </TouchableOpacity>
      <TouchableOpacity 
        style={[styles.swipeAction, styles.deleteAction]} 
        onPress={() => confirmDelete(item.id, item.name)}
      >
        <Feather name="trash-2" style={styles.swipeActionIcon} />
      </TouchableOpacity>
    </View>
  );

  const renderItem = ({ item, drag, isActive }: RenderItemParams<Place>) => {
    return (
      <ScaleDecorator>
        <View style={styles.swipeableContainer}>
          <Swipeable renderRightActions={() => renderRightActions(item)}>
            <View
              style={[
                styles.item,
                { backgroundColor: isActive ? '#f0f0f0' : '#ffffff' },
              ]}
            >
              <TouchableOpacity onLongPress={drag} onPressIn={drag} style={styles.dragHandle}>
                <Feather name="menu" style={styles.dragIcon} />
              </TouchableOpacity>
              
              <View style={styles.itemContent}>
                <Text style={[styles.itemName, item.isDone && styles.itemNameDone]}>{item.name}</Text>
                {!!item.url && <Text style={styles.itemUrl} numberOfLines={1}>{item.url}</Text>}
              </View>
              
              <View style={styles.mapPinContainer}>
                {!!item.url && (
                  <TouchableOpacity onPress={() => openUrl(item.url)} style={styles.iconButton}>
                    <Feather name="map-pin" style={styles.iconStyles} />
                  </TouchableOpacity>
                )}
              </View>

              <TouchableOpacity onPress={() => handleToggleDone(item.id)} style={styles.doneButton}>
                <Feather 
                  name={item.isDone ? 'check-circle' : 'circle'} 
                  style={[styles.doneIcon, item.isDone && styles.doneIconActive]} 
                />
              </TouchableOpacity>
            </View>
          </Swipeable>
        </View>
      </ScaleDecorator>
    );
  };

  return (
    <GestureHandlerRootView style={styles.container}>
      <View style={{ flex: 1 }}>
        <DraggableFlatList
          data={places}
          onDragEnd={({ data }) => handleDragEnd(data)}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          ListFooterComponent={
            mapUrl ? (
              <View style={styles.mapContainer}>
                <View pointerEvents="none" style={styles.webviewWrapper}>
                  <WebView 
                    source={{ uri: mapUrl }} 
                    style={styles.webview}
                    startInLoadingState={true}
                    geolocationEnabled={true}
                    renderLoading={() => (
                      <View style={styles.webviewLoaderContainer}>
                        <ActivityIndicator size="large" color="#3B82F6" />
                      </View>
                    )}
                  />
                </View>
                <TouchableOpacity style={styles.mapAppButton} onPress={handleOpenRouteApp}>
                  <Feather name="external-link" size={16} color="#FFFFFF" style={styles.routeIcon} />
                  <Text style={styles.routeButtonText}>Open in Google Maps App</Text>
                </TouchableOpacity>
              </View>
            ) : null
          }
          contentContainerStyle={styles.listContainer}
          ListEmptyComponent={<Text style={styles.emptyText}>No places added yet. Add some below!</Text>}
        />
      </View>

      <TouchableOpacity style={styles.fab} onPress={openAddModal}>
        <Feather name="plus" size={24} color="#FFFFFF" />
      </TouchableOpacity>

      {/* Add Place Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={addModalVisible}
        onRequestClose={() => setAddModalVisible(false)}
      >
        <KeyboardAvoidingView 
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalContent}>
            <Text style={styles.modalHeader}>Add Place</Text>
            <TextInput
              style={styles.input}
              placeholder="Place Name (e.g., Eiffel Tower)"
              placeholderTextColor="#888"
              value={name}
              onChangeText={setName}
            />
            <TextInput
              style={styles.input}
              placeholder="Google Maps URL (Optional)"
              placeholderTextColor="#888"
              value={url}
              onChangeText={setUrl}
              autoCapitalize="none"
              keyboardType="url"
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={styles.modalCancelButton} 
                onPress={() => setAddModalVisible(false)}
                disabled={isSaving}
              >
                <Text style={styles.modalCancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.modalSaveButton, (!name.trim() || isSaving) && styles.modalSaveButtonDisabled]} 
                onPress={handleAddPlace} 
                disabled={!name.trim() || isSaving}
              >
                {isSaving ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.modalSaveButtonText}>Add</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Edit Place Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={editModalVisible}
        onRequestClose={() => setEditModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalContent}>
            <Text style={styles.modalHeader}>Edit Place</Text>
            <TextInput
              style={styles.input}
              placeholder="Place Name (e.g., Eiffel Tower)"
              placeholderTextColor="#888"
              value={editName}
              onChangeText={setEditName}
            />
            <TextInput
              style={styles.input}
              placeholder="Google Maps URL (Optional)"
              placeholderTextColor="#888"
              value={editUrl}
              onChangeText={setEditUrl}
              autoCapitalize="none"
              keyboardType="url"
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={styles.modalCancelButton} 
                onPress={() => setEditModalVisible(false)}
                disabled={isSaving}
              >
                <Text style={styles.modalCancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.modalSaveButton, (!editName.trim() || isSaving) && styles.modalSaveButtonDisabled]} 
                onPress={handleEditSave} 
                disabled={!editName.trim() || isSaving}
              >
                {isSaving ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.modalSaveButtonText}>Save</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  listContainer: {
    padding: 16,
    paddingBottom: 80, // Extra padding for FAB
  },
  swipeableContainer: {
    marginBottom: 12,
    borderRadius: 12,
    backgroundColor: '#ffffff', // Ensures actions don't peek out
    elevation: 3,
    shadowColor: '#64748B',
    shadowOpacity: 0.15,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#ffffff',
    borderRadius: 12,
  },
  swipeActionsContainer: {
    flexDirection: 'row',
    alignItems: 'stretch',
    paddingLeft: 4, // create a small gap if needed
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
  },
  swipeAction: {
    justifyContent: 'center',
    alignItems: 'center',
    width: 60,
  },
  editAction: {
    backgroundColor: '#3B82F6',
  },
  deleteAction: {
    backgroundColor: '#EF4444',
    borderTopRightRadius: 12,
    borderBottomRightRadius: 12,
  },
  swipeActionIcon: {
    fontSize: 22,
    color: '#FFFFFF',
  },
  itemContent: {
    flex: 1,
    paddingRight: 8,
  },
  itemName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 4,
  },
  itemUrl: {
    fontSize: 14,
    color: '#3B82F6',
    fontWeight: '500',
  },
  emptyText: {
    textAlign: 'center',
    color: '#94A3B8',
    marginTop: 30,
    fontSize: 16,
    fontWeight: '600',
  },
  mapPinContainer: {
    width: 36,
    alignItems: 'center',
  },
  iconButton: {
    padding: 8,
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
  },
  iconStyles: {
    fontSize: 18,
    color: '#3B82F6',
  },
  dragHandle: {
    paddingRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dragIcon: {
    fontSize: 22,
    color: '#94A3B8',
  },
  doneButton: {
    paddingLeft: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  doneIcon: {
    fontSize: 22,
    color: '#CBD5E1',
  },
  doneIconActive: {
    color: '#22C55E',
  },
  itemNameDone: {
    textDecorationLine: 'line-through',
    color: '#94A3B8',
  },
  mapContainer: {
    height: 800,
    marginTop: 16,
    marginBottom: 16,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    overflow: 'hidden',
  },
  webviewWrapper: {
    flex: 1,
  },
  webview: {
    flex: 1,
  },
  webviewLoaderContainer: {
    position: 'absolute',
    top: 0, bottom: 0, left: 0, right: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
  mapAppButton: {
    backgroundColor: '#10B981',
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  routeIcon: {
    marginRight: 8,
  },
  routeButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 110, // Places it safely above the standalone route button
    backgroundColor: '#3B82F6',
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 6,
    shadowColor: '#3B82F6',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '85%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    elevation: 10,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
  },
  modalHeader: {
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 20,
    textAlign: 'center',
    color: '#1E293B'
  },
  input: {
    backgroundColor: '#F1F5F9',
    padding: 14,
    marginBottom: 12,
    borderRadius: 10,
    color: '#334155',
    fontSize: 16,
    fontWeight: '500',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  modalCancelButton: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    padding: 14,
    borderRadius: 10,
    marginRight: 8,
    alignItems: 'center',
  },
  modalCancelButtonText: {
    color: '#64748B',
    fontWeight: 'bold',
    fontSize: 16,
  },
  modalSaveButton: {
    flex: 1,
    backgroundColor: '#3B82F6',
    padding: 14,
    borderRadius: 10,
    marginLeft: 8,
    alignItems: 'center',
  },
  modalSaveButtonDisabled: {
    backgroundColor: '#94A3B8',
  },
  modalSaveButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 16,
  }
});
