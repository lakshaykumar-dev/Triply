import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, Linking, Modal, Alert } from 'react-native';
import DraggableFlatList, { ScaleDecorator, RenderItemParams } from 'react-native-draggable-flatlist';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { RouteProp, useRoute } from '@react-navigation/native';
import { RootStackParamList } from '../navigation/types';
import Feather from 'react-native-vector-icons/Feather';
import { getDbConnection, getPlacesByDate, dbAddPlace, dbUpdatePlace, dbRemovePlace, dbTogglePlaceDone, dbUpdatePlacesOrder } from '../Database';
import { Place } from '../StateContext';
import { v4 as uuidv4 } from 'uuid';
import { SQLiteDatabase } from 'react-native-sqlite-storage';

type ItineraryScreenRouteProp = RouteProp<RootStackParamList, 'Itinerary'>;

export default function ItineraryScreen() {
  const route = useRoute<ItineraryScreenRouteProp>();
  const { date } = route.params;

  const [places, setPlaces] = useState<Place[]>([]);
  const [db, setDb] = useState<SQLiteDatabase | null>(null);

  const [name, setName] = useState('');
  const [url, setUrl] = useState('');

  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingPlaceId, setEditingPlaceId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editUrl, setEditUrl] = useState('');

  useEffect(() => {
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

  const handleAddPlace = async () => {
    if (name.trim() && db) {
      const newPlace: Place = { id: uuidv4(), url: url.trim(), name: name.trim(), isDone: false };
      const updatedPlaces = [...places, newPlace];
      setPlaces(updatedPlaces);
      setName('');
      setUrl('');
      await dbAddPlace(db, date, newPlace, updatedPlaces.length - 1);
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
      setPlaces(prev => prev.map(p => p.id === editingPlaceId ? { ...p, name: editName.trim(), url: editUrl.trim() } : p));
      await dbUpdatePlace(db, editingPlaceId, editName.trim(), editUrl.trim());
      setEditModalVisible(false);
      setEditingPlaceId(null);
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

  const handleOpenRoute = () => {
    if (places.length < 2) {
      Alert.alert('Not enough places', 'You need at least 2 places to create a route.');
      return;
    }

    const origin = encodeURIComponent(places[0].name);
    const destination = encodeURIComponent(places[places.length - 1].name);
    
    let waypoints = '';
    if (places.length > 2) {
      const waypointsArray = places.slice(1, places.length - 1).map(p => p.name);
      waypoints = `&waypoints=${encodeURIComponent(waypointsArray.join('|'))}`;
    }

    const mapUrl = `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}${waypoints}`;
    
    Linking.openURL(mapUrl).catch(err => console.error("Couldn't open maps", err));
  };

  const renderItem = ({ item, drag, isActive }: RenderItemParams<Place>) => {
    return (
      <ScaleDecorator>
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
          {!!item.url && (
            <TouchableOpacity onPress={() => openUrl(item.url)} style={styles.iconButton}>
              <Feather name="map-pin" style={styles.iconStyles} />
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={() => openEditModal(item)} style={styles.iconButton}>
            <Feather name="edit-2" style={styles.iconStyles} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => confirmDelete(item.id, item.name)} style={styles.iconButton}>
            <Feather name="trash-2" style={[styles.iconStyles, { color: '#EF4444' }]} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => handleToggleDone(item.id)} style={styles.doneButton}>
            <Feather 
              name={item.isDone ? 'check-circle' : 'circle'} 
              style={[styles.doneIcon, item.isDone && styles.doneIconActive]} 
            />
          </TouchableOpacity>
        </View>
      </ScaleDecorator>
    );
  };

  return (
    <GestureHandlerRootView style={styles.container}>
      <Text style={styles.header}>Itinerary for {date}</Text>

      <View style={styles.inputContainer}>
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
        <TouchableOpacity 
          style={[styles.addButton, !name.trim() && styles.addButtonDisabled]} 
          onPress={handleAddPlace} 
          disabled={!name.trim()}
        >
          <Text style={styles.addButtonText}>Add Place</Text>
        </TouchableOpacity>
      </View>

      {places.length >= 2 && (
        <TouchableOpacity style={styles.routeButton} onPress={handleOpenRoute}>
          <Feather name="map" size={18} color="#FFFFFF" style={styles.routeIcon} />
          <Text style={styles.routeButtonText}>Create Route in Google Maps</Text>
        </TouchableOpacity>
      )}

      <DraggableFlatList
        data={places}
        onDragEnd={({ data }) => handleDragEnd(data)}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContainer}
        ListEmptyComponent={<Text style={styles.emptyText}>No places added yet. Add some above!</Text>}
      />

      <Modal
        animationType="slide"
        transparent={true}
        visible={editModalVisible}
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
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
              <TouchableOpacity style={styles.modalCancelButton} onPress={() => setEditModalVisible(false)}>
                <Text style={styles.modalCancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.modalSaveButton, !editName.trim() && styles.modalSaveButtonDisabled]} 
                onPress={handleEditSave} 
                disabled={!editName.trim()}
              >
                <Text style={styles.modalSaveButtonText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
    marginVertical: 20,
    color: '#0F172A',
    letterSpacing: 0.5,
  },
  inputContainer: {
    marginHorizontal: 16,
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    elevation: 4,
    shadowColor: '#64748B',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    marginBottom: 10,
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
  addButton: {
    backgroundColor: '#3B82F6',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 4,
  },
  addButtonDisabled: {
    backgroundColor: '#94A3B8',
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  routeButton: {
    backgroundColor: '#10B981', // Emerald green
    marginHorizontal: 16,
    padding: 14,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    elevation: 4,
    shadowColor: '#10B981',
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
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
  listContainer: {
    padding: 16,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    marginBottom: 12,
    borderRadius: 12,
    elevation: 3,
    shadowColor: '#64748B',
    shadowOpacity: 0.15,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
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
  iconButton: {
    padding: 8,
    marginHorizontal: 2,
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
  },
  iconStyles: {
    fontSize: 18,
    color: '#64748B',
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
  }
});
