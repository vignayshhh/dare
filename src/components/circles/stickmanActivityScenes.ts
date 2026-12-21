import type { StickmanStatusId } from '@/services/stickmanStatusService';

interface ActivityAttachments { left?: string; right?: string; head?: string; cue?: string; }
// Props only. Original DOM, proportions and animation rig remain authoritative.
// Hand props use a 24px drawing space; headphones follow the avatar's 56px frame.
export const STICKMAN_ACTIVITY_SCENES: Record<StickmanStatusId, ActivityAttachments> = {
  "available": {
    "cue": "M3 18L7 15 M5 23H10"
  },
  "sleeping": {
    "cue": "M2 23H7L2 28H7 M6 13H12L6 19H12 M10 2H18L10 9H18"
  },
  "watching-tv": {
    "right": "M8 3H16V21H8Z M11 7H13 M11 11H13 M11 15H13"
  },
  "studying": {
    "right": "M2 5Q7 3 12 6Q17 3 22 5V20Q17 18 12 21Q7 18 2 20Z M12 6V21"
  },
  "gaming": {
    "right": "M7 7H17Q20 7 21 11L23 18Q22 21 19 18L16 15H8L5 18Q2 21 1 18L3 11Q4 7 7 7Z M6 10V14 M4 12H8 M16 10H16.1 M19 13H19.1"
  },
  "working": {
    "right": "M4 4H20V17H4Z M1 20H23 M11 10H13"
  },
  "music": {
    "head": "M3 27V25A25 23 0 0 1 53 25V27 M0 25H5V38H0Z M51 25H56V38H51Z",
    "cue": "M6 12V24Q1 22 1 26Q5 29 6 24 M6 12L15 9V20Q10 18 10 22Q14 25 15 20"
  },
  "eating": {
    "right": "M11 22V9 M8 2V7Q11 11 14 7V2 M11 2V7",
    "left": "M3 10H21Q20 20 12 20Q4 20 3 10Z"
  },
  "gym": {
    "right": "M2 12H22 M4 6V18 M8 4V20 M16 4V20 M20 6V18",
    "left": "M2 12H22 M4 6V18 M8 4V20 M16 4V20 M20 6V18"
  },
  "commuting": {
    "right": "M4 8H20V22H4Z M8 8V3H16V8"
  },
  "partying": {
    "cue": "M3 4L5 7 M12 13L16 11 M4 22L2 25"
  },
  "chilling": {
    "cue": "M2 10Q6 7 10 10T18 10 M4 17Q8 14 12 17T18 17"
  },
  "coffee": {
    "right": "M3 7H16V18Q10 23 3 18Z M16 9H20Q24 15 16 16 M6 3V1 M12 3V1"
  }
};
