# Triply - Project Details & User Instructions

## Overview
Triply is a comprehensive travel itinerary management application built with React Native. It allows users to fluidly plan daily trips, manage places to visit, generate optimal routes using Google Maps, and track their progress—all securely saved locally on the device using SQLite.

## Technical Stack
- **Framework:** React Native (v0.81.4) with TypeScript
- **Navigation:** React Navigation (Native Stack, Bottom Tabs)
- **Local Storage:** SQLite (`react-native-sqlite-storage`)
- **Gestures & Animations:** `react-native-gesture-handler`, `react-native-reanimated`, `react-native-draggable-flatlist`
- **UI Components:** `react-native-calendar-picker`, `react-native-vector-icons`

## Key Features
- **Direct Save From Google Maps (*Highlight Feature*):** Seamlessly share places directly from the Google Maps app to Triply. It automatically parses the location name and link, and prompts you to select a schedule date.
- **Interactive Travel Dashboard:** A central hub showing a monthly calendar and highlighting dates with planned activities.
- **Today's Plans Overview:** Instantly view places you need to visit today directly from the dashboard.
- **Robust Itinerary Management:** Add, edit, and delete places for any specific date.
- **Drag-and-Drop Reordering:** Easily change the order of your stops using fluid drag-and-drop interactions.
- **URL Resolution & Deep Linking:** Add shortened Google Maps links; the app automatically resolves them to extract precise coordinates.
- **Google Maps Route Generation:** With a single tap, generate a multi-stop route in Google Maps for all incomplete places on your daily itinerary.
- **Progress Tracking:** Mark places as 'Done' once visited, visually striking them out from your active list.

---

## User Instructions

### 1. Navigating the Dashboard
When you launch Triply, you will be greeted by the **Travel Dashboard**.
- **Interactive Calendar:** Swipe left or right to switch months. Dates that already have places planned will be highlighted in blue.
- **Select a Date:** Tap on any date in the calendar to open the Itinerary Screen for that specific day.
- **Today's Plans:** Scroll down to view the places you have scheduled for today. You can tap the "Right Arrow" icon next to any place to jump straight into today's itinerary.

### 2. Managing Your Itinerary
Once you tap a date on the calendar, you enter the **Itinerary Screen** for that day.

#### Adding a Place
1. Tap the **"+" (Plus)** floating action button at the bottom right.
2. Enter the **Place Name** (e.g., "Eiffel Tower").
3. (Optional) Paste a **Google Maps URL**. Triply can automatically expand shortened URLs (like `goo.gl`) to grab accurate location data.
4. Tap **"Add"**. The place will be saved to your itinerary and synced to the local database.

#### Editing a Place
1. Find the place you want to edit.
2. **Swipe left** on the place card to reveal hidden actions.
3. Tap the **Blue Edit (Pencil) icon**.
4. Update the Name or URL, and tap **"Save"**.

#### Deleting a Place
1. **Swipe left** on the place card to reveal the hidden actions.
2. Tap the **Red Delete (Trash) icon**.
3. Confirm the deletion in the prompt.

### 3. Direct Saving from Google Maps (Highlight Feature)
The fastest way to add destinations is directly from the Google Maps app:
1. Open **Google Maps** and locate a place you want to visit.
2. Tap the **Share** button on the place's info card.
3. Select **Triply** from your phone's share menu.
4. Triply will instantly open alongside a pop-up calendar.
5. Tap the date you wish to schedule this visit. Triply will automatically extract the place's name and exact mapped location, adding it instantly to your itinerary!

### 4. Reordering Places
To change the sequence of your trip:
1. Tap and hold the **Drag Handle (Three horizontal lines)** on the left side of a place card.
2. Drag the card up or down to your desired position.
3. Release to drop. The new order is automatically saved.

### 5. Tracking Progress
As you travel:
- Tap the **Circle icon** on the right side of a place card to mark it as **Done**.
- The icon will turn green with a checkmark, and the place name will be crossed out.
- Tapping it again will unmark it.

### 6. Generating a Maps Route
To easily navigate your planned day:
1. Ensure you have added at least one place that isn't marked as "Done".
2. Scroll to the bottom of your itinerary list and tap the **"Create Route in Google Maps"** button.
3. The app will open Google Maps, setting up a driving/walking route. Your active places will be added as waypoints in the exact order you arranged them! *(Note: This utilizes Google Maps via URL deep linking).*
