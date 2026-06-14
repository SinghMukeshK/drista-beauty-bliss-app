import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView,
  ActivityIndicator, Modal, FlatList, Alert, KeyboardAvoidingView, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import dayjs from 'dayjs';
import { fetchProducts, bookService, lookupCustomerByPhone } from '../api/api';
import { Product } from '../types';

type Props = {
  navigation: any;
  route: any;
};

export default function NewBookingScreen({ navigation, route }: Props) {
  const preselectedService: Product | undefined = route.params?.preselectedService;

  const [services, setServices] = useState<Product[]>([]);
  const [selectedServices, setSelectedServices] = useState<Product[]>(preselectedService ? [preselectedService] : []);
  const [showServicePicker, setShowServicePicker] = useState(false);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [showDateModal, setShowDateModal] = useState(false);
  const [time, setTime] = useState('');
  const [notes, setNotes] = useState('');

  const [totalAmount, setTotalAmount] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [loadingServices, setLoadingServices] = useState(true);

  // Phone lookup state
  const [lookingUp, setLookingUp] = useState(false);
  const [autoFilled, setAutoFilled] = useState(false);
  const lookupTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadServices = useCallback(async () => {
    try {
      const data = await fetchProducts();
      setServices(data);
    } catch {
      // silent fail - services picker will show empty
    } finally {
      setLoadingServices(false);
    }
  }, []);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

  useEffect(() => {
    const total = selectedServices.reduce((sum, s) => {
      const price = s.selling_price ?? s.base_price ?? 0;
      return sum + price;
    }, 0);
    setTotalAmount(total);
  }, [selectedServices]);

  const filteredServices = services.filter(s =>
    s.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handlePhoneChange = (value: string) => {
    // strip non-digits for lookup but keep original for display
    const digits = value.replace(/[^0-9]/g, '');
    setPhone(value);
    setAutoFilled(false);
    if (lookupTimer.current) clearTimeout(lookupTimer.current);
    // trigger lookup once we have 10 digits
    if (digits.length === 10) {
      lookupTimer.current = setTimeout(async () => {
        setLookingUp(true);
        try {
          const customer = await lookupCustomerByPhone(digits);
          if (customer) {
            if (!name.trim()) setName(customer.name ?? '');
            if (!email.trim() && customer.email) setEmail(customer.email);
            setAutoFilled(true);
          }
        } catch {
          // silent — lookup failure shouldn't block booking
        } finally {
          setLookingUp(false);
        }
      }, 500);
    }
  };

  // Generate next 90 days for the picker
  const upcomingDates = Array.from({ length: 90 }, (_, i) => dayjs().add(i, 'day'));

  const toggleService = (product: Product) => {
    setSelectedServices(prev =>
      prev.some(s => s.id === product.id)
        ? prev.filter(s => s.id !== product.id)
        : [...prev, product]
    );
  };

  const handleSubmit = async () => {
    if (!name.trim()) return Alert.alert('Required', 'Please enter the customer name.');
    if (!phone.trim()) return Alert.alert('Required', 'Please enter a phone number.');
    if (!email.trim()) return Alert.alert('Required', 'Please enter the customer email.');
    if (selectedServices.length === 0) return Alert.alert('Required', 'Please select at least one service.');

    setIsSubmitting(true);
    try {
      await bookService({
        name: name.trim(),
        phone: phone.trim(),
        service: selectedServices.map(s => s.name).join(', '),
        product_ids: selectedServices.map(s => s.id),
        email: email.trim() || undefined,
        date: selectedDate ? dayjs(selectedDate).format('YYYY-MM-DD') : undefined,
        time: time.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      setIsSuccess(true);
    } catch (err: any) {
      const msg = err?.response?.data?.error || err?.message || 'Failed to create booking.';
      Alert.alert('Booking Failed', msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSuccess) {
    return (
      <View style={styles.successContainer}>
        <View style={styles.successIcon}>
          <Ionicons name="checkmark-circle" size={72} color="#10b981" />
        </View>
        <Text style={styles.successTitle}>Booking Created!</Text>
        <Text style={styles.successSubtitle}>
          {name}'s appointment for {selectedServices.map(s => s.name).join(', ')} has been booked successfully.
          {totalAmount > 0 && `\nTotal Amount: ₹${totalAmount.toLocaleString('en-IN')}`}
        </Text>
        <TouchableOpacity
          style={styles.successBackBtn}
          onPress={() => {
            navigation.navigate('Bookings');
          }}
        >
          <Text style={styles.successBackBtnText}>View All Bookings</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.successNewBtn}
          onPress={() => {
            setIsSuccess(false);
            setName(''); setPhone(''); setEmail(''); setAddress('');
            setSelectedDate(null); setTime(''); setNotes('');
            setSelectedServices([]); setAutoFilled(false);
          }}
        >
          <Text style={styles.successNewBtnText}>New Booking</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.wrapper}>
      {/* Header */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>New Booking</Text>
        <View style={{ width: 40 }} />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          {/* Service Picker */}
          <Text style={styles.sectionTitle}>Services *</Text>
          <TouchableOpacity
            style={[styles.servicePickerBtn, selectedServices.length > 0 && styles.servicePickerSelected]}
            onPress={() => setShowServicePicker(true)}
          >
            {loadingServices ? (
              <ActivityIndicator size="small" color="#9ca3af" />
            ) : (
              <>
                <Ionicons name={selectedServices.length > 0 ? 'cut' : 'cut-outline'} size={18} color={selectedServices.length > 0 ? '#ec4899' : '#9ca3af'} />
                <Text style={selectedServices.length > 0 ? styles.servicePickerSelectedText : styles.servicePickerPlaceholder} numberOfLines={1}>
                  {selectedServices.length > 0
                    ? `${selectedServices.length} service${selectedServices.length > 1 ? 's' : ''} selected`
                    : 'Select services...'}
                </Text>
                <Ionicons name="chevron-down" size={16} color="#9ca3af" />
              </>
            )}
          </TouchableOpacity>
          {/* Selected service chips */}
          {selectedServices.length > 0 && (
            <View style={styles.chipsRow}>
              {selectedServices.map(s => (
                <TouchableOpacity
                  key={s.id}
                  style={styles.chip}
                  onPress={() => toggleService(s)}
                >
                  <Text style={styles.chipText} numberOfLines={1}>{s.name}</Text>
                  <Ionicons name="close-circle" size={14} color="#ec4899" />
                </TouchableOpacity>
              ))}
            </View>
          )}

          {totalAmount > 0 && (
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total Estimated Price</Text>
              <Text style={styles.totalValue}>₹{totalAmount.toLocaleString('en-IN')}</Text>
            </View>
          )}

          {/* Customer Details */}
          <Text style={styles.sectionTitle}>Customer Details</Text>
          <View style={styles.formCard}>
            {/* Phone first — triggers auto-lookup */}
            <View style={[fieldStyles.row, fieldStyles.border]}>
              <View style={[fieldStyles.iconWrap, { marginTop: 16 }]}>
                <Ionicons name="call-outline" size={18} color="#9ca3af" />
              </View>
              <View style={fieldStyles.content}>
                <Text style={fieldStyles.label}>PHONE NUMBER *</Text>
                <TextInput
                  style={fieldStyles.input}
                  value={phone}
                  onChangeText={handlePhoneChange}
                  placeholder="+91 98765 43210"
                  placeholderTextColor="#d1d5db"
                  keyboardType="phone-pad"
                  autoCapitalize="none"
                />
              </View>
              {lookingUp && <ActivityIndicator size="small" color="#ec4899" style={{ marginTop: 16 }} />}
              {!lookingUp && autoFilled && (
                <View style={styles.autoFilledBadge}>
                  <Ionicons name="checkmark-circle" size={14} color="#10b981" />
                  <Text style={styles.autoFilledText}>Found</Text>
                </View>
              )}
            </View>

            <FormField
              icon="person-outline"
              label="Full Name *"
              value={name}
              onChangeText={(v) => { setName(v); setAutoFilled(false); }}
              placeholder="Enter customer name"
            />
            <FormField
              icon="mail-outline"
              label="Email *"
              value={email}
              onChangeText={(v) => { setEmail(v); setAutoFilled(false); }}
              placeholder="customer@email.com"
              keyboardType="email-address"
            />
            <FormField
              icon="location-outline"
              label="Address (optional)"
              value={address}
              onChangeText={setAddress}
              placeholder="House no., street, city"
              isLast
            />
          </View>

          {/* Appointment Time */}
          <Text style={styles.sectionTitle}>Appointment Time</Text>
          <View style={styles.formCard}>
            {/* Date picker row */}
            <TouchableOpacity style={styles.datePickerRow} onPress={() => setShowDateModal(true)}>
              <View style={styles.datePickerIcon}>
                <Ionicons name="calendar-outline" size={18} color="#9ca3af" />
              </View>
              <View style={styles.datePickerContent}>
                <Text style={styles.datePickerLabel}>DATE</Text>
                <Text style={[styles.datePickerValue, !selectedDate && styles.datePickerPlaceholder]}>
                  {selectedDate ? dayjs(selectedDate).format('ddd, DD MMM YYYY') : 'Select appointment date'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color="#d1d5db" />
            </TouchableOpacity>

            <View style={styles.rowDivider} />
            <FormField
              icon="time-outline"
              label="Time"
              value={time}
              onChangeText={setTime}
              placeholder="e.g. 10:30 AM"
              isLast
            />
          </View>

          {/* Notes */}
          <Text style={styles.sectionTitle}>Notes (optional)</Text>
          <View style={styles.notesCard}>
            <TextInput
              style={styles.notesInput}
              value={notes}
              onChangeText={setNotes}
              placeholder="Any special requests or notes..."
              placeholderTextColor="#9ca3af"
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
          </View>

          {/* Submit */}
          <TouchableOpacity
            style={[styles.submitBtn, isSubmitting && styles.submitBtnDisabled]}
            onPress={handleSubmit}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="calendar" size={20} color="#fff" />
                <Text style={styles.submitBtnText}>
                  Confirm Booking {totalAmount > 0 ? `• ₹${totalAmount.toLocaleString('en-IN')}` : ''}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Date Picker Modal */}
      <Modal
        visible={showDateModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowDateModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Date</Text>
            <TouchableOpacity onPress={() => setShowDateModal(false)}>
              <Ionicons name="close" size={24} color="#111827" />
            </TouchableOpacity>
          </View>
          <FlatList
            data={upcomingDates}
            keyExtractor={(item) => item.format('YYYY-MM-DD')}
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40 }}
            renderItem={({ item }) => {
              const isSelected = selectedDate
                ? dayjs(selectedDate).format('YYYY-MM-DD') === item.format('YYYY-MM-DD')
                : false;
              const isToday = item.format('YYYY-MM-DD') === dayjs().format('YYYY-MM-DD');
              return (
                <TouchableOpacity
                  style={[styles.dateOption, isSelected && styles.dateOptionSelected]}
                  onPress={() => {
                    setSelectedDate(item.toDate());
                    setShowDateModal(false);
                  }}
                >
                  <View style={styles.dateOptionLeft}>
                    <Text style={[styles.dateOptionDay, isSelected && { color: '#fff' }]}>
                      {item.format('ddd')}
                    </Text>
                    <Text style={[styles.dateOptionNum, isSelected && { color: '#fff' }]}>
                      {item.format('D')}
                    </Text>
                  </View>
                  <View style={styles.dateOptionRight}>
                    <Text style={[styles.dateOptionFull, isSelected && { color: '#fff' }]}>
                      {item.format('DD MMMM YYYY')}
                    </Text>
                    {isToday && (
                      <View style={[styles.todayBadge, isSelected && { backgroundColor: 'rgba(255,255,255,0.25)' }]}>
                        <Text style={[styles.todayBadgeText, isSelected && { color: '#fff' }]}>Today</Text>
                      </View>
                    )}
                  </View>
                  {isSelected && <Ionicons name="checkmark-circle" size={22} color="#fff" />}
                </TouchableOpacity>
              );
            }}
          />
        </View>
      </Modal>

      {/* Service Picker Modal */}
      <Modal
        visible={showServicePicker}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowServicePicker(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Services</Text>
            <TouchableOpacity
              style={styles.modalDoneBtn}
              onPress={() => {
                setShowServicePicker(false);
                setSearchQuery('');
              }}
            >
              <Text style={styles.modalDoneText}>Done{selectedServices.length > 0 ? ` (${selectedServices.length})` : ''}</Text>
            </TouchableOpacity>
          </View>

          {/* Search Bar */}
          <View style={styles.modalSearchRow}>
            <View style={styles.modalSearchBox}>
              <Ionicons name="search" size={18} color="#9ca3af" />
              <TextInput
                style={styles.modalSearchInput}
                placeholder="Search services..."
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholderTextColor="#9ca3af"
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <Ionicons name="close-circle" size={18} color="#9ca3af" />
                </TouchableOpacity>
              )}
            </View>
          </View>

          {filteredServices.length === 0 ? (
            <View style={styles.modalEmpty}>
              <Ionicons name="search-outline" size={40} color="#d1d5db" />
              <Text style={styles.modalEmptyText}>{searchQuery ? 'No matching services' : 'No services found'}</Text>
            </View>
          ) : (
            <FlatList
              data={filteredServices}
              keyExtractor={(item) => item.id}
              contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40 }}
              renderItem={({ item }) => {
                const isSelected = selectedServices.some(s => s.id === item.id);
                return (
                  <TouchableOpacity
                    style={[styles.serviceOption, isSelected && styles.serviceOptionSelected]}
                    onPress={() => toggleService(item)}
                  >
                    <View style={styles.serviceOptionLeft}>
                      <View style={[styles.serviceOptionIcon, isSelected && { backgroundColor: '#ec4899' }]}>
                        <Ionicons name="cut" size={18} color={isSelected ? '#fff' : '#ec4899'} />
                      </View>
                      <View style={styles.serviceOptionInfo}>
                        <Text style={styles.serviceOptionName}>{item.name}</Text>
                        {item.metadata?.duration ? (
                          <Text style={styles.serviceOptionMeta}>{item.metadata.duration}</Text>
                        ) : null}
                      </View>
                    </View>
                    <View style={styles.serviceOptionRight}>
                      {(item.selling_price ?? item.base_price) != null ? (
                        <Text style={styles.serviceOptionPrice}>
                          ₹{(item.selling_price ?? item.base_price)!.toLocaleString('en-IN')}
                        </Text>
                      ) : null}
                      <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
                        {isSelected && <Ionicons name="checkmark" size={14} color="#fff" />}
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              }}
            />
          )}
        </View>
      </Modal>
    </View>
  );
}

function FormField({
  icon, label, value, onChangeText, placeholder, keyboardType, isLast,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder: string;
  keyboardType?: any;
  isLast?: boolean;
}) {
  return (
    <View style={[fieldStyles.row, !isLast && fieldStyles.border]}>
      <View style={fieldStyles.iconWrap}>
        <Ionicons name={icon} size={18} color="#9ca3af" />
      </View>
      <View style={fieldStyles.content}>
        <Text style={fieldStyles.label}>{label}</Text>
        <TextInput
          style={fieldStyles.input}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#d1d5db"
          keyboardType={keyboardType ?? 'default'}
          autoCapitalize={keyboardType === 'email-address' ? 'none' : 'words'}
        />
      </View>
    </View>
  );
}

const fieldStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    paddingVertical: 14,
    gap: 12,
    alignItems: 'flex-start',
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
    marginTop: 16,
  },
  content: {
    flex: 1,
  },
  label: {
    fontSize: 11,
    color: '#9ca3af',
    fontWeight: '700',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  input: {
    fontSize: 15,
    color: '#111827',
    fontWeight: '500',
    paddingVertical: 2,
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
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#6b7280',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
    marginTop: 20,
    paddingHorizontal: 4,
  },
  servicePickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    gap: 10,
    borderWidth: 1.5,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  servicePickerSelected: {
    borderColor: '#ec4899',
  },
  servicePickerPlaceholder: {
    flex: 1,
    color: '#9ca3af',
    fontSize: 15,
  },
  servicePickerSelectedText: {
    flex: 1,
    color: '#111827',
    fontSize: 15,
    fontWeight: '600',
  },
  formCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  notesCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  notesInput: {
    fontSize: 15,
    color: '#111827',
    minHeight: 80,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ec4899',
    borderRadius: 16,
    paddingVertical: 18,
    marginTop: 24,
    gap: 10,
    shadowColor: '#ec4899',
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  submitBtnDisabled: {
    opacity: 0.7,
  },
  submitBtnText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '800',
  },
  // Success state
  successContainer: {
    flex: 1,
    backgroundColor: '#f9fafb',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  successIcon: {
    marginBottom: 20,
  },
  successTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 10,
  },
  successSubtitle: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
  },
  successBackBtn: {
    backgroundColor: '#ec4899',
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 32,
    width: '100%',
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#ec4899',
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 5,
  },
  successBackBtnText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 16,
  },
  successNewBtn: {
    borderWidth: 1.5,
    borderColor: '#ec4899',
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 32,
    width: '100%',
    alignItems: 'center',
  },
  successNewBtnText: {
    color: '#ec4899',
    fontWeight: '700',
    fontSize: 16,
  },
  // Modal styles
  modalContainer: {
    flex: 1,
    backgroundColor: '#fff',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  modalEmpty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  modalEmptyText: {
    color: '#6b7280',
    fontSize: 16,
  },
  serviceOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#f9fafb',
    borderRadius: 14,
    padding: 14,
    marginTop: 10,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  serviceOptionSelected: {
    borderColor: '#ec4899',
    backgroundColor: '#fdf2f8',
  },
  serviceOptionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  serviceOptionIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#fce7f3',
    justifyContent: 'center',
    alignItems: 'center',
  },
  serviceOptionInfo: {
    flex: 1,
  },
  serviceOptionName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
  },
  serviceOptionMeta: {
    fontSize: 12,
    color: '#9ca3af',
    marginTop: 2,
  },
  serviceOptionRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  serviceOptionPrice: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ec4899',
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fdf2f8',
    borderWidth: 1,
    borderColor: '#f9a8d4',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 6,
    maxWidth: 200,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#be185d',
    flexShrink: 1,
  },
  modalDoneBtn: {
    backgroundColor: '#ec4899',
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 8,
  },
  modalDoneText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#d1d5db',
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxSelected: {
    borderColor: '#ec4899',
    backgroundColor: '#ec4899',
  },
  autoFilledBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#d1fae5',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    gap: 4,
    marginTop: 16,
  },
  autoFilledText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#10b981',
  },
  datePickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    gap: 12,
  },
  datePickerIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#f9fafb',
    justifyContent: 'center',
    alignItems: 'center',
  },
  datePickerContent: {
    flex: 1,
  },
  datePickerLabel: {
    fontSize: 11,
    color: '#9ca3af',
    fontWeight: '700',
    marginBottom: 3,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  datePickerValue: {
    fontSize: 15,
    color: '#111827',
    fontWeight: '500',
  },
  datePickerPlaceholder: {
    color: '#d1d5db',
    fontWeight: '400',
  },
  rowDivider: {
    height: 1,
    backgroundColor: '#f3f4f6',
  },
  dateOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
    borderRadius: 14,
    padding: 14,
    marginTop: 10,
    borderWidth: 1.5,
    borderColor: 'transparent',
    gap: 12,
  },
  dateOptionSelected: {
    backgroundColor: '#ec4899',
    borderColor: '#ec4899',
  },
  dateOptionLeft: {
    alignItems: 'center',
    width: 40,
  },
  dateOptionDay: {
    fontSize: 11,
    fontWeight: '700',
    color: '#9ca3af',
    textTransform: 'uppercase',
  },
  dateOptionNum: {
    fontSize: 22,
    fontWeight: '800',
    color: '#111827',
  },
  dateOptionRight: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dateOptionFull: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },
  todayBadge: {
    backgroundColor: '#fce7f3',
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  todayBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#ec4899',
  },
  // New Styles
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    paddingHorizontal: 4,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
    borderStyle: 'dashed',
  },
  totalLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6b7280',
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '800',
    color: '#ec4899',
  },
  modalSearchRow: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
  },
  modalSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },
  modalSearchInput: {
    flex: 1,
    fontSize: 15,
    color: '#111827',
    padding: 0, // for android
  },
});
