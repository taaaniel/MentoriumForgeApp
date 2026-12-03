import Svg, { Path } from 'react-native-svg';

import { iconRegistry, type IconName } from './registry';

export interface IconProps {
  readonly name: IconName;
  /** Colour must come from a theme token, e.g. theme.colors.text.primary. */
  readonly color: string;
  readonly size?: number;
  readonly testID?: string;
}

/** Decorative glyph. Icon-only controls must supply their own accessibilityLabel. */
export function Icon({ name, color, size, testID }: IconProps) {
  const glyph = iconRegistry[name];
  const dimension = size ?? glyph.viewBox;
  return (
    <Svg
      width={dimension}
      height={dimension}
      viewBox={`0 0 ${glyph.viewBox} ${glyph.viewBox}`}
      fill="none"
      accessible={false}
      testID={testID}
    >
      {glyph.paths.map((d) => (
        <Path
          key={d}
          d={d}
          stroke={color}
          strokeWidth={glyph.strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </Svg>
  );
}
