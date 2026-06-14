import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, ActivityIndicator, Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import dayjs from 'dayjs';
import { updateSalesOrderStatus } from '../api/api';
import { SalesOrder } from '../types';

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

export default function BookingDetailScreen({ route, navigation }: any) {
  const { order: initialOrder } = route.params || {};
  const [order, setOrder] = useState<SalesOrder>(initialOrder);
  const [isUpdating, setIsUpdating] = useState(false);

  if (!order) {
    return (
      <View style={styles.center}>
        <Ionicons name="alert-circle-outline" size={48} color="#d1d5db" />
        <Text style={styles.errorText}>Order information is missing.</Text>
        <TouchableOpacity style={styles.backFallbackBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backFallbackText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const customerName = order.customer?.name ?? 'Unknown Customer';
  const customerPhone = order.customer?.phone;
  const customerEmail = order.customer?.email;
  const serviceNames = order.items?.map(i => i.item?.name).filter(Boolean).join(', ') || '—';
  const scheduledAt = order.scheduled_at ? dayjs(order.scheduled_at).format('D MMM YYYY, h:mm A') : null;
  const total = order.total_amount != null ? `₹${Number(order.total_amount).toLocaleString('en-IN')}` : null;
  const meta = statusMeta(order.status);

  const handleStatusUpdate = async (newStatus: string) => {
    const labels: Record<string, string> = {
      in_progress: 'In Progress',
      completed: 'Completed',
      cancelled: 'Cancelled',
      open: 'Open',
    };
    Alert.alert(
      'Update Status',
      `Mark this order as "${labels[newStatus] ?? newStatus}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            setIsUpdating(true);
            try {
              const updated = await updateSalesOrderStatus(order.id, newStatus);
              setOrder({ ...order, status: updated.status ?? newStatus });
            } catch (err: any) {
              Alert.alert('Error', err?.response?.data?.error || 'Failed to update status');
            } finally {
              setIsUpdating(false);
            }
          },
        },
      ]
    );
  };

  const openWhatsApp = () => {
    if (!customerPhone) return Alert.alert('No phone number', 'This booking has no phone number.');
    const phone = customerPhone.replace(/[^0-9]/g, '');
    const indiaPhone = phone.startsWith('91') ? phone : `91${phone}`;
    const message = encodeURIComponent(
      `Hi ${customerName}, this is Dulhan Beauty Parlour. Your appointment for ${serviceNames}${scheduledAt ? ` on ${scheduledAt}` : ''} is ${meta.label}.`
    );
    Linking.openURL(`https://wa.me/${indiaPhone}?text=${message}`).catch(() =>
      Alert.alert('WhatsApp not installed', 'Please install WhatsApp to use this feature.')
    );
  };

  const callCustomer = () => {
    if (!customerPhone) return Alert.alert('No phone number', 'This booking has no phone number.');
    Linking.openURL(`tel:${customerPhone}`);
  };

  const canStartProgress = order.status === 'open';
  const canComplete = order.status === 'open' || order.status === 'in_progress';
  const canCancel = order.status === 'open' || order.status === 'in_progress';

  return (
    <View style={styles.wrapper}>
      {/* Custom header */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Order Details</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.container}>
        {/* Customer + status */}
        <View style={styles.heroCard}>
          <View style={styles.heroLeft}>
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarText}>
                {customerName.charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroName} numberOfLines={1}>{customerName}</Text>
              <Text style={styles.heroService} numberOfLines={1}>{serviceNames}</Text>
            </View>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: meta.bg }]}>
            <Text style={[styles.statusText, { color: meta.color }]}>{meta.label}</Text>
          </View>
        </View>

        {/* Quick contact buttons */}
        {(customerPhone || customerEmail) && (
          <View style={styles.contactRow}>
            {customerPhone && (
              <TouchableOpacity style={styles.contactBtn} onPress={callCustomer}>
                <Ionicons name="call" size={20} color="#10b981" />
                <Text style={[styles.contactBtnText, { color: '#10b981' }]}>Call</Text>
              </TouchableOpacity>
            )}
            {customerPhone && (
              <TouchableOpacity style={[styles.contactBtn, { flex: 1.5 }]} onPress={openWhatsApp}>
                <Ionicons name="logo-whatsapp" size={20} color="#25D366" />
                <Text style={[styles.contactBtnText, { color: '#25D366' }]}>WhatsApp</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Details */}
        <View style={styles.detailCard}>
          <DetailRow icon="receipt-outline" label="Order No." value={order.so_number} />
          {scheduledAt ? <DetailRow icon="calendar-outline" label="Scheduled" value={scheduledAt} /> : null}
          {total ? <DetailRow icon="cash-outline" label="Total Amount" value={total} /> : null}
          {customerPhone ? <DetailRow icon="call-outline" label="Phone" value={customerPhone} /> : null}
          {customerEmail ? <DetailRow icon="mail-outline" label="Email" value={customerEmail} /> : null}
          {order.order_date ? <DetailRow icon="today-outline" label="Order Date" value={dayjs(order.order_date).format('D MMM YYYY')} /> : null}
          {order.payment_status ? <DetailRow icon="card-outline" label="Payment" value={order.payment_status.toUpperCase()} /> : null}
          {order.notes ? <DetailRow icon="document-text-outline" label="Notes" value={order.notes} isLast /> : null}
        </View>

        {/* Services breakdown */}
        {order.items && order.items.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Services</Text>
            <View style={styles.itemsCard}>
              {order.items.map((item, idx) => (
                <View
                  key={item.id}
                  style={[styles.itemRow, idx < order.items!.length - 1 && styles.itemBorder]}
                >
                  <View style={styles.itemIconWrap}>
                    <Ionicons name="cut-outline" size={16} color="#ec4899" />
                  </View>
                  <Text style={styles.itemName} numberOfLines={1}>{item.item?.name ?? '—'}</Text>
                  <Text style={styles.itemAmount}>
                    {item.amount != null ? `₹${Number(item.amount).toLocaleString('en-IN')}` : ''}
                  </Text>
                </View>
              ))}
            </View>
          </>
        )}

        {/* Status Actions */}
        {(canStartProgress || canComplete || canCancel) && (
          <View style={styles.actionsSection}>
            <Text style={styles.actionsTitle}>Update Status</Text>
            {isUpdating && (
              <View style={styles.updatingRow}>
                <ActivityIndicator color="#ec4899" />
                <Text style={styles.updatingText}>Updating...</Text>
              </View>
            )}
            <View style={styles.actionsRow}>
              {canStartProgress && (
                <TouchableOpacity
                  style={[styles.actionBtn, { backgroundColor: '#dbeafe' }]}
                  onPress={() => handleStatusUpdate('in_progress')}
                  disabled={isUpdating}
                >
                  <Ionicons name="play-circle" size={20} color="#3b82f6" />
                  <Text style={[styles.actionBtnText, { color: '#3b82f6' }]}>Start</Text>
                </TouchableOpacity>
              )}
              {canComplete && (
                <TouchableOpacity
                  style={[styles.actionBtn, { backgroundColor: '#d1fae5' }]}
                  onPress={() => handleStatusUpdate('completed')}
                  disabled={isUpdating}
                >
                  <Ionicons name="checkmark-done-circle" size={20} color="#10b981" />
                  <Text style={[styles.actionBtnText, { color: '#10b981' }]}>Complete</Text>
                </TouchableOpacity>
              )}
              {canCancel && (
                <TouchableOpacity
                  style={[styles.actionBtn, { backgroundColor: '#fee2e2' }]}
                  onPress={() => handleStatusUpdate('cancelled')}
                  disabled={isUpdating}
                >
                  <Ionicons name="close-circle" size={20} color="#ef4444" />
                  <Text style={[styles.actionBtnText, { color: '#ef4444' }]}>Cancel</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function DetailRow({
  icon, label, value, isLast,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  value: string;
  isLast?: boolean;
}) {
  return (
    <View style={[detailRowStyles.row, !isLast && detailRowStyles.border]}>
      <View style={detailRowStyles.iconWrap}>
        <Ionicons name={icon} size={18} color="#9ca3af" />
      </View>
      <View style={detailRowStyles.content}>
        <Text style={detailRowStyles.label}>{label}</Text>
        <Text style={detailRowStyles.value}>{value}</Text>
      </View>
    </View>
  );
}

const detailRowStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    paddingVertical: 14,
    alignItems: 'flex-start',
    gap: 12,
  },
  border: {
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#f9fafb',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
  },
  label: {
    fontSize: 12,
    color: '#9ca3af',
    marginBottom: 2,
    fontWeight: '600',
  },
  value: {
    fontSize: 15,
    color: '#111827',
    fontWeight: '600',
  },
});

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 56,
    paddingBottom: 12,
    paddingHorizontal: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  topBarTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#111827',
  },
  container: {
    padding: 16,
    paddingBottom: 40,
  },
  heroCard: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 18,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  heroLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    marginRight: 8,
  },
  avatarCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#fce7f3',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 20,
    fontWeight: '800',
    color: '#ec4899',
  },
  heroName: {
    fontSize: 17,
    fontWeight: '700',
    color: '#111827',
  },
  heroService: {
    fontSize: 13,
    color: '#6b7280',
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  contactRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  contactBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    gap: 6,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  contactBtnText: {
    fontWeight: '700',
    fontSize: 14,
  },
  detailCard: {
    backgroundColor: '#fff',
    borderRadius: 18,
    paddingHorizontal: 18,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#6b7280',
    marginBottom: 8,
  },
  itemsCard: {
    backgroundColor: '#fff',
    borderRadius: 18,
    paddingHorizontal: 18,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    gap: 10,
  },
  itemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  itemIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: '#fce7f3',
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemName: {
    flex: 1,
    fontSize: 14,
    color: '#111827',
    fontWeight: '600',
  },
  itemAmount: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '700',
  },
  actionsSection: {
    marginTop: 4,
  },
  actionsTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#6b7280',
    marginBottom: 10,
  },
  updatingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  updatingText: {
    color: '#ec4899',
    fontWeight: '600',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    padding: 14,
    gap: 6,
  },
  actionBtnText: {
    fontWeight: '700',
    fontSize: 13,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    padding: 24,
  },
  errorText: {
    color: '#6b7280',
    fontSize: 16,
  },
  backFallbackBtn: {
    backgroundColor: '#ec4899',
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  backFallbackText: {
    color: '#fff',
    fontWeight: '700',
  },
});
