import React from 'react';
import Svg, { Path, Rect, Circle, Polyline, Ellipse, Polygon } from 'react-native-svg';
import { ICONS, IconName } from './icons';
import { responsiveSize } from '../../res';
import { useTheme } from '../../utils/provider/themeProvider';

const SHAPES: Record<string, React.ComponentType<any>> = {
  path: Path,
  rect: Rect,
  circle: Circle,
  polyline: Polyline,
  ellipse: Ellipse,
  polygon: Polygon,
};

interface AppIconProps {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
}

/** Stroke icon from the design kit set (119 icons). Defaults to the primary text colour. */
const AppIcon: React.FC<AppIconProps> = ({ name, size = 20, color, strokeWidth = 1.75 }) => {
  const { theme: { themeColor } } = useTheme();
  const px = responsiveSize(size);
  return (
    <Svg
      width={px}
      height={px}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color ?? themeColor.primaryText}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round">
      {ICONS[name].map(([tag, attrs], i) => {
        const Shape = SHAPES[tag];
        return <Shape key={i} {...attrs} />;
      })}
    </Svg>
  );
};

export type { IconName };
export default AppIcon;
