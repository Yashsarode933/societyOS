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
} from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../contexts/AuthContext';
import api from '../lib/api';

interface Visitor {
  id: string;
  name: string;
  phone?: string;
  purpose: string;
  status: 'PENDING' | 'CHECKED_IN' | 'CHECKED_OUT' | 'REJECTED';
  createdAt: string;
}

export default function VisitorsScreen() {
  const { user, isLoading: authLoading } = useAuth();
  const userId = user?.id;
  const queryClient = useQueryClient();
  const [modalVisible, setModalVisible] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [purpose, setPurpose] = useState('GUEST');

  const {
    data: visitors = [],
    isLoading: visitorsLoading,
    isError: visitorsError,
  } = useQuery({
    queryKey: ['visitors', userId],
    enabled: !authLoading && Boolean(userId),
    queryFn: async () => {
      if (!userId) {
        throw new Error('Authentication required to load visitors');
      }
      const res = await api.get('/visitors', { params: { hostId: userId } });
      return res.data.data as Visitor[];
    },
  });

  const registerVisitorMutation = useMutation({
    mutationFn: async (visitor: {
      name: string;
      phone?: string;
      purpose: string;
      hostId: string;
    }) => {
      const res = await api.post('/visitors', visitor);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['visitors', userId] });
      Alert.alert('Success', 'Visitor registered successfully');
      setModalVisible(false);
      setName('');
      setPhone('');
      setPurpose('GUEST');
    },
    onError: (error: any) => {
      Alert.alert('Error', error.response?.data?.message || 'Failed to register visitor');
    },
  });

  const handleRegisterVisitor = () => {
    const visitorName = name.trim();
    if (!visitorName) {
      Alert.alert('Error', 'Please enter visitor name');
      return;
    }
    if (!user) {
      Alert.alert('Error', 'Please sign in to register a visitor');
      return;
    }

    registerVisitorMutation.mutate({
      name: visitorName,
      phone: phone.trim() || undefined,
      purpose,
      hostId: user.id,
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING':
        return '#fef3c7';
      case 'CHECKED_IN':
        return '#d1fae5';
      case 'CHECKED_OUT':
        return '#e5e7eb';
      case 'REJECTED':
        return '#fee2e2';
      default:
        return '#e5e7eb';
    }
  };

  const renderVisitor = ({ item }: { item: Visitor }) => (
    <View style={styles.visitorCard}>
      <View style={styles.visitorHeader}>
        <Text style={styles.visitorName}>{item.name}</Text>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
          <Text style={styles.statusText}>{item.status.replace('_', ' ')}</Text>
        </View>
      </View>
      <View style={styles.visitorDetails}>
        <Text style={styles.purpose}>Purpose: {item.purpose.replace('_', ' ')}</Text>
        {item.phone && <Text style={styles.phone}>📱 {item.phone}</Text>}
        <Text style={styles.date}>Registered: {item.createdAt}</Text>
      </View>
    </View>
  );

  if (authLoading || visitorsLoading) {
    return (
      <View style={styles.stateContainer}>
        <ActivityIndicator size="large" color="#4F46E5" />
      </View>
    );
  }

  if (visitorsError || !user) {
    return (
      <View style={styles.stateContainer}>
        <Text style={styles.errorText}>Failed to load visitors.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Visitors</Text>

      <FlatList
        data={visitors}
        keyExtractor={(item) => item.id}
        renderItem={renderVisitor}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No visitors registered yet.</Text>
        }
      />

      <TouchableOpacity
        style={styles.fab}
        onPress={() => setModalVisible(true)}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Register Visitor</Text>

            <TextInput
              style={styles.input}
              placeholder="Visitor Name *"
              value={name}
              onChangeText={setName}
            />
            <TextInput
              style={styles.input}
              placeholder="Phone Number (optional)"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
            />
            <Text style={styles.label}>Purpose</Text>
            <View style={styles.purposeButtons}>
              {['GUEST', 'DELIVERY', 'SERVICE', 'OTHER'].map((p) => (
                <TouchableOpacity
                  key={p}
                  style={[
                    styles.purposeButton,
                    purpose === p && styles.purposeButtonActive,
                  ]}
                  onPress={() => setPurpose(p)}
                >
                  <Text
                    style={[
                      styles.purposeButtonText,
                      purpose === p && styles.purposeButtonTextActive,
                    ]}
                  >
                    {p.replace('_', ' ')}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.button, styles.cancelButton]}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.button,
                  styles.submitButton,
                  registerVisitorMutation.isPending && styles.disabledButton,
                ]}
                onPress={handleRegisterVisitor}
                disabled={registerVisitorMutation.isPending}
              >
                <Text style={styles.submitButtonText}>
                  {registerVisitorMutation.isPending ? 'Registering...' : 'Register'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  stateContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
  },
  errorText: {
    color: '#ef4444',
    fontSize: 16,
  },
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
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
  visitorCard: {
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
  visitorHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  visitorName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#374151',
    textTransform: 'capitalize',
  },
  visitorDetails: {
    gap: 4,
  },
  purpose: {
    fontSize: 14,
    color: '#4b5563',
  },
  phone: {
    fontSize: 14,
    color: '#6b7280',
  },
  date: {
    fontSize: 12,
    color: '#9ca3af',
  },
  emptyText: {
    textAlign: 'center',
    color: '#6b7280',
    marginTop: 50,
    fontSize: 16,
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
    marginBottom: 15,
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    fontSize: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
    color: '#374151',
  },
  purposeButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 15,
  },
  purposeButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: '#f3f4f6',
  },
  purposeButtonActive: {
    backgroundColor: '#4F46E5',
  },
  purposeButtonText: {
    fontSize: 14,
    color: '#6b7280',
  },
  purposeButtonTextActive: {
    color: '#fff',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  button: {
    flex: 1,
    padding: 12,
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