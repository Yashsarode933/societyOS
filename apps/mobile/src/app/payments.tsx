import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
} from 'react-native';

interface Payment {
  id: string;
  amount: number;
  description: string;
  status: 'PENDING' | 'PAID' | 'OVERDUE';
  dueDate: string;
  paidAt?: string;
  month: string;
}

const mockPayments: Payment[] = [
  { id: '1', amount: 5000, description: 'Maintenance - Dec 2024', status: 'PAID', dueDate: '2024-12-10', paidAt: '2024-12-05', month: 'December 2024' },
  { id: '2', amount: 5000, description: 'Maintenance - Nov 2024', status: 'PAID', dueDate: '2024-11-10', paidAt: '2024-11-03', month: 'November 2024' },
  { id: '3', amount: 5000, description: 'Maintenance - Jan 2025', status: 'PENDING', dueDate: '2025-01-10', month: 'January 2025' },
];

export default function PaymentsScreen() {
  const [payments] = useState<Payment[]>(mockPayments);

  const renderPayment = ({ item }: { item: Payment }) => (
    <View style={styles.paymentCard}>
      <View style={styles.paymentHeader}>
        <Text style={styles.paymentTitle}>{item.month}</Text>
        <View style={[
          styles.statusBadge,
          item.status === 'PAID' ? styles.paidBadge :
          item.status === 'PENDING' ? styles.pendingBadge : styles.overdueBadge,
        ]}>
          <Text style={styles.statusText}>{item.status}</Text>
        </View>
      </View>
      <Text style={styles.paymentAmount}>₹{item.amount.toLocaleString()}</Text>
      <Text style={styles.paymentDueDate}>Due: {item.dueDate}</Text>
      {item.paidAt && (
        <Text style={styles.paymentPaidDate}>Paid: {item.paidAt}</Text>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Payments</Text>
      <FlatList
        data={payments}
        keyExtractor={(item) => item.id}
        renderItem={renderPayment}
        contentContainerStyle={styles.list}
      />
    </View>
  );
}

const styles = StyleSheet.create({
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
  paymentCard: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 12,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  paymentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  paymentTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  paidBadge: {
    backgroundColor: '#d1fae5',
  },
  pendingBadge: {
    backgroundColor: '#fef3c7',
  },
  overdueBadge: {
    backgroundColor: '#fee2e2',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#065f46',
    textTransform: 'capitalize',
  },
  paymentAmount: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 5,
  },
  paymentDueDate: {
    fontSize: 14,
    color: '#6b7280',
  },
  paymentPaidDate: {
    fontSize: 14,
    color: '#10b981',
    marginTop: 5,
  },
});
