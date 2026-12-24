import React from 'react';
import { StyleSheet, View } from 'react-native';

import { CARD_TOKENS, cardAt, LAYERS } from '../game/postcards';
import { t } from '../i18n/en';
import { space } from '../theme/tokens';
import { Postcard } from './Postcard';
import { Type } from './Type';

/** After a won ink level: the picture gains one layer while the player watches. */
export function CardWon({ level, width }: { level: number; width: number }) {
  const index = Math.floor((level - 1) / LAYERS);
  const layers = ((level - 1) % LAYERS) + 1;
  const name = t.cards.names[cardAt(index).name];
  return (
    <View style={styles.box}>
      <Postcard index={index} layers={layers} width={width} fresh label={t.cards.spoken(name, layers, LAYERS)} />
      <Type tone={layers === LAYERS ? 'accent' : 'muted'} style={styles.line}>
        {layers === LAYERS ? t.cards.finished(name, CARD_TOKENS) : t.cards.drawn(name, LAYERS - layers)}
      </Type>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', marginTop: space.m },
  line: { textAlign: 'center', marginTop: space.s },
});
