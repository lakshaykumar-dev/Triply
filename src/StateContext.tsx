import React, { createContext, useState, useContext } from 'react';
import 'react-native-get-random-values';
import { v4 as uuidv4 } from 'uuid';

export interface Place {
  id: string;
  url: string;
  name: string;
}

export type ItineraryItems = Record<string, Place[]>;

interface StateContextProps {
  itinerary: ItineraryItems;
  addPlace: (date: string, url: string, name: string) => void;
  updatePlacesOrder: (date: string, newPlaces: Place[]) => void;
  removePlace: (date: string, id: string) => void;
}

const StateContext = createContext<StateContextProps | undefined>(undefined);

export const StateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [itinerary, setItinerary] = useState<ItineraryItems>({});

  const addPlace = (date: string, url: string, name: string) => {
    setItinerary((prev) => {
      const dayPlaces = prev[date] || [];
      return {
        ...prev,
        [date]: [...dayPlaces, { id: uuidv4(), url, name }],
      };
    });
  };

  const updatePlacesOrder = (date: string, newPlaces: Place[]) => {
    setItinerary((prev) => ({
      ...prev,
      [date]: newPlaces,
    }));
  };

  const removePlace = (date: string, id: string) => {
    setItinerary((prev) => {
      const dayPlaces = prev[date] || [];
      return {
        ...prev,
        [date]: dayPlaces.filter((p) => p.id !== id),
      };
    });
  };

  return (
    <StateContext.Provider value={{ itinerary, addPlace, updatePlacesOrder, removePlace }}>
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
