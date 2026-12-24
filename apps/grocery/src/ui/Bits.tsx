import { ReactNode, useState } from 'react';
import { Pressable, StyleProp, View, ViewStyle } from 'react-native';
import { Text, useLargeText } from './Text';
import { Image } from 'expo-image';
import { themed, useTheme } from '../theme/theme';
import { font, fontCap, radius, size, space, type } from '../theme/tokens';
import { Icon, IconName } from './Icon';
import { useLogo } from '../state/logos';

const useS = themed((c) => ({
  hit: { minWidth: size.tap, minHeight: size.tap, alignItems: 'center', justifyContent: 'center' },
  circle: {
    width: size.circle - 6, height: size.circle - 6, borderRadius: radius.pill, borderWidth: size.hair,
    borderColor: c.line, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center',
  },
  head: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end',
    paddingHorizontal: space.xs, paddingBottom: space.s,
  },
  headText: { flex: 1, paddingEnd: space.m },
  headStack: { flexDirection: 'column', alignItems: 'flex-start', gap: space.s },
  headTextStack: { alignSelf: 'stretch' },
  h1: { fontFamily: font.title, fontSize: type.h1, color: c.ink, letterSpacing: -0.8 },
  sub: { fontFamily: font.text, fontSize: type.body, color: c.mute, marginTop: 3 },
  zip: {
    flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: size.tap - 8, paddingHorizontal: space.m,
    borderRadius: radius.pill, borderWidth: size.hair, borderColor: c.line, backgroundColor: c.card,
  },
  zipText: { fontFamily: font.bold, fontSize: type.small, color: c.ink },
  card: { backgroundColor: c.card, borderWidth: size.hair, borderColor: c.line, borderRadius: radius.card },
  sec: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline',
    marginTop: space.xxl, marginHorizontal: space.xs, marginBottom: space.m,
  },
  h2: { fontFamily: font.title, fontSize: type.h2 + 3, color: c.ink, letterSpacing: -0.4 },
  secRight: { fontFamily: font.medium, fontSize: type.body + 1, color: c.mute },
  tile: { backgroundColor: c.photo, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  badge: { backgroundColor: c.badge, alignItems: 'center', justifyContent: 'center' },
  logoTile: { backgroundColor: c.photo, borderWidth: size.hair, borderColor: c.line, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  badgeOn: { backgroundColor: c.lime },
  badgeText: { fontFamily: font.black, color: c.ink },
  badgeTextOn: { color: c.limeInk },
  pill: {
    alignSelf: 'flex-start', marginTop: 3, paddingVertical: 3, paddingHorizontal: 7,
    borderRadius: radius.pill, borderWidth: size.border, borderColor: c.line,
  },
  sale: { alignSelf: 'flex-end', marginTop: 4, paddingVertical: 3, paddingHorizontal: 8, borderRadius: radius.pill, backgroundColor: c.sale },
  saleText: { fontFamily: font.bold, fontSize: type.small, color: c.saleInk },
  pillHot: { borderColor: c.accent },
  pillText: { fontFamily: font.bold, fontSize: type.small, letterSpacing: 0.4, color: c.mute },
  pillTextHot: { color: c.accent },
  btn: {
    minHeight: 52, borderRadius: radius.button, backgroundColor: c.lime, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: space.xxl, flexDirection: 'row', gap: space.s,
  },
  btnOff: { opacity: 0.4 },
  btnText: { fontFamily: font.bold, fontSize: type.button, color: c.limeInk },
  btn2: { backgroundColor: c.card, borderWidth: size.hair, borderColor: c.line },
  btn2Text: { color: c.ink },
  state: { padding: space.xxl, alignItems: 'center', gap: space.m, marginTop: space.l },
  stateTitle: { fontFamily: font.title, fontSize: type.h2, color: c.ink, textAlign: 'center' },
  stateBody: { fontFamily: font.text, fontSize: type.body, color: c.mute, textAlign: 'center' },
}));

export function IconButton({ icon, label, onPress, style }: { icon: IconName; label: string; onPress: () => void; style?: StyleProp<ViewStyle> }) {
  const s = useS();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={[s.hit, style]}>
      <View style={s.circle}>
        <Icon name={icon} size={size.icon - 2} stroke={2} />
      </View>
    </Pressable>
  );
}

export function ZipPill({ zip, onPress, label }: { zip: string; onPress?: () => void; label: string }) {
  const s = useS();
  const c = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={s.zip}>
      <Icon name="pin" size={16} tint={c.mute} />
      <Text style={s.zipText}>{zip}</Text>
    </Pressable>
  );
}

