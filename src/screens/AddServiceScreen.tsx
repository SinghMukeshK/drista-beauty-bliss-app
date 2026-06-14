import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView,
  ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { createProduct, updateProduct, uploadImage } from '../api/api';
import { Product } from '../types';

type Props = {
  navigation: any;
  route: any;
};

export default function AddServiceScreen({ navigation, route }: Props) {
  const editingService: Product | undefined = route.params?.editingService;

  const [name, setName] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [duration, setDuration] = useState('');
  const [category, setCategory] = useState('Hair');
  const [description, setDescription] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const categories = ['Hair', 'Makeup', 'Skin', 'Bridal', 'Spa', 'Nails', 'Mehendi', 'Waxing'];

  useEffect(() => {
    if (editingService) {
      setName(editingService.name);
      setSellingPrice(editingService.selling_price?.toString() || editingService.base_price?.toString() || '');
      setDuration(editingService.metadata?.duration?.toString() || '');
      const cat = editingService.item_category || editingService.item_type?.name || 'Hair';
      setCategory(cat.charAt(0).toUpperCase() + cat.slice(1).toLowerCase());
      setDescription(editingService.description || '');
      
      const primaryImage = editingService.images?.find((img: any) => img.is_primary) ?? editingService.images?.[0];
      if (primaryImage) setSelectedImage(primaryImage.url);
    }
  }, [editingService]);

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'Sorry, we need camera roll permissions to make this work!');
      return;
    }

    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled) {
      setSelectedImage(result.assets[0].uri);
    }
  };

  const handleSubmit = async () => {
    if (!name.trim()) return Alert.alert('Required', 'Please enter a service name.');
    if (!sellingPrice.trim()) return Alert.alert('Required', 'Please enter the selling price.');

    setIsSubmitting(true);
    try {
      let imagePayload = editingService?.images || [];

      // Upload image if a new one was picked (starts with file:// or content://)
      if (selectedImage && (selectedImage.startsWith('file://') || selectedImage.startsWith('content://'))) {
        setIsUploading(true);
        try {
          // Prepare file object for upload
          const uriParts = selectedImage.split('.');
          const fileType = uriParts[uriParts.length - 1];
          const uploadResult = await uploadImage({
            uri: selectedImage,
            name: `service_${Date.now()}.${fileType}`,
            type: `image/${fileType}`,
          } as any);

          if (uploadResult && uploadResult.url) {
            imagePayload = [{
              url: uploadResult.key || uploadResult.url,
              is_primary: true
            }];
          }
        } catch (uploadErr) {
          console.error('Image upload failed', uploadErr);
          // Non-blocking for product save? Or block? Let's block for better UX.
          setIsUploading(false);
          setIsSubmitting(false);
          return Alert.alert('Upload Failed', 'Failed to upload service image. Progress saved, but image missing.');
        }
        setIsUploading(false);
      }

      const payload = {
        name: name.trim(),
        selling_price: parseFloat(sellingPrice),
        item_category: category.toLowerCase(),
        description: description.trim() || undefined,
        is_active: true,
        maintain_stock: false,
        metadata: {
          duration: duration.trim() || undefined
        },
        images: imagePayload
      };

      if (editingService) {
        await updateProduct(editingService.id, payload);
        Alert.alert('Success', 'Service updated successfully!', [
          { text: 'OK', onPress: () => navigation.popToTop() }
        ]);
      } else {
        await createProduct(payload);
        Alert.alert('Success', 'Service added successfully!', [
          { text: 'OK', onPress: () => navigation.navigate('Services', { refresh: true }) }
        ]);
      }
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Failed to save service.';
      Alert.alert('Error', msg);
    } finally {
      setIsSubmitting(false);
      setIsUploading(false);
    }
  };

  return (
    <View style={styles.wrapper}>
      {/* Header */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="close" size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>{editingService ? 'Edit Service' : 'Add New Service'}</Text>
        <TouchableOpacity 
          onPress={handleSubmit} 
          disabled={isSubmitting}
          style={styles.headerSaveBtn}
        >
          {isSubmitting ? (
            <ActivityIndicator size="small" color="#ec4899" />
          ) : (
            <Text style={styles.headerSaveText}>{editingService ? 'Update' : 'Save'}</Text>
          )}
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          {/* Image Picker */}
          <View style={styles.imagePickerSection}>
            <TouchableOpacity style={styles.imagePickerBtn} onPress={pickImage}>
              {selectedImage ? (
                <Image source={{ uri: selectedImage }} style={styles.previewImage} />
              ) : (
                <View style={styles.imagePlaceholder}>
                  <Ionicons name="camera-outline" size={32} color="#9ca3af" />
                  <Text style={styles.imagePlaceholderText}>Add Photo</Text>
                </View>
              )}
            </TouchableOpacity>
            {isUploading && (
              <View style={styles.uploadOverlay}>
                <ActivityIndicator color="#fff" />
                <Text style={styles.uploadText}>Uploading...</Text>
              </View>
            )}
          </View>

          <Text style={styles.sectionTitle}>Basic Information</Text>
          <View style={styles.formCard}>
            <View style={styles.field}>
              <Text style={styles.label}>SERVICE NAME *</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="e.g. Bridal HD Makeup"
                placeholderTextColor="#d1d5db"
              />
            </View>
            <View style={styles.divider} />
            <View style={styles.field}>
              <Text style={styles.label}>SELLING PRICE (₹) *</Text>
              <TextInput
                style={styles.input}
                value={sellingPrice}
                onChangeText={setSellingPrice}
                placeholder="0.00"
                placeholderTextColor="#d1d5db"
                keyboardType="numeric"
              />
            </View>
            <View style={styles.divider} />
            <View style={styles.field}>
              <Text style={styles.label}>DURATION (e.g. 60 mins)</Text>
              <TextInput
                style={styles.input}
                value={duration}
                onChangeText={setDuration}
                placeholder="Enter duration"
                placeholderTextColor="#d1d5db"
              />
            </View>
          </View>

          <Text style={styles.sectionTitle}>Category</Text>
          <View style={styles.categoryGrid}>
            {categories.map((cat) => (
              <TouchableOpacity
                key={cat}
                style={[
                  styles.categoryPill,
                  category === cat && styles.categoryPillActive
                ]}
                onPress={() => setCategory(cat)}
              >
                <Text style={[
                  styles.categoryText,
                  category === cat && styles.categoryTextActive
                ]}>{cat}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.sectionTitle}>Description</Text>
          <View style={styles.notesCard}>
            <TextInput
              style={styles.notesInput}
              value={description}
              onChangeText={setDescription}
              placeholder="What's included in this service?"
              placeholderTextColor="#9ca3af"
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          </View>

          <TouchableOpacity
            style={[styles.submitBtn, isSubmitting && styles.submitBtnDisabled]}
            onPress={handleSubmit}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.submitBtnText}>{editingService ? 'Update Service' : 'Add Service'}</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { flex: 1, backgroundColor: '#f9fafb' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'ios' ? 44 : 20,
    paddingBottom: 12,
    paddingHorizontal: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  backBtn: {
    width: 32,
    height: 40,
    justifyContent: 'center',
  },
  topBarTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#111827',
  },
  headerSaveBtn: {
    width: 60,
    alignItems: 'flex-end',
  },
  headerSaveText: {
    color: '#ec4899',
    fontWeight: '700',
    fontSize: 16,
  },
  container: { padding: 20 },
  imagePickerSection: {
    alignItems: 'center',
    marginVertical: 10,
  },
  imagePickerBtn: {
    width: 120,
    height: 120,
    borderRadius: 24,
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#fce7f3',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  previewImage: {
    width: 120,
    height: 120,
  },
  imagePlaceholder: {
    alignItems: 'center',
    gap: 4,
  },
  imagePlaceholderText: {
    fontSize: 12,
    color: '#9ca3af',
    fontWeight: '600',
  },
  uploadOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 4,
  },
  uploadText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#9ca3af',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 8,
    marginTop: 20,
    marginLeft: 4,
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
  field: { paddingVertical: 14 },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6b7280',
    marginBottom: 6,
  },
  input: {
    fontSize: 16,
    color: '#111827',
    fontWeight: '600',
    padding: 0,
  },
  divider: { height: 1, backgroundColor: '#f3f4f6' },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryPill: {
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  categoryPillActive: {
    backgroundColor: '#ec4899',
    borderColor: '#ec4899',
  },
  categoryText: {
    fontSize: 14,
    color: '#4b5563',
    fontWeight: '600',
  },
  categoryTextActive: {
    color: '#fff',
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
    minHeight: 100,
  },
  submitBtn: {
    backgroundColor: '#111827',
    borderRadius: 16,
    paddingVertical: 18,
    marginTop: 32,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 5,
  },
  submitBtnDisabled: { opacity: 0.7 },
  submitBtnText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '800',
  },
});
