import { useEffect, useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  ActivityIndicator, TextInput, RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import dayjs from 'dayjs';
import { fetchSalesOrders } from '../api/api';
import { SalesOrder } from '../types';

type Props = { navigation: any };

const STATUS_FILTERS = ['All', 'Open', 'In Progress', 'Completed', 'Cancelled'] as const;
type StatusFilter = typeof STATUS_FILTERS[number];

const STATUS_MAP: Record<string, { color: string; bg: string; label: string }> = {
  open:        { color: '#f59e0b', bg: '#fef3c7', label: 'OPEN' },
  draft:       { color: '#9ca3af', bg: '#f3f4f6', label: 'DRAFT' },
  in_progress: { color: '#3b82f6', bg: '#dbeafe', label: 'IN PROGRESS' },
  completed:   { color: '#10b981', bg: '#d1fae5', label: 'COMPLETED' },
  billed:      { color: '#8b5cf6', bg: '#ede9fe', label: 'BILLED' },
  cancelled:   { color: '#ef4444', bg: '#fee2e2', label: 'CANCELLED' },
};

function statusMeta(status: string) {
  return STATUS_MAP[status?.toLowerCase()] ?? { color: '#6b7280', bg: '#f3f4f6', label: status?.toUpperCase() ?? '—' };
}

function filterKey(f: StatusFilter): string {
  if (f === 'Open') return 'open';
  if (f === 'In Progress') return 'in_progress';
  if (f === 'Completed') return 'completed';
  if (f === 'Cancelled') return 'cancelled';
  return '';
}

export default function BookingsScreen({ navigation }: Props) {
  const [orders, setOrders] = useState<SalesOrder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<StatusFilter>('All');

  const loadOrders = useCallback(async () => {
    setError(null);
    try {
      const data = await fetchSalesOrders();
      setOrders(data);
    } catch (err: any) {
      setError(err?.response?.data?.error || err?.message || 'Failed to load bookings');
    }
  }, []);

  useEffect(() => {
    setIsLoading(true);
    loadOrders().finally(() => setIsLoading(false));
  }, [loadOrders]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadOrders();
    setRefreshing(false);
  }, [loadOrders]);

  const filtered = orders.filter((o) => {
    const key = filterKey(activeFilter);
    const matchesFilter = !key || o.status?.toLowerCase() === key;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      (o.customer?.name ?? '').toLowerCase().includes(q) ||
      (o.customer?.phone ?? '').includes(q) ||
      (o.customer?.email ?? '').toLowerCase().includes(q) ||
      (o.so_number ?? '').toLowerCase().includes(q);
    return matchesFilter && matchesSearch;
  });

  const renderOrder = ({ item }: { item: SalesOrder }) => {
    const meta = statusMeta(item.status);
    const customerName = item.customer?.name ?? 'Unknown';
    const serviceNames = item.items?.map(i => i.item?.name).filter(Boolean).join(', ') || item.notes?.split('.')[0] || '—';
    const scheduledAt = item.scheduled_at ? dayjs(item.scheduled_at).format('D MMM YYYY, h:mm A') : null;
    const total = item.total_amount != null ? `₹${Number(item.total_amount).toLocaleString('en-IN')}` : null;

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate('BookingDetail', { order: item })}
      >
        <View style={styles.cardHeader}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>{customerName.charAt(0).toUpperCase()}</Text>
          </View>
          <View style={styles.cardInfo}>
            <Text style={styles.customerName} numberOfLines={1}>{customerName}</Text>
            <Text style={styles.serviceName} numberOfLines={1}>{serviceNames}</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: meta.bg }]}>
            <Text style={[styles.statusText, { color: meta.color }]}>{meta.label}</Text>
          </View>
        </View>
        <View style={styles.cardFooter}>
          {scheduledAt && (
            <View style={styles.metaItem}>
              <Ionicons name="calendar-outline" size={13} color="#9ca3af" />
              <Text style={styles.metaText}>{scheduledAt}</Text>
            </View>
          )}
          {total && (
            <View style={styles.metaItem}>
              <Ionicons name="cash-outline" size={13} color="#9ca3af" />
              <Text style={styles.metaText}>{total}</Text>
            </View>
          )}
          <View style={styles.metaItem}>
            <Ionicons name="receipt-outline" size={13} color="#d1d5db" />
            <Text style={[styles.metaText, { color: '#d1d5db' }]}>{item.so_number}</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#ec4899" />
        <Text style={styles.loadingText}>Loading bookings...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.heading}>Bookings</Text>
        <Text style={styles.countText}>{filtered.length} orders</Text>
      </View>

      {/* Search */}
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color="#9ca3af" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by name, phone, order no..."
            placeholderTextColor="#9ca3af"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color="#9ca3af" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Filter tabs */}
      <View style={styles.filterRow}>
        {STATUS_FILTERS.map((f) => {
          const isActive = f === activeFilter;
          const color = f === 'All' ? '#ec4899' : statusMeta(filterKey(f)).color;
          return (
            <TouchableOpacity
              key={f}
              style={[styles.filterTab, isActive && { backgroundColor: color, borderColor: color }]}
              onPress={() => setActiveFilter(f)}
            >
              <Text style={[styles.filterText, isActive && { color: '#fff' }]}>{f}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {error ? (
        <View style={styles.errorCard}>
          <Ionicons name="alert-circle-outline" size={20} color="#b91c1c" />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={renderOrder}
        contentContainerStyle={{ paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#ec4899" />}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="calendar-outline" size={48} color="#d1d5db" />
            <Text style={styles.emptyText}>No bookings found</Text>
            <Text style={styles.emptySubText}>{searchQuery ? 'Try a different search' : 'Pull down to refresh'}</Text>
          </View>
        }
      />

      <TouchableOpacity style={styles.fab} onPress={() => navigation.navigate('NewBooking')}>
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6', paddingTop: 56 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, marginBottom: 12 },
  heading: { fontSize: 26, fontWeight: '800', color: '#111827' },
  countText: { fontSize: 13, color: '#9ca3af' },
  searchRow: { paddingHorizontal: 16, marginBottom: 10 },
  searchBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, gap: 8, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 1 },
  searchInput: { flex: 1, fontSize: 15, color: '#111827' },
  filterRow: { flexDirection: 'row', paddingHorizontal: 12, marginBottom: 12, gap: 6, flexWrap: 'wrap' },
  filterTab: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1, borderColor: '#e5e7eb', backgroundColor: '#fff' },
  filterText: { fontSize: 12, fontWeight: '600', color: '#6b7280' },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 16, marginHorizontal: 16, marginBottom: 12, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10, gap: 12 },
  avatarCircle: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#fce7f3', justifyContent: 'center', alignItems: 'center' },
  avatarText: { fontSize: 16, fontWeight: '800', color: '#ec4899' },
  cardInfo: { flex: 1 },
  customerName: { fontSize: 16, fontWeight: '700', color: '#111827' },
  serviceName: { fontSize: 13, color: '#6b7280', marginTop: 2 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 20 },
  statusText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  cardFooter: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { color: '#9ca3af', fontSize: 12 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f3f4f6', gap: 12 },
  loadingText: { color: '#6b7280' },
  errorCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fee2e2', borderRadius: 12, padding: 14, marginHorizontal: 16, marginBottom: 12, gap: 8 },
  errorText: { color: '#b91c1c', flex: 1, fontSize: 13 },
  emptyContainer: { alignItems: 'center', paddingVertical: 48, gap: 8 },
  emptyText: { color: '#6b7280', fontSize: 16, fontWeight: '600' },
  emptySubText: { color: '#9ca3af', fontSize: 13 },
  fab: { position: 'absolute', bottom: 24, right: 20, width: 56, height: 56, borderRadius: 28, backgroundColor: '#ec4899', justifyContent: 'center', alignItems: 'center', shadowColor: '#ec4899', shadowOpacity: 0.4, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 8 },
});