/** Screen title with its line under it. */
export function ScreenHeader({ title, sub, right }: { title: string; sub?: string; right?: ReactNode }) {
  const s = useS();
  const large = useLargeText();
  return (
    <View style={[s.head, large && s.headStack]}>
      <View style={large ? s.headTextStack : s.headText}>
        <Text style={s.h1} accessibilityRole="header" maxFontSizeMultiplier={fontCap.big} numberOfLines={2}>{title}</Text>
        {sub ? <Text style={s.sub} numberOfLines={2}>{sub}</Text> : null}
      </View>
      {right}
    </View>
  );
}

export function SectionHeader({ title, right }: { title: string; right?: string }) {
  const s = useS();
  return (
    <View style={s.sec}>
      <Text style={s.h2} accessibilityRole="header">{title}</Text>
      {right ? <Text style={s.secRight}>{right}</Text> : null}
    </View>
  );
}

export function Card({ children, style, hot }: { children: ReactNode; style?: StyleProp<ViewStyle>; hot?: boolean }) {
  const s = useS();
  const c = useTheme();
  return <View style={[s.card, hot && { borderColor: c.accent }, style]}>{children}</View>;
}

/** Product photo on a white tile, contained (never cropped). Falls back to a basket icon. */
export function Photo({ uri, width, height, round }: { uri: string | null; width: number | '100%'; height: number; round: number }) {
  const s = useS();
  const c = useTheme();
  const [bad, setBad] = useState(false);
  return (
    <View style={[s.tile, { width, height, borderRadius: round }]} accessible={false}>
      {uri && !bad ? (
        <Image source={{ uri }} style={{ width: '100%', height }} contentFit="contain" onError={() => setBad(true)} accessible={false} />
      ) : (
        <Icon name="basket" size={Math.round((typeof width === 'number' ? Math.min(width, height) : height) * 0.45)} tint={c.photoInk} />
      )}
    </View>
  );
}

/** Round store mark: the store's logo on a white tile (loaded at run time), or its first letter when there is none. */
export function StoreBadge({ name, dia, on, fontSize }: { name: string; dia: number; on?: boolean; fontSize: number }) {
  const s = useS();
  const c = useTheme();
  const logo = useLogo(name);
  const [bad, setBad] = useState<string | null>(null);
  if (logo && bad !== logo) {
    return (
      <View style={[s.logoTile, on && { borderColor: c.accent }, { width: dia, height: dia, borderRadius: Math.round(dia * 0.28) }]} accessible={false}>
        <Image source={{ uri: logo }} style={{ width: dia - 8, height: dia - 8 }} contentFit="contain" onError={() => setBad(logo)} accessible={false} />
      </View>
    );
  }
  return (
    <View style={[s.badge, on && s.badgeOn, { width: dia, height: dia, borderRadius: Math.round(dia * 0.28) }]}>
      <Text style={[s.badgeText, on && s.badgeTextOn, { fontSize }]} maxFontSizeMultiplier={1}>{name.trim().charAt(0).toUpperCase()}</Text>
    </View>
  );
}

export function Pill({ label, hot }: { label: string; hot?: boolean }) {
  const s = useS();
  if (!label) return null;
  return (
    <View style={[s.pill, hot && s.pillHot]}>
      <Text style={[s.pillText, hot && s.pillTextHot]}>{label}</Text>
    </View>
  );
}

/** Lime "Sale · ends Tue" pill: only for weekly-ad deals. */
export function SalePill({ label }: { label: string }) {
  const s = useS();
  return (
    <View style={s.sale}>
      <Text style={s.saleText}>{label}</Text>
    </View>
  );
}

export function Button({ label, onPress, secondary, disabled, icon }: { label: string; onPress: () => void; secondary?: boolean; disabled?: boolean; icon?: IconName }) {
  const s = useS();
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[s.btn, secondary && s.btn2, disabled && s.btnOff]}
    >
      {icon ? <Icon name={icon} size={size.icon} tint={secondary ? c.ink : c.limeInk} stroke={2.2} /> : null}
      <Text style={[s.btnText, secondary && s.btn2Text]}>{label}</Text>
    </Pressable>
  );
}

/** Empty, error and offline states: one card, one message, one action. */
export function StateCard({ icon, title, body, action }: { icon: IconName; title: string; body: string; action?: ReactNode }) {
  const s = useS();
  const c = useTheme();
  return (
    <Card style={s.state}>
      <Icon name={icon} size={size.iconPlus + 4} tint={c.accent} />
      <Text style={s.stateTitle} accessibilityRole="header">{title}</Text>
      <Text style={s.stateBody}>{body}</Text>
      {action}
    </Card>
  );
}
