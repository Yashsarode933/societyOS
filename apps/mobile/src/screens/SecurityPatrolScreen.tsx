import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import api from '../lib/api';

interface Patrol {
  id: string;
  guardId: string;
  date: string;
  shift: 'DAY' | 'NIGHT' | 'WEEKEND';
  status: 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'MISSED';
  checkInAt?: string | null;
  checkOutAt?: string | null;
  guard: {
    id: string;
    firstName: string;
    lastName: string;
  };
}

export const SecurityPatrolScreen = () => {
  const { data: patrols = [], isLoading, isError } = useQuery({
    queryKey: ['security-patrols'],
    queryFn: async () => {
      const res = await api.get('/security-patrol');
      return res.data.data as Patrol[];
    },
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'SCHEDULED':
        return '#3b82f6';
      case 'IN_PROGRESS':
        return '#f59e0b';
      case 'COMPLETED':
        return '#10b981';
      case 'MISSED':
        return '#ef4444';
      default:
        return '#6b7280';
    }
  };

  const renderItem = ({ item }: { item: Patrol }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.guardName}>
          {item.guard.firstName} {item.guard.lastName}
        </Text>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
          <Text style={styles.statusText}>{item.status}</Text>
        </View>
      </View>
      <Text style={styles.shiftText}>{item.shift} Shift</Text>
      <Text style={styles.dateText}>
        {new Date(item.date).toLocaleDateString()}
      </Text>
      {item.checkInAt && (
        <Text style={styles.timeText}>
          Check-in: {new Date(item.checkInAt).toLocaleTimeString()}
        </Text>
      )}
      {item.checkOutAt && (
        <Text style={styles.timeText}>
          Check-out: {new Date(item.checkOutAt).toLocaleTimeString()}
        </Text>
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

  if (isError) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Failed to load patrols.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Security Patrol</Text>

      <FlatList
        data={patrols}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No patrols scheduled.</Text>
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
    backgroundColor: '#f3f4f6',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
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
  emptyText: {
    textAlign: 'center',
    color: '#6b7280',
    marginTop: 50,
    fontSize: 16,
  },
  card: {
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
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  guardName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    flex: 1,
  },
  shiftText: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 4,
  },
  dateText: {
    fontSize: 14,
    color: '#4b5563',
    marginBottom: 4,
  },
  timeText: {
    fontSize: 12,
    color: '#6b7280',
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
    textTransform: 'capitalize',
  },
});