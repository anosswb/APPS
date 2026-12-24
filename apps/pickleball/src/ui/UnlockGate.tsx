// The iPhone unlock as the screens use it. While buying is switched off (money/config.ts) nothing is locked
// and nothing here shows. The offer opens only from Settings and Players: never on the Courts screen or the
// scorer, and never in the first session (docs/money.md).
import { createContext, ReactNode, useContext, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import { t } from '../i18n/en';
import type { RotationRule } from '../logic/session';
import { courtsLocked, groupLocked, Platform as MoneyPlatform, ruleLocked } from '../money/rules';
import { Unlock, useUnlock } from '../money/useUnlock';
import { themed } from '../theme/theme';
import { font, size } from '../theme/tokens';
import { Button } from './Button';
import { Sheet } from './Sheet';
import { Text } from './Text';

interface Gate extends Pick<Unlock, 'owned' | 'price'> {
  /** True when the store can sell right now and this person has been through a session before. */
  selling: boolean;
  courts: (wanted: number) => boolean;
  rule: (rule: RotationRule) => boolean;
  group: (saved: number) => boolean;
  openOffer: () => void;
}

const open = (): boolean => false;
const Ctx = createContext<Gate>({ selling: false, owned: false, price: null, courts: open, rule: open, group: open, openOffer: () => {} });

export const useGate = () => useContext(Ctx);

export function UnlockProvider({ pastSessions, children }: { pastSessions: number; children: ReactNode }) {
  const s = useS();
  const unlock = useUnlock();
  const [shown, setShown] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const platform: MoneyPlatform = Platform.OS === 'ios' ? 'ios' : Platform.OS === 'android' ? 'android' : 'web';
  const selling = unlock.canSell && pastSessions > 0;
  const gate = useMemo<Gate>(
    () => ({
      selling,
      owned: unlock.owned,
      price: unlock.price,
      courts: (n) => courtsLocked(platform, selling, unlock.owned, n),
      rule: (r) => ruleLocked(platform, selling, unlock.owned, r),
      group: (n) => groupLocked(platform, selling, unlock.owned, n),
      openOffer: () => {
        setNote(null);
        setShown(true);
      },
    }),
    [platform, selling, unlock.owned, unlock.price],
  );

  const buy = async () => {
    setNote(null);
    const result = await unlock.buy();
    if (result === 'bought') setShown(false);
    else if (result === 'pending') setNote(t.unlock.pending);
    else if (result === 'failed') setNote(t.unlock.failed);
  };
  const restore = async () => {
    setNote(null);
    setNote((await unlock.restore()) ? t.unlock.restored : t.unlock.nothing);
  };

  return (
    <Ctx.Provider value={gate}>
      {children}
      <Sheet visible={shown} onClose={() => setShown(false)} title={t.unlock.name}>
        <Text style={s.body}>{t.unlock.body}</Text>
        {unlock.owned ? <Text style={s.body}>{t.unlock.owned}</Text> : <Button label={t.unlock.buy(unlock.price)} kind="go" onPress={buy} />}
        <Button label={t.unlock.restore} onPress={restore} />
        {note ? <Text style={s.body} accessibilityLiveRegion="polite">{note}</Text> : null}
      </Sheet>
    </Ctx.Provider>
  );
}

const useS = themed((c) => ({
  body: { fontFamily: font.body, fontSize: size.body, lineHeight: 23, color: c.textSoft },
}));
