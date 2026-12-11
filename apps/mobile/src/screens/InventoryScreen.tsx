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

interface InventoryItem {
  id: string;
  name: string;
  description?: string | null;
  quantity: number;
  unit: string;
  status: 'GOOD' | 'FAIR' | 'POOR' | 'MAINTENANCE' | 'LOST';
  location?: string | null;
  amenity?: { id: string; name: string } | null;
}

export const InventoryScreen = () => {
  const { data: inventory = [], isLoading, isError } = useQuery({
    queryKey: ['inventory'],
    queryFn: async () => {
      const res = await api.get('/inventory');
      return res.data.data as InventoryItem[];
    },
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'GOOD':
        return '#10b981';
      case 'FAIR':
        return '#f59e0b';
      case 'POOR':
        return '#ef4444';
      case 'MAINTENANCE':
        return '#3b82f6';
      case 'LOST':
        return '#6b7280';
      default:
        return '#6b7280';
    }
  };

  const renderItem = ({ item }: { item: InventoryItem }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.itemName}>{item.name}</Text>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
          <Text style={styles.statusText}>{item.status}</Text>
        </View>
      </View>
      <Text style={styles.quantity}>
        Quantity: {item.quantity} {item.unit}
      </Text>
      {item.amenity && (
        <Text style={styles.amenityText}>Linked: {item.amenity.name}</Text>
      )}
      {item.location && (
        <Text style={styles.locationText}>Location: {item.location}</Text>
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
        <Text style={styles.errorText}>Failed to load inventory items.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Facility Inventory</Text>

      <FlatList
        data={inventory}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No inventory items found.</Text>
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
  itemName: {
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
    color: '#fff',
    textTransform: 'capitalize',
  },
  quantity: {
    fontSize: 14,
    color: '#4b5563',
    marginBottom: 4,
  },
  amenityText: {
    fontSize: 12,
    color: '#6b7280',
  },
  locationText: {
    fontSize: 12,
    color: '#6b7280',
  },
});