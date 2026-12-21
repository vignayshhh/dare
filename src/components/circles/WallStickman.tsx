import { StickmanHead } from "./StickmanBody";
import "./wall-stickman.css";

// One drawing unit is 1% of the portrait diameter. The neck starts behind
// the portrait so it stays attached as the head tilts.
const poses = {
  sitting: {
    height: 75,
    spine: "M50 10 Q50 26 56 38",
    arms: [
      "M51 21 Q44 29 39 33 L25 39 Q22 38 19 41",
      "M51 21 L62 30 Q66 33 71 32 L80 32 Q84 31 86 34",
    ],
    legs: [
      "M56 38 Q51 36 46 37 Q42 37 42 42 L43 58 Q43 61 40 62 L36 63",
      "M56 38 Q43 33 32 37 Q29 38 29 43 L27 63 Q27 66 23 67 L19 68",
    ],
  },
  climbing: {
    height: 94,
    spine: "M51 9 Q51 23 42 36 L34 46",
    arms: [
      "M48 23 L31 29 Q27 30 25 34 L15 47 Q12 47 11 51",
      "M48 23 Q57 29 68 27 Q72 27 74 22 L85 2 Q88 -1 90 1 L91 5",
    ],
    legs: [
      "M34 46 L23 59 Q20 63 18 69 L13 83 Q12 86 9 86 L5 86",
      "M34 46 L51 56 Q55 59 51 63 L39 74 Q37 76 40 79 L44 81",
    ],
  },
  cheering: {
    height: 129,
    spine: "M50 10 Q53 31 49 59",
    arms: [
      "M51 26 L28 25 Q22 25 18 18 L9 4 Q5 2 4 -5 M9 4 Q10 2 10 0",
      "M51 26 L73 24 Q80 23 84 15 L93 1 Q97 -1 97 -8 M93 1 Q91 -1 91 -4",
    ],
    legs: [
      "M49 59 Q39 74 34 84 L26 116 Q25 121 21 123 L14 124",
      "M49 59 L68 77 Q73 81 72 87 L70 114 Q70 119 75 118 L81 117",
    ],
  },
  skipping: {
    height: 96,
    spine: "M49 9 Q47 27 53 45",
    arms: [
      "M48 22 L29 28 Q25 29 21 26 L10 18 Q5 18 2 14 M10 18 L8 13",
      "M48 22 L66 18 Q71 17 74 12 L82 3 Q84 -1 88 -1",
    ],
    legs: [
      "M53 45 L44 63 Q42 66 43 70 L47 85 Q48 90 52 89 L59 88",
      "M53 45 L70 40 Q75 38 77 44 L81 58 Q82 62 85 61 L91 58",
    ],
  },
};

export type WallPose = keyof typeof poses;

export function WallStickman({ pose, name, avatar, color, faceWhenMissing = false }: {
  pose: WallPose; name: string; avatar?: string; color: string; faceWhenMissing?: boolean;
}) {
  const drawing = poses[pose];
  return (
    <div className="wall-figure" data-pose={pose} aria-hidden="true">
      <StickmanHead label={name} avatar={avatar} color={color} compact={faceWhenMissing} />
      <svg className="wall-limbs" viewBox={`0 0 100 ${drawing.height}`} width="100" height={drawing.height}
        fill="none" stroke="currentColor" strokeWidth="4.1" strokeLinecap="round" strokeLinejoin="round" focusable="false">
        <path d={drawing.spine} />
        <path d={drawing.arms[0]} />
        <path d={drawing.arms[1]} />
        <path d={drawing.legs[0]} />
        <path d={drawing.legs[1]} />
      </svg>
    </div>
  );
}
