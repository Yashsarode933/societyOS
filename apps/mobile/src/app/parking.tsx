import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../contexts/AuthContext';
import api from '../lib/api';

interface ParkingSlot {
  id: string;
  slotNumber: string;
  type: 'RESIDENT' | 'VISITOR' | 'HANDICAPPED' | 'TWO_WHEELER';
  isOccupied: boolean;
  userId?: string;
  vehicleNumber?: string;
}

export default function ParkingScreen() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [modalVisible, setModalVisible] = useState(false);
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);

  // Fetch parking slots from API
  const { data: slots = [], isLoading, error } = useQuery({
    queryKey: ['parking-slots'],
    queryFn: async () => {
      const res = await api.get('/parking');
      return res.data.data as ParkingSlot[];
    },
  });

  // Assign slot mutation
  const assignSlotMutation = useMutation({
    mutationFn: async (data: { slotId: string; vehicleNumber: string }) => {
      const res = await api.post('/parking/assign', data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['parking-slots'] });
      Alert.alert('Success', 'Slot assigned successfully');
      setModalVisible(false);
      setVehicleNumber('');
      setSelectedSlotId(null);
    },
    onError: (error: any) => {
      Alert.alert('Error', error.response?.data?.message || 'Failed to assign slot');
    },
  });

  const mySlot = slots.find((s) => s.isOccupied && s.userId === user?.id);
  const availableSlots = slots.filter((s) => !s.isOccupied);

  const handleAssign = () => {
    const trimmedVehicleNumber = vehicleNumber.trim();
    if (!trimmedVehicleNumber) {
      Alert.alert('Error', 'Please enter a vehicle number');
      return;
    }

    if (!selectedSlotId) {
      Alert.alert('Error', 'Please select an available slot');
      return;
    }

    if (!availableSlots.some((slot) => slot.id === selectedSlotId)) {
      Alert.alert('Error', 'That slot is no longer available. Please select another slot.');
      setSelectedSlotId(null);
      return;
    }

    assignSlotMutation.mutate({
      slotId: selectedSlotId,
      vehicleNumber: trimmedVehicleNumber,
    });
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'RESIDENT':
        return '🚗';
      case 'VISITOR':
        return '🅿️';
      case 'HANDICAPPED':
        return '♿';
      case 'TWO_WHEELER':
        return '🏍️';
      default:
        return '🚗';
    }
  };

  const renderSlot = ({ item }: { item: ParkingSlot }) => (
    <TouchableOpacity
      style={[styles.slotCard, item.isOccupied && styles.occupiedSlot]}
      disabled={true}
    >
      <Text style={styles.slotIcon}>{getTypeIcon(item.type)}</Text>
      <Text style={styles.slotNumber}>{item.slotNumber}</Text>
      <Text style={styles.slotType}>{item.type.replace('_', ' ')}</Text>
      {item.isOccupied && item.vehicleNumber && (
        <Text style={styles.vehicleNumber}>{item.vehicleNumber}</Text>
      )}
    </TouchableOpacity>
  );

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4F46E5" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Failed to load parking slots</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Parking</Text>

      {mySlot && (
        <View style={styles.mySlotCard}>
          <Text style={styles.mySlotTitle}>Your Slot</Text>
          <Text style={styles.mySlotNumber}>{mySlot.slotNumber}</Text>
          <Text style={styles.mySlotVehicle}>{mySlot.vehicleNumber}</Text>
        </View>
      )}

      <Text style={styles.sectionTitle}>Available Slots ({availableSlots.length})</Text>

      <FlatList
        data={slots}
        keyExtractor={(item) => item.id}
        renderItem={renderSlot}
        numColumns={3}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No parking slots configured.</Text>
        }
      />

      {!mySlot && availableSlots.length > 0 && (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => {
            setSelectedSlotId(null);
            setModalVisible(true);
          }}
        >
          <Text style={styles.fabText}>+</Text>
        </TouchableOpacity>
      )}

      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Assign Parking Slot</Text>

            <Text style={styles.slotSelectionLabel}>Select an available slot</Text>
            <ScrollView
              style={styles.slotOptionsContainer}
              contentContainerStyle={styles.slotOptions}
              nestedScrollEnabled
            >
              {availableSlots.map((slot) => (
                <TouchableOpacity
                  key={slot.id}
                  style={[
                    styles.slotOption,
                    selectedSlotId === slot.id && styles.selectedSlotOption,
                  ]}
                  onPress={() => setSelectedSlotId(slot.id)}
                  disabled={assignSlotMutation.isPending}
                >
                  <Text
                    style={[
                      styles.slotOptionText,
                      selectedSlotId === slot.id && styles.selectedSlotOptionText,
                    ]}
                  >
                    {slot.slotNumber}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <TextInput
              style={styles.input}
              placeholder="Vehicle Number (e.g., MH-01-AB-1234)"
              value={vehicleNumber}
              onChangeText={setVehicleNumber}
              editable={!assignSlotMutation.isPending}
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.button, styles.cancelButton]}
                onPress={() => {
                  setModalVisible(false);
                  setSelectedSlotId(null);
                }}
                disabled={assignSlotMutation.isPending}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.button,
                  styles.submitButton,
                  assignSlotMutation.isPending && styles.disabledButton,
                ]}
                onPress={handleAssign}
                disabled={assignSlotMutation.isPending}
              >
                <Text style={styles.submitButtonText}>Assign</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    color: '#ef4444',
    fontSize: 16,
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
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginHorizontal: 20,
    marginTop: 20,
    marginBottom: 10,
    color: '#1f2937',
  },
  mySlotCard: {
    backgroundColor: '#4F46E5',
    margin: 20,
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
  },
  mySlotTitle: {
    fontSize: 14,
    color: '#e5e7eb',
    marginBottom: 4,
  },
  mySlotNumber: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
  },
  mySlotVehicle: {
    fontSize: 14,
    color: '#e5e7eb',
    marginTop: 4,
  },
  list: {
    paddingHorizontal: 20,
  },
  slotCard: {
    flex: 1,
    aspectRatio: 1,
    margin: 5,
    backgroundColor: '#fff',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#e5e7eb',
  },
  occupiedSlot: {
    backgroundColor: '#f0fdf4',
    borderColor: '#4F46E5',
  },
  slotIcon: {
    fontSize: 20,
    marginBottom: 4,
  },
  slotNumber: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
  },
  slotType: {
    fontSize: 10,
    color: '#6b7280',
    textTransform: 'uppercase',
  },
  vehicleNumber: {
    fontSize: 10,
    color: '#4b5563',
    marginTop: 2,
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    backgroundColor: '#4F46E5',
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  fabText: {
    fontSize: 28,
    color: '#fff',
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 20,
    textAlign: 'center',
  },
  slotSelectionLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#4b5563',
    marginBottom: 8,
  },
  slotOptionsContainer: {
    maxHeight: 160,
    marginBottom: 16,
  },
  slotOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  slotOption: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  selectedSlotOption: {
    backgroundColor: '#4F46E5',
    borderColor: '#4F46E5',
  },
  slotOptionText: {
    color: '#374151',
    fontWeight: '500',
  },
  selectedSlotOptionText: {
    color: '#fff',
  },
  input: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    padding: 15,
    marginBottom: 20,
    fontSize: 16,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  button: {
    flex: 1,
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#f3f4f6',
  },
  cancelButtonText: {
    color: '#4b5563',
    fontWeight: '600',
  },
  submitButton: {
    backgroundColor: '#4F46E5',
  },
  disabledButton: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
});