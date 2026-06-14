import { useEffect, useState, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { fetchSalesOrders, fetchProducts } from '../api/api';
import { SalesOrder } from '../types';
import dayjs from 'dayjs';

type Props = {
  navigation: any;
};

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function DashboardScreen({ navigation }: Props) {
  const [pending, setPending] = useState(0);
  const [confirmed, setConfirmed] = useState(0);
  const [todayCount, setTodayCount] = useState(0);
  const [totalServices, setTotalServices] = useState(0);
  const [completedToday, setCompletedToday] = useState(0);
  const [todayEarnings, setTodayEarnings] = useState(0);
  const [totalEarnings, setTotalEarnings] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    setError(null);
    try {
      const [orders, services] = await Promise.all([
        fetchSalesOrders(),
        fetchProducts(),
      ]);

      const today = dayjs().startOf('day');

      const pendingCount = orders.filter((o: SalesOrder) => o.status === 'open' || o.status === 'draft').length;
      const confirmedCount = orders.filter((o: SalesOrder) => o.status === 'in_progress').length;
      
      const todayOrders = orders.filter((o: SalesOrder) => {
        const dateStr = o.scheduled_at ?? o.order_date;
        if (!dateStr) return false;
        const appointmentDate = dayjs(dateStr).startOf('day');
        return appointmentDate.isSame(today);
      });

      const completedTodayCount = todayOrders.filter((o: SalesOrder) => o.status === 'completed' || o.status === 'billed').length;

      // Calculate Earnings
      const sumEarnings = (list: SalesOrder[]) => list.reduce((sum, o) => {
        // status check for revenue recognition
        if (o.status === 'completed' || o.status === 'billed') {
          return sum + (o.total_amount || 0);
        }
        return sum;
      }, 0);

      const totalGain = sumEarnings(orders);
      const todayGain = sumEarnings(todayOrders);

      setPending(pendingCount);
      setConfirmed(confirmedCount);
      setTodayCount(todayOrders.length);
      setCompletedToday(completedTodayCount);
      setTotalServices(services.length);
      setTodayEarnings(todayGain);
      setTotalEarnings(totalGain);
    } catch (err: any) {
      setError(err?.response?.data?.error || err?.message || 'Failed to load dashboard stats');
    }
  }, []);

  useEffect(() => {
    setIsLoading(true);
    loadStats().finally(() => setIsLoading(false));
  }, [loadStats]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadStats();
    setRefreshing(false);
  }, [loadStats]);

  const today = dayjs().format('ddd, D MMM YYYY');

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#ec4899" />}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>{getGreeting()} 👋</Text>
          <Text style={styles.salonName}>Dulhan Beauty Parlour</Text>
          <Text style={styles.date}>{today}</Text>
        </View>
        <TouchableOpacity
          style={styles.newBookingBtn}
          onPress={() => navigation.navigate('NewBooking')}
        >
          <Ionicons name="add" size={22} color="#fff" />
          <Text style={styles.newBookingBtnText}>New</Text>
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#ec4899" />
          <Text style={styles.loadingText}>Loading dashboard...</Text>
        </View>
      ) : error ? (
        <View style={styles.errorCard}>
          <Ionicons name="alert-circle-outline" size={24} color="#b91c1c" />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : (
        <>
          {/* Today's Highlight */}
          <View style={styles.todayCard}>
            <View style={styles.todayLeft}>
              <Text style={styles.todayLabel}>Today's Appointments</Text>
              <Text style={styles.todayValue}>{todayCount}</Text>
              <Text style={styles.todaySubLabel}>{completedToday} completed</Text>
            </View>
            <View style={styles.todayIcon}>
              <Ionicons name="calendar" size={40} color="#ec4899" />
            </View>
          </View>

          {/* Earnings Section */}
          <Text style={styles.sectionTitle}>Earnings Overview</Text>
          <View style={styles.earningsCard}>
            <View style={styles.earningItem}>
              <View style={[styles.earningIcon, { backgroundColor: '#d1fae5' }]}>
                <Ionicons name="wallet-outline" size={20} color="#059669" />
              </View>
              <View>
                <Text style={styles.earningLabel}>Today's Earnings</Text>
                <Text style={styles.earningValue}>₹{todayEarnings.toLocaleString('en-IN')}</Text>
              </View>
            </View>
            <View style={styles.earningDivider} />
            <View style={styles.earningItem}>
              <View style={[styles.earningIcon, { backgroundColor: '#dbeafe' }]}>
                <Ionicons name="cash-outline" size={20} color="#2563eb" />
              </View>
              <View>
                <Text style={styles.earningLabel}>Total Revenue</Text>
                <Text style={styles.earningValue}>₹{totalEarnings.toLocaleString('en-IN')}</Text>
              </View>
            </View>
          </View>

          {/* Stats Row */}
          <View style={styles.statsRow}>
            <View style={[styles.statCard, { borderTopColor: '#f59e0b' }]}>
              <Text style={styles.statValue}>{pending}</Text>
              <Text style={styles.statLabel}>Open</Text>
              <View style={[styles.dot, { backgroundColor: '#f59e0b' }]} />
            </View>
            <View style={[styles.statCard, { borderTopColor: '#10b981' }]}>
              <Text style={styles.statValue}>{confirmed}</Text>
              <Text style={styles.statLabel}>In Progress</Text>
              <View style={[styles.dot, { backgroundColor: '#10b981' }]} />
            </View>
            <View style={[styles.statCard, { borderTopColor: '#ec4899' }]}>
              <Text style={styles.statValue}>{totalServices}</Text>
              <Text style={styles.statLabel}>Services</Text>
              <View style={[styles.dot, { backgroundColor: '#ec4899' }]} />
            </View>
          </View>

          {/* Quick Actions */}
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: '#ec4899' }]}
              onPress={() => navigation.navigate('NewBooking')}
            >
              <Ionicons name="add-circle-outline" size={24} color="#fff" />
              <Text style={styles.actionBtnText}>New Booking</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: '#fff', borderWidth: 1, borderColor: '#ec4899' }]}
              onPress={() => navigation.navigate('Bookings')}
            >
              <Ionicons name="calendar-outline" size={24} color="#ec4899" />
              <Text style={[styles.actionBtnText, { color: '#ec4899' }]}>View Bookings</Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity
            style={styles.servicesActionBtn}
            onPress={() => navigation.navigate('Services')}
          >
            <Ionicons name="cut-outline" size={22} color="#6b7280" />
            <Text style={styles.servicesActionBtnText}>Browse All Services</Text>
            <Ionicons name="chevron-forward" size={18} color="#9ca3af" />
          </TouchableOpacity>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingTop: 60,
    backgroundColor: '#f9fafb',
    flexGrow: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 24,
  },
  greeting: {
    fontSize: 16,
    color: '#6b7280',
    marginBottom: 2,
  },
  salonName: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111827',
  },
  date: {
    fontSize: 13,
    color: '#9ca3af',
    marginTop: 2,
  },
  newBookingBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ec4899',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 4,
  },
  newBookingBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  todayCard: {
    backgroundColor: '#fce7f3',
    borderRadius: 20,
    padding: 22,
    marginBottom: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  todayLeft: {},
  todayLabel: {
    color: '#9d174d',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 4,
  },
  todayValue: {
    fontSize: 48,
    fontWeight: '800',
    color: '#831843',
    lineHeight: 52,
  },
  todaySubLabel: {
    color: '#be185d',
    fontSize: 13,
    marginTop: 4,
  },
  todayIcon: {
    opacity: 0.5,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    borderTopWidth: 3,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 28,
    fontWeight: '800',
    color: '#111827',
  },
  statLabel: {
    fontSize: 11,
    color: '#6b7280',
    marginTop: 4,
    fontWeight: '600',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 6,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    paddingVertical: 16,
    gap: 8,
  },
  actionBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  servicesActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    gap: 10,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  servicesActionBtnText: {
    flex: 1,
    color: '#374151',
    fontWeight: '600',
    fontSize: 15,
  },
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 40,
    gap: 12,
  },
  loadingText: {
    color: '#6b7280',
  },
  errorCard: {
    backgroundColor: '#fee2e2',
    borderRadius: 14,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 20,
  },
  errorText: {
    color: '#b91c1c',
    flex: 1,
  },
  // Earnings Styles
  earningsCard: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 20,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  earningItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  earningIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  earningLabel: {
    fontSize: 11,
    color: '#6b7280',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  earningValue: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
    marginTop: 2,
  },
  earningDivider: {
    width: 1,
    height: 30,
    backgroundColor: '#f3f4f6',
    marginHorizontal: 12,
  },
});
