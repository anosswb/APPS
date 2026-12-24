// The courts in use as small painted squares: "yours is the green one".
import { View } from 'react-native';
import { dark, font, paintOf, space, textCap } from '../theme/tokens';
import { Text } from './Text';

export function CourtRow({ count }: { count: number }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: space.m }}>
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={{ width: 34, height: 40, borderRadius: 7, alignItems: 'center', justifyContent: 'center', backgroundColor: paintOf(i).paint }}>
          <Text maxFontSizeMultiplier={textCap.fixed} style={{ fontFamily: font.display, fontSize: 24, lineHeight: 28, color: dark.line }}>{i + 1}</Text>
        </View>
      ))}
    </View>
  );
}
