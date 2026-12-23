/** Onboarding · live photo (11). */
import { UploadFile } from '../common/apiTypes';

/** 11. JPG or PNG, up to 5 MB. */
export interface LivePhotoBody {
  file: UploadFile;
  latitude?: number;
  longitude?: number;
}

export interface LivePhoto {
  /** Upload answers 200 even when false: then show Retake. */
  matched: boolean;
  score: number;
  pass: number;
  livenessPassed: boolean;
  takenAt: string;
  latitude?: number | null;
  longitude?: number | null;
}
