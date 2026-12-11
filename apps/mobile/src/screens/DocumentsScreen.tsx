import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Linking,
  ActivityIndicator,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import api from '../lib/api';

interface Document {
  id: string;
  name: string;
  description?: string;
  category: string;
  fileUrl: string;
  fileType: string;
  fileSize: number;
  createdAt: string;
}

export const DocumentsScreen = () => {
  const { data: documents = [], isLoading, error } = useQuery({
    queryKey: ['documents'],
    queryFn: async () => {
      const res = await api.get('/documents');
      return res.data.data as Document[];
    },
  });

  const handleDownload = async (fileUrl: string, title: string) => {
    try {
      await Linking.openURL(fileUrl);
    } catch (error) {
      console.error('Failed to open document:', error);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const renderDocument = ({ item }: { item: Document }) => (
    <TouchableOpacity
      style={styles.documentCard}
      onPress={() => handleDownload(item.fileUrl, item.name)}
    >
      <View style={styles.documentHeader}>
        <Text style={styles.documentTitle}>{item.name}</Text>
        <Text style={styles.documentCategory}>{item.category}</Text>
      </View>
      {item.description && (
        <Text style={styles.documentDescription} numberOfLines={2}>
          {item.description}
        </Text>
      )}
      <View style={styles.documentMeta}>
        <Text style={styles.documentDate}>
          Added: {new Date(item.createdAt).toLocaleDateString()}
        </Text>
        <Text style={styles.documentSize}>
          {formatFileSize(item.fileSize)}
        </Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {isLoading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4F46E5" />
        </View>
      )}

      {!isLoading && (
        <Text style={styles.title}>Documents</Text>
      )}

      <FlatList
        data={documents}
        keyExtractor={(item) => item.id}
        renderItem={renderDocument}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          error ? (
            <Text style={styles.errorText}>Failed to load documents</Text>
          ) : isLoading ? null : (
            <Text style={styles.emptyText}>No documents available</Text>
          )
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
  documentCard: {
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
  documentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  documentTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    flex: 1,
  },
  documentCategory: {
    fontSize: 12,
    color: '#4F46E5',
    backgroundColor: '#e0e7ff',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  documentDescription: {
    fontSize: 14,
    color: '#4b5563',
    marginBottom: 8,
  },
  documentMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 5,
  },
  documentDate: {
    fontSize: 12,
    color: '#6b7280',
  },
  documentSize: {
    fontSize: 12,
    color: '#6b7280',
  },
  emptyText: {
    textAlign: 'center',
    color: '#6b7280',
    padding: 40,
  },
  errorText: {
    textAlign: 'center',
    color: '#ef4444',
    padding: 40,
  },
});
