// A session as a photo post, like a run on a running app: the group photo fills the card and the numbers
// of the session sit on it in big white type (time played, games, players, longest game), with the day,
// the top player and the badges won. Without a photo, the painted court is the background.
// The shared picture is a 9:16 story (1080 x 1920) with bigger type; the card in the app stays 4:5.
import { Image, Pressable, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { APP_NAME, t } from '../i18n/en';
import type { AwardId } from '../logic/achievements';
import { clock, hoursMinutes, SessionRecord, sessionLength, stats } from '../logic/history';
import type { PostMeta } from '../state/storage';
import { themed, useTheme } from '../theme/theme';
import { COURT_PAINT, font, radius, size, space, textCap } from '../theme/tokens';
import { BADGES } from './badges';
import { CourtSurface } from './CourtSurface';
import { Glass } from './Glass';
import { Icon } from './Icon';
import { Text } from './Text';

interface Props {
  record: SessionRecord;
  meta: PostMeta | undefined;
  awards: AwardId[];
  /** The picture version: fixed width, no buttons. */
  forShare?: boolean;
  onPhoto?: () => void;
  onPlace?: () => void;
  onShare?: () => void;
  onRecap?: () => void;
}

export function PostCard({ record, meta, awards, forShare, onPhoto, onPlace, onShare, onRecap }: Props) {
  const s = useS();
  const st = stats(record.games);
  const top = st.table[0];
  const photo = meta?.photo;

  const cap = forShare ? textCap.fixed : textCap.tight;
  const picture = (
    <View style={[s.media, forShare && s.mediaShare]}>
      {photo ? (
        <Image source={{ uri: photo }} style={s.fill} resizeMode="cover" accessibilityIgnoresInvertColors />
      ) : (
        <View style={[s.fill, s.art, forShare && s.artStory]}>
          <View style={s.artCourt}>
            <CourtSurface left={top ? [top.name] : ['']} right={[t.posts.wins(top?.wins ?? 0)]} height={forShare ? 130 : 80} framed={false} />
          </View>
        </View>
      )}
      <Svg style={s.fill} width="100%" height="100%" pointerEvents="none">
        <Defs>
          <LinearGradient id={`top-${record.id}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#000000" stopOpacity={0.5} />
            <Stop offset="0.22" stopColor="#000000" stopOpacity={0} />
            <Stop offset="0.42" stopColor="#000000" stopOpacity={0} />
            <Stop offset="1" stopColor="#000000" stopOpacity={0.86} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#top-${record.id})`} />
      </Svg>

      <View style={s.topBar} pointerEvents="box-none">
        <View style={{ flex: 1 }}>
          <Text maxFontSizeMultiplier={cap} style={[s.brand, forShare && s.brandStory]}>{APP_NAME.toUpperCase()}</Text>
          <Text maxFontSizeMultiplier={cap} style={[s.when, forShare && s.whenStory]}>{t.posts.when(record.startedAt)}</Text>
        </View>
        {!forShare && !photo ? (
          <Pressable onPress={onPhoto} style={s.cameraBtn} accessibilityRole="button" accessibilityLabel={t.posts.groupPhoto}>
            <Icon name="camera" size={18} tint="#0B0D12" />
            <Text maxFontSizeMultiplier={cap} style={s.cameraText}>{t.posts.groupPhoto}</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={[s.bottom, forShare && s.bottomStory]} pointerEvents="none">
        {forShare ? <View style={s.storyLine} /> : null}
        <Text maxFontSizeMultiplier={cap} style={[s.title, forShare && s.titleStory]} numberOfLines={1}>{t.posts.title(record.startedAt)}</Text>
        {meta?.place ? (
          <View style={s.placeRow}>
            <Icon name="pin" size={14} tint="#FFFFFF" />
            <Text maxFontSizeMultiplier={cap} style={s.place} numberOfLines={1}>{meta.place}</Text>
          </View>
        ) : null}
        <View style={s.statsRow}>
          <Big v={hoursMinutes(sessionLength(record))} l={t.posts.played} grow={1.45} story={forShare} />
          <Big v={String(st.games)} l={t.history.games} grow={0.8} story={forShare} />
          <Big v={String(record.players.length)} l={t.history.players} grow={0.9} story={forShare} />
          <Big v={clock(st.longestMs)} l={t.history.longest} grow={1.1} story={forShare} />
        </View>
        {top ? (
          <View style={s.topRow}>
            <Text maxFontSizeMultiplier={cap} style={s.topLabel}>{t.posts.top}</Text>
            <Text maxFontSizeMultiplier={cap} style={s.topName} numberOfLines={1}>{top.name.toUpperCase()}</Text>
            <Text maxFontSizeMultiplier={cap} style={s.topMeta}>{t.history.record(top.wins, top.games - top.wins)}</Text>
          </View>
        ) : null}
        {awards.length ? (
          <View style={s.badges}>
            {awards.slice(0, 6).map((id) => (
              <Image key={id} source={BADGES[id]} style={[s.badge, forShare && s.badgeStory]} resizeMode="contain" accessibilityLabel={t.awards.name[id]} />
            ))}
            {awards.length > 6 ? <Text maxFontSizeMultiplier={cap} style={s.more}>+{awards.length - 6}</Text> : null}
          </View>
        ) : null}
      </View>
    </View>
  );

  if (forShare) return picture;
  return (
    <Glass style={s.card}>
      {picture}
      {onRecap ? (
        <Pressable onPress={onRecap} style={({ pressed }) => [s.recap, pressed && { opacity: 0.75 }]} accessibilityRole="button">
          <Icon name="play" size={18} />
          <Text style={s.recapText} maxFontSizeMultiplier={textCap.title}>{t.recap.open}</Text>
        </Pressable>
      ) : null}
      <View style={s.actions}>
        <Action icon={photo ? 'image' : 'camera'} label={photo ? t.posts.changePhoto : t.posts.addPhoto} onPress={onPhoto} />
        <Action icon="pin" label={meta?.place ? t.posts.changePlace : t.posts.addPlace} onPress={onPlace} />
        <Action icon="share" label={t.posts.share} onPress={onShare} strong />
      </View>
    </Glass>
  );
}

function Big({ v, l, grow, story }: { v: string; l: string; grow: number; story?: boolean }) {
  const s = useS();
  return (
    <View style={[s.big, { flex: grow }]}>
      <Text maxFontSizeMultiplier={story ? textCap.fixed : textCap.tight} style={[s.bigV, story && s.bigVStory]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{v}</Text>
      <Text maxFontSizeMultiplier={textCap.fixed} numberOfLines={1} style={s.bigL}>{l.toUpperCase()}</Text>
    </View>
  );
}

function Action({ icon, label, onPress, strong }: { icon: 'camera' | 'image' | 'pin' | 'share'; label: string; onPress?: () => void; strong?: boolean }) {
  const s = useS();
  const c = useTheme();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.action, strong && s.actionStrong, pressed && { opacity: 0.75 }]} accessibilityRole="button" accessibilityLabel={label}>
      <Icon name={icon} size={18} tint={strong ? c.accentText : c.text} />
      <Text maxFontSizeMultiplier={textCap.tight} style={[s.actionText, strong && { color: c.accentText }]} numberOfLines={2}>{label}</Text>
    </Pressable>
  );
}

const W = '#FFFFFF';
/** The story picture is drawn 360 wide and saved at 1080 x 1920 (ShareCard.tsx). */
export const STORY_W = 360;

const useS = themed((c) => ({
  card: { marginBottom: space.l },
  media: { aspectRatio: 4 / 5, margin: 6, borderRadius: radius.glass - 6, overflow: 'hidden', backgroundColor: c.courtOut },
  mediaShare: { width: STORY_W, aspectRatio: 9 / 16, margin: 0, borderRadius: 0 },
  artStory: { paddingTop: 230 },
  brandStory: { fontSize: 14, letterSpacing: 1.6 },
  whenStory: { fontSize: 14 },
  bottomStory: { bottom: space.xxl + space.s },
  storyLine: { height: 4, width: 56, backgroundColor: c.ball, marginBottom: space.m },
  titleStory: { fontSize: 26, lineHeight: 30 },
  bigVStory: { fontSize: 22, lineHeight: 27 },
  badgeStory: { width: 46, height: 58 },
  fill: { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, width: '100%', height: '100%' },
  art: { backgroundColor: COURT_PAINT[0].paint, alignItems: 'center', justifyContent: 'flex-start', paddingTop: 66 },
  artCourt: { width: '100%', paddingHorizontal: space.l },
  topBar: { position: 'absolute', left: space.l, right: space.m, top: space.m, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  brand: { fontFamily: font.heading, fontSize: 17, letterSpacing: 1.0, color: W },
  when: { fontFamily: font.bodyBold, fontSize: 12, color: 'rgba(255,255,255,0.85)', marginTop: 1 },
  cameraBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 14, borderRadius: 22, backgroundColor: W },
  cameraText: { fontFamily: font.bodyBold, fontSize: 13, color: '#000000' },
  bottom: { position: 'absolute', left: space.l, right: space.l, bottom: space.l },
  title: { fontFamily: font.heading, fontSize: 31, lineHeight: 34, color: W },
  placeRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 1 },
  place: { fontFamily: font.bodyBold, fontSize: 14, color: W },
  statsRow: { flexDirection: 'row', marginTop: space.m, gap: space.s },
  big: { flex: 1 },
  bigV: { fontFamily: font.figure, fontSize: 26, lineHeight: 33, color: W },
  bigL: { fontFamily: font.micro, fontSize: 11, letterSpacing: 1, color: 'rgba(255,255,255,0.78)' },
  topRow: { flexDirection: 'row', alignItems: 'baseline', gap: space.s, marginTop: space.m, paddingTop: space.s, borderTopWidth: 1, borderColor: 'rgba(255,255,255,0.25)' },
  topLabel: { fontFamily: font.micro, fontSize: 11, letterSpacing: 1, color: 'rgba(255,255,255,0.78)' },
  topName: { flex: 1, fontFamily: font.name, textTransform: 'uppercase', letterSpacing: 0.6, fontSize: 22, color: W },
  topMeta: { fontFamily: font.num, fontSize: 17, color: W },
  badges: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: space.s },
  badge: { width: 40, height: 50 },
  more: { fontFamily: font.bodyBold, fontSize: 14, color: W },
  recap: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 52, marginHorizontal: space.m, marginTop: 6, marginBottom: 4, borderRadius: radius.pill, borderWidth: 1.5, borderColor: c.controlEdge, backgroundColor: c.control },
  recapText: { fontFamily: font.bodyBold, fontSize: size.body, color: c.text },
  actions: { flexDirection: 'row', gap: space.s, paddingHorizontal: space.m, paddingBottom: space.m, paddingTop: 6 },
  action: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 48, borderRadius: radius.pill, borderWidth: 1, borderColor: c.controlEdge },
  actionStrong: { backgroundColor: c.accent, borderColor: c.accent },
  actionText: { fontFamily: font.bodyBold, fontSize: size.small - 1, color: c.text },
}));
