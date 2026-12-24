import React, { useState } from 'react';
import { SafeAreaView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { generateSecurePassword } from '../src/shared/passwordGenerator';
import { evaluatePasswordStrengthLocal } from '../src/shared/securityAnalyzer';

export default function MobileApp() {
  const [sample, setSample] = useState(() =>
    generateSecurePassword({
      length: 20,
      uppercase: true,
      lowercase: true,
      numbers: true,
      symbols: true,
      excludeAmbiguous: true,
    }),
  );

  const strength = evaluatePasswordStrengthLocal(sample);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.brand}>Privacy Protector</Text>
        <Text style={styles.tagline}>Your Privacy, Our Priority. · Deswartha Group</Text>
        <Text style={styles.password}>{sample}</Text>
        <Text style={styles.meta}>
          Score: {strength.score}/100 ({strength.category})
        </Text>
        <TouchableOpacity
          style={styles.button}
          onPress={() =>
            setSample(
              generateSecurePassword({
                length: 20,
                uppercase: true,
                lowercase: true,
                numbers: true,
                symbols: true,
                excludeAmbiguous: true,
              }),
            )
          }
        >
          <Text style={styles.buttonText}>Generate Shared CSPRNG Password</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#151515', justifyContent: 'center', padding: 20 },
  card: { backgroundColor: '#1E1E1E', borderRadius: 16, padding: 20, borderWidth: 1, borderColor: '#2A2A2A' },
  brand: { color: '#F7F7F7', fontSize: 22, fontWeight: '700' },
  tagline: { color: '#F47724', fontSize: 12, marginTop: 4, marginBottom: 16 },
  password: { color: '#F7F7F7', fontFamily: 'monospace', fontSize: 16, marginBottom: 8 },
  meta: { color: '#A3A3A3', fontSize: 12, marginBottom: 16 },
  button: { backgroundColor: '#F47724', borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  buttonText: { color: '#FFFFFF', fontWeight: '600', fontSize: 14 },
});
