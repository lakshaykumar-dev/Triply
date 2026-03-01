import React, { useMemo, useState, useCallback, useEffect } from 'react';
import { View, StyleSheet, Text, SafeAreaView, StatusBar, ScrollView, TouchableOpacity, Linking, DeviceEventEmitter } from 'react-native';
import CalendarPicker from 'react-native-calendar-picker';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Feather from 'react-native-vector-icons/Feather';
import { RootStackParamList } from '../navigation/types';
import { getDbConnection, loadItinerary } from '../Database';
import { ItineraryItems } from '../StateContext';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'Dashboard'>;

export default function DashboardScreen() {
  const [itinerary, setItinerary] = useState<ItineraryItems>({});
  const navigation = useNavigation<NavigationProp>();

  const fetchItinerary = useCallback(async () => {
    try {
      const db = await getDbConnection();
      const data = await loadItinerary(db);
      setItinerary(data);
    } catch (error) {
      console.error("Failed to load itinerary from SQLite:", error);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      const fetchIfActive = async () => {
        try {
          const db = await getDbConnection();
          const data = await loadItinerary(db);
          if (isActive) {
            setItinerary(data);
          }
        } catch (error) {
          console.error("Failed to load itinerary from SQLite:", error);
        }
      };

      fetchIfActive();

      return () => {
        isActive = false;
      };
    }, [])
  );

  useEffect(() => {
    const subscription = DeviceEventEmitter.addListener('RefreshDashboard', fetchItinerary);
    return () => subscription.remove();
  }, [fetchItinerary]);

  const todayString = useMemo(() => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }, []);

  const todaysItinerary = itinerary[todayString] || [];

  const customDatesStyles = useMemo(() => {
    return Object.keys(itinerary)
      .filter((date) => itinerary[date] && itinerary[date].length > 0)
      .map((date) => {
        const [year, month, day] = date.split('-');
        return {
          date: new Date(Number(year), Number(month) - 1, Number(day), 12, 0, 0),
          style: { backgroundColor: '#E0F2FE', borderRadius: 20 },
          textStyle: { fontWeight: 'bold' as const, color: '#0369A1' }
        };
      });
  }, [itinerary]);

  const onDateChange = (date: any) => {
    if (date) {
      const d = new Date(date);
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const dateString = `${year}-${month}-${day}`;
      
      navigation.navigate('Itinerary', { date: dateString });
    }
  };

  // Generate a key that changes when the number of dates with items changes to force CalendarPicker to re-render
  const calendarKey = useMemo(() => {
    return Object.keys(itinerary).filter(d => itinerary[d] && itinerary[d].length > 0).join(',');
  }, [itinerary]);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F8FAFC" />
      <ScrollView showsVerticalScrollIndicator={false}>
      <View style={styles.headerContainer}>
        <Text style={styles.header}>Your Travel Dashboard</Text>
        <Text style={styles.subHeader}>Select a date to plan your itinerary</Text>
      </View>
      
      <View style={styles.calendarContainer}>
        <CalendarPicker
          key={calendarKey}
          onDateChange={onDateChange}
          customDatesStyles={customDatesStyles}
          showDayStragglers={true}
          selectedDayColor="#3B82F6"
          selectedDayTextColor="#ffffff"
          todayBackgroundColor="#F1F5F9"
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
          dayLabelsWrapper={{
            borderTopWidth: 0,
            borderBottomWidth: 0,
            paddingTop: 10,
            paddingBottom: 20,
          }}
          customDayHeaderStyles={() => {
            return {
              textStyle: {
                color: '#64748B',
                fontWeight: '600' as const,
              }
            };
          }}
        />
      </View>

      <View style={styles.todaysSection}>
        <Text style={styles.todaysHeader}>Today's Plans</Text>
        {todaysItinerary.length === 0 ? (
          <Text style={styles.emptyText}>Nothing planned for today. Tap the date above to add some!</Text>
        ) : (
          todaysItinerary.map((place) => (
            <View key={place.id} style={styles.placeItem}>
               <View style={styles.placeContent}>
                 <Text style={[styles.placeName, place.isDone && styles.placeNameDone]}>{place.name}</Text>
                 {!!place.url && <Text style={styles.placeUrl} numberOfLines={1}>{place.url}</Text>}
               </View>
               {!!place.url && (
                 <TouchableOpacity onPress={() => Linking.openURL(place.url)} style={styles.iconButton}>
                   <Feather name="map-pin" size={18} color="#64748B" />
                 </TouchableOpacity>
               )}
               <TouchableOpacity onPress={() => navigation.navigate('Itinerary', { date: todayString })} style={styles.iconButton}>
                 <Feather name="chevron-right" size={18} color="#64748B" />
               </TouchableOpacity>
            </View>
          ))
        )}
      </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  headerContainer: {
    paddingHorizontal: 24,
    paddingTop: 30,
    paddingBottom: 20,
  },
  header: {
    fontSize: 28,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  subHeader: {
    fontSize: 16,
    color: '#64748B',
    fontWeight: '500',
  },
  calendarContainer: {
    marginHorizontal: 16,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    elevation: 8,
    shadowColor: '#64748B',
    shadowOpacity: 0.15,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    overflow: 'hidden',
    paddingVertical: 15,
  },
  todaysSection: {
    paddingHorizontal: 24,
    marginTop: 30,
    paddingBottom: 40,
  },
  todaysHeader: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 16,
  },
  placeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    elevation: 3,
    shadowColor: '#64748B',
    shadowOpacity: 0.1,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
  },
  placeContent: {
    flex: 1,
    paddingRight: 8,
  },
  placeName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 4,
  },
  placeNameDone: {
    textDecorationLine: 'line-through',
    color: '#94A3B8',
  },
  placeUrl: {
    fontSize: 14,
    color: '#3B82F6',
    fontWeight: '500',
  },
  emptyText: {
    color: '#64748B',
    fontSize: 15,
    fontStyle: 'italic',
  },
  iconButton: {
    padding: 8,
    marginHorizontal: 4,
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
  },
});
