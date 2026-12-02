import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
} from 'react';
import { useAuth } from '../hooks/useAuth.js';

export const GUEST_STORAGE_KEY = 'library-reading-list';
const USER_STORAGE_PREFIX = 'library-reading-list:';

export function readingListStorageKey(user) {
  return user?.email
    ? `${USER_STORAGE_PREFIX}${user.email.toLowerCase()}`
    : GUEST_STORAGE_KEY;
}

function readStoredList(key) {
  try {
    const stored = localStorage.getItem(key);
    const parsed = stored ? JSON.parse(stored) : [];

    return Array.isArray(parsed) ? parsed.filter((book) => book && book.id != null) : [];
  } catch {
    return [];
  }
}

function writeStoredList(key, books) {
  try {
    localStorage.setItem(key, JSON.stringify(books));
  } catch {
    // Storage can be unavailable or full; the in-memory list still works.
  }
}

function mergeBooks(userBooks, guestBooks) {
  const merged = new Map();

  for (const book of [...userBooks, ...guestBooks]) {
    if (book?.id != null) {
      merged.set(String(book.id), book);
    }
  }

  return [...merged.values()];
}

function toStoredBook(book) {
  return {
    id: book.id,
    title: book.title,
    author: book.author,
    isbn: book.isbn,
    totalCopies: book.totalCopies,
    genre: book.genre ? { id: book.genre.id, name: book.genre.name } : null,
  };
}

export function readingListReducer(state, action) {
  switch (action.type) {
    case 'ADD_BOOK': {
      const book = action.payload;

      if (!book || book.id == null) {
        return state;
      }

      const alreadyAdded = state.books.some(
        (existing) => String(existing.id) === String(book.id),
      );

      if (alreadyAdded) {
        return state;
      }

      return { ...state, books: [...state.books, toStoredBook(book)] };
    }

    case 'REMOVE_BOOK': {
      const id = action.payload?.id ?? action.payload;
      return {
        ...state,
        books: state.books.filter((book) => String(book.id) !== String(id)),
      };
    }

    case 'CLEAR_LIST':
      return { ...state, books: [] };

    case 'HYDRATE_LIST': {
      const payload = Array.isArray(action.payload)
        ? { key: state.key, books: action.payload }
        : action.payload;

      return {
        key: payload.key ?? state.key,
        books: (payload.books ?? []).filter((book) => book && book.id != null),
      };
    }

    default:
      return state;
  }
}

const ReadingListContext = createContext(null);

export function ReadingListProvider({ children }) {
  const { user } = useAuth();
  const [state, dispatch] = useReducer(readingListReducer, undefined, () => ({
    key: GUEST_STORAGE_KEY,
    books: readStoredList(GUEST_STORAGE_KEY),
  }));

  // When a guest signs in, merge their local list into the list stored for
  // that account, then keep reading/writing the account-specific key.
  useEffect(() => {
    const nextKey = readingListStorageKey(user);

    if (nextKey === state.key) {
      return;
    }

    const guestBooks = readStoredList(GUEST_STORAGE_KEY);
    const nextBooks = user
      ? mergeBooks(readStoredList(nextKey), guestBooks)
      : readStoredList(nextKey);

    dispatch({
      type: 'HYDRATE_LIST',
      payload: { key: nextKey, books: nextBooks },
    });
  }, [user, state.key]);

  useEffect(() => {
    writeStoredList(state.key, state.books);

    // The guest copy has been merged into the account, so it can go.
    if (state.key !== GUEST_STORAGE_KEY) {
      try {
        localStorage.removeItem(GUEST_STORAGE_KEY);
      } catch {
        // Ignore storage cleanup failures.
      }
    }
  }, [state]);

  const addBook = useCallback((book) => {
    dispatch({ type: 'ADD_BOOK', payload: book });
  }, []);

  const removeBook = useCallback((bookOrId) => {
    dispatch({ type: 'REMOVE_BOOK', payload: bookOrId });
  }, []);

  const clearList = useCallback(() => {
    dispatch({ type: 'CLEAR_LIST' });
  }, []);

  const isInReadingList = useCallback(
    (bookId) => state.books.some((book) => String(book.id) === String(bookId)),
    [state.books],
  );

  const value = useMemo(
    () => ({
      books: state.books,
      count: state.books.length,
      addBook,
      removeBook,
      clearList,
      isInReadingList,
    }),
    [state.books, addBook, removeBook, clearList, isInReadingList],
  );

  return <ReadingListContext.Provider value={value}>{children}</ReadingListContext.Provider>;
}

export function useReadingList() {
  const context = useContext(ReadingListContext);

  if (!context) {
    throw new Error('useReadingList must be used inside a ReadingListProvider.');
  }

  return context;
}
