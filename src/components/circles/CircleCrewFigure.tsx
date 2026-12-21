import { StickmanBody } from "./StickmanBody";
import "../screens/circle-home-cinematic.css";

const portraitRims = ["#4ade80", "#38bdf8", "#fb7185", "#facc15", "#c084fc"];

export function CircleCrewFigure({ name, avatar, index, animate = true }: {
  name: string; avatar?: string; index: number; animate?: boolean;
}) {
  return <StickmanBody label={name} avatar={avatar} statusId="available" color={portraitRims[index % portraitRims.length]} animate={animate} />;
}
