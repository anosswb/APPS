import { Pressable, ScrollView, View } from 'react-native';
import { Text } from '../ui/Text';
import Constants from 'expo-constants';
import { t } from '../i18n/en';
import type { WalmartState } from '../state/storage';
import { LookChoice, themed } from '../theme/theme';
import { font, radius, size, space, type } from '../theme/tokens';
import { Button, Card, IconButton, ScreenHeader, SectionHeader } from '../ui/Bits';
import { Screen } from '../ui/Screen';

const useS = themed((c) => ({
  head: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  seg: { flexDirection: 'row', gap: space.s },
  opt: {
    flex: 1, minHeight: size.tap + 4, borderRadius: radius.chip, borderWidth: size.border, borderColor: c.line, backgroundColor: c.card,
    alignItems: 'center', justifyContent: 'center',
  },
  optOn: { backgroundColor: c.lime, borderColor: c.lime },
  optText: { fontFamily: font.bold, fontSize: type.body, color: c.ink },
  optTextOn: { color: c.limeInk },
  card: { padding: space.l, gap: space.xs },
  line: { fontFamily: font.bold, fontSize: type.rowName, color: c.ink },
  note: { fontFamily: font.text, fontSize: type.body, color: c.mute, lineHeight: 20 },
}));

export function SettingsScreen({ look, walmart, onLook, onStoreCheck, onBack }: { look: LookChoice; walmart: WalmartState; onLook: (l: LookChoice) => void; onStoreCheck: () => void; onBack: () => void }) {
  const s = useS();
  const opts: { id: LookChoice; label: string }[] = [
    { id: 'auto', label: t.settings.lookAuto },
    { id: 'dark', label: t.settings.lookDark },
    { id: 'light', label: t.settings.lookLight },
  ];
  const version = Constants.expoConfig?.version ?? '1.0.0';
  return (
    <Screen>
      <View style={s.head}>
        <IconButton icon="back" label={t.a11y.back} onPress={onBack} />
        <View style={{ flex: 1 }}>
          <ScreenHeader title={t.settings.title} />
        </View>
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: space.xxl * 2 }} showsVerticalScrollIndicator={false}>
        <SectionHeader title={t.settings.look} />
        <View style={s.seg} accessibilityRole="radiogroup">
          {opts.map((o) => {
            const on = o.id === look;
            return (
              <Pressable
                key={o.id}
                style={[s.opt, on && s.optOn]}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                accessibilityLabel={t.a11y.lookChoice(o.label, on)}
                onPress={() => onLook(o.id)}
              >
                <Text style={[s.optText, on && s.optTextOn]}>{o.label}</Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={[s.note, { marginTop: space.s, marginHorizontal: space.xs }]}>{t.settings.lookNote}</Text>

        <SectionHeader title={t.settings.walmart} />
        <Card style={s.card}>
          <Text style={s.line}>{t.settings.walmartLine(walmart)}</Text>
          <Text style={s.note}>{t.settings.walmartNote}</Text>
        </Card>

        <SectionHeader title={t.settings.storeCheck} />
        <Card style={s.card}>
          <Text style={s.note}>{t.settings.storeCheckNote}</Text>
          <View style={{ height: space.s }} />
          <Button label={t.settings.storeCheckOpen} onPress={onStoreCheck} />
        </Card>

        <SectionHeader title={t.settings.data} />
        <Card style={s.card}>
          <Text style={s.note}>{t.settings.dataNote}</Text>
        </Card>

        <SectionHeader title={t.settings.privacy} />
        <Card style={s.card}>
          <Text style={s.note}>{t.settings.privacyNote}</Text>
        </Card>

        <SectionHeader title={t.settings.version} right={version} />
      </ScrollView>
    </Screen>
  );
}
