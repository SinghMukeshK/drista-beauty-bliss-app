import { useEffect, useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  ActivityIndicator, RefreshControl, Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { fetchProducts } from '../api/api';
import { Product } from '../types';

type Props = {
  navigation: any;
};

function formatPrice(product: Product): string {
  const price = product.selling_price ?? product.base_price;
  if (price != null) return `₹${price.toLocaleString('en-IN')}`;
  return 'Custom pricing';
}

function getCategoryColor(label?: string): string {
  if (!label) return '#ec4899';
  const map: Record<string, string> = {
    bridal: '#9333ea',
    makeup: '#ec4899',
    hair: '#f59e0b',
    skin: '#10b981',
    nails: '#3b82f6',
    spa: '#6366f1',
    mehendi: '#d97706',
    waxing: '#ef4444',
    service: '#ec4899',
    goods: '#6b7280',
  };
  const key = label.toLowerCase();
  for (const k in map) {
    if (key.includes(k)) return map[k];
  }
  return '#ec4899';
}

export default function ServicesScreen({ navigation }: Props) {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadProducts = useCallback(async () => {
    setError(null);
    try {
      const data = await fetchProducts();
      setProducts(data);
    } catch (err: any) {
      setError(err?.response?.data?.error || err?.message || 'Failed to load services');
    }
  }, []);

  useEffect(() => {
    setIsLoading(true);
    loadProducts().finally(() => setIsLoading(false));
  }, [loadProducts]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      loadProducts();
    });
    return unsubscribe;
  }, [navigation, loadProducts]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadProducts();
    setRefreshing(false);
  }, [loadProducts]);

  const renderProduct = ({ item }: { item: Product }) => {
    const price = formatPrice(item);
    const categoryLabel = item.item_type?.name ?? item.item_category ?? 'Service';
    const color = getCategoryColor(categoryLabel);
    const primaryImage = item.images?.find((img) => img.is_primary) ?? item.images?.[0];
    const duration = item.metadata?.duration as string | undefined;

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate('ServiceDetail', { service: item })}
      >
        <View style={styles.cardLeft}>
          {primaryImage ? (
            <Image source={{ uri: primaryImage.url }} style={styles.productImage} />
          ) : (
            <View style={[styles.iconBubble, { backgroundColor: `${color}20` }]}>
              <Ionicons name="cut" size={22} color={color} />
            </View>
          )}
          <View style={styles.cardContent}>
            <Text style={styles.serviceName} numberOfLines={1}>{item.name}</Text>
            {item.description ? (
              <Text style={styles.description} numberOfLines={2}>{item.description}</Text>
            ) : null}
            <View style={styles.metaRow}>
              {duration ? (
                <View style={styles.metaItem}>
                  <Ionicons name="time-outline" size={13} color="#9ca3af" />
                  <Text style={styles.metaText}>{duration}</Text>
                </View>
              ) : null}
              <View style={[styles.badgePill, { backgroundColor: `${color}15` }]}>
                <Text style={[styles.badgeText, { color }]}>{categoryLabel}</Text>
              </View>
              {item.is_active === false && (
                <View style={styles.inactivePill}>
                  <Text style={styles.inactiveText}>Inactive</Text>
                </View>
              )}
            </View>
          </View>
        </View>
        <View style={styles.priceSection}>
          <Text style={styles.price}>{price}</Text>
          <Ionicons name="chevron-forward" size={16} color="#d1d5db" />
        </View>
      </TouchableOpacity>
    );
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#ec4899" />
        <Text style={styles.loadingText}>Loading services...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.heading}>Services</Text>
          <Text style={styles.countText}>{products.length} services</Text>
        </View>
        <TouchableOpacity 
          style={styles.addServiceBtn}
          onPress={() => navigation.navigate('AddService')}
        >
          <Ionicons name="add" size={20} color="#ec4899" />
          <Text style={styles.addServiceBtnText}>Add Service</Text>
        </TouchableOpacity>
      </View>

      {error ? (
        <View style={styles.errorCard}>
          <Ionicons name="alert-circle-outline" size={20} color="#b91c1c" />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <FlatList
        data={products}
        keyExtractor={(item) => item.id}
        renderItem={renderProduct}
        contentContainerStyle={{ paddingBottom: 100 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#ec4899" />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="cut-outline" size={48} color="#d1d5db" />
            <Text style={styles.emptyText}>No services available</Text>
            <Text style={styles.emptySubText}>Pull down to refresh</Text>
          </View>
        }
      />

      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('NewBooking')}
      >
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
    paddingTop: 56,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  heading: {
    fontSize: 26,
    fontWeight: '800',
    color: '#111827',
  },
  countText: {
    fontSize: 13,
    color: '#9ca3af',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  cardLeft: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flex: 1,
    gap: 12,
  },
  productImage: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#f3f4f6',
  },
  iconBubble: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardContent: {
    flex: 1,
  },
  serviceName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  description: {
    fontSize: 13,
    color: '#6b7280',
    marginBottom: 8,
    lineHeight: 18,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    color: '#9ca3af',
  },
  badgePill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 20,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  inactivePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 20,
    backgroundColor: '#fee2e2',
  },
  inactiveText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#ef4444',
  },
  priceSection: {
    alignItems: 'flex-end',
    gap: 4,
    marginLeft: 8,
  },
  price: {
    fontSize: 15,
    fontWeight: '800',
    color: '#111827',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    gap: 12,
  },
  loadingText: {
    color: '#6b7280',
  },
  errorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fee2e2',
    borderRadius: 12,
    padding: 14,
    marginHorizontal: 16,
    marginBottom: 12,
    gap: 8,
  },
  errorText: {
    color: '#b91c1c',
    flex: 1,
    fontSize: 13,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 48,
    gap: 8,
  },
  emptyText: {
    color: '#6b7280',
    fontSize: 16,
    fontWeight: '600',
  },
  emptySubText: {
    color: '#9ca3af',
    fontSize: 13,
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#ec4899',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#ec4899',
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  addServiceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#fce7f3',
    gap: 4,
  },
  addServiceBtnText: {
    color: '#ec4899',
    fontWeight: '700',
    fontSize: 12,
  },
});
