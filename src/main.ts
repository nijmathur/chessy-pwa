import './styles/main.css';
import './styles/screens.css';
import { startScreen } from './screens/startScreen';
import { gameScreen, type GameParams } from './screens/gameScreen';
import { lessonsScreen } from './screens/lessonsScreen';
import { lessonScreen, type LessonParams } from './screens/lessonScreen';
import { tutorScreen, type TutorParams } from './screens/tutorScreen';
import { tutorStrategyScreen } from './screens/tutorStrategyScreen';
import { reviewScreen } from './screens/reviewScreen';
import { sessionScreen } from './screens/sessionScreen';
import type { SessionParams } from './screens/sessionScreen';
import { modelGamesScreen } from './screens/modelGamesScreen';
import { openingsScreen } from './screens/openingsScreen';
import { progressScreen } from './screens/progressScreen';
import { placementScreen } from './screens/placementScreen';
import { historyScreen } from './screens/historyScreen';
import { arcadeScreen } from './screens/arcadeScreen';

export type ScreenName = 'start' | 'game' | 'lessons' | 'lesson' | 'tutor' | 'tutor-strategy' | 'review' | 'session' | 'openings' | 'progress' | 'placement' | 'models' | 'history' | 'arcade';

export interface NavEvent {
  to: ScreenName;
  params?: GameParams | LessonParams | TutorParams | SessionParams | import('./screens/reviewScreen').ReviewParams;
}

export type HistoryMode = 'push' | 'replace' | 'none';

let currentCleanup: (() => void) | null = null;

export function navigate(evt: NavEvent, historyMode: HistoryMode = 'push'): void {
  currentCleanup?.();
  currentCleanup = null;

  const root = document.getElementById('app')!;
  root.innerHTML = '';

  switch (evt.to) {
    case 'start':
      currentCleanup = startScreen(root);
      break;
    case 'game':
      currentCleanup = gameScreen(root, evt.params as GameParams);
      break;
    case 'lessons':
      currentCleanup = lessonsScreen(root);
      break;
    case 'lesson':
      currentCleanup = lessonScreen(root, evt.params as LessonParams);
      break;
    case 'tutor':
      currentCleanup = tutorScreen(root, evt.params as TutorParams);
      break;
    case 'tutor-strategy':
      currentCleanup = tutorStrategyScreen(root);
      break;
    case 'review':
      currentCleanup = reviewScreen(root, evt.params as import('./screens/reviewScreen').ReviewParams);
      break;
    case 'models':
      currentCleanup = modelGamesScreen(root);
      break;
    case 'history':
      currentCleanup = historyScreen(root);
      break;
    case 'arcade':
      currentCleanup = arcadeScreen(root);
      break;
    case 'session':
      currentCleanup = sessionScreen(root, evt.params as SessionParams);
      break;
    case 'openings':
      currentCleanup = openingsScreen(root);
      break;
    case 'progress':
      currentCleanup = progressScreen(root);
      break;
    case 'placement':
      currentCleanup = placementScreen(root);
      break;
  }

  const state = { screen: evt.to, params: evt.params ?? null };
  if (historyMode === 'push') {
    history.pushState(state, '', '#' + evt.to);
  } else if (historyMode === 'replace') {
    history.replaceState(state, '', '#' + evt.to);
  }
}

window.addEventListener('popstate', (e) => {
  if (e.state?.screen) {
    navigate({ to: e.state.screen, params: e.state.params ?? undefined }, 'none');
  } else {
    navigate({ to: 'start' }, 'none');
  }
});

// Boot
navigate({ to: 'start' }, 'replace');

// Ask the browser to keep IndexedDB from being evicted (best-effort, silent).
try { void navigator.storage?.persist?.().catch(() => {}); } catch { /* unsupported */ }
