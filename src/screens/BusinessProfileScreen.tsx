import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  SafeAreaView, ActivityIndicator, Alert, TextInput, Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { fetchTenantProfile } from '../api/api';

type Props = {
  navigation: any;
};

const InfoRow = ({ label, value, icon }: any) => (
  <View style={styles.infoRow}>
    <View style={styles.iconBox}>
      <Ionicons name={icon} size={20} color="#ec4899" />
    </View>
    <View style={styles.textContainer}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value || 'Not provided'}</Text>
    </View>
  </View>
);

export default function BusinessProfileScreen({ navigation }: Props) {
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTenantProfile()
      .then(setProfile)
      .catch((err) => {
        console.log('Profile fetch error:', err);
        Alert.alert('Error', 'Failed to load business profile.');
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#ec4899" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Business Profile</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>General Information</Text>
          <View style={styles.card}>
            <InfoRow icon="business-outline" label="Business Name" value={profile?.name} />
            <View style={styles.divider} />
            <InfoRow icon="mail-outline" label="Contact Email" value={profile?.email} />
            <View style={styles.divider} />
            <InfoRow icon="call-outline" label="Phone" value={profile?.phone} />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Verification & Status</Text>
          <View style={styles.card}>
            <View style={styles.statusRow}>
              <Text style={styles.statusLabel}>Account Type</Text>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>Premium</Text>
              </View>
            </View>
            <View style={styles.divider} />
            <View style={styles.statusRow}>
              <Text style={styles.statusLabel}>Member Since</Text>
              <Text style={styles.statusValue}>Apr 2024</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Metadata</Text>
          <View style={styles.card}>
            <Text style={styles.jsonText}>{JSON.stringify(profile?.metadata || {}, null, 2)}</Text>
          </View>
        </View>

        <TouchableOpacity 
          style={styles.editBtn}
          onPress={() => Alert.alert('Request Submitted', 'Profile editing is being reviewed by platform admin.')}
        >
          <Text style={styles.editBtnText}>Edit Business Info</Text>
        </TouchableOpacity>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 10,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#111827' },
  scrollContent: { padding: 20 },
  section: { marginBottom: 24 },
  sectionTitle: { fontSize: 12, fontWeight: '700', color: '#9ca3af', textTransform: 'uppercase', marginBottom: 8, marginLeft: 4 },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 16, elevation: 2, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  iconBox: { width: 40, height: 40, borderRadius: 10, backgroundColor: '#fdf2f8', justifyContent: 'center', alignItems: 'center' },
  textContainer: { flex: 1 },
  label: { fontSize: 11, fontWeight: '600', color: '#9ca3af', textTransform: 'uppercase' },
  value: { fontSize: 16, fontWeight: '600', color: '#111827', marginTop: 2 },
  divider: { height: 1, backgroundColor: '#f9fafb', marginVertical: 8 },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4 },
  statusLabel: { fontSize: 14, color: '#6b7280', fontWeight: '600' },
  statusValue: { fontSize: 14, color: '#111827', fontWeight: '700' },
  badge: { backgroundColor: '#ec4899', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  jsonText: { fontSize: 12, fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace', color: '#6b7280' },
  editBtn: { backgroundColor: '#111827', padding: 16, borderRadius: 16, alignItems: 'center', marginTop: 12 },
  editBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
