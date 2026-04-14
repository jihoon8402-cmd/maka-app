import React, { useEffect, useRef } from 'react';
import { Animated, Dimensions, Easing, StyleSheet, Text, View } from 'react-native';

const { width: W, height: H } = Dimensions.get('window');

const CELL_W = 160;
const CELL_H = 60;
const COLS = Math.ceil((W + CELL_W * 2) / CELL_W) + 1;
const ROWS = Math.ceil((H + CELL_H * 2) / CELL_H) + 1;

export default function AnimatedBackground() {
  const animX = useRef(new Animated.Value(0)).current;
  const animY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loopX = Animated.loop(
      Animated.timing(animX, {
        toValue: CELL_W,
        duration: 6000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    const loopY = Animated.loop(
      Animated.timing(animY, {
        toValue: CELL_H,
        duration: 6000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    loopX.start();
    loopY.start();
    return () => { loopX.stop(); loopY.stop(); };
  }, []);

  return (
    <View style={styles.bg}>
      <Animated.View
        style={{
          position: 'absolute',
          top: -CELL_H * 2,
          left: -CELL_W * 2,
          width: COLS * CELL_W,
          height: ROWS * CELL_H,
          transform: [{ translateX: animX }, { translateY: animY }],
        }}
        pointerEvents="none"
      >
        {Array.from({ length: ROWS }, (_, ri) => (
          <View key={ri} style={styles.row}>
            {Array.from({ length: COLS }, (_, ci) => (
              <View key={ci} style={styles.cell}>
                <Text style={styles.text}>MAKA</Text>
              </View>
            ))}
          </View>
        ))}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  bg: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#e0fdf4',
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
  },
  cell: {
    width: CELL_W,
    height: CELL_H,
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: {
    fontFamily: 'sans-serif-black',
    fontSize: 18,
    fontWeight: '900',
    fontStyle: 'italic',
    color: '#b71c1c',
    opacity: 0.7,
    letterSpacing: 3,
    textShadowColor: '#b71c1c',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 1,
  },
});
