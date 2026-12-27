import Svg, { Defs, LinearGradient, Stop, Text as SvgText } from 'react-native-svg';
import { silverGradient } from '../theme';

/**
 * Renders text filled with the silver gradient using the already-installed
 * react-native-svg, so no extra masked-view native module is required.
 */
export function SilverGradientText({
  text,
  fontSize = 38,
  id = 'silverTotalPower',
}: {
  text: string;
  fontSize?: number;
  id?: string;
}) {
  const height = Math.ceil(fontSize * 1.32);
  return (
    <Svg width="100%" height={height}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          {silverGradient.map((color, index) => (
            <Stop
              key={color}
              offset={index / (silverGradient.length - 1)}
              stopColor={color}
            />
          ))}
        </LinearGradient>
      </Defs>
      <SvgText
        x="0"
        y={fontSize * 1.04}
        fill={`url(#${id})`}
        fontSize={fontSize}
        fontWeight="800"
        letterSpacing="-1"
      >
        {text}
      </SvgText>
    </Svg>
  );
}
