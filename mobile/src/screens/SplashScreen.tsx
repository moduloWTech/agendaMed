import React from 'react';
import { View, Text, Image, StyleSheet, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

export function SplashScreen() {
  return (
    <View style={styles.container}>
      <Image
        source={require('../../assets/hero-login-3d.jpg')}
        style={styles.bgImage}
        resizeMode="cover"
      />
      <LinearGradient
        colors={['rgba(4, 39, 58, 0.72)', 'rgba(4, 39, 58, 0.55)', 'rgba(2, 21, 33, 0.96)']}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.center}>
        <View style={styles.logoCard}>
          <Image
            source={require('../../assets/logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>
        <Text style={styles.title}>AgendaMed</Text>
        <Text style={styles.subtitle}>Cuidando de quem você ama</Text>

        <ActivityIndicator size="small" color="#CBE6EB" style={styles.loader} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#04273A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  bgImage: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
    opacity: 0.45,
  },
  center: {
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  logoCard: {
    width: 112,
    height: 112,
    borderRadius: 32,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    padding: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  logo: {
    width: '100%',
    height: '100%',
  },
  title: {
    fontSize: 32,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 15,
    fontWeight: '500',
    color: '#CBE6EB',
    marginTop: 6,
  },
  loader: {
    marginTop: 32,
  },
});
