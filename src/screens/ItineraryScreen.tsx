import React, { useState } from 'react';
import { View, Text, TextInput, Button, StyleSheet, TouchableOpacity, Linking, Modal } from 'react-native';
import DraggableFlatList, { ScaleDecorator, RenderItemParams } from 'react-native-draggable-flatlist';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { RouteProp, useRoute } from '@react-navigation/native';
import { RootStackParamList } from '../navigation/types';
import { useStateContext, Place } from '../StateContext';

type ItineraryScreenRouteProp = RouteProp<RootStackParamList, 'Itinerary'>;

export default function ItineraryScreen() {
  const route = useRoute<ItineraryScreenRouteProp>();
  const { date } = route.params;
  const { itinerary, addPlace, updatePlacesOrder, removePlace, editPlace, togglePlaceDone } = useStateContext();

  const [name, setName] = useState('');
  const [url, setUrl] = useState('');

  const places = itinerary[date] || [];

  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingPlaceId, setEditingPlaceId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editUrl, setEditUrl] = useState('');

  const handleAddPlace = () => {
    if (name.trim() && url.trim()) {
      addPlace(date, url.trim(), name.trim());
      setName('');
      setUrl('');
    }
  };

  const openEditModal = (place: Place) => {
    setEditingPlaceId(place.id);
    setEditName(place.name);
    setEditUrl(place.url);
    setEditModalVisible(true);
  };

  const handleEditSave = () => {
    if (editingPlaceId && editName.trim() && editUrl.trim()) {
      editPlace(date, editingPlaceId, editName.trim(), editUrl.trim());
      setEditModalVisible(false);
      setEditingPlaceId(null);
    }
  };

  const openUrl = (link: string) => {
    Linking.openURL(link).catch(err => console.error("Couldn't load page", err));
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
            <Text style={styles.dragIcon}>☰</Text>
          </TouchableOpacity>
          <View style={styles.itemContent}>
            <Text style={[styles.itemName, item.isDone && styles.itemNameDone]}>{item.name}</Text>
            <Text style={styles.itemUrl} numberOfLines={1}>{item.url}</Text>
          </View>
          <TouchableOpacity onPress={() => openUrl(item.url)} style={styles.mapButton}>
            <Text style={styles.mapText}>📍</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => openEditModal(item)} style={styles.editButton}>
            <Text style={styles.editText}>Edit</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => removePlace(date, item.id)} style={styles.deleteButton}>
            <Text style={styles.deleteText}>X</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => togglePlaceDone(date, item.id)} style={styles.doneButton}>
            <Text style={[styles.doneIcon, item.isDone && styles.doneIconActive]}>
              {item.isDone ? '✅' : '⚪'}
            </Text>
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
          placeholder="Google Maps URL"
          placeholderTextColor="#888"
          value={url}
          onChangeText={setUrl}
          autoCapitalize="none"
          keyboardType="url"
        />
        <Button title="Add Place" onPress={handleAddPlace} disabled={!name || !url} />
      </View>

      <DraggableFlatList
        data={places}
        onDragEnd={({ data }) => updatePlacesOrder(date, data)}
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
              placeholder="Google Maps URL"
              placeholderTextColor="#888"
              value={editUrl}
              onChangeText={setEditUrl}
              autoCapitalize="none"
              keyboardType="url"
            />
            <View style={styles.modalButtons}>
              <View style={{ flex: 1, marginRight: 5 }}>
                <Button title="Cancel" color="#888" onPress={() => setEditModalVisible(false)} />
              </View>
              <View style={{ flex: 1, marginLeft: 5 }}>
                <Button title="Save" onPress={handleEditSave} disabled={!editName || !editUrl} />
              </View>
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
    backgroundColor: '#F5FCFF',
  },
  header: {
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    marginVertical: 15,
    color: '#333'
  },
  inputContainer: {
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#ccc',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    padding: 10,
    marginBottom: 10,
    borderRadius: 5,
    color: '#333'
  },
  listContainer: {
    padding: 16,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    marginBottom: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#eee',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 2 },
  },
  itemContent: {
    flex: 1,
  },
  itemName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333'
  },
  itemUrl: {
    fontSize: 14,
    color: '#00adf5',
    marginTop: 4,
  },
  deleteButton: {
    padding: 10,
  },
  deleteText: {
    color: 'red',
    fontWeight: 'bold',
  },
  emptyText: {
    textAlign: 'center',
    color: '#888',
    marginTop: 20,
  },
  editButton: {
    padding: 10,
    marginRight: 5,
  },
  editText: {
    color: '#00adf5',
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '85%',
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 20,
    elevation: 5,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  modalHeader: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
    color: '#333'
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  dragHandle: {
    paddingRight: 15,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dragIcon: {
    fontSize: 24,
    color: '#aaa',
  },
  mapButton: {
    padding: 10,
    marginRight: 5,
  },
  mapText: {
    fontSize: 18,
  },
  doneButton: {
    paddingLeft: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  doneIcon: {
    fontSize: 20,
    color: '#ccc',
  },
  doneIconActive: {
    color: 'green',
  },
  itemNameDone: {
    textDecorationLine: 'line-through',
    color: '#aaa',
  }
});
