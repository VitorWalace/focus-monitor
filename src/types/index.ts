export type FocusState = 'idle' | 'ready' | 'focused' | 'distracted' | 'alert' | 'out';

export interface TimelineEntry {
  timestamp: number;
  state: FocusState;
  duration: number;
}

export interface SessionData {
  id: string;
  startTime: number;
  endTime: number;
  focusTime: number;
  distractedTime: number;
  distractionCount: number;
  timeline: TimelineEntry[];
}

// Two-point calibration: one snapshot while focused, one while distracted.
// Thresholds = midpoints; direction = sign of (distracted - focused).
export interface GazeCalibration {
  focused:    { iris: number; pitch: number; zScore: number };
  distracted: { iris: number; pitch: number; zScore: number };
}

export interface GazeResult {
  state:      'focused' | 'distracted' | 'out';
  confidence: number;
  headPitch:  number;
  irisScore:  number;
  normScore:  number;   // 0 = fully focused, 1 = fully distracted
  debug:      string;
}

export interface FocusStore {
  sessionActive: boolean;
  sessionStartTime: number | null;
  currentState: FocusState;
  focusTime: number;
  distractedTime: number;
  distractionCount: number;
  timeline: TimelineEntry[];
  lastStateChange: number;
  distractionStart: number | null;
  alertTriggered: boolean;
  showAlert: boolean;
  alertMessage: string;
  sessions: SessionData[];

  distractionThreshold: number;
  alertVolume: number;

  startSession: () => void;
  stopSession: () => void;
  updateState: (newState: FocusState) => void;
  dismissAlert: () => void;
  setDistractionThreshold: (ms: number) => void;
  setAlertVolume: (v: number) => void;
}
