// A place in the line, drawn as a paddle lying in the rack: the face with the number and name, then the
// taped handle. The next four are white paddles.
import { Pressable, View } from 'react-native';
import { themed } from '../theme/theme';
import { font, size, space, textCap } from '../theme/tokens';
import { Text } from './Text';
import { Glass } from './Glass';

export function LineTag({ pos, name, note, strong, onPress, a11y }: { pos: number; name: string; note: string; strong?: boolean; onPress: () => void; a11y: string }) {
  const s = useS();
  const inner = (
    <>
      <Text style={[s.num, strong && s.inkText]} maxFontSizeMultiplier={textCap.tight}>{pos}</Text>
      <Text style={[s.name, strong && s.inkText]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} maxFontSizeMultiplier={textCap.tight}>{name.toUpperCase()}</Text>
      <Text style={[s.note, strong && s.inkNote]} numberOfLines={2} maxFontSizeMultiplier={textCap.tight}>{note}</Text>
    </>
  );
  return (
    <Pressable style={s.row} onPress={onPress} accessibilityRole="button" accessibilityLabel={a11y}>
      {strong ? <View style={[s.face, s.faceStrong]}>{inner}</View> : <Glass radius={26} style={s.face}>{inner}</Glass>}
      <View style={s.throat} />
      <View style={s.handle}>
        <View style={s.wrap} />
        <View style={s.wrap} />
        <View style={s.wrap} />
      </View>
    </Pressable>
  );
}

const useS = themed((c) => ({
  row: { flexDirection: 'row', alignItems: 'center' },
  face: { flex: 1, flexDirection: 'row', alignItems: 'center', minHeight: 56, borderTopLeftRadius: 28, borderBottomLeftRadius: 28, borderTopRightRadius: 16, borderBottomRightRadius: 16, paddingHorizontal: space.l },
  faceStrong: { backgroundColor: c.accent, borderWidth: c.mode === 'light' ? 1.5 : 0, borderColor: c.accentLine },
  num: { width: 30, fontFamily: font.figure, fontSize: 20, color: c.highlight },
  inkText: { color: c.accentText },
  name: { flex: 1, fontFamily: font.name, textTransform: 'uppercase', fontSize: size.name - 1, color: c.text, letterSpacing: 3 },
  note: { maxWidth: '40%', textAlign: 'right', fontFamily: font.body, fontSize: size.small, color: c.mute, marginLeft: space.s },
  inkNote: { color: c.solidMute },
  throat: { width: 8, height: 14, backgroundColor: c.handle },
  handle: { width: 34, height: 22, backgroundColor: c.handle, borderTopRightRadius: 7, borderBottomRightRadius: 7, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-evenly', paddingHorizontal: 3 },
  wrap: { width: 2, height: 16, backgroundColor: c.handleWrap, transform: [{ rotate: '20deg' }] },
}));
