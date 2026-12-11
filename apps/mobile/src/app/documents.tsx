import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
} from 'react-native';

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

const mockDocuments: Document[] = [
  { id: '1', name: 'Society Rules', description: 'Community guidelines', category: 'RULES', fileUrl: 'https://example.com/rules.pdf', fileType: 'PDF', fileSize: 1024000, createdAt: '2024-11-01' },
  { id: '2', name: 'Annual Meeting Minutes', description: 'December meeting', category: 'MEETINGS', fileUrl: 'https://example.com/meeting.pdf', fileType: 'PDF', fileSize: 512000, createdAt: '2024-12-15' },
  { id: '3', name: 'Maintenance Policy', description: 'Maintenance procedures', category: 'POLICIES', fileUrl: 'https://example.com/maintenance.pdf', fileType: 'PDF', fileSize: 256000, createdAt: '2024-10-20' },
];

export default function DocumentsScreen() {
  const [documents] = useState<Document[]>(mockDocuments);

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const renderDocument = ({ item }: { item: Document }) => (
    <TouchableOpacity style={styles.documentCard}>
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
      <Text style={styles.title}>Documents</Text>
      <FlatList
        data={documents}
        keyExtractor={(item) => item.id}
        renderItem={renderDocument}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No documents available</Text>
        }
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
});
