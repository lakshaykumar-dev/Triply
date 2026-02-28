import React, { createContext, useState, useContext, useEffect } from 'react';
import 'react-native-get-random-values';
import { v4 as uuidv4 } from 'uuid';
import { SQLiteDatabase } from 'react-native-sqlite-storage';
import { getDbConnection, createTables, loadItinerary, dbAddPlace, dbUpdatePlacesOrder, dbRemovePlace, dbUpdatePlace, dbTogglePlaceDone } from './Database';

export interface Place {
  id: string;
  url: string;
  name: string;
  isDone?: boolean;
}

export type ItineraryItems = Record<string, Place[]>;

interface StateContextProps {
  itinerary: ItineraryItems;
  addPlace: (date: string, url: string, name: string) => void;
  updatePlacesOrder: (date: string, newPlaces: Place[]) => void;
  removePlace: (date: string, id: string) => void;
  editPlace: (date: string, id: string, name: string, url: string) => void;
  togglePlaceDone: (date: string, id: string) => void;
}

const StateContext = createContext<StateContextProps | undefined>(undefined);

export const StateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [itinerary, setItinerary] = useState<ItineraryItems>({});
  const [db, setDb] = useState<SQLiteDatabase | null>(null);

  useEffect(() => {
    const initDb = async () => {
      try {
        const connection = await getDbConnection();
        await createTables(connection);
        const data = await loadItinerary(connection);
        setItinerary(data);
        setDb(connection);
      } catch (error) {
        console.error("Failed to initialize DB:", error);
      }
    };
    initDb();
  }, []);

  const addPlace = (date: string, url: string, name: string) => {
    const newPlace = { id: uuidv4(), url, name, isDone: false };
    setItinerary((prev) => {
      const dayPlaces = prev[date] || [];
      const updatedPlaces = [...dayPlaces, newPlace];
      if (db) {
        dbAddPlace(db, date, newPlace, updatedPlaces.length - 1).catch(console.error);
      }
      return {
        ...prev,
        [date]: updatedPlaces,
      };
    });
  };

  const updatePlacesOrder = (date: string, newPlaces: Place[]) => {
    if (db) {
      dbUpdatePlacesOrder(db, newPlaces).catch(console.error);
    }
    setItinerary((prev) => ({
      ...prev,
      [date]: newPlaces,
    }));
  };

  const removePlace = (date: string, id: string) => {
    if (db) {
      dbRemovePlace(db, id).catch(console.error);
    }
    setItinerary((prev) => {
      const dayPlaces = prev[date] || [];
      return {
        ...prev,
        [date]: dayPlaces.filter((p) => p.id !== id),
      };
    });
  };

  const editPlace = (date: string, id: string, name: string, url: string) => {
    if (db) {
      dbUpdatePlace(db, id, name, url).catch(console.error);
    }
    setItinerary((prev) => {
      const dayPlaces = prev[date] || [];
      return {
        ...prev,
        [date]: dayPlaces.map((p) => p.id === id ? { ...p, name, url } : p),
      };
    });
  };

  const togglePlaceDone = (date: string, id: string) => {
    setItinerary((prev) => {
      const dayPlaces = prev[date] || [];
      const place = dayPlaces.find(p => p.id === id);
      if (db && place) {
        dbTogglePlaceDone(db, id, !place.isDone).catch(console.error);
      }
      return {
        ...prev,
        [date]: dayPlaces.map((p) => p.id === id ? { ...p, isDone: !p.isDone } : p),
      };
    });
  };

  return (
    <StateContext.Provider value={{ itinerary, addPlace, updatePlacesOrder, removePlace, editPlace, togglePlaceDone }}>
      {children}
    </StateContext.Provider>
  );
};

export const useStateContext = () => {
  const context = useContext(StateContext);
  if (!context) {
    throw new Error('useStateContext must be used within a StateProvider');
  }
  return context;
};
