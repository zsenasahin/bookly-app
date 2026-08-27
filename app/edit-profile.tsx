import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { Colors } from '@/constants/Colors';

export default function EditProfileScreen() {
  const router = useRouter();
  const { user, profile, refreshProfile } = useAuth();
  const { colors } = useTheme();

  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [readingGoal, setReadingGoal] = useState(profile?.reading_goal?.toString() || '20');
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: fullName.trim(),
          bio: bio.trim(),
          reading_goal: parseInt(readingGoal, 10) || 20,
        })
        .eq('id', user.id);

      if (error) throw error;
      await refreshProfile();
      
      Alert.alert('Başarılı', 'Profiliniz güncellendi.');
      router.back();
    } catch (e: any) {
      Alert.alert('Hata', e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn}>
          <Text style={{ fontSize: 24, color: colors.text }}>←</Text>
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.text }]}>Profili Düzenle</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.form}>
        <Text style={[styles.label, { color: colors.text }]}>Ad Soyad</Text>
        <TextInput
          style={[styles.input, { borderColor: Colors.border, color: colors.text, backgroundColor: colors.surfaceElevated }]}
          value={fullName}
          onChangeText={setFullName}
          placeholder="Adınız"
          placeholderTextColor={colors.textMuted}
        />

        <Text style={[styles.label, { color: colors.text }]}>Biyografi</Text>
        <TextInput
          style={[styles.inputArea, { borderColor: Colors.border, color: colors.text, backgroundColor: colors.surfaceElevated }]}
          value={bio}
          onChangeText={setBio}
          multiline
          placeholder="Kendinizden bahsedin..."
          placeholderTextColor={colors.textMuted}
        />

        <Text style={[styles.label, { color: colors.text }]}>Yıllık Okuma Hedefi</Text>
        <TextInput
          style={[styles.input, { borderColor: Colors.border, color: colors.text, backgroundColor: colors.surfaceElevated }]}
          value={readingGoal}
          onChangeText={setReadingGoal}
          keyboardType="numeric"
          placeholder="20"
          placeholderTextColor={colors.textMuted}
        />

        <TouchableOpacity 
          style={[styles.saveBtn, { backgroundColor: Colors.primary }]}
          onPress={handleSave}
          disabled={loading}
        >
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>Kaydet</Text>}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingTop: 45, paddingHorizontal: 24, paddingBottom: 16,
  },
  closeBtn: { padding: 4 },
  title: { fontSize: 18, fontWeight: '700' },
  form: { paddingHorizontal: 24, paddingTop: 10 },
  label: { fontSize: 13, fontWeight: '600', marginBottom: 8 },
  input: {
    borderRadius: 12, borderWidth: 1, padding: 16, fontSize: 15, marginBottom: 20,
  },
  inputArea: {
    borderRadius: 12, borderWidth: 1, padding: 16, minHeight: 100, fontSize: 15, marginBottom: 20, textAlignVertical: 'top',
  },
  saveBtn: { paddingVertical: 16, borderRadius: 12, alignItems: 'center', marginTop: 10 },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
