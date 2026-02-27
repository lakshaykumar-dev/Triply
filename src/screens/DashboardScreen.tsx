import React, { useMemo } from 'react';
import { View, StyleSheet, Text, SafeAreaView, StatusBar, Dimensions } from 'react-native';
import { CalendarList, DateData } from 'react-native-calendars';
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
        marks[date] = { marked: true, dotColor: '#3B82F6', activeOpacity: 0.7 };
      }
    });
    return marks;
  }, [itinerary]);

  const onDayPress = (day: DateData) => {
    navigation.navigate('Itinerary', { date: day.dateString });
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F8FAFC" />
      <View style={styles.headerContainer}>
        <Text style={styles.header}>Your Travel Dashboard</Text>
        <Text style={styles.subHeader}>Select a date to plan your itinerary</Text>
      </View>
      
      <View style={styles.calendarContainer}>
        <CalendarList
          onDayPress={onDayPress}
          markedDates={markedDates}
          pastScrollRange={24}
          futureScrollRange={120}
          scrollEnabled={true}
          showScrollIndicator={true}
          calendarWidth={Dimensions.get('window').width - 32}
          theme={{
            backgroundColor: '#ffffff',
            calendarBackground: '#ffffff',
            textSectionTitleColor: '#64748B',
            selectedDayBackgroundColor: '#3B82F6',
            selectedDayTextColor: '#ffffff',
            todayTextColor: '#3B82F6',
            dayTextColor: '#334155',
            textDisabledColor: '#CBD5E1',
            dotColor: '#3B82F6',
            selectedDotColor: '#ffffff',
            arrowColor: '#3B82F6',
            monthTextColor: '#0F172A',
            indicatorColor: '#3B82F6',
            textDayFontWeight: '500',
            textMonthFontWeight: '800',
            textDayHeaderFontWeight: '700',
            textDayFontSize: 16,
            textMonthFontSize: 20,
            textDayHeaderFontSize: 14
          }}
          style={styles.calendar}
        />
      </View>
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
    flex: 1,
    marginBottom: 20,
  },
  calendar: {
    paddingBottom: 10,
  },
});
