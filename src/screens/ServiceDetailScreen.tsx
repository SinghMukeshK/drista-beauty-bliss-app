import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Dimensions, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Product } from '../types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const IMAGE_HEIGHT = 420;

function formatPrice(product: Product): string {
  const price = product.selling_price ?? product.base_price;
  if (price != null) return `₹${price.toLocaleString('en-IN')}`;
  return 'Custom pricing';
}

export default function ServiceDetailScreen({ route, navigation }: any) {
  const { service: product } = route.params || {};

  if (!product) {
    return (
      <View style={styles.center}>
        <Ionicons name="alert-circle-outline" size={48} color="#d1d5db" />
        <Text style={styles.errorText}>Service information is missing.</Text>
        <TouchableOpacity style={styles.backFallbackBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backFallbackText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const p: Product = product;
  const price = formatPrice(p);
  const categoryLabel = p.item_type?.name ?? p.item_category ?? 'Service';
  const primaryImage = p.images?.find((img) => img.is_primary) ?? p.images?.[0];
  const duration = p.metadata?.duration as string | undefined;

  return (
    <View style={styles.wrapper}>
      <ScrollView style={styles.scrollView} bounces={false} showsVerticalScrollIndicator={false}>
        {/* Full-width Image Area */}
        <View style={styles.imageContainer}>
          {primaryImage ? (
            <Image source={{ uri: primaryImage.url }} style={styles.heroImage} resizeMode="cover" />
          ) : (
            <View style={styles.heroPlaceholder}>
              <Ionicons name="cut" size={60} color="#ec4899" />
              <Text style={styles.placeholderText}>Service Image</Text>
            </View>
          )}
          {/* Transparent Gradient/Overlay logic if needed, but keeping it clean for now */}
          <TouchableOpacity style={styles.floatingBackBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color="#111827" />
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.floatingEditBtn} 
            onPress={() => navigation.navigate('AddService', { editingService: p })}
          >
            <Ionicons name="create-outline" size={24} color="#ec4899" />
          </TouchableOpacity>
        </View>

        {/* Content Section (Overlapping) */}
        <View style={styles.contentBlock}>
          <View style={styles.mainInfo}>
            <View style={styles.badgeRow}>
              <View style={[styles.categoryBadge, { backgroundColor: '#fce7f3' }]}>
                <Text style={styles.categoryBadgeText}>{categoryLabel}</Text>
              </View>
              {duration ? (
                <View style={styles.durationBadge}>
                  <Ionicons name="time-outline" size={14} color="#6b7280" />
                  <Text style={styles.durationText}>{duration}</Text>
                </View>
              ) : null}
            </View>

            <Text style={styles.serviceName}>{p.name}</Text>
            <View style={styles.priceContainer}>
              <Text style={styles.priceLabel}>Price starting from</Text>
              <Text style={styles.servicePrice}>{price}</Text>
            </View>
          </View>

          {/* Description */}
          {p.description ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>About this service</Text>
              <Text style={styles.descriptionText}>{p.description}</Text>
            </View>
          ) : null}

          {/* Additional Info */}
          <View style={styles.infoCard}>
            <Text style={styles.sectionTitle}>Details</Text>
            <DetailRow icon="finger-print-outline" label="Service Status" value={p.is_active === false ? 'Temporarily Unavailable' : 'Available'} />
            {p.sku ? (
              <DetailRow icon="barcode-outline" label="Service Code" value={p.sku} />
            ) : null}
            <DetailRow icon="shield-checkmark-outline" label="Professional Quality" value="Drista Verified" isLast />
          </View>

          <View style={{ height: 100 }} />
        </View>
      </ScrollView>

      {/* Fixed Booking Button at Bottom */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.bookBtn}
          onPress={() => navigation.navigate('NewBooking', { preselectedService: p })}
        >
          <Ionicons name="calendar" size={20} color="#fff" />
          <Text style={styles.bookBtnText}>Book Appointment</Text>
        </TouchableOpacity>
      </View>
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
    <View style={[rowStyles.row, !isLast && rowStyles.border]}>
      <View style={rowStyles.iconWrap}>
        <Ionicons name={icon} size={18} color="#9ca3af" />
      </View>
      <View style={rowStyles.content}>
        <Text style={rowStyles.label}>{label}</Text>
        <Text style={rowStyles.value}>{value}</Text>
      </View>
    </View>
  );
}

const rowStyles = StyleSheet.create({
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
  },
  content: { flex: 1 },
  label: {
    fontSize: 12,
    color: '#9ca3af',
    fontWeight: '600',
    marginBottom: 3,
  },
  value: {
    fontSize: 15,
    color: '#111827',
    fontWeight: '600',
    lineHeight: 22,
  },
});

const styles = StyleSheet.create({
  wrapper: { flex: 1, backgroundColor: '#fff' },
  scrollView: { flex: 1 },
  imageContainer: {
    width: SCREEN_WIDTH,
    height: IMAGE_HEIGHT,
    backgroundColor: '#f3f4f6',
  },
  heroImage: {
    width: SCREEN_WIDTH,
    height: IMAGE_HEIGHT,
  },
  heroPlaceholder: {
    width: SCREEN_WIDTH,
    height: IMAGE_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fce7f3',
    gap: 12,
  },
  placeholderText: {
    color: '#ec4899',
    fontSize: 14,
    fontWeight: '700',
    opacity: 0.6,
  },
  floatingBackBtn: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 60 : 40,
    left: 20,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  floatingEditBtn: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 60 : 40,
    right: 20,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  contentBlock: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    marginTop: -40,
    paddingHorizontal: 24,
    paddingTop: 32,
  },
  mainInfo: {
    marginBottom: 24,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
  },
  categoryBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  categoryBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#be185d',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  durationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
    borderWidth: 1,
    borderColor: '#f3f4f6',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 6,
  },
  durationText: {
    fontSize: 13,
    color: '#6b7280',
    fontWeight: '600',
  },
  serviceName: {
    fontSize: 28,
    fontWeight: '800',
    color: '#111827',
    lineHeight: 34,
    marginBottom: 16,
  },
  priceContainer: {
    backgroundColor: '#fdf2f8',
    borderRadius: 20,
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#ec4899',
  },
  priceLabel: {
    fontSize: 12,
    color: '#be185d',
    fontWeight: '700',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  servicePrice: {
    fontSize: 32,
    fontWeight: '900',
    color: '#ec4899',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },
  descriptionText: {
    fontSize: 15,
    lineHeight: 24,
    color: '#4b5563',
  },
  infoCard: {
    backgroundColor: '#f9fafb',
    borderRadius: 24,
    padding: 24,
    marginBottom: 24,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
    paddingBottom: Platform.OS === 'ios' ? 40 : 20,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  bookBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ec4899',
    borderRadius: 18,
    paddingVertical: 18,
    gap: 12,
    shadowColor: '#ec4899',
    shadowOpacity: 0.3,
    shadowRadius: 15,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  bookBtnText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  errorText: { color: '#6b7280', fontSize: 16, marginBottom: 20 },
  backFallbackBtn: {
    backgroundColor: '#ec4899',
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  backFallbackText: { color: '#fff', fontWeight: '700' },
});
