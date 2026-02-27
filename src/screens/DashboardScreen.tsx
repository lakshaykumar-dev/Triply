import React, { useMemo } from 'react';
import { View, StyleSheet, Text } from 'react-native';
import { Calendar, DateData } from 'react-native-calendars';
import { useStateContext } from '../StateContext';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'Dashboard'>;

export default function DashboardScreen() {
  const { itinerary } = useStateContext();
  const navigation = useNavigation<NavigationProp>();

  const markedDates = useMemo(() => {
    const marks: Record<string, any> = {};
    Object.keys(itinerary).forEach((date) => {
      if (itinerary[date] && itinerary[date].length > 0) {
        marks[date] = { marked: true, dotColor: '#FF6347' };
      }
    });
    return marks;
  }, [itinerary]);

  const onDayPress = (day: DateData) => {
    navigation.navigate('Itinerary', { date: day.dateString });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Your Travel Dashboard</Text>
      <Calendar
        onDayPress={onDayPress}
        markedDates={markedDates}
        theme={{
          selectedDayBackgroundColor: '#00adf5',
          todayTextColor: '#00adf5',
          arrowColor: '#00adf5',
        }}
        style={styles.calendar}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5FCFF',
    paddingTop: 40,
  },
  header: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginVertical: 20,
    color: '#333',
  },
  calendar: {
    borderWidth: 1,
    borderColor: 'gray',
    borderRadius: 10,
    marginHorizontal: 16,
  },
});
