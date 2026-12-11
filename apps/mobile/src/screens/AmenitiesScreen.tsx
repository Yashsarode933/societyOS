import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Modal,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api';

interface Amenity {
  id: string;
  name: string;
  description?: string;
  capacity: number;
  openTime: string;
  closeTime: string;
  pricePerHour: number;
  isActive: boolean;
}

interface Booking {
  id: string;
  amenityId: string;
  date: string;
  startTime: string;
  endTime: string;
  status: string;
  totalAmount: number;
  amenity?: {
    id: string;
    name: string;
    capacity: number;
    openTime: string;
    closeTime: string;
    pricePerHour: number;
  };
}

export const AmenitiesScreen = () => {
  const queryClient = useQueryClient();
  const [selectedAmenity, setSelectedAmenity] = useState<Amenity | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [bookingDate, setBookingDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');

  // Fetch amenities from API
  const {
    data: amenities = [],
    isLoading: amenitiesLoading,
    isError: amenitiesError,
  } = useQuery({
    queryKey: ['amenities'],
    queryFn: async () => {
      const res = await api.get('/amenities');
      return res.data.data as Amenity[];
    },
  });

  // Fetch bookings from API
  const {
    data: bookings = [],
    isLoading: bookingsLoading,
    isError: bookingsError,
  } = useQuery({
    queryKey: ['my-bookings'],
    queryFn: async () => {
      const res = await api.get('/bookings/my');
      return res.data.data as Booking[];
    },
  });

  // Create booking mutation
  const bookingMutation = useMutation({
    mutationFn: async (data: { amenityId: string; date: string; startTime: string; endTime: string }) => {
      const res = await api.post('/bookings', data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-bookings'] });
      Alert.alert('Success', 'Booking created successfully');
      setModalVisible(false);
      setBookingDate('');
      setStartTime('');
      setEndTime('');
    },
    onError: (error: any) => {
      Alert.alert('Error', error.response?.data?.message || 'Failed to create booking');
    },
  });

  const handleBookAmenity = () => {
    if (!selectedAmenity || !bookingDate || !startTime || !endTime) {
      Alert.alert('Error', 'Please fill all fields');
      return;
    }
    bookingMutation.mutate({
      amenityId: selectedAmenity.id,
      date: bookingDate,
      startTime,
      endTime,
    });
  };

  const renderAmenity = ({ item }: { item: Amenity }) => (
    <TouchableOpacity
      style={styles.amenityCard}
      onPress={() => {
        setSelectedAmenity(item);
        setModalVisible(true);
      }}
    >
      <View style={styles.amenityHeader}>
        <Text style={styles.amenityName}>{item.name}</Text>
        <Text style={styles.amenityCapacity}>👥 {item.capacity}</Text>
      </View>
      {item.description && (
        <Text style={styles.amenityDescription} numberOfLines={2}>
          {item.description}
        </Text>
      )}
      <Text style={styles.amenityTime}>
        🕐 {item.openTime} - {item.closeTime}
      </Text>
      <Text style={styles.amenityPrice}>
        ₹{item.pricePerHour}/hour
      </Text>
    </TouchableOpacity>
  );

  const renderBooking = ({ item }: { item: Booking }) => (
    <View style={styles.bookingCard}>
      <View style={styles.bookingHeader}>
        <Text style={styles.bookingAmenity}>{item.amenity?.name || 'Amenity'}</Text>
        <View
          style={[
            styles.statusBadge,
            { backgroundColor: item.status === 'CONFIRMED' ? '#d1fae5' : '#fef3c7' },
          ]}
        >
          <Text style={styles.statusText}>{item.status}</Text>
        </View>
      </View>
      <Text style={styles.bookingDate}>{item.date}</Text>
      <Text style={styles.bookingTime}>
        {item.startTime} - {item.endTime}
      </Text>
    </View>
  );

  if (amenitiesLoading || bookingsLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4F46E5" />
      </View>
    );
  }

  if (amenitiesError || bookingsError) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>
          {amenitiesError && bookingsError
            ? 'Failed to load amenities and bookings.'
            : amenitiesError
              ? 'Failed to load amenities.'
              : 'Failed to load bookings.'}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Amenities</Text>

      <FlatList
        data={amenities.filter((a: Amenity) => a.isActive)}
        keyExtractor={(item) => item.id}
        renderItem={renderAmenity}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No amenities available.</Text>
        }
      />

      {bookings.length > 0 && (
        <View style={styles.bookingsSection}>
          <Text style={styles.sectionTitle}>My Bookings</Text>
          {bookings.map((item) => renderBooking({ item }))}
        </View>
      )}

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Book {selectedAmenity?.name}</Text>

            <TextInput
              style={styles.input}
              placeholder="Date (YYYY-MM-DD)"
              value={bookingDate}
              onChangeText={setBookingDate}
            />
            <TextInput
              style={styles.input}
              placeholder="Start Time (HH:MM)"
              value={startTime}
              onChangeText={setStartTime}
            />
            <TextInput
              style={styles.input}
              placeholder="End Time (HH:MM)"
              value={endTime}
              onChangeText={setEndTime}
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.bookButton, bookingMutation.isPending && styles.disabledButton]}
                onPress={handleBookAmenity}
                disabled={bookingMutation.isPending}
              >
                <Text style={styles.bookButtonText}>
                  {bookingMutation.isPending ? 'Booking...' : 'Book Now'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#f3f4f6',
  },
  errorText: {
    color: '#ef4444',
    fontSize: 16,
    textAlign: 'center',
  },
  emptyText: {
    textAlign: 'center',
    color: '#6b7280',
    marginTop: 50,
    fontSize: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  list: {
    padding: 15,
  },
  amenityCard: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  amenityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  amenityName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
  },
  amenityCapacity: {
    fontSize: 14,
    color: '#6b7280',
  },
  amenityDescription: {
    fontSize: 14,
    color: '#4b5563',
    marginTop: 5,
  },
  amenityTime: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 5,
  },
  amenityPrice: {
    fontSize: 16,
    fontWeight: '600',
    color: '#4F46E5',
    marginTop: 8,
  },
  bookingsSection: {
    padding: 15,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 10,
    color: '#1f2937',
  },
  bookingCard: {
    backgroundColor: '#f9fafb',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
  },
  bookingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bookingAmenity: {
    fontSize: 16,
    fontWeight: '600',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#065f46',
  },
  bookingDate: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 5,
  },
  bookingTime: {
    fontSize: 14,
    color: '#4b5563',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 12,
    width: '90%',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 12,
    marginBottom: 10,
    fontSize: 16,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#e5e7eb',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#374151',
    fontWeight: '500',
  },
  bookButton: {
    flex: 1,
    backgroundColor: '#4F46E5',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  disabledButton: {
    opacity: 0.5,
  },
  bookButtonText: {
    color: '#fff',
    fontWeight: '500',
  },
});
