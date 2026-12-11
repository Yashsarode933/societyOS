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
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../contexts/AuthContext';
import api from '../lib/api';

interface PaymentPlan {
  id: string;
  title: string;
  description?: string;
  totalAmount: number;
  installmentAmount: number;
  totalInstallments: number;
  paidInstallments: number;
  status: 'PENDING' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  dueDate?: string;
}

export default function PaymentPlansScreen() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [modalVisible, setModalVisible] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [installments, setInstallments] = useState('2');

  // Fetch payment plans from API
  const { data: plans = [], isLoading, error } = useQuery({
    queryKey: ['payment-plans', user?.id],
    queryFn: async () => {
      const res = await api.get('/payment-plans');
      return res.data.data as PaymentPlan[];
    },
  });

  // Create payment plan mutation
  const createPlanMutation = useMutation({
    mutationFn: async (data: { title: string; description?: string; totalAmount: number; totalInstallments: number }) => {
      const res = await api.post('/payment-plans', data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payment-plans'] });
      Alert.alert('Success', 'Payment plan requested successfully');
      setModalVisible(false);
      setTitle('');
      setDescription('');
      setAmount('');
      setInstallments('2');
    },
    onError: (error: any) => {
      Alert.alert('Error', error.response?.data?.message || 'Failed to request payment plan');
    },
  });

  // Pay installment mutation
  const payInstallmentMutation = useMutation({
    mutationFn: async (planId: string) => {
      const res = await api.post(`/payment-plans/${planId}/pay`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payment-plans'] });
      Alert.alert('Success', 'Installment paid successfully');
    },
    onError: (error: any) => {
      Alert.alert('Error', error.response?.data?.message || 'Payment failed');
    },
  });

  const handleCreatePlan = () => {
    if (!title || !amount) {
      Alert.alert('Error', 'Please fill all fields');
      return;
    }
    const totalAmount = Number(amount);
    if (!Number.isFinite(totalAmount) || totalAmount <= 0) {
      Alert.alert('Error', 'Please enter an amount greater than zero');
      return;
    }

    createPlanMutation.mutate({
      title,
      description: description || undefined,
      totalAmount,
      totalInstallments: Number(installments),
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING':
        return '#f59e0b';
      case 'ACTIVE':
        return '#10b981';
      case 'COMPLETED':
        return '#3b82f6';
      case 'CANCELLED':
        return '#ef4444';
      default:
        return '#6b7280';
    }
  };

  const renderPlan = ({ item }: { item: PaymentPlan }) => (
    <View style={styles.planCard}>
      <View style={styles.planHeader}>
        <Text style={styles.planTitle}>{item.title}</Text>
        <View
          style={[
            styles.statusBadge,
            { backgroundColor: getStatusColor(item.status) },
          ]}
        >
          <Text style={styles.statusText}>{item.status}</Text>
        </View>
      </View>
      <Text style={styles.planAmount}>₹{item.totalAmount.toLocaleString('en-IN')} total</Text>
      <Text style={styles.planProgress}>
        {item.paidInstallments} / {item.totalInstallments} installments paid
      </Text>
      {item.status === 'ACTIVE' && item.paidInstallments < item.totalInstallments && (
        <TouchableOpacity
          style={[styles.payButton, payInstallmentMutation.isPending && styles.disabledButton]}
          onPress={() => payInstallmentMutation.mutate(item.id)}
          disabled={payInstallmentMutation.isPending}
        >
          <Text style={styles.payButtonText}>
            Pay ₹{item.installmentAmount.toLocaleString('en-IN')}
          </Text>
        </TouchableOpacity>
      )}
    </View>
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
        <Text style={styles.errorText}>Failed to load payment plans</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Payment Plans</Text>

      <FlatList
        data={plans}
        keyExtractor={(item) => item.id}
        renderItem={renderPlan}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No payment plans found.</Text>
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
            <Text style={styles.modalTitle}>Request Payment Plan</Text>

            <TextInput
              style={styles.input}
              placeholder="Plan Title"
              value={title}
              onChangeText={setTitle}
            />

            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Description (optional)"
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={3}
            />

            <TextInput
              style={styles.input}
              placeholder="Total Amount"
              value={amount}
              onChangeText={setAmount}
              keyboardType="numeric"
            />

            <View style={styles.installmentSelector}>
              <Text style={styles.installmentLabel}>Installments:</Text>
              <View style={styles.installmentButtons}>
                {['2', '3', '4', '6'].map((num) => (
                  <TouchableOpacity
                    key={num}
                    style={[
                      styles.installmentButton,
                      installments === num && styles.selectedInstallment,
                    ]}
                    onPress={() => setInstallments(num)}
                  >
                    <Text
                      style={[
                        styles.installmentText,
                        installments === num && styles.selectedInstallmentText,
                      ]}
                    >
                      {num}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.button, styles.cancelButton]}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.button, styles.submitButton, createPlanMutation.isPending && styles.disabledButton]}
                onPress={handleCreatePlan}
                disabled={createPlanMutation.isPending}
              >
                <Text style={styles.submitButtonText}>
                  {createPlanMutation.isPending ? 'Requesting...' : 'Request'}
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
  planCard: {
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
  planHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  planTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
  },
  planAmount: {
    fontSize: 14,
    color: '#4b5563',
    marginBottom: 4,
  },
  planProgress: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 12,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#fff',
  },
  payButton: {
    backgroundColor: '#4F46E5',
    padding: 10,
    borderRadius: 6,
    alignItems: 'center',
  },
  payButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  disabledButton: {
    opacity: 0.5,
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
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  installmentSelector: {
    marginBottom: 15,
  },
  installmentLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
    color: '#374151',
  },
  installmentButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  installmentButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
  },
  selectedInstallment: {
    backgroundColor: '#4F46E5',
  },
  installmentText: {
    fontWeight: '600',
    color: '#4b5563',
  },
  selectedInstallmentText: {
    color: '#fff',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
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
  submitButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
});