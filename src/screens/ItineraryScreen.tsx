import React, { useState } from 'react';
import { View, Text, TextInput, Button, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import DraggableFlatList, { ScaleDecorator, RenderItemParams } from 'react-native-draggable-flatlist';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { RouteProp, useRoute } from '@react-navigation/native';
import { RootStackParamList } from '../navigation/types';
import { useStateContext, Place } from '../StateContext';

type ItineraryScreenRouteProp = RouteProp<RootStackParamList, 'Itinerary'>;

export default function ItineraryScreen() {
  const route = useRoute<ItineraryScreenRouteProp>();
  const { date } = route.params;
  const { itinerary, addPlace, updatePlacesOrder, removePlace } = useStateContext();

  const [name, setName] = useState('');
  const [url, setUrl] = useState('');

  const places = itinerary[date] || [];

  const handleAddPlace = () => {
    if (name.trim() && url.trim()) {
      addPlace(date, url.trim(), name.trim());
      setName('');
      setUrl('');
    }
  };

  const openUrl = (link: string) => {
    Linking.openURL(link).catch(err => console.error("Couldn't load page", err));
  };

  const renderItem = ({ item, drag, isActive }: RenderItemParams<Place>) => {
    return (
      <ScaleDecorator>
        <TouchableOpacity
          onLongPress={drag}
          disabled={isActive}
          style={[
            styles.item,
            { backgroundColor: isActive ? '#f0f0f0' : '#ffffff' },
          ]}
        >
          <View style={styles.itemContent}>
            <Text style={styles.itemName}>{item.name}</Text>
            <TouchableOpacity onPress={() => openUrl(item.url)}>
              <Text style={styles.itemUrl} numberOfLines={1}>{item.url}</Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity onPress={() => removePlace(date, item.id)} style={styles.deleteButton}>
            <Text style={styles.deleteText}>X</Text>
          </TouchableOpacity>
        </TouchableOpacity>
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
          value={name}
          onChangeText={setName}
        />
        <TextInput
          style={styles.input}
          placeholder="Google Maps URL"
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
});
