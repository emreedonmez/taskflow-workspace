import { createContext, useContext, useEffect, useReducer, useRef, useState } from 'react';
import { demoWorkspace } from '../data/demo.js';
import { localDate } from '../domain/selectors.js';
import { applyCommand, randomId, WorkspaceError } from '../domain/workspace.js';
import { translate } from '../i18n/messages.js';
import { loadWorkspace, persistWorkspace, storageKey } from '../storage/workspaceStorage.js';

export const WorkspaceContext = createContext(null);
const getBrowserStorage = () => window.localStorage;

function reducer(state, action) {
  if (action.type === 'change')
    return { ...state, data: action.data, storageError: null, locked: false, toast: action.toast };
  if (action.type === 'storage') return { ...state, storageError: action.error };
  return state;
}

export function WorkspaceProvider({
  children,
  getStorage = getBrowserStorage,
  seed = demoWorkspace,
}) {
  const [initial] = useState(() => loadWorkspace(getStorage, seed));
  const record = useRef(initial);
  const [state, dispatch] = useReducer(reducer, initial, (loaded) => ({
    data: loaded.state,
    storageError: loaded.error,
    locked: Boolean(loaded.locked),
    toast: null,
  }));
  const [today, setToday] = useState(() => localDate());

  useEffect(() => {
    const item = record.current;
    if (item.storage && item.raw === null) {
      try {
        record.current = { ...item, raw: persistWorkspace(item.storage, item.state, null) };
      } catch (error) {
        dispatch({ type: 'storage', error: error.code ?? 'storageError' });
      }
    }
    const onStorage = (event) => {
      if (
        (event.key === storageKey || event.key === null) &&
        event.newValue !== record.current.raw
      ) {
        dispatch({ type: 'storage', error: 'otherTab' });
      }
    };
    window.addEventListener('storage', onStorage);
    const clock = window.setInterval(() => setToday(localDate()), 30000);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.clearInterval(clock);
    };
  }, []);

  const { language, theme } = state.data.settings;
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dataset.theme = theme;
  }, [language, theme]);

  function commit(next, message, allowRecovery = false) {
    const item = record.current;
    if (item.locked && !allowRecovery) throw new WorkspaceError('locked');
    if (next === item.state) return;
    let raw;
    try {
      raw = persistWorkspace(item.storage, next, item.raw);
    } catch (error) {
      dispatch({ type: 'storage', error: error.code });
      throw error;
    }
    record.current = { ...item, state: next, raw, locked: false };
    dispatch({
      type: 'change',
      data: next,
      toast: { id: randomId(), message: item.storage ? message : 'memorySaved' },
    });
  }

  function command(kind, input, id) {
    const next = applyCommand(record.current.state, {
      kind,
      input,
      id,
      now: new Date().toISOString(),
      uuid: randomId,
    });
    commit(next, kind.endsWith('.delete') ? 'deleted' : 'saved');
  }

  return (
    <WorkspaceContext.Provider
      value={{
        ...state,
        today,
        language,
        t: (key, slots) => translate(language, key, slots),
        memory: !initial.storage,
        recoveryRaw: state.locked ? initial.raw : null,
        command,
        replace: (data, message) => commit(data, message, true),
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  return useContext(WorkspaceContext);
}
