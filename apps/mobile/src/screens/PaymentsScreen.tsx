import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api';

interface Payment {
  id: string;
  amount: number;
  description: string;
  status: string;
  dueDate: string;
  month: number;
  year: number;
  currency: string;
}

export const PaymentsScreen = () => {
  const queryClient = useQueryClient();

  // Fetch payments from API
  const { data: payments = [], isLoading, error } = useQuery({
    queryKey: ['payments'],
    queryFn: async () => {
      const res = await api.get('/payments/my');
      return res.data.data as Payment[];
    },
  });

  // Payment mutation for Razorpay integration
  const paymentMutation = useMutation({
    mutationFn: async (paymentId: string) => {
      const res = await api.post(`/payments/${paymentId}/pay`);
      return res.data;
    },
    onSuccess: (data) => {
      // In real implementation, this would open Razorpay checkout
      Alert.alert('Success', 'Payment processed successfully');
      queryClient.invalidateQueries({ queryKey: ['payments'] });
    },
    onError: (error: any) => {
      Alert.alert('Error', error.response?.data?.message || 'Payment failed');
    },
  });

  const handlePay = (payment: Payment) => {
    paymentMutation.mutate(payment.id);
  };

  const renderPayment = ({ item }: { item: Payment }) => (
    <View style={styles.paymentCard}>
      <View style={styles.paymentInfo}>
        <Text style={styles.paymentDescription}>{item.description}</Text>
        <Text style={styles.paymentDate}>Due: {item.dueDate}</Text>
      </View>
      <View style={styles.paymentAmount}>
        <Text style={styles.amountText}>₹{item.amount.toLocaleString('en-IN')}</Text>
        <TouchableOpacity
          style={[
            styles.statusBadge,
            item.status === 'PAID' ? styles.paidBadge : styles.pendingBadge,
          ]}
          onPress={() => item.status === 'PENDING' && handlePay(item)}
          disabled={item.status === 'PAID' || paymentMutation.isPending}
        >
          <Text style={styles.statusText}>{item.status}</Text>
        </TouchableOpacity>
      </View>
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
        <Text style={styles.errorText}>Failed to load payments</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={payments}
        keyExtractor={(item) => item.id}
        renderItem={renderPayment}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No payments found.</Text>
        }
      />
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
  list: {
    padding: 15,
  },
  paymentCard: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 12,
    marginBottom: 15,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  paymentInfo: {
    flex: 1,
  },
  paymentDescription: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 5,
  },
  paymentDate: {
    fontSize: 14,
    color: '#6b7280',
  },
  paymentAmount: {
    alignItems: 'flex-end',
  },
  amountText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#4F46E5',
    marginBottom: 5,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  paidBadge: {
    backgroundColor: '#d1fae5',
  },
  pendingBadge: {
    backgroundColor: '#fef3c7',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#065f46',
  },
});
