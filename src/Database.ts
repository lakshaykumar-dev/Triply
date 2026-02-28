import SQLite, { SQLiteDatabase } from 'react-native-sqlite-storage';
import { Place, ItineraryItems } from './StateContext';

// Enable promise-based API
SQLite.enablePromise(true);

export const getDbConnection = async (): Promise<SQLiteDatabase> => {
    return SQLite.openDatabase({
        name: 'triply_db.sqlite',
        location: 'default',
    });
};

export const createTables = async (db: SQLiteDatabase) => {
    const query = `
    CREATE TABLE IF NOT EXISTS Places (
      id TEXT PRIMARY KEY,
      date TEXT NOT NULL,
      url TEXT,
      name TEXT NOT NULL,
      isDone INTEGER DEFAULT 0,
      orderIndex INTEGER NOT NULL
    );
  `;
    await db.executeSql(query);
};

export const loadItinerary = async (db: SQLiteDatabase): Promise<ItineraryItems> => {
    const query = `SELECT * FROM Places ORDER BY date ASC, orderIndex ASC`;
    const [results] = await db.executeSql(query);
    const items: ItineraryItems = {};

    for (let i = 0; i < results.rows.length; i++) {
        const row = results.rows.item(i);
        const place: Place = {
            id: row.id,
            url: row.url,
            name: row.name,
            isDone: row.isDone === 1,
        };
        if (!items[row.date]) {
            items[row.date] = [];
        }
        items[row.date].push(place);
    }
    return items;
};

export const getPlacesByDate = async (db: SQLiteDatabase, date: string): Promise<Place[]> => {
    const query = `SELECT * FROM Places WHERE date = ? ORDER BY orderIndex ASC`;
    const [results] = await db.executeSql(query, [date]);
    const places: Place[] = [];

    for (let i = 0; i < results.rows.length; i++) {
        const row = results.rows.item(i);
        places.push({
            id: row.id,
            url: row.url,
            name: row.name,
            isDone: row.isDone === 1,
        });
    }
    return places;
};

export const dbAddPlace = async (db: SQLiteDatabase, date: string, place: Place, orderIndex: number) => {
    const query = `INSERT INTO Places (id, date, url, name, isDone, orderIndex) VALUES (?, ?, ?, ?, ?, ?)`;
    await db.executeSql(query, [place.id, date, place.url, place.name, place.isDone ? 1 : 0, orderIndex]);
};

export const dbUpdatePlacesOrder = async (db: SQLiteDatabase, places: Place[]) => {
    for (let i = 0; i < places.length; i++) {
        await db.executeSql(`UPDATE Places SET orderIndex = ? WHERE id = ?`, [i, places[i].id]);
    }
};

export const dbRemovePlace = async (db: SQLiteDatabase, id: string) => {
    await db.executeSql(`DELETE FROM Places WHERE id = ?`, [id]);
};

export const dbUpdatePlace = async (db: SQLiteDatabase, id: string, name: string, url: string) => {
    await db.executeSql(`UPDATE Places SET name = ?, url = ? WHERE id = ?`, [name, url, id]);
};

export const dbTogglePlaceDone = async (db: SQLiteDatabase, id: string, isDone: boolean) => {
    await db.executeSql(`UPDATE Places SET isDone = ? WHERE id = ?`, [isDone ? 1 : 0, id]);
};
